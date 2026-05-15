import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Proxy for `/api/branches/{id}/audience-cap`. The campaign builder calls
 * this on mount to know the effective max-customers ceiling so it can show
 * the operator: "you set 800 → 800 will ship (ceiling 2,000)".
 */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const res = await apiFetch(`/api/branches/${encodeURIComponent(id)}/audience-cap`);
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
