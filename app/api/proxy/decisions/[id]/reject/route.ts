import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `POST /api/decisions/{id}/reject`. See approve route
 * for the rationale; the body is forwarded verbatim so the operator's
 * optional rejection reason flows through unchanged.
 */
export async function POST(req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "decision id required" }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  const upstream = await apiFetch(
    `/api/decisions/${encodeURIComponent(id)}/reject`,
    { method: "POST", json: body },
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
