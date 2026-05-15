import { Suspense } from "react";
import Link from "next/link";

import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordConfirmForm } from "@/components/auth/forgot-password-confirm-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Set new password · MIA Studio" };
export const dynamic = "force-dynamic";

export default function ForgotPasswordConfirmPage() {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use the code we emailed you and pick a strong new password."
      footer={
        <>
          Did not get the code?{" "}
          <Link
            href="/forgot-password"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Request a new one
          </Link>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <ForgotPasswordConfirmForm />
      </Suspense>
    </AuthShell>
  );
}
