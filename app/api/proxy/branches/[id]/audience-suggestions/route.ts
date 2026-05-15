import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const res = await apiFetch(`/api/branches/${encodeURIComponent(id)}/audience-suggestions`);
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
