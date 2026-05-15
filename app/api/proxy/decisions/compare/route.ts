import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

/**
 * Proxy for `GET /api/compare-decisions?a=...&b=...`. The backend route
 * is `/api/compare-decisions` (not `/api/decisions/compare`) because
 * FastAPI matches `/api/decisions/{decision_id}` first and would treat
 * `compare` as a decision id, returning 404 for every request.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const a = url.searchParams.get("a");
  const b = url.searchParams.get("b");
  if (!a || !b) {
    return NextResponse.json({ error: "a and b query params required" }, { status: 400 });
  }
  const qs = new URLSearchParams({ a, b }).toString();
  const res = await apiFetch(`/api/compare-decisions?${qs}`);
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
