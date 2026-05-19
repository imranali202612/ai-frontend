import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `GET /api/branches/{id}/triggers-status`.
 *
 * Returns per-trigger explainability so the operator dashboard can
 * answer "what is MIA actually watching for me right now?" with
 * concrete business language + current context (branch local time,
 * live weather, baseline for this hour, last scan timestamp).
 */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/branches/${encodeURIComponent(id)}/triggers-status`);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
