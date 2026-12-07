export type View =
  | "dashboard"
  | "ventas"
  | "productos"
  | "inventario"
  | "caja"
  | "configuracion";

export type Experience = "pos" | "admin";
export type NavAccent = "green" | "blue" | "orange" | "purple" | "red" | "slate";

export interface NavItem {
  view: View;
  label: string;
  description: string;
  icon: string;
  permission: string;
  accent: NavAccent;
}
