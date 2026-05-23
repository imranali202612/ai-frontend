"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Crown,
  DollarSign,
  Filter,
  Heart,
  Loader2,
  Mail,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { StatusPill } from "@/components/campaigns/status-pill";
import { TriggerBadge } from "@/components/campaigns/trigger-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRestaurantDateTime,
} from "@/lib/utils/format";
import type { BusinessCampaign, BusinessCampaignStatus } from "@/lib/business/types";
import type { BranchPerformance } from "@/lib/api/schemas";

/**
 * Investor-grade Campaign History page.
 *
 * Shows everything an operator (or investor watching over their shoulder)
 * needs to answer:
 *
 *   - "How many campaigns has MIA proposed for this restaurant?"
 *   - "Over what time window?"
 *   - "Which customer segments did MIA target?"
 *   - "What was the outcome of each one?"
 *   - "How many of MIA's proposals did we approve?"
 *
 * The page is fully client-side filtered over a server-rendered list of
 * campaigns. No backend round-trip on filter change → snappy demo UX.
 *
 * Visualisations are pure SVG/CSS — no chart libraries — to keep bundle
 * size honest and the look consistent with the rest of the app.
 */

type RangeKey = "today" | "7d" | "30d" | "90d" | "all";

interface RangeOption {
  id: RangeKey;
  label: string;
  shortLabel: string;
  days: number | null; // null = all-time
}

const RANGE_OPTIONS: RangeOption[] = [
  { id: "today", label: "Today", shortLabel: "Today", days: 1 },
  { id: "7d", label: "Last 7 days", shortLabel: "7d", days: 7 },
  { id: "30d", label: "Last 30 days", shortLabel: "30d", days: 30 },
  { id: "90d", label: "Last 90 days", shortLabel: "90d", days: 90 },
  { id: "all", label: "All time", shortLabel: "All", days: null },
];

const SEGMENT_LABELS: Record<string, { label: string; color: string }> = {
  VIP: { label: "VIP", color: "text-amber-600 dark:text-amber-400" },
  LOYAL: { label: "Loyal", color: "text-emerald-600 dark:text-emerald-400" },
  REGULAR: { label: "Regular", color: "text-sky-600 dark:text-sky-400" },
  NEW: { label: "New", color: "text-pink-600 dark:text-pink-400" },
  OCCASIONAL: { label: "Occasional", color: "text-violet-600 dark:text-violet-400" },
  AT_RISK: { label: "At-risk", color: "text-orange-600 dark:text-orange-400" },
  LOST: { label: "Lost", color: "text-rose-600 dark:text-rose-400" },
};

const STATUS_OUTCOME: Record<BusinessCampaignStatus, { label: string; tone: "good" | "neutral" | "warn" | "bad" }> = {
  approved_test: { label: "Approved", tone: "good" },
  ready_for_review: { label: "Pending approval", tone: "warn" },
  generating: { label: "Generating", tone: "neutral" },
  no_offer: { label: "Skipped", tone: "neutral" },
  blocked: { label: "Blocked", tone: "bad" },
  draft: { label: "Draft", tone: "neutral" },
};

const TONE_CHIP: Record<"good" | "neutral" | "warn" | "bad", string> = {
  good: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  neutral: "bg-muted text-muted-foreground border-border",
  warn: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  bad: "bg-destructive/10 text-destructive border-destructive/25",
};

interface AttributionTotals {
  campaigns: number;
  orders: number;
  gross_revenue: number;
  net_revenue: number;
  unique_customers: number;
}

interface AttributionSummary {
  branch_id: string;
  window_days: number;
  totals: AttributionTotals;
  by_method: Record<string, { orders: number; net_revenue: number }>;
  last_attribution_run_at: string | null;
  empty: boolean;
  empty_reason: string | null;
}

interface PerformanceClientProps {
  campaigns: BusinessCampaign[];
  branchId: string | null;
  branchName: string;
  branchTimezone: string;
  /**
   * Real engagement signal from `GET /api/branches/{id}/campaign-performance`.
   * Optional + nullable so the page degrades gracefully (still shows the
   * campaign log) if the backend call fails or the branch id is unknown.
   */
  performance: BranchPerformance | null;
}

export function PerformanceClient({ campaigns, branchId, branchName, branchTimezone, performance }: PerformanceClientProps) {
  const [range, setRange] = useState<RangeKey>("30d");
  const [statusFilter, setStatusFilter] = useState<BusinessCampaignStatus | "all">("all");
  // Per-trigger filter — operators ask "show me only birthday campaigns" /
  // "only big-spender plateaus" all the time. Empty Set means no trigger
  // filter applied (all trigger types pass).
  const [triggerFilter, setTriggerFilter] = useState<Set<string>>(() => new Set());

  // The unique set of trigger types that actually appear in this branch's
  // history, ordered by frequency descending. Drives the chip row so we
  // never show a chip for a trigger that has zero matches.
  const triggerOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of campaigns) {
      const t = c.triggerType || "unknown";
      counts.set(t, (counts.get(t) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [campaigns]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const days = RANGE_OPTIONS.find((r) => r.id === range)?.days ?? null;
    const cutoff = days == null ? 0 : now - days * 86_400_000;
    return campaigns.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (triggerFilter.size > 0 && !triggerFilter.has(c.triggerType || "unknown")) return false;
      if (cutoff > 0) {
        const t = Date.parse(c.createdAt);
        if (Number.isFinite(t) && t < cutoff) return false;
      }
      return true;
    });
  }, [campaigns, range, statusFilter, triggerFilter]);

  const stats = useMemo(() => computeStats(filtered), [filtered]);

  function toggleTrigger(triggerType: string) {
    setTriggerFilter((prev) => {
      const next = new Set(prev);
      if (next.has(triggerType)) next.delete(triggerType);
      else next.add(triggerType);
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <LiveEngagementCard performance={performance} />

      {branchId && <MiaAttributedRevenueCard branchId={branchId} days={30} />}

      <FilterBar
        range={range}
        statusFilter={statusFilter}
        totalCampaigns={campaigns.length}
        filteredCount={filtered.length}
        onRangeChange={setRange}
        onStatusChange={setStatusFilter}
      />

      {triggerOptions.length > 1 && (
        <TriggerFilterBar
          options={triggerOptions}
          selected={triggerFilter}
          onToggle={toggleTrigger}
          onClear={() => setTriggerFilter(new Set())}
        />
      )}

      <KpiTiles stats={stats} />

      <div className="grid gap-6 lg:grid-cols-2">
        <SegmentBreakdown stats={stats} />
        <OutcomeBreakdown stats={stats} />
      </div>

      <CampaignLogTable
        campaigns={filtered}
        branchName={branchName}
        branchTimezone={branchTimezone}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// MIA-attributed revenue card — backed by mia-campaign-outcomes DDB which the
// attribution Lambda populates every 30 min. Separate from LiveEngagementCard
// (delivery / opens / clicks) because attribution is a downstream pipeline.
// ---------------------------------------------------------------------------

function MiaAttributedRevenueCard({
  branchId,
  days,
}: {
  branchId: string;
  days: number;
}) {
  const [data, setData] = useState<AttributionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(
      `/api/proxy/branches/${encodeURIComponent(branchId)}/attribution-summary?days=${days}`,
      { cache: "no-store" },
    )
      .then((r) =>
        r.ok ? (r.json() as Promise<AttributionSummary>) : Promise.reject(new Error(`HTTP ${r.status}`)),
      )
      .then((j) => {
        if (cancelled) return;
        setData(j);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, days]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm">
            <DollarSign className="size-4 text-emerald-600" />
            Revenue attributed to MIA
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Last {days} days · Joins POS orders to MIA campaigns via
            <code className="mx-1 rounded bg-muted px-1 py-0.5 text-[10px]">coupon_id</code>
            and inbound UTM tracking.
          </p>
        </div>
        {data?.last_attribution_run_at && (
          <Badge variant="outline" className="font-mono text-[11px]">
            Last run · {new Date(data.last_attribution_run_at).toLocaleString()}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading attributed
            revenue...
          </div>
        )}
        {error && !loading && (
          <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <TriangleAlert className="mt-0.5 size-4 text-amber-700" />
            <div>
              <p className="font-medium">Couldn&apos;t load attribution data</p>
              <p className="text-xs text-amber-900/80">{error}</p>
            </div>
          </div>
        )}
        {data && !loading && data.empty && (
          <div className="rounded-md border border-dashed border-border bg-muted/30 p-5 text-center text-sm">
            <DollarSign className="mx-auto mb-2 size-6 text-muted-foreground/40" />
            <p className="font-medium">No attributed revenue yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.empty_reason}
            </p>
          </div>
        )}
        {data && !loading && !data.empty && (
          <div className="grid gap-3 sm:grid-cols-4">
            <AttribTile
              label="Orders"
              value={formatNumber(data.totals.orders)}
              accent="emerald"
            />
            <AttribTile
              label="Gross revenue"
              value={formatCurrency(data.totals.gross_revenue)}
              accent="emerald"
            />
            <AttribTile
              label="Net revenue"
              value={formatCurrency(data.totals.net_revenue)}
              accent="emerald"
              emphasised
            />
            <AttribTile
              label="Unique customers"
              value={formatNumber(data.totals.unique_customers)}
            />
            <div className="sm:col-span-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium uppercase tracking-wider text-foreground/70">
                  Attribution breakdown:
                </span>
                {Object.entries(data.by_method).map(([method, m]) => (
                  <Badge key={method} variant="outline" className="font-mono text-[11px]">
                    {method === "coupon_id_join"
                      ? "By coupon"
                      : method === "referral_code_join"
                        ? "By UTM / referral"
                        : method}
                    {" · "}
                    {m.orders} orders · {formatCurrency(m.net_revenue)}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AttribTile({
  label,
  value,
  accent,
  emphasised,
}: {
  label: string;
  value: string;
  accent?: "emerald";
  emphasised?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-md border p-3",
        accent === "emerald"
          ? "border-emerald-200 bg-emerald-50/60"
          : "border-border bg-background/60",
        emphasised && "ring-2 ring-emerald-300/60",
      )}
    >
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 text-xl font-semibold tabular-nums",
          accent === "emerald" && "text-emerald-700",
        )}
      >
        {value}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Live engagement (clicks + POS attribution) — fed by the campaign-performance API
// ---------------------------------------------------------------------------

function LiveEngagementCard({ performance }: { performance: BranchPerformance | null }) {
  if (!performance) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex items-center gap-3 p-4 text-sm text-muted-foreground">
          <Activity className="size-4" />
          Live engagement metrics will appear here once your first campaign sends
          and customers tap the link.
        </CardContent>
      </Card>
    );
  }

  const s = performance.summary;
  const ctr = s.overall_click_through_rate;
  const hasClickData = s.total_clicks > 0;
  const hasOrderData = s.attributed_orders > 0;

  return (
    <Card className="anim-fade-up accent-glow border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between gap-2 text-base font-semibold">
          <span className="flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" />
            Live engagement
          </span>
          <span className="text-[11px] font-normal text-muted-foreground">
            past {performance.lookback_days} days · {formatNumber(s.total_campaigns)} campaign
            {s.total_campaigns === 1 ? "" : "s"} · {formatNumber(s.dispatched)} dispatched live
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <LiveMetricTile
            icon={<Mail className="size-4" />}
            label="Messages delivered"
            value={formatNumber(s.total_delivered)}
            sub={
              s.total_delivered === 0
                ? "No messages dispatched yet in this window"
                : "SMS + email handed off to providers"
            }
            tone="info"
          />
          <LiveMetricTile
            icon={<MessageSquare className="size-4" />}
            label="Customers who clicked"
            value={formatNumber(s.unique_clickers)}
            sub={
              hasClickData
                ? `${formatNumber(s.total_clicks)} total clicks`
                : "Tracker armed — waiting for first tap"
            }
            tone={hasClickData ? "good" : "neutral"}
            highlight={hasClickData}
          />
          <LiveMetricTile
            icon={<Activity className="size-4" />}
            label="Click-through rate"
            value={ctr == null ? "—" : formatPercent(ctr)}
            sub={
              ctr == null
                ? "Will compute once delivered ≥ 1"
                : ctr >= 0.05
                ? "Healthy engagement"
                : ctr >= 0.01
                ? "Typical SMS engagement"
                : "Below typical — review copy or segments"
            }
            tone={ctr != null && ctr >= 0.05 ? "good" : ctr != null && ctr >= 0.01 ? "info" : "neutral"}
          />
          <LiveMetricTile
            icon={<Crown className="size-4" />}
            label="Attributed orders"
            value={formatNumber(s.attributed_orders)}
            sub={
              hasOrderData
                ? `${formatCurrency(s.attributed_revenue)} revenue captured`
                : "Needs MIA coupons minted in POS"
            }
            tone={hasOrderData ? "good" : "neutral"}
            highlight={hasOrderData}
          />
        </div>
        {!hasOrderData && (
          <p className="mt-3 rounded-md border border-dashed border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground">Note on attribution:</span> MIA mints
            per-campaign coupon codes like <code className="font-mono">MIA6574H</code>.
            Order attribution turns on as soon as those codes appear in the POS
            <code className="font-mono"> coupon</code> table — until then click-through is the
            cleanest signal we can show.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function LiveMetricTile({
  icon,
  label,
  value,
  sub,
  tone = "neutral",
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone?: "neutral" | "good" | "warn" | "info";
  highlight?: boolean;
}) {
  const toneAccent: Record<NonNullable<typeof tone>, string> = {
    neutral: "bg-muted text-muted-foreground",
    good: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warn: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  };
  return (
    <div
      className={cn(
        "rounded-lg border bg-background/60 p-3 transition",
        highlight ? "border-primary/30 shadow-sm" : "border-border",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <div className={cn("grid size-7 shrink-0 place-items-center rounded-md", toneAccent[tone])}>
          {icon}
        </div>
      </div>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {sub && <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Filter bar
// ---------------------------------------------------------------------------

function FilterBar({
  range,
  statusFilter,
  totalCampaigns,
  filteredCount,
  onRangeChange,
  onStatusChange,
}: {
  range: RangeKey;
  statusFilter: BusinessCampaignStatus | "all";
  totalCampaigns: number;
  filteredCount: number;
  onRangeChange: (r: RangeKey) => void;
  onStatusChange: (s: BusinessCampaignStatus | "all") => void;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Filter className="size-3.5" />
            Time range
          </span>
          <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-background p-1">
            {RANGE_OPTIONS.map((opt) => {
              const active = opt.id === range;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onRangeChange(opt.id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                  aria-pressed={active}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Showing <span className="font-medium text-foreground">{formatNumber(filteredCount)}</span> of{" "}
            {formatNumber(totalCampaigns)} campaigns
          </span>
          {statusFilter !== "all" && (
            <Button size="sm" variant="ghost" onClick={() => onStatusChange("all")}>
              <X className="mr-1 size-3.5" />
              Clear status filter
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// KPI tiles
// ---------------------------------------------------------------------------

interface ComputedStats {
  totalCampaigns: number;
  customersAnalyzed: number;
  customersApproved: number;
  customersBlocked: number;
  smsCount: number;
  emailCount: number;
  approvalRate: number;
  reachRate: number;
  triggerCounts: Record<string, number>;
  outcomeCounts: Record<BusinessCampaignStatus, number>;
  segmentReach: Record<string, number>;
  segmentCustomers: Record<string, number>;
}

function computeStats(campaigns: BusinessCampaign[]): ComputedStats {
  const stats: ComputedStats = {
    totalCampaigns: campaigns.length,
    customersAnalyzed: 0,
    customersApproved: 0,
    customersBlocked: 0,
    smsCount: 0,
    emailCount: 0,
    approvalRate: 0,
    reachRate: 0,
    triggerCounts: {},
    outcomeCounts: {
      approved_test: 0,
      ready_for_review: 0,
      generating: 0,
      no_offer: 0,
      blocked: 0,
      draft: 0,
    },
    segmentReach: {},
    segmentCustomers: {},
  };

  for (const c of campaigns) {
    stats.customersAnalyzed += c.audienceSize;
    stats.smsCount += c.smsCount;
    stats.emailCount += c.emailCount;
    stats.triggerCounts[c.triggerType] = (stats.triggerCounts[c.triggerType] || 0) + 1;
    stats.outcomeCounts[c.status] = (stats.outcomeCounts[c.status] || 0) + 1;
    for (const [seg, count] of Object.entries(c.segmentSummary || {})) {
      stats.segmentCustomers[seg] = (stats.segmentCustomers[seg] || 0) + count;
      stats.segmentReach[seg] = (stats.segmentReach[seg] || 0) + 1;
    }
  }

  // Approved campaigns reach their full audience; pending/rejected do not.
  const approvedCampaigns = campaigns.filter((c) => c.status === "approved_test");
  stats.customersApproved = approvedCampaigns.reduce((sum, c) => sum + c.audienceSize, 0);

  const couldHaveApproved = campaigns.filter(
    (c) => c.status === "approved_test" || c.status === "ready_for_review",
  ).length;
  stats.approvalRate = couldHaveApproved === 0 ? 0 : approvedCampaigns.length / couldHaveApproved;
  stats.reachRate =
    stats.customersAnalyzed === 0 ? 0 : stats.customersApproved / stats.customersAnalyzed;

  return stats;
}

function TriggerFilterBar({
  options,
  selected,
  onToggle,
  onClear,
}: {
  options: Array<[string, number]>;
  selected: Set<string>;
  onToggle: (t: string) => void;
  onClear: () => void;
}) {
  return (
    <Card className="anim-fade-up">
      <CardContent className="flex flex-wrap items-center gap-2 p-4">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Trigger
        </span>
        {options.map(([t, n]) => {
          const active = selected.has(t);
          return (
            <button
              key={t}
              type="button"
              onClick={() => onToggle(t)}
              className={cn(
                "transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-full",
                active ? "" : "opacity-70 hover:opacity-100",
              )}
              aria-pressed={active}
              title={active ? "Click to remove from filter" : "Click to filter to this trigger only"}
            >
              <span className="inline-flex items-center gap-1">
                <TriggerBadge triggerType={t} variant="chip" />
                <span className="rounded-full bg-background/80 px-1 text-[10px] font-medium text-muted-foreground">
                  {n}
                </span>
              </span>
            </button>
          );
        })}
        {selected.size > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="ml-auto h-7 px-2 text-xs"
          >
            <X className="mr-1 size-3" />
            Clear filter
          </Button>
        )}
        {selected.size === 0 && (
          <span className="ml-auto text-[11px] text-muted-foreground">
            click a trigger to filter the campaign list
          </span>
        )}
      </CardContent>
    </Card>
  );
}

function KpiTiles({ stats }: { stats: ComputedStats }) {
  return (
    <div className="stagger-children grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <KpiTile
        icon={<BarChart3 className="size-4" />}
        label="Campaigns"
        value={formatNumber(stats.totalCampaigns)}
        sub={
          stats.totalCampaigns === 0
            ? "No activity in this range"
            : `${stats.smsCount + stats.emailCount} message${stats.smsCount + stats.emailCount === 1 ? "" : "s"} drafted`
        }
        highlight
      />
      <KpiTile
        icon={<Users className="size-4" />}
        label="Customers analyzed"
        value={formatNumber(stats.customersAnalyzed)}
        sub={
          stats.customersAnalyzed === 0
            ? "Run intelligence refresh to populate"
            : "Across all targeted segments"
        }
        tone="info"
      />
      <KpiTile
        icon={<CheckCircle2 className="size-4" />}
        label="Reached after approval"
        value={formatNumber(stats.customersApproved)}
        sub={
          stats.customersAnalyzed === 0
            ? "—"
            : `${formatPercent(stats.reachRate)} of analyzed`
        }
        tone="good"
      />
      <KpiTile
        icon={<ShieldCheck className="size-4" />}
        label="Approval rate"
        value={formatPercent(stats.approvalRate)}
        sub={`${stats.outcomeCounts.approved_test} approved · ${stats.outcomeCounts.ready_for_review} pending`}
        tone={stats.approvalRate >= 0.5 ? "good" : "warn"}
      />
    </div>
  );
}

function KpiTile({
  icon,
  label,
  value,
  sub,
  tone = "neutral",
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone?: "neutral" | "good" | "warn" | "info";
  highlight?: boolean;
}) {
  const toneAccent: Record<NonNullable<typeof tone>, string> = {
    neutral: "bg-primary/10 text-primary",
    good: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warn: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  };
  return (
    <Card
      className={cn(
        "anim-fade-up card-lift relative overflow-hidden",
        highlight && "accent-glow border-primary/20",
      )}
    >
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
          {sub && <p className="line-clamp-1 text-[11px] text-muted-foreground">{sub}</p>}
        </div>
        <div className={cn("grid size-10 shrink-0 place-items-center rounded-lg", toneAccent[tone])}>
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Segment breakdown — donut + legend
// ---------------------------------------------------------------------------

function SegmentBreakdown({ stats }: { stats: ComputedStats }) {
  const entries = Object.entries(stats.segmentCustomers).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  entries.sort((a, b) => b[1] - a[1]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Users className="size-4 text-muted-foreground" />
          Customer segments targeted
        </CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <EmptyState message="No segments targeted in this range yet." />
        ) : (
          <div className="grid gap-6 sm:grid-cols-[140px_1fr] sm:items-center">
            <Donut entries={entries} total={total} />
            <ul className="space-y-2">
              {entries.map(([seg, count]) => {
                const meta = SEGMENT_LABELS[seg] || { label: seg, color: "text-foreground" };
                const pct = total === 0 ? 0 : count / total;
                return (
                  <li key={seg} className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn("inline-block size-2.5 rounded-full", segmentDotClass(seg))}
                        aria-hidden
                      />
                      <span className={cn("font-medium", meta.color)}>{meta.label}</span>
                    </div>
                    <span className="tabular-nums text-muted-foreground">
                      {formatNumber(count)} <span className="text-[11px]">({formatPercent(pct)})</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Donut({ entries, total }: { entries: [string, number][]; total: number }) {
  const size = 140;
  const stroke = 22;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;

  let cumulative = 0;
  return (
    <div className="relative">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted/40"
        />
        {entries.map(([seg, count]) => {
          const fraction = total === 0 ? 0 : count / total;
          const length = circ * fraction;
          const offset = circ * cumulative;
          cumulative += fraction;
          return (
            <circle
              key={seg}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="currentColor"
              strokeWidth={stroke}
              strokeDasharray={`${length} ${circ - length}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              className={segmentStrokeClass(seg)}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-2xl font-semibold tabular-nums">{formatNumber(total)}</p>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">customers</p>
      </div>
    </div>
  );
}

function segmentStrokeClass(seg: string): string {
  switch (seg) {
    case "VIP":
      return "text-amber-500";
    case "LOYAL":
      return "text-emerald-500";
    case "REGULAR":
      return "text-sky-500";
    case "NEW":
      return "text-pink-500";
    case "OCCASIONAL":
      return "text-violet-500";
    case "AT_RISK":
      return "text-orange-500";
    case "LOST":
      return "text-rose-500";
    default:
      return "text-muted-foreground";
  }
}

function segmentDotClass(seg: string): string {
  switch (seg) {
    case "VIP":
      return "bg-amber-500";
    case "LOYAL":
      return "bg-emerald-500";
    case "REGULAR":
      return "bg-sky-500";
    case "NEW":
      return "bg-pink-500";
    case "OCCASIONAL":
      return "bg-violet-500";
    case "AT_RISK":
      return "bg-orange-500";
    case "LOST":
      return "bg-rose-500";
    default:
      return "bg-muted-foreground";
  }
}

// ---------------------------------------------------------------------------
// Outcome breakdown — segmented horizontal bar
// ---------------------------------------------------------------------------

function OutcomeBreakdown({ stats }: { stats: ComputedStats }) {
  const total = stats.totalCampaigns;
  // Note: `key` is typed as plain `string` rather than `BusinessCampaignStatus`
  // because TypeScript's literal-narrowing through `.filter(...)` on an
  // explicitly-typed array literal doesn't always retain the narrow type.
  // The string is only used for React keys + icon lookup, no logical impact.
  const items: Array<{
    key: string;
    label: string;
    count: number;
    barClass: string;
    chipClass: string;
    icon: React.ReactNode;
  }> = [
    {
      key: "approved_test",
      label: "Approved",
      count: stats.outcomeCounts.approved_test,
      barClass: "bg-emerald-500",
      chipClass: TONE_CHIP.good,
      icon: <CheckCircle2 className="size-3.5" />,
    },
    {
      key: "ready_for_review",
      label: "Pending approval",
      count: stats.outcomeCounts.ready_for_review,
      barClass: "bg-amber-500",
      chipClass: TONE_CHIP.warn,
      icon: <Clock className="size-3.5" />,
    },
    {
      key: "no_offer",
      label: "Skipped",
      count: stats.outcomeCounts.no_offer,
      barClass: "bg-muted-foreground/40",
      chipClass: TONE_CHIP.neutral,
      icon: <Activity className="size-3.5" />,
    },
    {
      key: "blocked",
      label: "Blocked",
      count: stats.outcomeCounts.blocked,
      barClass: "bg-destructive",
      chipClass: TONE_CHIP.bad,
      icon: <ShieldAlert className="size-3.5" />,
    },
    {
      key: "generating",
      label: "Generating",
      count: stats.outcomeCounts.generating,
      barClass: "bg-sky-500",
      chipClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25",
      icon: <Sparkles className="size-3.5" />,
    },
  ].filter((i) => i.count > 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <ShieldCheck className="size-4 text-muted-foreground" />
          Decision outcomes
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState message="No decisions to summarise yet." />
        ) : (
          <div className="space-y-3">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
              {items.map((it) => {
                const pct = total === 0 ? 0 : it.count / total;
                return (
                  <span
                    key={it.key}
                    className={cn("block transition", it.barClass)}
                    style={{ width: `${pct * 100}%` }}
                    title={`${it.label}: ${it.count}`}
                  />
                );
              })}
            </div>
            <ul className="space-y-2">
              {items.map((it) => {
                const pct = total === 0 ? 0 : it.count / total;
                return (
                  <li key={it.key} className="flex items-center justify-between gap-2 text-sm">
                    <Badge variant="outline" className={cn("gap-1.5", it.chipClass)}>
                      {it.icon}
                      {it.label}
                    </Badge>
                    <span className="tabular-nums text-muted-foreground">
                      {formatNumber(it.count)}{" "}
                      <span className="text-[11px]">({formatPercent(pct)})</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Campaign log
// ---------------------------------------------------------------------------

function CampaignLogTable({
  campaigns,
  branchName,
  branchTimezone,
}: {
  campaigns: BusinessCampaign[];
  branchName: string;
  branchTimezone: string;
}) {
  void branchName;
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 text-base font-semibold">
          <span className="flex items-center gap-2">
            <BarChart3 className="size-4 text-muted-foreground" />
            Campaign log
          </span>
          <span className="text-xs font-normal text-muted-foreground">
            {formatNumber(campaigns.length)} campaign{campaigns.length === 1 ? "" : "s"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        {campaigns.length === 0 ? (
          <div className="px-4 pb-4">
            <EmptyState
              message="No campaigns in this range."
              hint="Try a longer time window or clear filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/60">
                  <TableHead className="min-w-[260px]">Campaign</TableHead>
                  <TableHead>When</TableHead>
                  <TableHead className="text-right">Audience</TableHead>
                  <TableHead>Channels</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((c) => {
                  const segmentEntries = Object.entries(c.segmentSummary || {})
                    .filter(([, v]) => v > 0)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3);
                  return (
                    <TableRow
                      key={c.id}
                      className="group transition-colors hover:bg-accent/30"
                    >
                      <TableCell>
                        <p className="line-clamp-1 font-medium">{cleanTitle(c.title)}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <TriggerBadge triggerType={c.triggerType} variant="chip" />
                          {segmentEntries.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="flex flex-wrap gap-1">
                                {segmentEntries.map(([seg, count]) => (
                                  <span key={seg} className="inline-flex items-center gap-1">
                                    <span
                                      className={cn(
                                        "inline-block size-1.5 rounded-full",
                                        segmentDotClass(seg),
                                      )}
                                      aria-hidden
                                    />
                                    {SEGMENT_LABELS[seg]?.label || seg}
                                    <span className="text-[10px] tabular-nums">{count}</span>
                                  </span>
                                ))}
                              </span>
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatRelative(c.createdAt)}
                        <p className="text-[10px]">
                          {formatRestaurantDateTime(c.createdAt, branchTimezone)}
                        </p>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <span className="font-medium">{formatNumber(c.audienceSize)}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {c.smsCount > 0 && (
                            <Badge variant="outline" className="gap-1">
                              <MessageSquare className="size-3" />
                              {c.smsCount}
                            </Badge>
                          )}
                          {c.emailCount > 0 && (
                            <Badge variant="outline" className="gap-1">
                              <Mail className="size-3" />
                              {c.emailCount}
                            </Badge>
                          )}
                          {c.smsCount === 0 && c.emailCount === 0 && (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusPill status={c.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          asChild
                          size="sm"
                          variant="ghost"
                          className="opacity-70 transition-opacity group-hover:opacity-100"
                        >
                          <Link href={`/studio/campaigns/${encodeURIComponent(c.id)}`}>
                            Open{" "}
                            <ArrowRight className="ml-1 size-3.5 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({ message, hint }: { message: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border py-10 text-center">
      <p className="text-sm font-medium">{message}</p>
      {hint && <p className="max-w-sm text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function cleanTitle(title: string): string {
  // Defensive guard for legacy records where text encoding got mangled.
  if (!title) return "Campaign";
  const trimmed = title.trim();
  if (!trimmed) return "Campaign";
  // Replace U+FFFD replacement-character with em-dash so investor demos
  // don't show �. Also collapse stray "?" suspected to be em-dash mangling.
  return trimmed
    .replace(/\uFFFD/g, "—")
    .replace(/ \? /g, " — ");
}

function formatRelative(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "—";
  const diffSec = (Date.now() - t) / 1000;
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 7 * 86400) return `${Math.floor(diffSec / 86400)}d ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}
