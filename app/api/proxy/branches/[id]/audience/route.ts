import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Proxy for `/api/branches/{id}/audience` — powers the operator's
 * `/studio/audience` CRM-style customer list.
 */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const url = new URL(req.url);
  const qs = new URLSearchParams();
  const lookback = url.searchParams.get("lookback_days");
  if (lookback) qs.set("lookback_days", lookback);
  const dnc = url.searchParams.get("do_not_contact_only");
  if (dnc) qs.set("do_not_contact_only", dnc);
  const path = `/api/branches/${encodeURIComponent(id)}/audience${qs.toString() ? `?${qs.toString()}` : ""}`;
  const res = await apiFetch(path);
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
