export type UserRole = "admin" | "cashier" | string;

export interface AuthUser {
  id: number | string;
  username: string;
  fullName: string;
  role: UserRole;
  permissions: string[];
  mustChangePassword: boolean;
}

export interface AuthSession {
  sessionId: string;
  user: AuthUser;
  expiresAt?: string | null;
}