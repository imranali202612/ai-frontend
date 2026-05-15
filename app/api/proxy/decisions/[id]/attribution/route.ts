import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params;
  const res = await apiFetch(`/api/decisions/${encodeURIComponent(id)}/attribution`);
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
