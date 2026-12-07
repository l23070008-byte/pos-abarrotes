export function getRoleLabel(role: string): string {
  if (role === "admin") return "Administrador";
  if (role === "cashier") return "Cajero";
  return role || "Usuario";
}

export function getInitials(fullName: string): string {
  const safeName = (fullName || "").trim();

  if (!safeName) {
    return "IP";
  }

  const parts = safeName.split(/\s+/).slice(0, 2);
  return parts.map((part) => part.charAt(0).toUpperCase()).join("") || "IP";
}

export function getErrorMessage(error: unknown): string {
  if (typeof error === "string") return error;

  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }

  return "Ocurrió un error inesperado";
}