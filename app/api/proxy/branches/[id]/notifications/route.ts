import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * Auth proxy for the branch notification feed (attributed-order events
 * written by the attribution engine). GET lists newest-first + unread count;
 * POST marks the branch's notifications as read (called after the Studio
 * has shown them). Branch authorization is enforced by the backend
 * (_branch_can_manage), so this proxy only attaches the bearer token.
 */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const qs = new URL(req.url).searchParams.toString();
  const path =
    `/api/branches/${encodeURIComponent(id)}/notifications` + (qs ? `?${qs}` : "");
  const upstream = await apiFetch(path);
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}

export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "branch id required" }, { status: 400 });
  const upstream = await apiFetch(
    `/api/branches/${encodeURIComponent(id)}/notifications/mark-read`,
    { method: "POST" },
  );
  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data ?? { error: "empty body" }, { status: upstream.status });
}
