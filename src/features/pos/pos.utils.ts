// src/features/pos/pos.utils.ts
// Utilidades puras del POS.
// Aquí vive la lógica del buscador y helpers de formato/cálculo.

import type {
  CartItem,
  PosProduct,
  SearchMatch,
  SearchMatchKind,
  SearchResolution,
} from "../../types/pos";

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

function getMatchLabel(kind: SearchMatchKind): string {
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

function buildSearchMatch(product: PosProduct, rawQuery: string): SearchMatch | null {
  const textQuery = normalizeText(rawQuery);
  const codeQuery = normalizeCode(rawQuery);
  const barcodeQuery = normalizeBarcode(rawQuery);

  if (!textQuery && !codeQuery && !barcodeQuery) {
    return null;
  }

  const productName = normalizeText(product.name);
  const productCode = normalizeCode(product.internalCode);
  const productBarcode = normalizeBarcode(product.barcode);

  // Exactos: prioridad máxima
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

  // Parciales: ordenados por utilidad de mostrador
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

export function resolveSearch(products: PosProduct[], query: string): SearchResolution {
  const safeQuery = query.trim();

  if (!safeQuery) {
    return {
      mode: "idle",
      query,
      exactProduct: null,
      matches: [],
      message: "Escribe nombre, clave o código de barras.",
    };
  }

  const activeProducts = products.filter((product) => product.isActive !== false);

  const matches = activeProducts
    .map((product) => buildSearchMatch(product, safeQuery))
    .filter((match): match is SearchMatch => Boolean(match))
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

export function roundQuantity(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function calculateAmount(quantity: number, price: number): number {
  return roundQuantity(quantity * price, 2);
}

export function calculateCartItemSubtotal(item: CartItem): number {
  return calculateAmount(item.quantity, item.price);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatQuantity(
  quantity: number,
  saleType: CartItem["saleType"] | PosProduct["saleType"],
): string {
  if (saleType === "piece") {
    return `${Math.round(quantity)} pz`;
  }

  return `${quantity.toFixed(3)} kg`;
}

export function getCartItemStep(item: CartItem): number {
  return item.saleType === "piece" ? 1 : 0.05;
}

export function getSaleTypeLabel(saleType: PosProduct["saleType"]): string {
  return saleType === "piece" ? "Por pieza" : "Por kg";
}