import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `GET /api/branches/{id}/why-no-campaigns`.
 *
 * Enumerates the 8 gates that could be preventing MIA from running campaigns:
 * pilot allowlist, pilot mode flag, send toggle, trigger schedule, baseline
 * data, RFM segments, co-occurrence matrix, recent decision activity.
 * Each check returns `ok` / `warning` / `blocker` with a plain-English
 * message and structured details.
 */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/branches/${encodeURIComponent(id)}/why-no-campaigns`);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
