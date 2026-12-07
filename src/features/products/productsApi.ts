import { invoke } from "@tauri-apps/api/core";
import type { DisplayUnit, ProductSaleType } from "../../types/pos";
import {
  browserDemoProducts,
  isBrowserDemoMode,
} from "../../utils/browserDemoBackend";

export interface ProductRecord {
  id: number;
  name: string;
  internalCode: string;
  barcode: string;
  saleType: ProductSaleType;
  displayUnit: DisplayUnit;
  price: number;
  stock: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFormPayload {
  name: string;
  internalCode: string;
  barcode: string;
  saleType: ProductSaleType;
  displayUnit: DisplayUnit;
  price: number;
  stock: number;
  isActive: boolean;
}

interface RawProductRecord {
  id: number;
  name: string;
  internal_code?: string;
  internalCode?: string;
  barcode: string;
  sale_type?: string;
  saleType?: string;
  display_unit?: string;
  displayUnit?: string;
  price: number;
  stock: number;
  is_active?: boolean | number;
  isActive?: boolean | number;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
}

function normalizeError(error: unknown): Error {
  if (error instanceof Error) return error;
  if (typeof error === "string") return new Error(error);

  if (error && typeof error === "object" && "message" in error) {
    return new Error(String((error as { message: unknown }).message));
  }

  return new Error("Ocurrió un error inesperado en el módulo de productos.");
}

function normalizeBoolean(value: boolean | number | undefined): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  return true;
}

function normalizeSaleType(value: string | undefined): ProductSaleType {
  return value === "weight" ? "weight" : "piece";
}

function normalizeDisplayUnit(
  value: string | undefined,
  saleType: ProductSaleType,
): DisplayUnit {
  if (value === "kg") return "kg";
  if (value === "pz") return "pz";
  return saleType === "weight" ? "kg" : "pz";
}

function normalizeProduct(raw: RawProductRecord): ProductRecord {
  const saleType = normalizeSaleType(raw.saleType ?? raw.sale_type);
  const displayUnit = normalizeDisplayUnit(
    raw.displayUnit ?? raw.display_unit,
    saleType,
  );

  return {
    id: Number(raw.id),
    name: raw.name ?? "",
    internalCode: raw.internalCode ?? raw.internal_code ?? "",
    barcode: raw.barcode ?? "",
    saleType,
    displayUnit,
    price: Number(raw.price ?? 0),
    stock: Number(raw.stock ?? 0),
    isActive: normalizeBoolean(raw.isActive ?? raw.is_active),
    createdAt: raw.createdAt ?? raw.created_at ?? "",
    updatedAt: raw.updatedAt ?? raw.updated_at ?? "",
  };
}

function buildPayload(payload: ProductFormPayload) {
  return {
    name: payload.name,
    internalCode: payload.internalCode,
    barcode: payload.barcode,
    saleType: payload.saleType,
    displayUnit: payload.displayUnit,
    price: payload.price,
    stock: payload.stock,
    isActive: payload.isActive,
  };
}

export const productsApi = {
  async list(sessionId: string): Promise<ProductRecord[]> {
    if (isBrowserDemoMode()) {
      return browserDemoProducts.list(sessionId);
    }

    try {
      const response = await invoke<RawProductRecord[]>("products_list", {
        sessionId,
      });

      const normalized = Array.isArray(response)
        ? response.map(normalizeProduct)
        : [];

      return normalized;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  async create(
    sessionId: string,
    payload: ProductFormPayload,
  ): Promise<ProductRecord> {
    if (isBrowserDemoMode()) {
      return browserDemoProducts.create(sessionId, payload);
    }

    try {
      const response = await invoke<RawProductRecord>("products_create", {
        sessionId,
        payload: buildPayload(payload),
      });

      return normalizeProduct(response);
    } catch (error) {
      throw normalizeError(error);
    }
  },

  async update(
    sessionId: string,
    productId: number,
    payload: ProductFormPayload,
  ): Promise<ProductRecord> {
    if (isBrowserDemoMode()) {
      return browserDemoProducts.update(sessionId, productId, payload);
    }

    try {
      const response = await invoke<RawProductRecord>("products_update", {
        sessionId,
        productId,
        payload: buildPayload(payload),
      });

      return normalizeProduct(response);
    } catch (error) {
      throw normalizeError(error);
    }
  },

  async setActive(
    sessionId: string,
    productId: number,
    isActive: boolean,
  ): Promise<ProductRecord> {
    if (isBrowserDemoMode()) {
      return browserDemoProducts.setActive(sessionId, productId, isActive);
    }

    try {
      const response = await invoke<RawProductRecord>("products_set_active", {
        sessionId,
        productId,
        isActive,
      });

      return normalizeProduct(response);
    } catch (error) {
      throw normalizeError(error);
    }
  },
};
