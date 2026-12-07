// src/features/inventory/inventory.utils.ts
// Utilidades del buscador y helpers visuales del módulo de Inventario.

import type {
  InventoryMovementType,
  InventoryProduct,
  InventorySearchMatch,
  InventorySearchMatchKind,
  InventorySearchResolution,
  InventoryStatus,
} from "../../types/inventory";

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

function normalizeCode(value: string): string {
  return normalizeText(value).replace(/[^a-z0-9]/g, "");
}

function normalizeBarcode(value: string): string {
  return String(value).replace(/\D/g, "");
}

function getMatchLabel(kind: InventorySearchMatchKind): string {
  switch (kind) {
    case "name_exact":
      return "Nombre exacto";
    case "internal_code_exact":
      return "Clave exacta";
    case "barcode_exact":
      return "Código exacto";
    case "name_partial":
      return "Coincide por nombre";
    case "internal_code_partial":
      return "Coincide por clave";
    case "barcode_partial":
      return "Coincide por código";
    default:
      return "Coincidencia";
  }
}

function buildSearchMatch(
  product: InventoryProduct,
  rawQuery: string,
): InventorySearchMatch | null {
  const textQuery = normalizeText(rawQuery);
  const codeQuery = normalizeCode(rawQuery);
  const barcodeQuery = normalizeBarcode(rawQuery);

  if (!textQuery && !codeQuery && !barcodeQuery) {
    return null;
  }

  const productName = normalizeText(product.name);
  const productCode = normalizeCode(product.internalCode);
  const productBarcode = normalizeBarcode(product.barcode);

  if (barcodeQuery && productBarcode === barcodeQuery) {
    return {
      product,
      kind: "barcode_exact",
      score: 0,
      label: getMatchLabel("barcode_exact"),
    };
  }

  if (codeQuery && productCode === codeQuery) {
    return {
      product,
      kind: "internal_code_exact",
      score: 1,
      label: getMatchLabel("internal_code_exact"),
    };
  }

  if (productName === textQuery) {
    return {
      product,
      kind: "name_exact",
      score: 2,
      label: getMatchLabel("name_exact"),
    };
  }

  if (barcodeQuery && productBarcode.startsWith(barcodeQuery)) {
    return {
      product,
      kind: "barcode_partial",
      score: 10,
      label: getMatchLabel("barcode_partial"),
    };
  }

  if (codeQuery && productCode.startsWith(codeQuery)) {
    return {
      product,
      kind: "internal_code_partial",
      score: 20,
      label: getMatchLabel("internal_code_partial"),
    };
  }

  if (productName.startsWith(textQuery)) {
    return {
      product,
      kind: "name_partial",
      score: 30,
      label: getMatchLabel("name_partial"),
    };
  }

  if (barcodeQuery && productBarcode.includes(barcodeQuery)) {
    return {
      product,
      kind: "barcode_partial",
      score: 40,
      label: getMatchLabel("barcode_partial"),
    };
  }

  if (codeQuery && productCode.includes(codeQuery)) {
    return {
      product,
      kind: "internal_code_partial",
      score: 50,
      label: getMatchLabel("internal_code_partial"),
    };
  }

  if (productName.includes(textQuery)) {
    return {
      product,
      kind: "name_partial",
      score: 60,
      label: getMatchLabel("name_partial"),
    };
  }

  return null;
}

export function resolveInventorySearch(
  products: InventoryProduct[],
  query: string,
): InventorySearchResolution {
  const safeQuery = query.trim();

  if (!safeQuery) {
    return {
      mode: "idle",
      query,
      exactProduct: null,
      matches: [],
      message: "Escribe nombre, clave o código para buscar.",
    };
  }

  const matches = products
    .map((product) => buildSearchMatch(product, safeQuery))
    .filter((match): match is InventorySearchMatch => Boolean(match))
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      return a.product.name.localeCompare(b.product.name, "es");
    });

  if (matches.length === 0) {
    return {
      mode: "none",
      query,
      exactProduct: null,
      matches: [],
      message: "No encontré ese producto.",
    };
  }

  const exactMatches = matches.filter((match) => match.score <= 2);

  if (exactMatches.length === 1) {
    return {
      mode: "exact",
      query,
      exactProduct: exactMatches[0].product,
      matches,
      message: `Producto encontrado: ${exactMatches[0].product.name}`,
    };
  }

  if (exactMatches.length > 1) {
    return {
      mode: "list",
      query,
      exactProduct: null,
      matches: exactMatches.slice(0, 8),
      message: "Hay varias coincidencias exactas. Elige una.",
    };
  }

  return {
    mode: "list",
    query,
    exactProduct: null,
    matches: matches.slice(0, 8),
    message: `Se encontraron ${matches.length} coincidencias. Elige una.`,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatStock(value: number, unit: InventoryProduct["displayUnit"]): string {
  if (unit === "kg") {
    return `${value.toFixed(3)} kg`;
  }

  return `${Math.round(value)} pz`;
}

export function roundValue(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function getInventoryStatus(product: InventoryProduct): InventoryStatus {
  if (!product.isActive) return "inactive";
  if (product.stock <= 0) return "out_of_stock";
  if (product.stock <= product.minStock) return "low_stock";
  return "active";
}

export function getInventoryStatusLabel(product: InventoryProduct): string {
  const status = getInventoryStatus(product);

  if (status === "inactive") return "Inactivo";
  if (status === "out_of_stock") return "Agotado";
  if (status === "low_stock") return "Stock bajo";
  return "Activo";
}

export function getSaleTypeLabel(saleType: InventoryProduct["saleType"]): string {
  return saleType === "piece" ? "Por pieza" : "Por kg";
}

export function getMovementTypeLabel(type: InventoryMovementType): string {
  switch (type) {
    case "entry":
      return "Entrada";
    case "output":
      return "Salida";
    case "adjust":
      return "Ajuste";
    case "sale":
      return "Venta POS";
    default:
      return type;
  }
}

export function formatMovementQuantity(
  movement: { type: InventoryMovementType; quantity: number; displayUnit: InventoryProduct["displayUnit"] },
): string {
  const formatted = formatStock(Math.abs(movement.quantity), movement.displayUnit);
  if (movement.type === "entry") return `+${formatted}`;
  if (movement.type === "output" || movement.type === "sale") return `-${formatted}`;
  return formatted;
}

export function formatDateTime(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) return isoString;

  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(timestamp));
}