import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `GET /api/decisions/{id}/html-report`.
 *
 * Returns `{ download_url }` — a 1-hour presigned S3 URL to the per-decision
 * HTML simulation report. Open in a new tab to view the actual per-customer
 * rendered SMS + email content that would have been (or was) sent.
 */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "decision id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/decisions/${encodeURIComponent(id)}/html-report`);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
