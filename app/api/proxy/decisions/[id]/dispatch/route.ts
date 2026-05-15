import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `POST /api/decisions/{id}/dispatch`.
 *
 * Password-gated live dispatch. The Next.js proxy forwards the operator's
 * re-typed password verbatim to the backend, which validates it against the
 * caller's identity (basic-auth users or Cognito users via
 * `AdminInitiateAuth`). On success the backend re-invokes the executor
 * Lambda with `dispatch_now=true` and returns per-recipient receipts.
 */
export async function POST(req: Request, ctx: RouteContext) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "decision id required" }, { status: 400 });
  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    // empty body is fine; backend returns 403 if password is missing
  }
  const upstream = await apiFetch(
    `/api/decisions/${encodeURIComponent(id)}/dispatch`,
    { method: "POST", json: body },
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
