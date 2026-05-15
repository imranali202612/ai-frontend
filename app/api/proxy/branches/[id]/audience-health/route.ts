import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `GET /api/branches/{id}/audience-health`.
 *
 * Returns the audience pool breakdown: fresh (no recent contact), in
 * cooldown (recently contacted, can't target again), opted out, inactive
 * (no orders in 90d). Used by the Studio to show operators how many of
 * their customers are eligible for the next campaign and avoid fatigue.
 */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/branches/${encodeURIComponent(id)}/audience-health`);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
