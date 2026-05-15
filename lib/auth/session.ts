import { cookies } from "next/headers";

import { sessionUserFromIdToken, type SessionUser } from "./roles";

export const SESSION_COOKIE = "mia_session";

export interface SessionPayload {
  idToken: string;
  expiresAt: number;
}

export async function readSession(): Promise<{ user: SessionUser; tokens: SessionPayload } | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const payload = JSON.parse(raw) as SessionPayload;
    if (!payload?.idToken) return null;
    const user = sessionUserFromIdToken(payload.idToken);
    if (!user) return null;
    return { user, tokens: payload };
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<{ user: SessionUser; tokens: SessionPayload }> {
  const session = await readSession();
  if (!session) {
    const { redirect } = await import("next/navigation");
    redirect("/login");
  }
  return session as { user: SessionUser; tokens: SessionPayload };
}

export async function requireRole(role: SessionUser["role"]) {
  const session = await requireSession();
  if (session.user.role !== role) {
    const { redirect } = await import("next/navigation");
    redirect(session.user.role === "admin" ? "/admin" : "/studio");
  }
  return session;
}

/**
 * Convert a backend 401 (UnauthorizedError) into a /login redirect.
 *
 * Server pages should wrap the body of the page render in `withAuthRedirect`
 * so that any backend rejection of the user's Cognito token bounces the
 * operator back to /login (after clearing the now-stale session cookie via
 * the layout's next pass) instead of crashing the page render.
 *
 * Use sparingly — most pages can rely on `safeFetch` per-call to degrade
 * gracefully. This helper is for the rare case where the entire page
 * depends on an authenticated backend call.
 */
export async function withAuthRedirect<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const { UnauthorizedError } = await import("@/lib/api/client");
    if (err instanceof UnauthorizedError) {
      const { redirect } = await import("next/navigation");
      redirect("/login");
    }
    throw err;
  }
}
