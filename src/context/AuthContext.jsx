import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, tokenStore } from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Fired by api.js when a saved session is rejected (401).
  useEffect(() => {
    const onExpired = () => logout();
    window.addEventListener("ht:session-expired", onExpired);
    return () => window.removeEventListener("ht:session-expired", onExpired);
  }, [logout]);

  // Restore a saved session on page load.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!tokenStore.get()) {
        setLoading(false);
        return;
      }
      try {
        const me = await api.me();
        if (!cancelled) setUser(me);
      } catch {
        tokenStore.clear();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    const token = await api.login(email, password);
    tokenStore.set(token.access_token);
    const me = await api.me();
    setUser(me);
  }, []);

  const signUp = useCallback(
    async ({ email, full_name, password }) => {
      await api.register({ email, full_name, password });
      await signIn(email, password);
    },
    [signIn],
  );

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, logout }),
    [user, loading, signIn, signUp, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
