import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Authenticated proxy for the Excel export of a single decision.
 *
 * Why this exists:
 * - The studio runs on localhost:3000; the FastAPI backend runs on
 *   localhost:8100. The `mia_session` cookie is scoped to localhost:3000
 *   and is NOT sent on a cross-origin <a href> link.
 * - The previous implementation rendered the Excel link as a direct
 *   `<a href={BACKEND_URL}/api/decisions/.../export.xlsx>` which arrived
 *   at FastAPI with no Authorization header. The HybridAuthMiddleware
 *   correctly responded with HTTP 401 and body "Authentication required",
 *   which the browser obediently saved to disk as `export.xlsx`. That's
 *   the "incomplete Excel" the user observed.
 * - Routing through this Next.js proxy keeps the request same-origin so
 *   the session cookie is read, the Cognito Bearer token is attached by
 *   `apiFetch`, and the binary stream is forwarded to the browser.
 */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) {
    return NextResponse.json({ error: "decision id required" }, { status: 400 });
  }

  const upstream = await apiFetch(`/api/decisions/${encodeURIComponent(id)}/export.xlsx`);

  if (!upstream.ok) {
    const text = await upstream.text().catch(() => "");
    return NextResponse.json(
      {
        error: "Excel export failed",
        upstream_status: upstream.status,
        upstream_body: text.slice(0, 500),
      },
      { status: upstream.status === 404 ? 404 : 502 },
    );
  }

  // Pass the raw bytes through. Use `Response` rather than `NextResponse.json`
  // so the body is treated as a binary stream.
  const blob = await upstream.arrayBuffer();
  const filename = `mia-decision-${id}.xlsx`;
  return new Response(blob, {
    status: 200,
    headers: {
      "Content-Type":
        upstream.headers.get("content-type") ||
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
