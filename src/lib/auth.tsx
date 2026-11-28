"use client";

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { api, decodeJwt, tokenStore } from "./api";
import type { AdminMe, TokenPair } from "./types";

export const ADMIN_ROLE = "admin";

interface AuthContextValue {
  /**
   * "loading" until the browser has read the stored session (always so during prerender);
   * "forbidden" when the stored token isn't an admin's (only admins may use this site).
   */
  status: "loading" | "anonymous" | "authenticated" | "forbidden";
  userId: number | null;
  /** GET /admin/me; null until loaded. */
  me: AdminMe | null;
  /** `code`: the 6-digit authenticator code, once two-factor sign-in is switched on. */
  login(email: string, password: string, code?: string): Promise<void>;
  logout(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function claimsOf(token: string | null) {
  const claims = token ? decodeJwt(token) : null;
  return claims?.sub ? { userId: Number(claims.sub), role: claims.role ?? null } : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // undefined = not read yet (server prerender and hydration).
  const [access, setAccess] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    // Adopted in a transition (as in the patient app) so hydration finishes first.
    const adopt = () => startTransition(() => setAccess(tokenStore.getAccess()));
    adopt();
    return tokenStore.subscribe(adopt); // token refresh, expiry, other tabs
  }, []);

  const claims = useMemo(() => (access ? claimsOf(access) : null), [access]);
  const status: AuthContextValue["status"] =
    access === undefined ? "loading" : !claims ? "anonymous" : claims.role === ADMIN_ROLE ? "authenticated" : "forbidden";
  const userId = status === "authenticated" && claims ? claims.userId : null;

  // Kept with the user it belongs to, so another admin's email never shows after a re-login.
  const [me, setMe] = useState<{ userId: number; data: AdminMe } | null>(null);
  useEffect(() => {
    if (userId === null) return;
    let cancelled = false;
    api<AdminMe>("/admin/me")
      .then((data) => !cancelled && setMe({ userId, data }))
      .catch(() => {}); // the top bar just shows no email; pages surface their own errors
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const login = useCallback(async (email: string, password: string, code?: string) => {
    const body = code ? { email, password, code } : { email, password };
    const pair = await api<TokenPair>("/admin/auth/login", { method: "POST", body, auth: false });
    if (claimsOf(pair.access_token)?.role !== ADMIN_ROLE) {
      throw new Error("This account can't use the admin site.");
    }
    tokenStore.set(pair.access_token, pair.refresh_token);
    setAccess(pair.access_token);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = tokenStore.getRefresh();
    tokenStore.clear();
    setAccess(null);
    if (refreshToken) {
      // Revoke it server-side too; the local session is already gone either way.
      await api("/auth/logout", { method: "POST", body: { refresh_token: refreshToken }, auth: false }).catch(() => {});
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, userId, me: userId !== null && me?.userId === userId ? me.data : null, login, logout }),
    [status, userId, me, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
