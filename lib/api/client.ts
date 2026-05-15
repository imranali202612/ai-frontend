import "server-only";

import { unstable_rethrow } from "next/navigation";

import { readSession } from "@/lib/auth/session";

const BACKEND_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8101";

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

/**
 * Distinct subclass for 401 responses. The actual `redirect("/login")` is
 * performed by `safeFetch` (and only once per request, even when several
 * parallel calls all hit a 401), which keeps the dev console clean instead
 * of producing one `unhandledRejection: NEXT_REDIRECT` line per sibling
 * promise in `Promise.all([...])`.
 */
export class UnauthorizedError extends ApiError {
  constructor(body?: unknown) {
    super(401, "401 Unauthorized", body);
    this.name = "UnauthorizedError";
  }
}

export type FetchOptions = Omit<RequestInit, "body" | "headers"> & {
  query?: Record<string, string | number | boolean | undefined | null>;
  json?: unknown;
  headers?: Record<string, string>;
};

function buildUrl(path: string, query?: FetchOptions["query"]): string {
  const url = new URL(path.startsWith("http") ? path : `${BACKEND_URL}${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export async function apiFetch(path: string, opts: FetchOptions = {}): Promise<Response> {
  const session = await readSession();

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...opts.headers,
  };
  if (session?.tokens?.idToken) {
    headers.Authorization = `Bearer ${session.tokens.idToken}`;
  }

  const init: RequestInit = {
    ...opts,
    method: opts.method || (opts.json !== undefined ? "POST" : "GET"),
    headers,
    cache: opts.cache || "no-store",
  };

  if (opts.json !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.json);
  }

  return fetch(buildUrl(path, opts.query), init);
}

export async function apiJson<T = unknown>(path: string, opts: FetchOptions = {}): Promise<T> {
  const res = await apiFetch(path, opts);
  if (!res.ok) {
    let body: unknown = undefined;
    try {
      body = await res.json();
    } catch {
      body = await res.text().catch(() => undefined);
    }
    if (res.status === 401) {
      // Throw a typed marker. `safeFetch` (or the page) will turn the FIRST
      // such error per request into a `redirect("/login")`. Doing the
      // redirect here would be caught by every sibling `safeFetch` in a
      // `Promise.all` and produce one `unhandledRejection: NEXT_REDIRECT`
      // log per call.
      throw new UnauthorizedError(body);
    }
    throw new ApiError(res.status, `${res.status} ${res.statusText}`, body);
  }
  return (await res.json()) as T;
}

/**
 * Run a server-side fetch and fall back to a default value on non-framework
 * errors. On the first `UnauthorizedError` per call, we drop the stale
 * session cookie and redirect to /login. The cookie deletion is critical:
 * `requireSession()` only verifies the JWT signature/expiry locally, so a
 * cookie that's structurally valid but rejected by the backend would otherwise
 * keep bouncing the user through /studio → 401 → /login → /studio in an
 * infinite loop.
 *
 * Real Next.js framework signals (redirect, notFound, server-action errors)
 * always re-throw via `unstable_rethrow` so navigation isn't suppressed.
 *
 * Note: when several `safeFetch` calls run in parallel via `Promise.all`
 * and all hit a 401, each one independently throws `NEXT_REDIRECT`. Next.js
 * issues exactly one redirect response (the first); the siblings produce
 * harmless `unhandledRejection: NEXT_REDIRECT` lines in dev. They don't
 * affect users — and once auth works correctly (per-process Cognito env),
 * they don't appear at all.
 */
export async function safeFetch<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      try {
        const { cookies } = await import("next/headers");
        const store = await cookies();
        const { SESSION_COOKIE } = await import("@/lib/auth/session");
        store.delete(SESSION_COOKIE);
      } catch {
        // cookies() throws outside a request scope; fine to ignore here.
      }
      const { redirect } = await import("next/navigation");
      redirect("/login");
    }
    unstable_rethrow(err);
    return fallback;
  }
}

export function backendUrl(): string {
  return BACKEND_URL;
}
