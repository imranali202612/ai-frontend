import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Proxy for `POST /api/branches/{id}/do-not-contact`. The studio
 * audience page calls this when the operator toggles a customer's DNC
 * flag. Body shape: `{ customer_id: string, do_not_contact: boolean }`.
 */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const res = await apiFetch(`/api/branches/${encodeURIComponent(id)}/do-not-contact`, {
    method: "POST",
    json: body,
  });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}
