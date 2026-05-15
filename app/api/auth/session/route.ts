import { NextResponse } from "next/server";
import { z } from "zod";

import { SESSION_COOKIE, type SessionPayload } from "@/lib/auth/session";

const tokenSchema = z.object({
  idToken: z.string().min(20),
  // accessToken / refreshToken accepted but NOT stored in the cookie —
  // browsers cap cookies at 4KB, and the three Cognito tokens combined
  // exceed that. We persist just the id_token; refresh is implicit via
  // re-login once it expires.
  accessToken: z.string().min(20).optional(),
  refreshToken: z.string().min(20).optional(),
  expiresAt: z.number().int().positive(),
});

export async function POST(request: Request) {
  const json = await request.json().catch(() => null);
  const parsed = tokenSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_session_payload" }, { status: 400 });
  }
  const { idToken, expiresAt } = parsed.data;
  const payload: SessionPayload = { idToken, expiresAt };

  const isProd = process.env.NODE_ENV === "production";
  const maxAgeSeconds = Math.max(1, Math.floor((expiresAt - Date.now()) / 1000));

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: JSON.stringify(payload),
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: maxAgeSeconds,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
