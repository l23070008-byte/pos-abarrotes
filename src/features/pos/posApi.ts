import { invoke } from "@tauri-apps/api/core";
import type {
  DisplayUnit,
  PosProduct,
  ProductSaleType,
  SaveSalePayload,
  SaveSaleResponse,
} from "../../types/pos";
import {
  browserDemoPos,
  isBrowserDemoMode,
} from "../../utils/browserDemoBackend";

interface RawPosProduct {
  id: string | number;
  name: string;
  internal_code?: string;
  internalCode?: string;
  barcode?: string;
  sale_type?: string;
  saleType?: string;
  display_unit?: string;
  displayUnit?: string;
  price?: number;
  stock?: number;
  is_active?: boolean | number;
  isActive?: boolean | number;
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

function normalizeBoolean(value: boolean | number | undefined): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  return true;
}

function normalizeError(error: unknown): Error {
  if (error instanceof Error) return error;

  if (typeof error === "string") {
    return new Error(error);
  }

  if (error && typeof error === "object" && "message" in error) {
    return new Error(String((error as { message: unknown }).message));
  }

  return new Error("Ocurrió un error inesperado.");
}

function normalizeProduct(raw: RawPosProduct): PosProduct {
  const saleType = normalizeSaleType(raw.saleType ?? raw.sale_type);
  const displayUnit = normalizeDisplayUnit(
    raw.displayUnit ?? raw.display_unit,
    saleType,
  );

  return {
    id: String(raw.id),
    name: raw.name ?? "",
    internalCode: raw.internalCode ?? raw.internal_code ?? "",
    barcode: raw.barcode ?? "",
    saleType,
    displayUnit,
    price: Number(raw.price ?? 0),
    stock: Number(raw.stock ?? 0),
    isActive: normalizeBoolean(raw.isActive ?? raw.is_active),
  };
}

export const posApi = {
  async getActiveProducts(): Promise<PosProduct[]> {
    if (isBrowserDemoMode()) {
      return browserDemoPos.getActiveProducts();
    }

    try {
      const response = await invoke<RawPosProduct[]>("pos_get_active_products");
      return Array.isArray(response) ? response.map(normalizeProduct) : [];
    } catch (error) {
      throw normalizeError(error);
    }
  },

  async createSale(
    sessionId: string,
    payload: SaveSalePayload,
  ): Promise<SaveSaleResponse> {
    if (isBrowserDemoMode()) {
      return browserDemoPos.createSale(sessionId, payload);
    }

    try {
      return await invoke<SaveSaleResponse>("sales_create_sale", {
        sessionId,
        payload,
      });
    } catch (error) {
      throw normalizeError(error);
    }
  },
};