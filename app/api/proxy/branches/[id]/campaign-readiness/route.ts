import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Proxy for `/api/branches/{id}/campaign-readiness`. Powers the Studio
 * Branch Profile card + the Campaign Builder pre-flight banner: tells
 * the operator whether the branch has a real ordering URL configured
 * and whether any active online coupons exist in the POS catalog.
 */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const res = await apiFetch(
    `/api/branches/${encodeURIComponent(id)}/campaign-readiness`,
  );
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
