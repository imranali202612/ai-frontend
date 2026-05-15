import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for the per-branch send toggle.
 *
 * - GET  → current toggle state + last-changed-by audit metadata.
 * - POST → flip the toggle (admin-only). Body: { send_enabled, reason }.
 *
 * Default toggle state for any branch is OFF. The toggle is the FINAL gate
 * between rendered messages and customer contact (in addition to per-decision
 * password confirmation on dispatch).
 */
export async function GET(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/branches/${encodeURIComponent(id)}/send-config`);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}

export async function POST(req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  let body: unknown = {};
  try {
    body = await req.json();
  } catch {}
  const upstream = await apiFetch(
    `/api/branches/${encodeURIComponent(id)}/send-config`,
    { method: "POST", json: body },
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
