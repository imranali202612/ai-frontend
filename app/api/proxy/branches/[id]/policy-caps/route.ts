import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `GET/POST /api/branches/{id}/policy-caps`.
 *
 * GET returns the effective + default SMS/email per-week caps for the
 * branch. POST (admin-only on the backend) updates the per-branch
 * override or clears it (send `null` for a field to revert to default).
 */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/branches/${encodeURIComponent(id)}/policy-caps`);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}

export async function POST(req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const upstream = await apiFetch(`/api/branches/${encodeURIComponent(id)}/policy-caps`, {
    method: "POST",
    json: body,
  });
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { ok: upstream.ok }, { status: upstream.status });
}
