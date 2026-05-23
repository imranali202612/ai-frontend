import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Proxy for `/api/branches/{id}/attribution-summary`. Returns
 * MIA-attributed revenue rolled up by branch for the Performance page.
 * Querystring `?days=N` is forwarded as-is.
 */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const url = new URL(req.url);
  const qs = url.searchParams.toString();
  const path =
    `/api/branches/${encodeURIComponent(id)}/attribution-summary` +
    (qs ? `?${qs}` : "");
  const res = await apiFetch(path);
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
