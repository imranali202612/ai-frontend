import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `GET /api/decisions/{id}/funnel`.
 *
 * Returns the full per-decision conversion funnel: audience → policy gate →
 * sends → delivery → opens → clicks → coupon redemptions → orders → revenue.
 * Built for empty-state safety — the shape is identical when no live send
 * has happened so the UI does not need null-checks everywhere.
 */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "decision id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/decisions/${encodeURIComponent(id)}/funnel`);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
