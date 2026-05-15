import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Proxy `/api/decisions/{id}` so the GeneratingBanner can poll for a
 * freshly-launched campaign without exposing the Cognito Bearer token to
 * the browser bundle. Returns the FastAPI status verbatim — banner uses
 * 404 → still generating, 200 → ready.
 */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const url = new URL(req.url);
  const branchId = url.searchParams.get("branch_id");
  const path = branchId
    ? `/api/decisions/${encodeURIComponent(id)}?branch_id=${encodeURIComponent(branchId)}`
    : `/api/decisions/${encodeURIComponent(id)}`;
  const res = await apiFetch(path);
  if (!res.ok) {
    return NextResponse.json({ error: res.statusText }, { status: res.status });
  }
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data);
}
