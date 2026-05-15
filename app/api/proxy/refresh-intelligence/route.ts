import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

export async function POST() {
  const res = await apiFetch("/api/refresh-intelligence", { method: "POST" });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}

export async function GET() {
  const res = await apiFetch("/api/refresh-status");
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? {}, { status: res.status });
}
