"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertCircle, ArrowLeft, RefreshCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Error boundary for the admin decision-detail page. Mirrors the
 * operator's campaign-review error.tsx so admin errors don't manifest
 * as a generic 404 (which would hide payload-shape regressions).
 */
export default function AdminDecisionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin-decision] failed to render", error);
  }, [error]);

  return (
    <div className="grid min-h-[60dvh] place-items-center px-4 py-10">
      <div className="mx-auto max-w-md space-y-4 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Unable to load this decision</h1>
        <p className="text-sm text-muted-foreground">
          Something went wrong while preparing the detail screen. Your
          session is still active — you can retry or go back to the
          decisions list.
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
            <Link href="/admin/decisions">
              <ArrowLeft className="mr-1.5 size-4" />
              Back to decisions
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
