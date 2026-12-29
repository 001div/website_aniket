/**
 * Admin API client.
 * The short-lived access token lives only in memory (never in localStorage),
 * so a script injected into a page cannot read a stored credential. The
 * refresh token is an httpOnly, SameSite=Strict cookie the browser manages.
 */
export type Permissions = Record<string, string>;
export type AdminUser = { id: number; email: string; full_name: string; role: string; must_change_password: boolean; permissions: Permissions };
export type Paged<T> = { count: number; results: T[] };
export type Asset = {
  id: number; kind: "image" | "video" | "document"; url: string; thumb_url: string | null; original_name: string;
  size: number; width: number | null; height: number | null; alt_en: string; alt_hi: string; created_at: string;
};
export type Row = Record<string, unknown> & { id: number };

export class ApiError extends Error {
  constructor(public status: number, public data: Record<string, unknown>) {
    super(typeof data.detail === "string" ? data.detail : `Request failed (${status})`);
  }
  /** Field name → first message, for showing next to inputs. */
  get fields(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(this.data)) out[k] = Array.isArray(v) ? String(v[0]) : String(v);
    return out;
  }
}

const BASE = "/api/v1/";
let accessToken: string | null = null;
let refreshing: Promise<AdminUser | null> | null = null;

async function parse(res: Response) {
  if (res.status === 204) return null;
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return { detail: res.status === 413 ? "This file is too large to upload." : `The server returned an unexpected response (${res.status}).` };
  }
}

/** Exchanges the refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<AdminUser | null> {
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${BASE}auth/refresh`, { method: "POST", headers: { "X-Requested-With": "XMLHttpRequest" }, credentials: "same-origin" });
      if (!res.ok) return (accessToken = null);
      const data = await res.json();
      accessToken = data.access;
      return data.user as AdminUser;
    } catch {
      return null;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

export async function request<T = unknown>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  const headers: Record<string, string> = { "X-Requested-With": "XMLHttpRequest" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const form = body instanceof FormData;
  if (body !== undefined && !form) headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(BASE + path, { method, headers, credentials: "same-origin", body: body === undefined ? undefined : form ? (body as FormData) : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, { detail: "Could not reach the server. Check your connection and try again." });
  }
  if (res.status === 401 && retry && !path.startsWith("auth/")) {
    if (await refreshSession()) return request<T>(method, path, body, false);
    window.dispatchEvent(new Event("admin:signed-out"));
  }
  const data = await parse(res);
  if (!res.ok) throw new ApiError(res.status, data ?? {});
  return data as T;
}

export const api = {
  get: <T,>(path: string) => request<T>("GET", path),
  post: <T,>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T,>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: (path: string) => request<null>("DELETE", path),
  upload(file: File) {
    const form = new FormData();
    form.append("file", file);
    return request<Asset>("POST", "admin/media", form);
  },
};

type SessionResponse = { access: string; user: AdminUser; recovery_codes?: string[] };
type LoginResponse =
  | { next: "mfa" | "mfa_setup"; ticket: string }
  | (SessionResponse & { next: "done" });
export const authApi = {
  async login(email: string, password: string) {
    const data = await request<LoginResponse>("POST", "auth/login", { email, password });
    if (data.next === "done") accessToken = data.access;
    return data;
  },
  mfaSetup: (ticket: string) => request<{ secret: string; otpauth_uri: string }>("POST", "auth/mfa/setup", { ticket }),
  async finish(kind: "activate" | "verify", ticket: string, code: string) {
    const data = await request<SessionResponse>("POST", `auth/mfa/${kind}`, { ticket, code });
    accessToken = data.access;
    return data;
  },
  async changePassword(current_password: string, new_password: string) {
    const data = await request<SessionResponse>("POST", "auth/password", { current_password, new_password });
    accessToken = data.access;
    return data.user;
  },
  async logout() {
    await request("POST", "auth/logout").catch(() => null);
    accessToken = null;
  },
};

export const fileSize = (bytes: number) => (bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
export const when = (iso: string | null | undefined, time = true) =>
  iso ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", ...(time ? { hour: "numeric", minute: "2-digit" } : {}) }).format(new Date(iso)) : "";
