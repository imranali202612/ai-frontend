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

  return (
    <InvestorCard>
      <InvestorCardHeader>
        <div className="flex items-center gap-3">
          <span
            className={`grid size-9 place-items-center rounded-xl ring-1 ${
              running
                ? "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20"
                : "bg-muted text-muted-foreground ring-border"
            }`}
          >
            {running ? <Power className="size-4" /> : <PowerOff className="size-4" />}
          </span>
          <div>
            <InvestorCardTitle>MIA Monitoring</InvestorCardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {loading
                ? "Checking status…"
                : state?.status_detail || (running ? "MIA is monitoring this restaurant." : "Monitoring is off.")}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
            running
              ? "bg-emerald-500/10 text-emerald-700"
              : "bg-amber-500/10 text-amber-700"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              running ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
            }`}
          />
          {loading ? "…" : running ? "Running" : "Stopped"}
        </span>
      </InvestorCardHeader>
      <InvestorCardContent>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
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
          {error && <span className="text-xs text-destructive">Error: {error}</span>}
        </div>
        {state && !state.pilot_enabled && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Note: this branch is not in MIA pilot scope, so monitoring stays stopped until an admin adds it.
          </p>
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}
