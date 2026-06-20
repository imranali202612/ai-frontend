import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

/** Auth proxy for GET /api/studio/approved-decisions. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const branchId = url.searchParams.get("branch_id");
  const upstream = await apiFetch(
    `/api/studio/approved-decisions${branchId ? `?branch_id=${encodeURIComponent(branchId)}` : ""}`,
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
