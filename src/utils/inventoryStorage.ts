import { INVENTORY_CATALOG } from "../data/inventoryCatalog";
import type { InventoryMovement, InventoryProduct } from "../types/inventory";

const INVENTORY_META_KEY = "inventra_inventory_meta_v1";
const INVENTORY_MOVEMENTS_KEY = "inventra_inventory_movements_v1";
const MAX_STORED_MOVEMENTS = 200;

export interface InventoryProductMeta {
  minStock: number;
  category: string;
}

const DEFAULT_MIN_STOCK = 5;
const DEFAULT_CATEGORY = "General";

function buildDefaultMetaMap(): Record<string, InventoryProductMeta> {
  const map: Record<string, InventoryProductMeta> = {};
  for (const item of INVENTORY_CATALOG) {
    map[item.internalCode.toUpperCase()] = {
      minStock: item.minStock,
      category: item.category ?? DEFAULT_CATEGORY,
    };
  }
  return map;
}

export function loadInventoryMetaMap(): Record<string, InventoryProductMeta> {
  try {
    const raw = localStorage.getItem(INVENTORY_META_KEY);
    if (raw) {
      return JSON.parse(raw) as Record<string, InventoryProductMeta>;
    }
  } catch {
    // Se regenera si el almacenamiento local está dañado.
  }

  const defaults = buildDefaultMetaMap();
  localStorage.setItem(INVENTORY_META_KEY, JSON.stringify(defaults));
  return defaults;
}

export function getProductMeta(internalCode: string): InventoryProductMeta {
  const map = loadInventoryMetaMap();
  const key = internalCode.trim().toUpperCase();
  return (
    map[key] ?? {
      minStock: DEFAULT_MIN_STOCK,
      category: DEFAULT_CATEGORY,
    }
  );
}

export function saveProductMeta(
  internalCode: string,
  meta: InventoryProductMeta,
): void {
  const map = loadInventoryMetaMap();
  const key = internalCode.trim().toUpperCase();
  map[key] = {
    minStock: Math.max(0, meta.minStock),
    category: meta.category.trim() || DEFAULT_CATEGORY,
  };
  localStorage.setItem(INVENTORY_META_KEY, JSON.stringify(map));
}

export function loadInventoryMovements(): InventoryMovement[] {
  try {
    const raw = localStorage.getItem(INVENTORY_MOVEMENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InventoryMovement[];
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Ignora datos corruptos.
  }

  return [];
}

export function recordInventoryMovement(
  movement: Omit<InventoryMovement, "id" | "createdAt"> & {
    createdAt?: string;
  },
): InventoryMovement {
  const current = loadInventoryMovements();
  const entry: InventoryMovement = {
    ...movement,
    id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: movement.createdAt ?? new Date().toISOString(),
  };

  const next = [entry, ...current].slice(0, MAX_STORED_MOVEMENTS);
  localStorage.setItem(INVENTORY_MOVEMENTS_KEY, JSON.stringify(next));
  return entry;
}

export function exportInventoryToCsv(products: InventoryProduct[]): string {
  const header = [
    "Clave interna",
    "Código de barras",
    "Producto",
    "Categoría",
    "Tipo de venta",
    "Unidad",
    "Stock actual",
    "Stock mínimo",
    "Precio unitario",
    "Valor inventario",
    "Estado",
  ];

  const escapeCell = (value: string | number) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = products.map((product) => {
    const status = !product.isActive
      ? "Inactivo"
      : product.stock <= 0
        ? "Agotado"
        : product.stock <= product.minStock
          ? "Stock bajo"
          : "Activo";

    const inventoryValue = (product.price * product.stock).toFixed(2);

    return [
      product.internalCode,
      product.barcode,
      product.name,
      product.category ?? DEFAULT_CATEGORY,
      product.saleType === "weight" ? "Por kg" : "Por pieza",
      product.displayUnit,
      product.saleType === "weight"
        ? product.stock.toFixed(3)
        : String(Math.round(product.stock)),
      product.saleType === "weight"
        ? product.minStock.toFixed(3)
        : String(Math.round(product.minStock)),
      product.price.toFixed(2),
      inventoryValue,
      status,
    ]
      .map(escapeCell)
      .join(",");
  });

  return "\uFEFF" + [header.map(escapeCell).join(","), ...rows].join("\r\n");
}
