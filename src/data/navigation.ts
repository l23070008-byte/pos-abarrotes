import type { NavItem } from "../types/navigation";

export const NAV_ITEMS: NavItem[] = [
  {
    view: "dashboard",
    label: "Dashboard",
    description: "Resumen rápido del negocio y accesos principales.",
    icon: "📊",
    permission: "dashboard.view",
    accent: "green",
  },
  {
    view: "ventas",
    label: "Punto de Venta",
    description: "Cobro rápido, carrito, cambio y ticket.",
    icon: "🛒",
    permission: "sales.create",
    accent: "blue",
  },
  {
    view: "productos",
    label: "Productos",
    description: "Catálogo, precios, categorías y altas.",
    icon: "📦",
    permission: "products.view",
    accent: "orange",
  },
  {
    view: "inventario",
    label: "Inventario",
    description: "Entradas, salidas y alertas de stock bajo.",
    icon: "📚",
    permission: "inventory.view",
    accent: "purple",
  },
  {
    view: "caja",
    label: "Caja",
    description: "Apertura, cierre y control diario de efectivo.",
    icon: "💵",
    permission: "cash.open",
    accent: "green",
  },
  {
    view: "configuracion",
    label: "Configuración",
    description: "Datos del negocio, ticket y opciones generales.",
    icon: "⚙️",
    permission: "settings.update",
    accent: "slate",
  },
];
