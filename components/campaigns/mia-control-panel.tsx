"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Power, PowerOff, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  InvestorCard,
  InvestorCardContent,
  InvestorCardHeader,
  InvestorCardTitle,
} from "@/components/ui/investor-card";
import { Skeleton } from "@/components/ui/skeleton";

interface MiaControlState {
  enabled: boolean;
  status: "running" | "stopped";
  status_detail?: string;
  pilot_enabled?: boolean;
}

/**
 * MIA Control Panel — Start/Stop MIA monitoring for a branch and show the
 * current Running/Stopped status. Backed by GET/POST
 * /api/branches/{id}/mia-control (writes `mia_enabled`; the trigger-detector
 * removes disabled branches from its scan scope).
 */
export function MiaControlPanel({ branchId }: { branchId: string | number }) {
  const router = useRouter();
  const [state, setState] = useState<MiaControlState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/proxy/branches/${branchId}/mia-control`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      setState(await res.json());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed to load");
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 30_000);
    return () => clearInterval(t);
  }, [load]);

  const toggle = useCallback(
    async (enabled: boolean) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/proxy/branches/${branchId}/mia-control`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ enabled }),
        });
        if (!res.ok) throw new Error(`status ${res.status}`);
        await load();
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "failed to update");
      } finally {
        setBusy(false);
      }
    },
    [branchId, load, router],
  );

  const running = state?.status === "running";
  // Skeleton only on the very first load (no data yet). On the 30s poll we
  // keep the last status visible so it never flashes back to a skeleton.
  const firstLoad = loading && !state;

  return (
    <InvestorCard accent className="surface card-lift">
      <InvestorCardHeader>
        <div className="flex items-center gap-3">
          <span
            className={`grid size-10 place-items-center rounded-xl text-white shadow-md ring-1 ring-black/5 ${
              running
                ? "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/25"
                : "bg-gradient-to-br from-muted-foreground/60 to-muted-foreground/40 shadow-black/5"
            }`}
          >
            {running ? <Power className="size-4" /> : <PowerOff className="size-4" />}
          </span>
          <div>
            <InvestorCardTitle>MIA Monitoring</InvestorCardTitle>
            {firstLoad ? (
              <Skeleton className="mt-1 h-3 w-44 rounded-md" />
            ) : (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {state?.status_detail ||
                  (running ? "MIA is monitoring this restaurant." : "Monitoring is off.")}
              </p>
            )}
          </div>
        </div>
        {firstLoad ? (
          <Skeleton className="h-6 w-24 rounded-full" />
        ) : (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${
              running
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
            }`}
          >
            <span className="relative flex size-2">
              {running && (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${
                  running ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
            </span>
            {running ? "Running" : "Stopped"}
          </span>
        )}
      </InvestorCardHeader>
      <InvestorCardContent>
        {firstLoad ? (
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-24 rounded-md" />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="shine"
              onClick={() => void toggle(true)}
              disabled={busy || loading || running}
            >
              <Power className="mr-1.5 size-4" /> Start MIA
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void toggle(false)}
              disabled={busy || loading || !running}
            >
              <PowerOff className="mr-1.5 size-4" /> Stop MIA
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void load()} disabled={busy}>
              <RefreshCw className="mr-1.5 size-4" /> Refresh
            </Button>
            {error && (
              <span className="rounded-md bg-destructive/10 px-2 py-1 text-xs font-medium text-destructive">
                Error: {error}
              </span>
            )}
          </div>
        )}
        {state && !state.pilot_enabled && (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
            Note: this branch is not in MIA pilot scope, so monitoring stays stopped until an admin adds it.
          </p>
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}
