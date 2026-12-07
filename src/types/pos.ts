export type ProductSaleType = "piece" | "weight";
export type DisplayUnit = "pz" | "kg";

export interface PosProduct {
  id: string;
  name: string;
  internalCode: string;
  barcode: string;
  saleType: ProductSaleType;
  displayUnit: DisplayUnit;
  price: number;
  stock: number;
  category?: string;
  isActive?: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  internalCode: string;
  barcode: string;
  saleType: ProductSaleType;
  displayUnit: DisplayUnit;
  price: number;
  quantity: number;
}

export type SearchResolutionMode = "idle" | "exact" | "list" | "none";

export type SearchMatchKind =
  | "name_exact"
  | "internal_code_exact"
  | "barcode_exact"
  | "name_partial"
  | "internal_code_partial"
  | "barcode_partial";

export interface SearchMatch {
  product: PosProduct;
  kind: SearchMatchKind;
  score: number;
  label: string;
}

export interface SearchResolution {
  mode: SearchResolutionMode;
  query: string;
  exactProduct: PosProduct | null;
  matches: SearchMatch[];
  message: string;
}

export interface LastSaleSummary {
  saleId: number;
  folio: string;
  total: number;
  paid: number;
  change: number;
  lines: number;
  createdAt: string;
}

export interface SaveSaleLinePayload {
  productId: string;
  name: string;
  internalCode: string;
  barcode: string;
  saleType: ProductSaleType;
  displayUnit: DisplayUnit;
  price: number;
  quantity: number;
}

export interface SaveSalePayload {
  subtotal: number;
  total: number;
  paid: number;
  change: number;
  items: SaveSaleLinePayload[];
}

export interface SaveSaleResponse {
  saleId: number;
  folio: string;
  subtotal: number;
  total: number;
  paid: number;
  change: number;
  itemsCount: number;
  createdAt: string;
}