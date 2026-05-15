import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { homePathForRole } from "@/lib/auth/roles";
import { readSession } from "@/lib/auth/session";

export const metadata = { title: "Sign in · MIA Studio" };
export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  // If the visitor already has a valid Cognito session cookie, send them
  // straight to their workspace instead of showing the form. Without this,
  // a user landing on /login (e.g. by clicking "Open Studio" on the
  // marketing page after a 404) sees the form and assumes they were
  // logged out — even though their session is intact.
  const session = await readSession();
  if (session?.user) {
    const { next } = await searchParams;
    const fallback = homePathForRole(session.user.role);
    // Only honor `next` if it's a same-origin path AND it doesn't
    // bounce back into the login flow (which would loop forever).
    const safeNext =
      typeof next === "string" &&
      next.startsWith("/") &&
      !next.startsWith("//") &&
      !next.startsWith("/login") &&
      !next.startsWith("/forgot-password")
        ? next
        : null;
    redirect(safeNext || fallback);
  }

  return (
    <AuthShell
      title="Sign in to MIA Studio"
      subtitle="Use the credentials your admin sent you."
      footer={
        <>
          Forgot your password?{" "}
          <Link href="/forgot-password" className="font-medium text-foreground underline-offset-4 hover:underline">
            Reset it
          </Link>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
