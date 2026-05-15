import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { branch_id?: number } | null;
  if (!body || !body.branch_id) {
    return NextResponse.json({ error: "branch_id required" }, { status: 400 });
  }
  const res = await apiFetch("/api/dry-run", {
    method: "POST",
    json: { branch_id: body.branch_id },
  });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}
