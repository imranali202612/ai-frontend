"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertCircle, ArrowLeft, RefreshCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Error boundary for the campaign review page.
 *
 * Renders when something other than a clean 404 fails — typically a Zod
 * parse error caused by backend payload drift, or a transient 500. We
 * deliberately do NOT redirect to `/` or `/login` here, because doing so
 * would either (a) make the operator feel like they were logged out
 * (the 2026-05-14 Boom Burgers incident) or (b) hide the underlying bug.
 *
 * The error stays scoped to the page; the rest of the studio shell (top
 * bar, side nav, Cognito session) is intact, so the operator can hit
 * "Back to Today's Plan" or "Try again" without re-authenticating.
 */
export default function CampaignReviewError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the error in the browser console so operators can copy/
    // paste the message back to the engineering team. The server-side
    // log already has the full payload-shape context.
    console.error("[campaign-review] failed to render", error);
  }, [error]);

  return (
    <div className="grid min-h-[60dvh] place-items-center px-4 py-10">
      <div className="mx-auto max-w-md space-y-4 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Unable to load this campaign</h1>
        <p className="text-sm text-muted-foreground">
          Something went wrong while preparing the review screen. Your session is
          still active — you can retry or go back to the dashboard.
        </p>
        {error.digest ? (
          <p className="text-xs text-muted-foreground">
            Reference: <span className="font-mono">{error.digest}</span>
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button onClick={() => reset()}>
            <RefreshCcw className="mr-1.5 size-4" />
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link href="/studio">
              <ArrowLeft className="mr-1.5 size-4" />
              Back to Today's Plan
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
