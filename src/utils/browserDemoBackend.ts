import { isTauri } from "@tauri-apps/api/core";
import { INVENTORY_CATALOG } from "../data/inventoryCatalog";
import type {
  ProductFormPayload,
  ProductRecord,
} from "../features/products/productsApi";
import type { AuthSession } from "../types/auth";
import type {
  PosProduct,
  SaveSalePayload,
  SaveSaleResponse,
} from "../types/pos";
import { recordInventoryMovement } from "./inventoryStorage";

const DEMO_USERS_KEY = "inventra_demo_users_v1";
const DEMO_SESSION_KEY = "inventra_demo_session_v1";
const DEMO_PRODUCTS_KEY = "inventra_demo_products_v1";
const DEMO_SALES_COUNTER_KEY = "inventra_demo_sales_counter_v1";
const SESSION_TIMEOUT_MINUTES = 20;

interface DemoUserRecord {
  id: number;
  username: string;
  password: string;
  fullName: string;
  role: "admin" | "cashier";
  permissions: string[];
  mustChangePassword: boolean;
}

const ADMIN_PERMISSIONS = [
  "dashboard.view",
  "sales.create",
  "products.view",
  "products.create",
  "products.update",
  "products.delete",
  "inventory.view",
  "inventory.adjust",
  "cash.open",
  "cash.close",
  "users.manage",
  "settings.update",
];

function buildInitialUsers(): DemoUserRecord[] {
  return [
    {
      id: 1,
      username: "admin",
      password: "Admin123*",
      fullName: "Administrador Demo",
      role: "admin",
      permissions: ADMIN_PERMISSIONS,
      mustChangePassword: false,
    },
  ];
}

function buildInitialProducts(): ProductRecord[] {
  const now = new Date().toISOString();
  return INVENTORY_CATALOG.map((item, index) => ({
    id: index + 1,
    name: item.name,
    internalCode: item.internalCode,
    barcode: item.barcode,
    saleType: item.saleType,
    displayUnit: item.displayUnit,
    price: item.price,
    stock: item.stock,
    isActive: item.isActive,
    createdAt: now,
    updatedAt: now,
  }));
}

function readJsonStorage<T>(
  storage: Storage,
  key: string,
  fallbackFactory: () => T,
): T {
  try {
    const raw = storage.getItem(key);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // Si el JSON guardado está corrupto, se regenera con los valores demo iniciales.
  }

  const initial = fallbackFactory();
  storage.setItem(key, JSON.stringify(initial));
  return initial;
}

function loadDemoUsers(): DemoUserRecord[] {
  return readJsonStorage(localStorage, DEMO_USERS_KEY, buildInitialUsers);
}

function saveDemoUsers(users: DemoUserRecord[]): void {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
}

function loadDemoProducts(): ProductRecord[] {
  return readJsonStorage(
    localStorage,
    DEMO_PRODUCTS_KEY,
    buildInitialProducts,
  );
}

function saveDemoProducts(products: ProductRecord[]): void {
  localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(products));
}

function loadDemoSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function saveDemoSession(session: AuthSession | null): void {
  if (!session) {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    return;
  }

  sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
}

function buildExpirationIso(): string {
  return new Date(
    Date.now() + SESSION_TIMEOUT_MINUTES * 60 * 1000,
  ).toISOString();
}

function createRandomSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `demo-${crypto.randomUUID()}`;
  }
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function requireDemoSession(sessionId?: string): AuthSession {
  const stored = loadDemoSession();
  if (!stored) {
    throw new Error("Sesión inválida");
  }

  if (sessionId && stored.sessionId !== sessionId) {
    throw new Error("Sesión inválida");
  }

  if (stored.expiresAt && Date.parse(stored.expiresAt) < Date.now()) {
    saveDemoSession(null);
    throw new Error("Sesión expirada");
  }

  const refreshed: AuthSession = {
    ...stored,
    expiresAt: buildExpirationIso(),
  };
  saveDemoSession(refreshed);
  return refreshed;
}

function validateProductPayload(
  payload: ProductFormPayload,
  existingProducts: ProductRecord[],
  excludeProductId?: number,
): ProductFormPayload {
  const name = payload.name.trim();
  const internalCode = payload.internalCode.trim().toUpperCase();
  const barcode = payload.barcode.trim();

  if (!name) {
    throw new Error("El nombre del producto es obligatorio.");
  }
  if (!internalCode) {
    throw new Error("La clave interna es obligatoria.");
  }
  if (!barcode) {
    throw new Error("El código de barras es obligatorio.");
  }
  if (payload.price < 0) {
    throw new Error("El precio no puede ser negativo.");
  }
  if (payload.stock < 0) {
    throw new Error("El stock no puede ser negativo.");
  }
  if (payload.saleType === "piece" && payload.displayUnit !== "pz") {
    throw new Error("Los productos por pieza deben usar unidad 'pz'.");
  }
  if (payload.saleType === "weight" && payload.displayUnit !== "kg") {
    throw new Error("Los productos por peso deben usar unidad 'kg'.");
  }

  const duplicateCode = existingProducts.some(
    (item) =>
      item.internalCode.toUpperCase() === internalCode &&
      item.id !== excludeProductId,
  );
  if (duplicateCode) {
    throw new Error("La clave interna ya existe en otro producto.");
  }

  const duplicateBarcode = existingProducts.some(
    (item) => item.barcode === barcode && item.id !== excludeProductId,
  );
  if (duplicateBarcode) {
    throw new Error("El código de barras ya existe en otro producto.");
  }

  return {
    name,
    internalCode,
    barcode,
    saleType: payload.saleType,
    displayUnit: payload.displayUnit,
    price: round2(payload.price),
    stock:
      payload.saleType === "weight"
        ? round3(payload.stock)
        : Math.round(payload.stock),
    isActive: payload.isActive,
  };
}

/**
 * Indica si la app corre en navegador fuera del contenedor nativo de Tauri.
 */
export function isBrowserDemoMode(): boolean {
  return !isTauri();
}

export const browserDemoAuth = {
  async login(username: string, password: string): Promise<AuthSession> {
    const cleanUser = username.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanUser || !cleanPassword) {
      throw new Error("Usuario y contraseña son obligatorios");
    }

    const user = loadDemoUsers().find(
      (item) => item.username.toLowerCase() === cleanUser,
    );

    if (!user || user.password !== cleanPassword) {
      throw new Error("Credenciales inválidas");
    }

    const session: AuthSession = {
      sessionId: createRandomSessionId(),
      expiresAt: buildExpirationIso(),
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        permissions: user.permissions,
        mustChangePassword: user.mustChangePassword,
      },
    };

    saveDemoSession(session);
    return session;
  },

  async me(sessionId: string): Promise<AuthSession> {
    return requireDemoSession(sessionId);
  },

  async logout(sessionId: string): Promise<void> {
    const stored = loadDemoSession();
    if (stored && stored.sessionId === sessionId) {
      saveDemoSession(null);
    }
  },

  async changePassword(
    sessionId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const session = requireDemoSession(sessionId);
    const cleanNew = newPassword.trim();

    if (cleanNew.length < 8) {
      throw new Error(
        "La nueva contraseña debe tener al menos 8 caracteres",
      );
    }

    const users = loadDemoUsers();
    const targetIndex = users.findIndex((item) => item.id === session.user.id);
    if (targetIndex === -1) {
      throw new Error("Usuario no encontrado");
    }

    if (users[targetIndex].password !== currentPassword.trim()) {
      throw new Error("La contraseña actual no es válida");
    }

    users[targetIndex] = {
      ...users[targetIndex],
      password: cleanNew,
      mustChangePassword: false,
    };
    saveDemoUsers(users);
  },
};

export const browserDemoPos = {
  async getActiveProducts(): Promise<PosProduct[]> {
    return loadDemoProducts()
      .filter((product) => product.isActive)
      .sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }))
      .map((product) => ({
        id: String(product.id),
        name: product.name,
        internalCode: product.internalCode,
        barcode: product.barcode,
        saleType: product.saleType,
        displayUnit: product.displayUnit,
        price: product.price,
        stock: product.stock,
        isActive: product.isActive,
      }));
  },

  async createSale(
    sessionId: string,
    payload: SaveSalePayload,
  ): Promise<SaveSaleResponse> {
    requireDemoSession(sessionId);

    if (!payload.items.length) {
      throw new Error("El carrito no tiene productos para cobrar.");
    }

    const products = loadDemoProducts();
    const updatedProducts = products.map((item) => ({ ...item }));

    for (const line of payload.items) {
      const product = updatedProducts.find(
        (candidate) => String(candidate.id) === String(line.productId),
      );
      if (!product) {
        throw new Error(`No existe el producto ${line.name}.`);
      }

      const nextStock =
        product.saleType === "weight"
          ? round3(product.stock - line.quantity)
          : Math.round(product.stock - line.quantity);

      if (nextStock < 0) {
        throw new Error(`Stock insuficiente para ${product.name}.`);
      }

      product.stock = nextStock;
      product.updatedAt = new Date().toISOString();
    }

    saveDemoProducts(updatedProducts);

    const nextSaleId =
      Number(localStorage.getItem(DEMO_SALES_COUNTER_KEY) || "0") + 1;
    localStorage.setItem(DEMO_SALES_COUNTER_KEY, String(nextSaleId));
    const folio = `DEMO-${String(nextSaleId).padStart(6, "0")}`;
    const createdAt = new Date().toISOString();

    for (const line of payload.items) {
      const product = updatedProducts.find(
        (candidate) => String(candidate.id) === String(line.productId),
      );
      if (!product) continue;

      const stockAfter = product.stock;
      const stockBefore =
        product.saleType === "weight"
          ? round3(stockAfter + line.quantity)
          : Math.round(stockAfter + line.quantity);

      recordInventoryMovement({
        productId: String(product.id),
        productName: product.name,
        internalCode: product.internalCode,
        displayUnit: product.displayUnit,
        type: "sale",
        quantity: round3(line.quantity),
        stockBefore,
        stockAfter,
        note: `Venta ${folio}`,
        createdAt,
      });
    }

    return {
      saleId: nextSaleId,
      folio,
      subtotal: round2(payload.subtotal),
      total: round2(payload.total),
      paid: round2(payload.paid),
      change: round2(payload.change),
      itemsCount: payload.items.length,
      createdAt,
    };
  },
};

export const browserDemoProducts = {
  async list(sessionId: string): Promise<ProductRecord[]> {
    requireDemoSession(sessionId);
    return loadDemoProducts().sort((a, b) => {
      if (a.isActive !== b.isActive) {
        return a.isActive ? -1 : 1;
      }
      return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
    });
  },

  async create(
    sessionId: string,
    payload: ProductFormPayload,
  ): Promise<ProductRecord> {
    requireDemoSession(sessionId);
    const products = loadDemoProducts();
    const clean = validateProductPayload(payload, products);
    const nextId =
      products.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
    const now = new Date().toISOString();

    const created: ProductRecord = {
      id: nextId,
      ...clean,
      createdAt: now,
      updatedAt: now,
    };

    saveDemoProducts([created, ...products]);
    return created;
  },

  async update(
    sessionId: string,
    productId: number,
    payload: ProductFormPayload,
  ): Promise<ProductRecord> {
    requireDemoSession(sessionId);
    const products = loadDemoProducts();
    const index = products.findIndex((item) => item.id === productId);
    if (index === -1) {
      throw new Error(`No existe el producto con id ${productId}.`);
    }

    const clean = validateProductPayload(payload, products, productId);
    const updated: ProductRecord = {
      ...products[index],
      ...clean,
      updatedAt: new Date().toISOString(),
    };

    products[index] = updated;
    saveDemoProducts(products);
    return updated;
  },

  async setActive(
    sessionId: string,
    productId: number,
    isActive: boolean,
  ): Promise<ProductRecord> {
    requireDemoSession(sessionId);
    const products = loadDemoProducts();
    const index = products.findIndex((item) => item.id === productId);
    if (index === -1) {
      throw new Error(`No existe el producto con id ${productId}.`);
    }

    const updated: ProductRecord = {
      ...products[index],
      isActive,
      updatedAt: new Date().toISOString(),
    };

    products[index] = updated;
    saveDemoProducts(products);
    return updated;
  },
};
