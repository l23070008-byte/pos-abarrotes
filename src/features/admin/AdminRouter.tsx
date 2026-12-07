import type { NavItem, View } from "../../types/navigation";
import { DashboardView } from "./DashboardView";
import { ConfiguracionView } from "./ConfiguracionView";
import { ProductosView } from "../products/ProductosView";
import { InventarioView } from "../inventory/InventarioView";
import { CajaView } from "../cash/CajaView";
import { PuntoVentaView } from "../pos/PuntoVentaView";

interface AdminRouterProps {
  view: View;
  currentUser: string;
  availableNavItems: NavItem[];
  onNavigate: (view: View) => void;
  onOpenPos?: () => void;
}

export function AdminRouter({ view, currentUser, availableNavItems, onNavigate, onOpenPos }: AdminRouterProps) {
  switch (view) {
    case "dashboard":
      return <DashboardView currentUser={currentUser} availableNavItems={availableNavItems} onNavigate={onNavigate} onOpenPos={onOpenPos} />;
    case "ventas":
      return <PuntoVentaView />;
    case "productos":
      return <ProductosView onNavigate={onNavigate} />;
    case "inventario":
      return <InventarioView onNavigate={onNavigate} />;
    case "caja":
      return <CajaView onNavigate={onNavigate} />;
    case "configuracion":
      return <ConfiguracionView onNavigate={onNavigate} />;
    default:
      return <DashboardView currentUser={currentUser} availableNavItems={availableNavItems} onNavigate={onNavigate} onOpenPos={onOpenPos} />;
  }
}
