import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { branch_id?: number; config?: Record<string, unknown> } | null;
  if (!body || !body.branch_id || !body.config) {
    return NextResponse.json({ error: "branch_id and config required" }, { status: 400 });
  }
  const res = await apiFetch(`/api/owner-config/${body.branch_id}`, {
    method: "POST",
    json: body.config,
  });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const branchId = url.searchParams.get("branch_id");
  if (!branchId) return NextResponse.json({ error: "branch_id required" }, { status: 400 });
  const res = await apiFetch(`/api/owner-config/${branchId}`);
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? {}, { status: res.status });
}
