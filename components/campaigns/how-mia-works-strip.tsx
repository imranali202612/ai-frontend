"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Cake,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  CloudRain,
  CloudSnow,
  Crown,
  Database,
  Heart,
  Loader2,
  Radar,
  RefreshCw,
  ShieldCheck,
  Sun,
  TrendingDown,
  Users,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { formatRestaurantDateTime } from "@/lib/utils/format";
import type { TriggerStatusItem, TriggersStatus } from "@/lib/api/schemas";

/**
 * Live intelligence explainer.
 *
 * Replaces the previous static 3-card panel with a data-driven view of
 * exactly what MIA is watching for THIS restaurant right now. Operators
 * frequently ask "why didn't MIA generate anything today?" — the answer
 * is one of:
 *   * Slow-period threshold not crossed -> show their current baseline
 *   * Weather doesn't match -> show today's actual weather
 *   * No birthday / anniversary match -> say so explicitly
 * Without this panel the answer is invisible and the system feels broken.
 *
 * Data comes from `GET /api/branches/{id}/triggers-status`, which is a
 * pure read path (no RDS, only Redis + Lambda config + EventBridge log
 * tail). Polls once per minute so the "last automatic check" line is
 * always within a 15-min trigger cadence.
 */
const STORAGE_KEY = "mia.studio.howItWorksOpen";

const ICON_BY_TRIGGER: Record<string, React.ComponentType<{ className?: string }>> = {
  slow_period: TrendingDown,
  weather_rain: CloudRain,
  weather_hot: Sun,
  weather_cold: CloudSnow,
  birthday: Cake,
  first_order_followup: Users,
  vip_anniversary: Crown,
  big_spender_plateau: Heart,
};

const CATEGORY_LABEL: Record<string, string> = {
  demand_recovery: "Demand recovery",
  weather: "Weather-aware",
  lifecycle: "Customer lifecycle",
  retention: "Retention",
};

const CATEGORY_ACCENT: Record<string, string> = {
  demand_recovery: "bg-primary/10 text-primary",
  weather: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  lifecycle: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
  retention: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

export function HowMiaWorksStrip({ branchId }: { branchId?: number | string | null }) {
  // Collapsed by default so the dashboard leads with campaigns + approvals,
  // not an 8-signal explainer. Remembers if the operator chooses to expand it.
  const [open, setOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "true") setOpen(true);
    } catch {
      /* localStorage may be unavailable */
    }
  }, []);

  function setOpenAndPersist(next: boolean) {
    setOpen(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "true" : "false");
    } catch {
      /* ignore */
    }
  }

  // Live triggers query. Fetches from the proxy so the session cookie
  // flows correctly. Polls once a minute so the "last check" line and
  // "next scan in N min" countdown stay fresh.
  const query = useQuery({
    queryKey: ["triggers-status", branchId],
    enabled: branchId != null && branchId !== "",
    queryFn: async (): Promise<TriggersStatus> => {
      const url = `/api/proxy/branches/${branchId}/triggers-status`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`Failed to load triggers (${res.status})`);
      return res.json();
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  const status = query.data;
  const grouped = useMemo(() => groupByCategory(status?.triggers ?? []), [status?.triggers]);

  return (
    <Card className="surface card-lift anim-fade-up relative overflow-hidden rounded-2xl border-primary/20">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-50">
        <div className="aurora-field" />
      </div>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-white shadow-md shadow-primary/25 ring-1 ring-black/5">
              <Radar className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight">What MIA is watching for you</p>
              <p className="text-xs text-muted-foreground">
                Eight signals, always on. Nothing reaches a customer until you tap approve.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <LiveBadge query={query} />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setOpenAndPersist(!open)}
              aria-expanded={open}
              aria-label={open ? "Hide details" : "Show details"}
            >
              {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </Button>
          </div>
        </div>

        {open && (
          <div className="mt-4 space-y-4">
            {/* Snapshot row: cadence + last run + weather + baseline */}
            <SnapshotRow status={status} loading={query.isLoading} />

            {/* Triggers grouped by category */}
            {query.isError ? (
              <ErrorBanner
                message={(query.error as Error)?.message ?? "Could not load triggers"}
                onRetry={() => query.refetch()}
                retrying={query.isFetching}
              />
            ) : query.isLoading || !status ? (
              // First load only — `isLoading` is false during background polls,
              // so the real grid stays mounted on re-check (no skeleton flash).
              <SignalsGridSkeleton />
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {Object.entries(grouped).map(([category, items]) => (
                  <CategoryGroup key={category} category={category} items={items} />
                ))}
              </div>
            )}

            {/* Foot: refresh + scan summary */}
            <ScanSummary status={status} loading={query.isLoading} onRefresh={() => query.refetch()} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------

function LiveBadge({ query }: { query: ReturnType<typeof useQuery<TriggersStatus>> }) {
  if (query.isLoading) {
    return (
      <Badge variant="outline" className="hidden gap-1.5 rounded-full sm:inline-flex">
        <Loader2 className="size-3 animate-spin" /> Loading
      </Badge>
    );
  }
  if (query.isError) {
    return (
      <Badge variant="outline" className="hidden gap-1.5 rounded-full border-amber-500/30 bg-amber-500/[0.06] text-amber-700 dark:text-amber-400 sm:inline-flex">
        Offline · using last known data
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="hidden gap-1.5 rounded-full border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-700 dark:text-emerald-400 sm:inline-flex">
      <span className="relative flex size-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/60 opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
      </span>
      Live
    </Badge>
  );
}

function SnapshotRow({
  status,
  loading,
}: {
  status: TriggersStatus | undefined;
  loading: boolean;
}) {
  if (loading || !status) {
    return (
      <div className="grid gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-border/70 bg-card/70 p-3"
          >
            <div className="flex items-center gap-1.5">
              <Skeleton className="size-3.5 rounded-md" />
              <Skeleton className="h-2.5 w-16 rounded-md" />
            </div>
            <Skeleton className="mt-1.5 h-4 w-24 rounded-md" />
            <Skeleton className="mt-1.5 h-2.5 w-20 rounded-md" />
          </div>
        ))}
      </div>
    );
  }
  const baseline = status.scan.current_baseline_orders_per_window;
  return (
    <div className="grid gap-2 text-xs sm:grid-cols-4">
      <SnapshotTile
        icon={<Clock className="size-3.5" />}
        label="Restaurant time"
        value={status.branch_local_label}
        sub={status.branch_timezone}
      />
      <SnapshotTile
        icon={<Radar className="size-3.5" />}
        label="Last automatic scan"
        value={
          status.scan.last_run_at
            ? relativeFromNow(status.scan.last_run_at)
            : "Within the last 15 min"
        }
        sub={`${status.scan.schedule}`}
      />
      <SnapshotTile
        icon={weatherIcon(status.weather.condition)}
        label="Live weather"
        value={
          status.weather.condition
            ? `${capitalise(status.weather.condition)}${
                status.weather.temperature_f != null
                  ? ` · ${Math.round(status.weather.temperature_f)}°F`
                  : ""
              }`
            : "Not available"
        }
        sub={
          status.weather.as_of
            ? `as of ${relativeFromNow(status.weather.as_of)}`
            : "weather feed pending"
        }
      />
      <SnapshotTile
        icon={<TrendingDown className="size-3.5" />}
        label="Baseline this hour"
        value={
          baseline != null
            ? `${baseline.toFixed(1)} orders / 15 min`
            : "Computing"
        }
        sub={`Drop ≥ ${status.scan.deficit_threshold_pct}% to trigger`}
      />
    </div>
  );
}

function SnapshotTile({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/70 p-3 transition hover:border-primary/25">
      <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-1 line-clamp-1 text-sm font-semibold">{value}</p>
      {sub && <p className="line-clamp-1 text-[10px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

function CategoryGroup({
  category,
  items,
}: {
  category: string;
  items: TriggerStatusItem[];
}) {
  return (
    <div className="card-lift rounded-xl border border-border/70 bg-card/70 p-3.5 transition hover:border-primary/25">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
            CATEGORY_ACCENT[category] ?? "bg-muted text-muted-foreground",
          )}
        >
          {CATEGORY_LABEL[category] ?? category}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {items.length} signal{items.length === 1 ? "" : "s"}
        </span>
      </div>
      <ul className="space-y-2.5">
        {items.map((t) => (
          <TriggerRow key={t.id} t={t} />
        ))}
      </ul>
    </div>
  );
}

function TriggerRow({ t }: { t: TriggerStatusItem }) {
  const Icon = ICON_BY_TRIGGER[t.id] ?? Activity;
  return (
    <li className="flex items-start gap-2.5">
      <span
        className={cn(
          "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg",
          t.enabled
            ? "bg-primary/10 text-primary ring-1 ring-primary/15"
            : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="line-clamp-1 text-sm font-medium">{t.title}</p>
          {!t.enabled && (
            <Badge variant="outline" className="h-4 px-1 text-[9px] text-muted-foreground">
              off
            </Badge>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="What this checks"
                className="ml-auto rounded-md p-0.5 text-muted-foreground/60 hover:text-foreground"
              >
                <Database className="size-3" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="left" className="max-w-xs text-xs leading-relaxed">
              <p className="font-semibold">{t.what_mia_checks}</p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Threshold: <span className="font-mono">{t.threshold}</span>
              </p>
            </TooltipContent>
          </Tooltip>
        </div>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
          {t.business_outcome}
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-foreground/80">
          <Zap className="mr-1 inline size-2.5 text-primary" />
          {t.current_context}
        </p>
      </div>
    </li>
  );
}

function ScanSummary({
  status,
  loading,
  onRefresh,
}: {
  status: TriggersStatus | undefined;
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-3 py-2.5 text-[11px] sm:flex-row sm:items-center">
      <div className="text-muted-foreground">
        {loading || !status ? (
          <span>Loading scan history…</span>
        ) : status.scan.last_run_summary ? (
          <span>
            <span className="font-medium text-foreground">Last automatic check:</span>{" "}
            {status.scan.last_run_summary.replace(/^[^I]*INFO\s+/, "").replace(/^[^\]]*\]\s*/, "")}
          </span>
        ) : (
          <span>
            MIA checks your branch {status.scan.schedule}. The latest result will appear here right after the next check.
          </span>
        )}
      </div>
      <Button
        size="sm"
        variant="ghost"
        onClick={onRefresh}
        disabled={loading}
        className="h-7 px-2 text-[11px]"
        title="Re-check live signals (weather, order pace, triggers) now"
        aria-label="Re-check live signals now"
      >
        <RefreshCw className={cn("mr-1 size-3", loading && "animate-spin")} /> Re-check signals
      </Button>
    </div>
  );
}

function SignalsGridSkeleton() {
  // Mirrors the real two-column CategoryGroup grid so data swaps in with
  // zero layout shift. Four category cards, each with a header chip + rows.
  const CARDS: { rows: number }[] = [{ rows: 1 }, { rows: 3 }, { rows: 3 }, { rows: 1 }];
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {CARDS.map((card, i) => (
        <div
          key={i}
          className="rounded-xl border border-border/70 bg-card/70 p-3.5"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-28 rounded-full" />
            <Skeleton className="h-2.5 w-12 rounded-md" />
          </div>
          <ul className="space-y-2.5">
            {Array.from({ length: card.rows }).map((_, r) => (
              <li key={r} className="flex items-start gap-2.5">
                <Skeleton className="mt-0.5 size-8 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <Skeleton className="h-4 w-2/5 rounded-md" />
                  <Skeleton className="mt-1 h-2.5 w-4/5 rounded-md" />
                  <Skeleton className="mt-1 h-2.5 w-3/5 rounded-md" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ErrorBanner({
  message,
  onRetry,
  retrying,
}: {
  message: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-3.5 text-xs text-amber-700 dark:text-amber-400">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">Couldn&apos;t load the live signal status</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Showing static defaults below. {message}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={onRetry}
          disabled={retrying}
          className="h-7 shrink-0 border-amber-500/30 px-2 text-[11px] text-amber-700 hover:bg-amber-500/10 dark:text-amber-400"
          aria-label="Retry loading live signals"
        >
          <RefreshCw className={cn("mr-1 size-3", retrying && "animate-spin")} /> Retry
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function groupByCategory(triggers: TriggerStatusItem[]): Record<string, TriggerStatusItem[]> {
  const out: Record<string, TriggerStatusItem[]> = {};
  // Preserve a stable category order regardless of trigger return order
  // so the panel doesn't flicker between renders when the backend shuffles.
  for (const cat of ["demand_recovery", "weather", "lifecycle", "retention"]) {
    const items = triggers.filter((t) => t.category === cat);
    if (items.length) out[cat] = items;
  }
  // Any uncategorised triggers (future-proof) land in a misc bucket.
  const misc = triggers.filter(
    (t) => !["demand_recovery", "weather", "lifecycle", "retention"].includes(t.category),
  );
  if (misc.length) out.other = misc;
  return out;
}

function weatherIcon(cond: string | null | undefined) {
  const c = (cond || "").toLowerCase();
  if (c.includes("rain") || c.includes("thunder") || c.includes("drizzle"))
    return <CloudRain className="size-3.5" />;
  if (c.includes("snow")) return <CloudSnow className="size-3.5" />;
  if (c.includes("cloud")) return <Cloud className="size-3.5" />;
  return <Sun className="size-3.5" />;
}

function capitalise(s: string): string {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function relativeFromNow(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "—";
  const diffSec = Math.max(0, (Date.now() - t) / 1000);
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} h ago`;
  return formatRestaurantDateTime(iso, "America/Los_Angeles");
}
