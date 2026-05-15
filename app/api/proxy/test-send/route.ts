import { NextResponse } from "next/server";

import { apiFetch } from "@/lib/api/client";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { kind: "sms"; message: string }
    | { kind: "email"; subject?: string; html_content?: string; message?: string }
    | null;

  if (!body || !("kind" in body)) {
    return NextResponse.json({ error: "kind required" }, { status: 400 });
  }

  const path = body.kind === "sms" ? "/api/test-send-sms" : "/api/test-send-email";
  const payload =
    body.kind === "sms"
      ? { message: body.message }
      : { subject: body.subject, html_content: body.html_content, message: body.message };

  const res = await apiFetch(path, { method: "POST", json: payload });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { ok: res.ok }, { status: res.status });
}
