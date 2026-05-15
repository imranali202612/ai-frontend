import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Preview a restaurant_db branch_id without enabling it. Lets the admin
 * confirm "yes, branch 712 is real and has 4,300 customers + recent orders"
 * before clicking "Add to MIA pilot".
 */
export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params;
  const res = await apiFetch(`/api/admin/branches/preview/${encodeURIComponent(id)}`);
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}
