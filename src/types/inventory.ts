// src/types/inventory.ts
// Tipos del módulo de Inventario.
// Reusan la lógica conceptual del POS, pero orientada a administración.

import type { DisplayUnit, ProductSaleType } from "./pos";

export interface InventoryProduct {
  id: string;
  name: string;
  internalCode: string;
  barcode: string;
  saleType: ProductSaleType;
  displayUnit: DisplayUnit;
  price: number; // peso => precio por kg | pieza => precio por pieza
  stock: number;
  minStock: number;
  category?: string;
  isActive: boolean;
  updatedAt?: string;
}

export type InventorySearchMode = "idle" | "exact" | "list" | "none";

export type InventorySearchMatchKind =
  | "name_exact"
  | "internal_code_exact"
  | "barcode_exact"
  | "name_partial"
  | "internal_code_partial"
  | "barcode_partial";

export interface InventorySearchMatch {
  product: InventoryProduct;
  kind: InventorySearchMatchKind;
  score: number;
  label: string;
}

export interface InventorySearchResolution {
  mode: InventorySearchMode;
  query: string;
  exactProduct: InventoryProduct | null;
  matches: InventorySearchMatch[];
  message: string;
}

export type InventoryActionMode =
  | "view"
  | "edit"
  | "entry"
  | "output"
  | "adjust"
  | "history";

export type InventoryStatus = "active" | "low_stock" | "out_of_stock" | "inactive";

export type InventoryStatusFilter =
  | "all"
  | "low_stock"
  | "out_of_stock"
  | "active"
  | "inactive";

export type InventorySaleTypeFilter = "all" | "piece" | "weight";

export type InventoryMovementType = "entry" | "output" | "adjust" | "sale";

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  internalCode: string;
  displayUnit: DisplayUnit;
  type: InventoryMovementType;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  note: string;
  createdAt: string;
}

export interface InventoryEditDraft {
  name: string;
  internalCode: string;
  barcode: string;
  price: string;
  minStock: string;
  category: string;
  isActive: boolean;
}
