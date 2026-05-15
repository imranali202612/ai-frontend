import { Suspense } from "react";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { VerifyForm } from "@/components/auth/verify-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Verify and set password · MIA Studio" };
export const dynamic = "force-dynamic";

export default function VerifyPage() {
  return (
    <AuthShell
      title="Set your password"
      subtitle="First time here? Use the temporary password from your invite email and choose a new password."
      footer={
        <>
          Already activated?{" "}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <VerifyForm />
      </Suspense>
    </AuthShell>
  );
}
