import { invoke } from "@tauri-apps/api/core";
import type { AuthSession } from "../../types/auth";
import {
  browserDemoAuth,
  isBrowserDemoMode,
} from "../../utils/browserDemoBackend";

interface RawAuthUser {
  id?: number | string;
  username?: string;
  full_name?: string;
  fullName?: string;
  role?: string;
  permissions?: string[];
  must_change_password?: boolean;
  mustChangePassword?: boolean;
}

interface RawAuthSession {
  session_id?: string;
  sessionId?: string;
  user?: RawAuthUser;
  expires_at?: string | null;
  expiresAt?: string | null;
}

function normalizeError(error: unknown): Error {
  if (error instanceof Error) return error;

  if (typeof error === "string") {
    return new Error(error);
  }

  if (error && typeof error === "object" && "message" in error) {
    return new Error(String((error as { message: unknown }).message));
  }

  return new Error("Ocurrió un error inesperado de autenticación.");
}

function normalizeSession(rawSession: RawAuthSession): AuthSession {
  if (!rawSession || !rawSession.user) {
    throw new Error("La sesión recibida del backend es inválida.");
  }

  const rawUser = rawSession.user;

  return {
    sessionId: rawSession.sessionId ?? rawSession.session_id ?? "",
    expiresAt: rawSession.expiresAt ?? rawSession.expires_at ?? null,
    user: {
      id: rawUser.id ?? "",
      username: rawUser.username ?? "",
      fullName:
        rawUser.fullName ??
        rawUser.full_name ??
        rawUser.username ??
        "Usuario",
      role: rawUser.role ?? "cashier",
      permissions: Array.isArray(rawUser.permissions)
        ? rawUser.permissions
        : [],
      mustChangePassword:
        rawUser.mustChangePassword ?? rawUser.must_change_password ?? false,
    },
  };
}

export const authApi = {
  async login(username: string, password: string): Promise<AuthSession> {
    if (isBrowserDemoMode()) {
      return browserDemoAuth.login(username, password);
    }

    try {
      const response = await invoke<RawAuthSession>("auth_login", {
        username,
        password,
      });

      return normalizeSession(response);
    } catch (error) {
      throw normalizeError(error);
    }
  },

  async logout(sessionId: string): Promise<void> {
    if (isBrowserDemoMode()) {
      return browserDemoAuth.logout(sessionId);
    }

    try {
      await invoke("auth_logout", { sessionId });
    } catch (error) {
      throw normalizeError(error);
    }
  },

  async me(sessionId: string): Promise<AuthSession> {
    if (isBrowserDemoMode()) {
      return browserDemoAuth.me(sessionId);
    }

    try {
      const response = await invoke<RawAuthSession>("auth_me", { sessionId });
      return normalizeSession(response);
    } catch (error) {
      throw normalizeError(error);
    }
  },

  async changePassword(
    sessionId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    if (isBrowserDemoMode()) {
      return browserDemoAuth.changePassword(
        sessionId,
        currentPassword,
        newPassword,
      );
    }

    try {
      await invoke("auth_change_password", {
        sessionId,
        currentPassword,
        newPassword,
      });
    } catch (error) {
      throw normalizeError(error);
    }
  },
};