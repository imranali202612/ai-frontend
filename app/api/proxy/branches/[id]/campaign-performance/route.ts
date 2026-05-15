import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `GET /api/branches/{id}/campaign-performance?days=30`.
 *
 * Returns a list of recent campaigns for the branch with per-campaign
 * metadata + best-effort coupon-based attribution (orders + revenue
 * within each campaign's validity window).
 */
export async function GET(req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const u = new URL(req.url);
  const days = u.searchParams.get("days") || "30";
  const upstream = await apiFetch(
    `/api/branches/${encodeURIComponent(id)}/campaign-performance?days=${encodeURIComponent(days)}`,
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
