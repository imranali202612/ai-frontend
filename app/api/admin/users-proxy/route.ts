import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

export async function GET() {
  const res = await apiFetch("/api/admin/users");
  if (!res.ok) return NextResponse.json({ error: "list_failed" }, { status: res.status });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data?.users || []);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const res = await apiFetch("/api/admin/users/invite", { method: "POST", json: body });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}

/** Update an operator (e.g. phone_number, role, enabled). ?username=... */
export async function PATCH(request: Request) {
  const username = new URL(request.url).searchParams.get("username");
  if (!username) return NextResponse.json({ error: "username required" }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const res = await apiFetch(`/api/admin/users/${encodeURIComponent(username)}`, {
    method: "PATCH",
    json: body,
  });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}

/** Remove an operator. ?username=... */
export async function DELETE(request: Request) {
  const username = new URL(request.url).searchParams.get("username");
  if (!username) return NextResponse.json({ error: "username required" }, { status: 400 });
  const res = await apiFetch(`/api/admin/users/${encodeURIComponent(username)}`, {
    method: "DELETE",
  });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}
