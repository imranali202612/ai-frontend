import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for POST /api/branches/{id}/attribution/refresh — a real-time
 * recompute of MIA-attributed revenue for this branch (runs the attribution
 * join now instead of waiting for the 30-min scan). `?days=N` is forwarded.
 */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const qs = new URL(req.url).searchParams.toString();
  const path =
    `/api/branches/${encodeURIComponent(id)}/attribution/refresh` + (qs ? `?${qs}` : "");
  const upstream = await apiFetch(path, { method: "POST" });
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
