import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

/**
 * Proxy for `/api/admin/branches` so the client `RestaurantsClient` (which
 * lives in the browser) can call it without leaking the user's Cognito
 * Bearer token to the page bundle. Same pattern as users-proxy.
 */
export async function GET() {
  const res = await apiFetch("/api/admin/branches");
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    return NextResponse.json({ error: body || "list_failed" }, { status: res.status });
  }
  const data = await res.json().catch(() => ({ branches: [], baseline_ids: [] }));
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const res = await apiFetch("/api/admin/branches", { method: "POST", json: body });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}
