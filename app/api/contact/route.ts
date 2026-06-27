import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Public contact / "Get a demo" / pricing form handler.
 *
 * Why a route handler (not a middleware/next.config rewrite)?
 *   Next.js middleware `NextResponse.rewrite()` to the FastAPI loopback
 *   forwards GET requests fine (that's how /api/track and /api/unsubscribe
 *   work) but does NOT reliably forward a POST body. So a bare rewrite makes
 *   the backend see an empty body and reject it ("Invalid JSON body").
 *   Reading the body here and re-POSTing server-to-server guarantees the
 *   payload reaches FastAPI intact — the same pattern as /api/proxy/* and
 *   /api/auth/*, which is why those prefixes are excluded from the rewrite.
 *
 * This endpoint is unauthenticated (public marketing form). The backend
 * applies validation, a honeypot spam check, and Brevo delivery to the
 * Innowi sales inboxes.
 */

const INTERNAL_BACKEND_URL =
  process.env.INTERNAL_BACKEND_URL ||
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "http://127.0.0.1:8000";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${INTERNAL_BACKEND_URL}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const text = await upstream.text();
    return new NextResponse(text || "{}", {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    // Network/loopback failure (e.g. backend not running in pure-local dev).
    return NextResponse.json(
      { ok: false, detail: "Could not reach the contact service. Please email info@innowi.com." },
      { status: 502 },
    );
  }
}
