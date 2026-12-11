import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ApiError, apiRequest } from "../lib/api-client.js";
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
} from "../lib/token-storage.js";

const AuthContext = createContext(null);
const SESSION_ENDED = new Set(["No autorizado.", "La sesión expiró."]);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readStoredSession());

  const logout = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    if (
      !result ||
      typeof result.token !== "string" ||
      (result.purpose !== "access" && result.purpose !== "password_change") ||
      typeof result.expiresIn !== "number"
    ) {
      throw new ApiError("No se pudo iniciar sesión.", 500);
    }
    const next = writeStoredSession({
      token: result.token,
      purpose: result.purpose,
      expiresIn: result.expiresIn,
      email,
    });
    setSession(next);
    return next;
  }, []);

  const changePassword = useCallback(
    async (currentPassword, nextPassword) => {
      if (!session) {
        throw new ApiError("No autorizado.", 401);
      }
      await apiRequest("/auth/change-password", {
        method: "POST",
        token: session.token,
        body: { currentPassword, nextPassword },
      });
      clearStoredSession();
      setSession(null);
    },
    [session],
  );

  const request = useCallback(
    async (path, options = {}) => {
      if (!session || session.purpose !== "access") {
        throw new ApiError("No autorizado.", 401);
      }
      try {
        return await apiRequest(path, { ...options, token: session.token });
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.status === 401 &&
          SESSION_ENDED.has(error.message)
        ) {
          logout();
        }
        throw error;
      }
    },
    [logout, session],
  );

  const value = useMemo(
    () => ({ session, login, logout, changePassword, request }),
    [session, login, logout, changePassword, request],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth debe usarse dentro de AuthProvider.");
  }
  return value;
}
