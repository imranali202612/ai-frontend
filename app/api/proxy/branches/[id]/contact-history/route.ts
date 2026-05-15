import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Proxy for `/api/branches/{id}/contact-history`. Powers the "Last
 * contacted" column on the customer-audit table so the operator can spot
 * customers MIA already messaged in the last 30 days before flipping the
 * send toggle ON.
 */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const url = new URL(req.url);
  const exclude = url.searchParams.get("exclude_decision_id");
  const lookback = url.searchParams.get("lookback_days") || "30";
  const qs = new URLSearchParams({ lookback_days: lookback });
  if (exclude) qs.set("exclude_decision_id", exclude);
  const res = await apiFetch(
    `/api/branches/${encodeURIComponent(id)}/contact-history?${qs.toString()}`,
  );
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
