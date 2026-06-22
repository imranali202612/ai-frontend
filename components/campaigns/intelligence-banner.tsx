"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Database, Loader2, RefreshCcw } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type RefreshStatus = {
  running: boolean;
  started_at: string | null;
  completed_at: string | null;
  current_job: string | null;
  error: string | null;
  result: Record<string, unknown> | null;
};

const POLL_INTERVAL_MS = 4000;

export function IntelligenceStaleBanner({
  totalCampaigns,
  zeroAudienceCount,
}: {
  totalCampaigns: number;
  zeroAudienceCount: number;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<RefreshStatus | null>(null);
  const [isStarting, startStarting] = useTransition();
  const [hasJustCompleted, setHasJustCompleted] = useState(false);

  // Pull current status once on mount so a refresh in progress is reflected
  // immediately (e.g. operator started it from the Settings page).
  useEffect(() => {
    let cancelled = false;
    fetch("/api/proxy/refresh-intelligence", { method: "GET" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setStatus(data as RefreshStatus);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // While a refresh is running, poll and refresh server data when it finishes.
  useEffect(() => {
    if (!status?.running) return;
    const interval = window.setInterval(async () => {
      try {
        const res = await fetch("/api/proxy/refresh-intelligence", { method: "GET" });
        if (!res.ok) return;
        const next = (await res.json()) as RefreshStatus;
        setStatus(next);
        if (!next.running && status.running) {
          setHasJustCompleted(true);
          if (next.error) {
            toast.error("Intelligence refresh hit an error", { description: next.error });
          } else {
            toast.success("Intelligence refreshed", {
              description: "Customer segments and baselines are up to date. Create a new campaign to use the fresh data.",
            });
          }
          router.refresh();
        }
      } catch {
        /* network blip; keep polling */
      }
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [status?.running, router, status]);

  // Decide visibility. We only show the banner when the data signal is bad:
  // every campaign for this operator has audience 0. The threshold is
  // generous on purpose — the moment any campaign succeeds with a real
  // audience, the banner disappears.
  const allZero = totalCampaigns > 0 && zeroAudienceCount === totalCampaigns;
  const isRunning = status?.running === true;

  if (!allZero && !isRunning && !hasJustCompleted) return null;

  if (isRunning) {
    return (
      <Alert className="mt-6 rounded-2xl border-amber-500/30 bg-amber-500/5 shadow-sm">
        <Loader2 className="size-4 animate-spin" />
        <AlertTitle>Refreshing intelligence data…</AlertTitle>
        <AlertDescription className="text-xs">
          {status?.current_job ? `Current job: ${status.current_job}. ` : null}
          Customer segments, order baselines, and item-pair analysis are being recomputed from the live database. This
          usually takes 1–3 minutes. Campaigns you create after it completes will have a real audience.
        </AlertDescription>
      </Alert>
    );
  }

  if (hasJustCompleted && !allZero) {
    return (
      <Alert className="mt-6 rounded-2xl border-emerald-500/30 bg-emerald-500/5 shadow-sm">
        <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
        <AlertTitle>Intelligence refreshed</AlertTitle>
        <AlertDescription className="text-xs">
          Create a new campaign to use the freshly computed segments and baselines.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert className="mt-6 rounded-2xl border-amber-500/30 bg-amber-500/5 shadow-sm">
      <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
      <AlertTitle className="flex items-center gap-2">
        <Database className="size-4" />
        Customer intelligence looks empty for your restaurant
      </AlertTitle>
      <AlertDescription className="space-y-3 text-xs">
        <p>
          All {totalCampaigns} of your recent campaigns finished with <strong>0 eligible customers</strong>. That almost
          always means MIA has not yet computed RFM segments, order baselines, or item-pair analysis for your branch —
          or the cached results have aged out.
        </p>
        <p>
          Click below to recompute now. Once it completes (1–3 minutes), create a new campaign — you should see real
          audience numbers and reviewable previews.
        </p>
        <div>
          <Button
            type="button"
            size="sm"
            className="shine"
            disabled={isStarting}
            onClick={() => {
              startStarting(async () => {
                const res = await fetch("/api/proxy/refresh-intelligence", { method: "POST" });
                if (!res.ok) {
                  toast.error("Could not start refresh", {
                    description: `Backend returned ${res.status}.`,
                  });
                  return;
                }
                const data = (await res.json()) as { started?: boolean; message?: string };
                if (data.started === false) {
                  toast.message("Refresh already running", { description: data.message });
                } else {
                  toast.success("Refresh started", { description: "Polling for progress…" });
                }
                // Force a status pull so the running state replaces the call-to-action.
                const statusRes = await fetch("/api/proxy/refresh-intelligence", { method: "GET" });
                if (statusRes.ok) setStatus((await statusRes.json()) as RefreshStatus);
                router.refresh();
              });
            }}
          >
            {isStarting ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <RefreshCcw className="mr-1.5 size-3.5" />
            )}
            Refresh intelligence now
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
