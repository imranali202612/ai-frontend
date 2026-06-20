import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** Auth proxy for GET /api/branches/{id}/mia-control (MIA monitoring status). */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/branches/${encodeURIComponent(id)}/mia-control`);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}

/** Auth proxy for POST /api/branches/{id}/mia-control (start/stop MIA). */
export async function POST(req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  const upstream = await apiFetch(`/api/branches/${encodeURIComponent(id)}/mia-control`, {
    method: "POST",
    json: body,
  });
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
