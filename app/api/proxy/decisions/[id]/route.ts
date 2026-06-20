import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** Auth proxy for GET /api/decisions/{id} — used by the generating banner +
 * campaign detail polling. (Restored alongside the DELETE handler.) */
export async function GET(request: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "decision id required" }, { status: 400 });
  const url = new URL(request.url);
  const branchId = url.searchParams.get("branch_id");
  const upstream = await apiFetch(
    `/api/decisions/${encodeURIComponent(id)}${branchId ? `?branch_id=${encodeURIComponent(branchId)}` : ""}`,
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}

/** Auth proxy for DELETE /api/decisions/{id} (hard delete for testing/reset). */
export async function DELETE(_req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "decision id required" }, { status: 400 });
  const upstream = await apiFetch(`/api/decisions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
