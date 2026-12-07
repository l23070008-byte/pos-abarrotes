export function canAccess(permission: string, currentRole: string, permissions: string[]): boolean {
  return currentRole === "admin" || permissions.includes(permission);
}
