import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `POST /api/decisions/{id}/approve`.
 *
 * Routed through Next.js so client components can call this with a
 * same-origin fetch (no CORS, no manual Authorization header). The
 * `apiFetch` helper attaches the operator's Cognito ID token from the
 * session cookie before the request leaves the Node runtime.
 */
export async function POST(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "decision id required" }, { status: 400 });
  const upstream = await apiFetch(
    `/api/decisions/${encodeURIComponent(id)}/approve`,
    { method: "POST", json: {} },
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
