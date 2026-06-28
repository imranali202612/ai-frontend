"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronDown,
  HelpCircle,
  Loader2,
  Gauge,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Users,
} from "lucide-react";

import { Reveal } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchWithTimeout } from "@/lib/utils/fetch";

interface WhyCheck {
  key: string;
  name: string;
  status: "ok" | "warning" | "blocker";
  message: string;
  details?: Record<string, unknown>;
}

interface WhyResponse {
  branch_id: string;
  summary: { blockers: number; warnings: number; ok: number; overall: "blocked" | "ready_to_simulate" | "ready_to_send" };
  checks: WhyCheck[];
  generated_at: string;
}

interface AudienceHealth {
  branch_id: string;
  total_customers: number;
  fresh: number;
  in_cooldown: number;
  opted_out: number;
  inactive: number;
  estimated_reach_today: number;
  windows: { cooldown_days: number; fresh_threshold_days: number; inactive_threshold_days: number };
}

interface SendConfig {
  branch_id: string;
  send_enabled: boolean;
  updated_by?: string | null;
  updated_at?: string | null;
  updated_reason?: string | null;
}

/**
 * Operator-facing branch health summary.
 *
 * Surfaces three signals at-a-glance:
 *   - Send toggle state (simulation vs live dispatch)
 *   - "Why no campaigns?" diagnostic summary (with expandable detail)
 *   - Audience health (fresh / cooldown / opted-out / inactive)
 *
 * Each section is independently best-effort and degrades gracefully so
 * a single downstream outage doesn't blank the operator's homepage.
 */
export function BranchStatusCard({ branchId }: { branchId: string | number }) {
  const [why, setWhy] = useState<WhyResponse | null>(null);
  const [health, setHealth] = useState<AudienceHealth | null>(null);
  const [config, setConfig] = useState<SendConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);

  // Shared by the initial fetch and the Retry button. Each call is wrapped
  // with a timeout so a slow/unreachable endpoint (e.g. the RDS-backed
  // audience-health) aborts and degrades to a graceful "—" instead of pinning
  // the card on an endless skeleton.
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const bid = encodeURIComponent(String(branchId));
    const results = await Promise.allSettled([
      fetchWithTimeout(`/api/proxy/branches/${bid}/why-no-campaigns`, {}, 10000).then((r) => (r.ok ? r.json() : null)),
      fetchWithTimeout(`/api/proxy/branches/${bid}/audience-health`, {}, 10000).then((r) => (r.ok ? r.json() : null)),
      fetchWithTimeout(`/api/proxy/branches/${bid}/send-config`, {}, 10000).then((r) => (r.ok ? r.json() : null)),
    ]);
    const [w, h, c] = results;
    if (w.status === "fulfilled") setWhy(w.value);
    if (h.status === "fulfilled") setHealth(h.value);
    if (c.status === "fulfilled") setConfig(c.value);
    // Only surface an error if nothing came back at all — a single
    // degraded section still renders its "—" fallback.
    const anyData =
      (w.status === "fulfilled" && w.value) ||
      (h.status === "fulfilled" && h.value) ||
      (c.status === "fulfilled" && c.value);
    if (!anyData) setError("Couldn't reach branch status.");
    setLoading(false);
  }, [branchId]);

  useEffect(() => {
    let cancelled = false;
    void load().catch(() => {
      if (!cancelled) {
        setError("Couldn't reach branch status.");
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  // Skeleton only on first load — never flash over already-loaded content
  // when the Retry button re-runs the fetch.
  if (loading && !why && !health && !config) {
    return <BranchStatusSkeleton />;
  }

  if (error && !why && !health && !config) {
    return (
      <Card className="surface anim-fade-up rounded-2xl">
        <CardContent className="flex flex-col items-start gap-3 p-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TriangleAlert className="size-4 text-amber-500" />
            <span>We couldn&apos;t load branch status just now.</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <RefreshCw className="mr-1.5 size-3.5" />
            )}
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const summaryBadge = why ? (
    why.summary.overall === "blocked" ? (
      <Badge variant="outline" className="rounded-full border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300">
        {why.summary.blockers} blocker{why.summary.blockers === 1 ? "" : "s"}
      </Badge>
    ) : why.summary.overall === "ready_to_simulate" ? (
      <Badge variant="outline" className="rounded-full border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
        {why.summary.warnings} warning{why.summary.warnings === 1 ? "" : "s"}
      </Badge>
    ) : (
      <Badge variant="outline" className="rounded-full border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
        All systems go
      </Badge>
    )
  ) : null;

  return (
    <Reveal direction="up">
      <Card className="surface card-lift rounded-2xl">
      <CardHeader className="flex flex-col gap-1 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-white shadow-md shadow-primary/25 ring-1 ring-black/5">
            <Gauge className="size-4" />
          </span>
          <div>
            <CardTitle className="text-base font-semibold tracking-tight">Branch readiness</CardTitle>
            <p className="text-[11px] text-muted-foreground">Send mode, diagnostic, and audience pool</p>
          </div>
        </div>
        {summaryBadge}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Send mode */}
        <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/70 p-4">
          {config?.send_enabled ? (
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="size-4" />
            </span>
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400">
              <ShieldCheck className="size-4" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              {config?.send_enabled ? "Live dispatch enabled" : "Simulation mode"}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {config?.send_enabled
                ? "Approved decisions can be sent to real customers via the password-gated dispatch button on the campaign page."
                : "MIA runs every campaign in simulation. Real SMS and email are blocked at the executor level. Enable from Settings when you're ready to go live."}
            </p>
            {config?.updated_by && (
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                last set by {config.updated_by} · {config.updated_at}
                {config.updated_reason && <> · {config.updated_reason}</>}
              </p>
            )}
          </div>
        </div>

        {/* Audience health */}
        {health && (
          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <Users className="size-3.5 text-muted-foreground" />
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Audience pool ({health.total_customers.toLocaleString()} customers)
              </p>
            </div>
            <AudienceBars health={health} />
            <p className="mt-2 text-[11px] text-muted-foreground">
              <strong className="font-semibold text-foreground">{health.estimated_reach_today.toLocaleString()}</strong>
              {" "}eligible to target right now · cooldown {health.windows.cooldown_days}d · fresh {health.windows.fresh_threshold_days}d · inactive {health.windows.inactive_threshold_days}d
            </p>
          </div>
        )}

        {/* Why no campaigns? — diagnostic, collapsed by default */}
        {why && (
          <>
            <Separator />
            <div>
              <button
                onClick={() => setWhyOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <div className="flex items-center gap-2">
                  {why.summary.overall === "blocked" ? (
                    <AlertTriangle className="size-4 text-rose-500" />
                  ) : why.summary.overall === "ready_to_simulate" ? (
                    <HelpCircle className="size-4 text-amber-500" />
                  ) : (
                    <ShieldCheck className="size-4 text-emerald-500" />
                  )}
                  <span className="text-sm font-semibold">
                    {why.summary.overall === "blocked"
                      ? "Why are there no campaigns running?"
                      : "Campaign readiness checks"}
                  </span>
                </div>
                <ChevronDown className={`size-4 text-muted-foreground transition-transform ${whyOpen ? "rotate-180" : ""}`} />
              </button>
              {whyOpen && (
                <div className="mt-3 space-y-1.5">
                  {why.checks.map((c) => (
                    <CheckRow key={c.key} check={c} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <p className="text-[10px] text-muted-foreground">
          <Link href="/studio/settings" className="underline decoration-dotted hover:text-foreground">
            Open settings
          </Link>{" "}
          to change send mode, voucher validity, or fatigue cap.
        </p>
      </CardContent>
      </Card>
    </Reveal>
  );
}

/**
 * First-load placeholder. Mirrors the rendered card 1:1 — same shell, header,
 * send-mode tile, audience pool (bar + 4-cell legend) and diagnostic row — so
 * data arriving causes no layout shift.
 */
function BranchStatusSkeleton() {
  return (
    <Card className="surface anim-fade-up rounded-2xl">
      <CardHeader className="flex flex-col gap-1 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-10 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-32 rounded-md" />
            <Skeleton className="h-2.5 w-44 rounded-md" />
          </div>
        </div>
        <Skeleton className="h-6 w-24 rounded-full" />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Send mode tile */}
        <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/70 p-4">
          <Skeleton className="size-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="h-3 w-full rounded-md" />
            <Skeleton className="h-3 w-3/4 rounded-md" />
          </div>
        </div>

        {/* Audience pool */}
        <div>
          <Skeleton className="mb-2 h-2.5 w-48 rounded-md" />
          <Skeleton className="h-2.5 w-full rounded-full" />
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-3.5 w-full rounded-md" />
            ))}
          </div>
          <Skeleton className="mt-2 h-3 w-2/3 rounded-md" />
        </div>

        {/* Diagnostic row */}
        <Separator />
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-56 rounded-md" />
          <Skeleton className="size-4 rounded-md" />
        </div>

        <Skeleton className="h-3 w-3/5 rounded-md" />
      </CardContent>
    </Card>
  );
}

function AudienceBars({ health }: { health: AudienceHealth }) {
  const total = Math.max(1, health.total_customers);
  const items: { label: string; value: number; cls: string }[] = [
    { label: "Fresh", value: health.fresh, cls: "bg-emerald-500" },
    { label: "Cooldown", value: health.in_cooldown, cls: "bg-amber-500" },
    { label: "Opted out", value: health.opted_out, cls: "bg-rose-500" },
    { label: "Inactive", value: health.inactive, cls: "bg-slate-400" },
  ];
  return (
    <>
      <div className="flex h-2.5 overflow-hidden rounded-full border border-border/70 bg-background">
        {items.map((i) => (
          <div
            key={i.label}
            className={i.cls}
            style={{ width: `${Math.max(0, (i.value / total) * 100)}%` }}
            title={`${i.label}: ${i.value}`}
          />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {items.map((i) => (
          <div key={i.label} className="flex items-center gap-1.5 text-[11px]">
            <span className={`block size-2 rounded-sm ${i.cls}`} />
            <span className="text-muted-foreground">{i.label}</span>
            <span className="ml-auto font-semibold tabular-nums">{i.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function CheckRow({ check }: { check: WhyCheck }) {
  const Icon =
    check.status === "ok" ? ShieldCheck : check.status === "warning" ? HelpCircle : AlertTriangle;
  const colorCls =
    check.status === "ok"
      ? "border-emerald-500/30 bg-emerald-500/5"
      : check.status === "warning"
        ? "border-amber-500/30 bg-amber-500/5"
        : "border-rose-500/30 bg-rose-500/5";
  const iconCls =
    check.status === "ok"
      ? "text-emerald-600 dark:text-emerald-400"
      : check.status === "warning"
        ? "text-amber-600 dark:text-amber-400"
        : "text-rose-600 dark:text-rose-400";
  return (
    <div className={`rounded-xl border px-3 py-2.5 ${colorCls}`}>
      <div className="flex items-start gap-2">
        <Icon className={`mt-0.5 size-3.5 shrink-0 ${iconCls}`} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{check.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{check.message}</p>
        </div>
      </div>
    </div>
  );
}
