import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for `POST /api/decisions/{id}/restore` — the 24h "undo my
 * reject" action. Forwards the operator's session token so the backend
 * can verify they own this decision.
 */
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const upstream = await apiFetch(
    `/api/decisions/${encodeURIComponent(id)}/restore`,
    { method: "POST", json: {} },
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { ok: upstream.ok }, { status: upstream.status });
}
