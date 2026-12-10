import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, getAuthToken, setAuthToken, setUnauthorizedHandler } from "./api";
import type { AuthUser } from "./types";

interface AuthContextValue {
  user: AuthUser | null;
  initialized: boolean;
  loading: boolean;
  error: string | null;
  retryInit: () => void;
  login: (username: string, password: string) => Promise<void>;
  setup: (username: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initialized, setInitialized] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const logout = useCallback(() => {
    if (getAuthToken()) {
      api.authLogout().catch(() => {});
    }
    setAuthToken(null);
    setUser(null);
  }, []);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getAuthToken();
      if (token) {
        try {
          const me = await api.authMe();
          setUser(me);
          setInitialized(true);
          return;
        } catch {
          setAuthToken(null);
          setUser(null);
        }
      }
      const status = await api.authStatus();
      setInitialized(status.initialized);
    } catch (e) {
      setError((e as Error).message || "Impossibile contattare il server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    bootstrap();
    return () => setUnauthorizedHandler(null);
  }, [bootstrap, logout]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.authLogin({ username, password });
    setAuthToken(res.token);
    setUser(res.user);
    setInitialized(true);
  }, []);

  const setup = useCallback(
    async (username: string, password: string, displayName: string) => {
      const res = await api.authSetup({ username, password, displayName });
      setAuthToken(res.token);
      setUser(res.user);
      setInitialized(true);
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        initialized,
        loading,
        error,
        retryInit: bootstrap,
        login,
        setup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
