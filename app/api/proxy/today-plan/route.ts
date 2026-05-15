import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

/**
 * Authenticated proxy for the operator's daily plan.
 *
 * The studio runs on localhost:3000 and the FastAPI backend on
 * localhost:8100. Routing through this proxy keeps the request
 * same-origin (so the `mia_session` cookie is read) and lets the
 * server-side `apiFetch` attach the operator's Cognito ID token. The
 * backend uses that token to scope the response to the operator's
 * own branch — no query parameters needed.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const branchId = url.searchParams.get("branch_id");
  const upstream = await apiFetch(
    `/api/studio/today-plan${branchId ? `?branch_id=${encodeURIComponent(branchId)}` : ""}`,
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
