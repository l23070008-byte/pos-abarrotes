// src/data/branding.ts
// Branding centralizado del sistema.
// Aquí definimos qué identidad domina (Inventra POS)
// y qué identidad se usa como personalización secundaria (cliente).

export const BRANDING = {
  appName: "Inventra POS",
  appTagline: "Operación comercial de escritorio",
  appDescription:
    "Punto de venta e inventario para abarrotes. Diseño claro, operación simple y base lista para crecer.",

  // Archivos en /public (rutas relativas para compatibilidad con Tauri, GitHub Pages e InfinityFree)
  appLogoPrimary: "./inventra-logo-principal.png",
  appLogoIcon: "./inventra-icono.png",

  clientName: "La Morenita del Tepeyac",
  clientCaption: "Cliente activo",
  clientDescription:
    "Negocio configurado en este equipo para operación de mostrador, inventario y caja.",
  clientLogo: "./cliente-logo.png",
};