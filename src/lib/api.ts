import type { TokenPair } from "./types";

// Same-origin: next.config.ts proxies /api/* to the backend (BACKEND_URL).
export const API_URL = "/api";

// Separate keys from the patient/doctor app (mc_*), so the two sites never share a session.
const ACCESS_KEY = "mca_access";
const REFRESH_KEY = "mca_refresh";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Seconds to wait before trying again (429 "too many attempts" responses). */
    public retryAfter?: number,
  ) {
    super(message);
  }
}

function retryAfterOf(res: Response): number | undefined {
  const seconds = Number(res.headers.get("Retry-After"));
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined;
}

// ---------------------------------------------------------------------------
// Token storage. Tokens live in localStorage so a session survives reloads; the backend is the
// real gatekeeper (every request is checked server-side). The store is observable so the UI
// reacts to login/logout, including from other tabs.
// ---------------------------------------------------------------------------

const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage unavailable (private mode, blocked): the session just won't persist.
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

export const tokenStore = {
  getAccess: () => read(ACCESS_KEY),
  getRefresh: () => read(REFRESH_KEY),
  set(access: string, refresh?: string) {
    write(ACCESS_KEY, access);
    if (refresh !== undefined) write(REFRESH_KEY, refresh);
    emit();
  },
  clear() {
    write(ACCESS_KEY, null);
    write(REFRESH_KEY, null);
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  },
};

export interface JwtClaims {
  sub: string;
  role?: string;
  exp: number;
}

// Reads (does not verify) the claims, only to route the UI; the API verifies the token.
export function decodeJwt(token: string): JwtClaims | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = part + "=".repeat((4 - (part.length % 4)) % 4);
    return JSON.parse(atob(padded)) as JwtClaims;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Errors: FastAPI returns {"detail": "..."} for business errors and
// {"detail": [{loc, msg}, ...]} for validation errors.
// ---------------------------------------------------------------------------

function humanizeField(field: string) {
  const text = field.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function errorMessage(body: unknown, status: number): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item: { loc?: (string | number)[]; msg?: string }) => {
        const field = item.loc?.filter((part) => part !== "body").at(-1);
        const message = String(item.msg ?? "Invalid value").replace(/^Value error, /, "");
        return typeof field === "string" ? `${humanizeField(field)}: ${message}` : message;
      })
      .join(". ");
  }
  if (status >= 500) return "Something went wrong on the server. Please try again.";
  return `Request failed (${status}).`;
}

// ---------------------------------------------------------------------------
// Requests. On a 401 the refresh token is exchanged for a new pair (POST /auth/refresh) and the
// request retried once. Refresh tokens are single-use: the server retires the old one and
// answers with a new one, which must replace it.
// - One refresh at a time per tab: concurrent requests share it.
// - Across tabs (they share localStorage): a Web Lock, where the browser has them, lets one tab
//   refresh while the others wait; a tab that waited uses the pair just stored.
// When the refresh is refused, the tokens are cleared, which sends every tab to /login.
// ---------------------------------------------------------------------------

let refreshInFlight: Promise<boolean> | null = null;

/** Get a fresh access token; true if there is one to retry with. `failedAccess` is the access
 * token the server just refused (null if none was sent). */
function refreshTokens(failedAccess: string | null): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      // (navigator.locks is missing outside secure contexts, e.g. plain-HTTP testing on a LAN.)
      const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
      const exchange = () => exchangeRefreshToken(failedAccess);
      return locks ? await locks.request("mca-refresh", exchange) : await exchange();
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function exchangeRefreshToken(failedAccess: string | null): Promise<boolean> {
  const access = tokenStore.getAccess();
  if (access && access !== failedAccess) return true; // another tab refreshed meanwhile
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return false;
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  } catch {
    return false; // offline or server down: keep the session, the request just fails
  }
  if (res.status === 401) {
    // The session is over (logged out, ended everywhere, expired), unless another tab stored a
    // new pair meanwhile. Clearing sends the admin to log in (in every tab).
    if (tokenStore.getRefresh() === refreshToken) tokenStore.clear();
    return tokenStore.getAccess() !== null && tokenStore.getAccess() !== failedAccess;
  }
  if (!res.ok) return false;
  try {
    const pair = (await res.json()) as TokenPair;
    tokenStore.set(pair.access_token, pair.refresh_token);
    return true;
  } catch {
    return false;
  }
}

/** Sends a request with the access token, refreshing it once on a 401 and retrying. */
async function withSession(send: (access: string | null) => Promise<Response>, auth: boolean): Promise<Response> {
  const access = auth ? tokenStore.getAccess() : null;
  const res = await send(access);
  if (res.status !== 401 || !auth) return res;
  if (!tokenStore.getRefresh() || !(await refreshTokens(access))) {
    // No way to renew it: the session is over.
    if (tokenStore.getAccess() === access) tokenStore.clear();
    return res;
  }
  const retryAccess = tokenStore.getAccess();
  const retried = await send(retryAccess);
  // Refused even with a fresh token: the session is over (unless it changed meanwhile).
  if (retried.status === 401 && tokenStore.getAccess() === retryAccess) tokenStore.clear();
  return retried;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** JSON-encoded. */
  body?: unknown;
  /** Send the access token (default true). Login and logout pass false. */
  auth?: boolean;
  signal?: AbortSignal;
  /** "blob" for a file (it needs the access token, so a plain link can't open it). */
  responseType?: "json" | "blob";
}

export async function api<T>(path: string, { method = "GET", body, auth = true, signal, responseType = "json" }: RequestOptions = {}): Promise<T> {
  const send = async (access: string | null) => {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (access) headers.Authorization = `Bearer ${access}`;
    try {
      return await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
        cache: "no-store",
      });
    } catch (e) {
      if (signal?.aborted) throw e;
      throw new ApiError(0, "Can't reach the hamaradoctor server. Check your connection and that the backend is running.");
    }
  };

  const res = await withSession(send, auth);
  if (responseType === "blob" && res.ok) return (await res.blob()) as T;
  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, errorMessage(data, res.status), retryAfterOf(res));
  return data as T;
}

/** The target changed or went away meanwhile (409/404): what's on screen is out of date. */
export function isStale(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 409 || error.status === 404);
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

/** "?a=1&b=x" from the set (non-empty) values; "" when there are none. */
export function queryString(params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
