export type UserRole = "admin" | "business";

export interface SessionUser {
  sub: string;
  email: string;
  name?: string;
  role: UserRole;
  branchId?: string;
  expiresAt: number;
}

export function homePathForRole(role: UserRole): string {
  return role === "admin" ? "/admin" : "/studio";
}

function base64UrlDecode(input: string): string {
  let b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  // Pad to multiple of 4 — atob requires standard base64 padding
  while (b64.length % 4 !== 0) {
    b64 += "=";
  }
  if (typeof atob === "function") {
    return atob(b64);
  }
  // Server / Edge runtime fallback
  return Buffer.from(b64, "base64").toString("binary");
}

export function decodeIdTokenClaims(idToken: string): Record<string, unknown> | null {
  try {
    const [, payload] = idToken.split(".");
    if (!payload) return null;
    const decoded = base64UrlDecode(payload);
    // Convert binary string to UTF-8 (JWT payloads can contain unicode chars)
    let utf8: string;
    try {
      utf8 = decodeURIComponent(
        Array.from(decoded)
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join(""),
      );
    } catch {
      utf8 = decoded;
    }
    return JSON.parse(utf8);
  } catch {
    return null;
  }
}

export function sessionUserFromIdToken(idToken: string): SessionUser | null {
  const claims = decodeIdTokenClaims(idToken);
  if (!claims) return null;

  const groupsRaw = (claims["cognito:groups"] as string[] | undefined) || [];
  const customRole = (claims["custom:role"] as string | undefined)?.toLowerCase();
  let role: UserRole = "business";
  if (customRole === "admin" || groupsRaw.includes("Admins")) role = "admin";
  else if (customRole === "business" || groupsRaw.includes("BusinessUsers")) role = "business";

  const sub = (claims["sub"] as string | undefined) || "";
  const email = (claims["email"] as string | undefined) || "";
  const name = claims["name"] as string | undefined;
  const branchId = claims["custom:branch_id"] as string | undefined;
  const exp = (claims["exp"] as number | undefined) || 0;

  if (!sub || !email) return null;

  return {
    sub,
    email,
    name,
    role,
    branchId,
    expiresAt: exp * 1000,
  };
}
