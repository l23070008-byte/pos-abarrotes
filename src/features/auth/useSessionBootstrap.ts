import { useCallback, useEffect, useState } from "react";
import type { AuthSession } from "../../types/auth";
import { authApi } from "./authApi";

const SESSION_STORAGE_KEY = "inventra_session_id";

export function useSessionBootstrap() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      try {
        const sessionId = sessionStorage.getItem(SESSION_STORAGE_KEY);

        if (!sessionId) {
          if (!cancelled) {
            setAuthSession(null);
            setLoading(false);
          }
          return;
        }

        const session = await authApi.me(sessionId);

        if (!session || !session.user || !session.sessionId) {
          throw new Error("La sesión restaurada es inválida.");
        }

        if (!cancelled) {
          setAuthSession(session);
        }
      } catch (error) {
        console.error("Error al restaurar sesión:", error);
        sessionStorage.removeItem(SESSION_STORAGE_KEY);

        if (!cancelled) {
          setAuthSession(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    boot();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSuccess = useCallback((session: AuthSession) => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, session.sessionId);
    setAuthSession(session);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      if (authSession?.sessionId) {
        await authApi.logout(authSession.sessionId);
      }
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    } finally {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      setAuthSession(null);
    }
  }, [authSession?.sessionId]);

  return {
    authSession,
    loading,
    handleLoginSuccess,
    handleLogout,
  };
}