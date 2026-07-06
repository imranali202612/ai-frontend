import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { sessionUserFromIdToken, type UserRole } from "@/lib/auth/roles";

const SESSION_COOKIE = "mia_session";

const PUBLIC_PATHS = new Set<string>([
  "/",
  "/contact",
  "/login",
  "/forgot-password",
  "/forgot-password/confirm",
  "/verify",
]);

// Paths owned by the FastAPI backend. When a customer clicks the short
// campaign link (/r/{code}), the unsubscribe link, or the click tracker in an
// email/SMS, the host is the branded `dev-mia.innowi.com` so the request lands
// at Next.js. We rewrite it transparently to the backend so consumers only ever
// see the branded hostname (never `apidev-…` or a port). `/r/{code}` is the
// short-code redirect: the backend records the click + 302s to the ordering page.
const BACKEND_PUBLIC_PREFIXES = [
  "/r/",
  "/api/unsubscribe",
  "/api/track",
  "/api/webhooks/",
  "/health",
];

const INTERNAL_BACKEND_URL =
  process.env.INTERNAL_BACKEND_URL ||
  process.env.BACKEND_URL ||
  "http://127.0.0.1:8000";

function isBackendPublic(pathname: string): boolean {
  return BACKEND_PUBLIC_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p),
  );
}

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  // Social-preview image routes (crawlers fetch these with no session).
  if (pathname.startsWith("/opengraph-image")) return true;
  if (pathname.startsWith("/twitter-image")) return true;
  // Dev-only design preview harness (the page itself 404s in production).
  if (pathname.startsWith("/preview")) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  // Public contact form route handler (forwards to the backend server-side).
  if (pathname.startsWith("/api/contact")) return true;
  if (pathname.startsWith("/_next/")) return true;
  if (pathname.startsWith("/favicon")) return true;
  return false;
}

function rolePathOk(role: UserRole, pathname: string): boolean {
  if (pathname.startsWith("/admin")) return role === "admin";
  if (pathname.startsWith("/studio")) return role === "business";
  return true;
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // FastAPI public endpoints (consumer unsubscribe link, click tracker,
  // delivery webhooks, health probe). Pass through to the backend without
  // any session check — the consumer has no cookie, and these handlers
  // verify their own HMAC tokens / provider signatures.
  if (isBackendPublic(pathname)) {
    const target = new URL(pathname + search, INTERNAL_BACKEND_URL);
    return NextResponse.rewrite(target);
  }

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  const cookie = request.cookies.get(SESSION_COOKIE)?.value;
  if (!cookie) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/login") loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  let user: ReturnType<typeof sessionUserFromIdToken> = null;
  try {
    const parsed = JSON.parse(cookie) as { idToken?: string };
    if (parsed?.idToken) user = sessionUserFromIdToken(parsed.idToken);
  } catch {
    user = null;
  }

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  if (!rolePathOk(user.role, pathname)) {
    return NextResponse.redirect(
      new URL(user.role === "admin" ? "/admin" : "/studio", request.url),
    );
  }

  return NextResponse.next();
}

// Pin to the Node.js runtime (vs Edge) because we need:
//  - process.env at runtime (INTERNAL_BACKEND_URL, NEXT_PUBLIC_*)
//  - NextResponse.rewrite() to a 127.0.0.1 URL inside the same container
//    (Edge runtime in App Runner cannot reach loopback)
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
  runtime: "nodejs",
};
