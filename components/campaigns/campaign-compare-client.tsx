"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  GitCompare,
  Loader2,
  Minus,
  MousePointerClick,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";

import { Reveal, SpotlightCard, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/badge";
import {
  InvestorCard,
  InvestorCardContent,
  InvestorCardHeader,
  InvestorCardTitle,
} from "@/components/ui/investor-card";
import { CountUp } from "@/components/ui/count-up";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { BusinessCampaign } from "@/lib/business/types";
import { formatRestaurantDateTime } from "@/lib/utils/format";

interface DecisionSummary {
  decision_id: string;
  branch_id: string;
  trigger_type: string;
  created_at: string;
  offer_description: string | null;
  coupon_code: string | null;
  audience_size: number;
  sms_opt_in_count: number;
  email_opt_in_count: number;
  clicked_count: number;
  ordered_count: number;
  revenue_attributed: number;
  execution: Record<string, unknown>;
}

interface CompareResponse {
  a: DecisionSummary;
  b: DecisionSummary;
  overlap: { count: number; customer_ids: string[]; only_a_count: number; only_b_count: number };
  delta: {
    audience: number;
    clicked: number;
    ordered: number;
    revenue: number;
    click_rate_a: number | null;
    click_rate_b: number | null;
    order_rate_a: number | null;
    order_rate_b: number | null;
  };
}

function formatMoney(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function formatPct(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `${(n * 100).toFixed(1)}%`;
}

export function CampaignCompareClient({
  campaigns,
  branchTimezone,
}: {
  campaigns: BusinessCampaign[];
  branchTimezone: string;
}) {
  const sorted = useMemo(
    () =>
      [...campaigns].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [campaigns],
  );
  const [aId, setAId] = useState<string>(sorted[0]?.id || "");
  const [bId, setBId] = useState<string>(sorted[1]?.id || "");
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!aId || !bId || aId === bId) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams({ a: aId, b: bId });
    fetch(`/api/proxy/decisions/compare?${qs.toString()}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          const body = await r.json().catch(() => ({}));
          throw new Error(body?.detail || `${r.status}`);
        }
        return r.json();
      })
      .then((j) => {
        if (!cancelled) setData(j as CompareResponse);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [aId, bId]);

  if (sorted.length < 2) {
    return (
      <InvestorCard className="surface">
        <InvestorCardContent className="grid place-items-center gap-3 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <GitCompare className="size-5" />
          </span>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            You need at least 2 campaigns to compare. Generate one or two more from the{" "}
            <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs">Create campaign</span>{" "}
            page and they&apos;ll show up here.
          </p>
        </InvestorCardContent>
      </InvestorCard>
    );
  }

  return (
    <div className="space-y-6">
      <Reveal direction="up">
        <SpotlightCard className="surface relative overflow-hidden rounded-2xl border border-border/50">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-50">
            <div className="aurora-field" />
          </div>
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary/80">
                A/B comparison
              </p>
              <h2 className="mt-1.5 flex items-center gap-2 text-lg font-semibold tracking-tight">
                <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-brand text-white shadow-sm shadow-primary/25">
                  <GitCompare className="size-4" />
                </span>
                Compare two campaigns
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Pick any two campaigns to see audience overlap, ROI delta, and click + order rates side-by-side.
              </p>
            </div>
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              <CampaignPicker
                label="Campaign A"
                value={aId}
                onChange={setAId}
                campaigns={sorted}
                branchTimezone={branchTimezone}
              />
              <span className="grid size-7 shrink-0 place-items-center self-center rounded-full border border-border/60 bg-muted/40 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                vs
              </span>
              <CampaignPicker
                label="Campaign B"
                value={bId}
                onChange={setBId}
                campaigns={sorted.filter((c) => c.id !== aId)}
                branchTimezone={branchTimezone}
              />
            </div>
          </div>
        </SpotlightCard>
      </Reveal>

      {loading && (
        <InvestorCard className="surface">
          <InvestorCardContent className="flex items-center gap-3 p-6 text-sm text-muted-foreground">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <Loader2 className="size-4 animate-spin" />
            </span>
            <span>Computing the diff between both campaigns…</span>
          </InvestorCardContent>
        </InvestorCard>
      )}

      {error && (
        <InvestorCard className="surface border-destructive/30">
          <InvestorCardContent className="flex items-center gap-3 p-6 text-sm text-destructive">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-destructive/10">
              <AlertTriangle className="size-4" />
            </span>
            <span>Compare failed: {error}</span>
          </InvestorCardContent>
        </InvestorCard>
      )}

      {!loading && !error && data && (
        <>
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.07}>
            <DeltaTile
              icon={<Users className="size-4" />}
              label="Audience size"
              a={data.a.audience_size}
              b={data.b.audience_size}
              delta={data.delta.audience}
              format={(n) => n.toLocaleString()}
            />
            <DeltaTile
              icon={<MousePointerClick className="size-4" />}
              label="Clicked"
              a={data.a.clicked_count}
              b={data.b.clicked_count}
              delta={data.delta.clicked}
              subA={`${formatPct(data.delta.click_rate_a)} click rate`}
              subB={`${formatPct(data.delta.click_rate_b)} click rate`}
              format={(n) => n.toLocaleString()}
            />
            <DeltaTile
              icon={<ShoppingBag className="size-4" />}
              label="Orders placed"
              a={data.a.ordered_count}
              b={data.b.ordered_count}
              delta={data.delta.ordered}
              subA={`${formatPct(data.delta.order_rate_a)} order rate`}
              subB={`${formatPct(data.delta.order_rate_b)} order rate`}
              format={(n) => n.toLocaleString()}
            />
            <DeltaTile
              icon={<Wallet className="size-4" />}
              label="Revenue attributed"
              a={data.a.revenue_attributed}
              b={data.b.revenue_attributed}
              delta={data.delta.revenue}
              format={formatMoney}
            />
          </Stagger>

          <Reveal direction="up">
            <InvestorCard className="surface overflow-hidden">
              <InvestorCardHeader className="border-b border-border/60 pb-3">
                <InvestorCardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Sparkles className="size-4" />
                  </span>
                  Audience overlap
                </InvestorCardTitle>
              </InvestorCardHeader>
              <InvestorCardContent className="grid gap-4 p-5 sm:grid-cols-3">
                <OverlapTile
                  label="In both campaigns"
                  count={data.overlap.count}
                  tone="amber"
                  hint="Customers MIA targeted twice. Watch for fatigue."
                />
                <OverlapTile
                  label="Only Campaign A"
                  count={data.overlap.only_a_count}
                  tone="sky"
                  hint="Targeted by A but not B."
                />
                <OverlapTile
                  label="Only Campaign B"
                  count={data.overlap.only_b_count}
                  tone="emerald"
                  hint="Targeted by B but not A."
                />
              </InvestorCardContent>
            </InvestorCard>
          </Reveal>

          <Stagger className="grid gap-4 lg:grid-cols-2" gap={0.1}>
            <StaggerItem className="h-full">
              <DecisionCard summary={data.a} label="Campaign A" branchTimezone={branchTimezone} />
            </StaggerItem>
            <StaggerItem className="h-full">
              <DecisionCard summary={data.b} label="Campaign B" branchTimezone={branchTimezone} />
            </StaggerItem>
          </Stagger>
        </>
      )}
    </div>
  );
}

function CampaignPicker({
  label,
  value,
  onChange,
  campaigns,
  branchTimezone,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  campaigns: BusinessCampaign[];
  branchTimezone: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-[260px]">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {campaigns.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            <span className="line-clamp-1 max-w-[220px] text-sm">
              {c.title || c.triggerType}
            </span>
            <span className="block text-[10px] text-muted-foreground">
              {formatRestaurantDateTime(c.createdAt, branchTimezone)}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DeltaTile({
  icon,
  label,
  a,
  b,
  delta,
  subA,
  subB,
  format,
}: {
  icon: React.ReactNode;
  label: string;
  a: number;
  b: number;
  delta: number;
  subA?: string;
  subB?: string;
  format: (n: number) => string;
}) {
  const positive = delta > 0;
  const negative = delta < 0;
  const tone = positive ? "emerald" : negative ? "rose" : "slate";
  const toneClass: Record<string, string> = {
    emerald: "border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-700 dark:text-emerald-400",
    rose: "border-rose-500/30 bg-rose-500/[0.06] text-rose-700 dark:text-rose-400",
    slate: "border-border bg-muted/40 text-muted-foreground",
  };
  // delta = B − A: a positive delta means B is ahead on this metric.
  const aWins = negative;
  const bWins = positive;
  const isCurrency = format(0).startsWith("$");
  const winnerSide =
    "relative rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-2.5 ring-1 ring-emerald-500/20";
  const loserSide = "rounded-xl border border-transparent p-2.5";
  return (
    <StaggerItem className="h-full">
      <SpotlightCard className="surface card-lift h-full overflow-hidden rounded-2xl">
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium uppercase tracking-wider text-muted-foreground">
              <span className="grid size-6 place-items-center rounded-md bg-primary/10 text-primary">{icon}</span>
              {label}
            </span>
            <Badge variant="outline" className={`gap-1 text-[10px] ${toneClass[tone]}`}>
              {positive ? <ArrowUp className="size-3" /> : negative ? <ArrowDown className="size-3" /> : <Minus className="size-3" />}
              {format(Math.abs(delta))}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className={aWins ? winnerSide : loserSide}>
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                A
                {aWins && <Trophy className="size-3 text-emerald-600 dark:text-emerald-400" />}
              </p>
              <p className={`text-xl font-bold tabular-nums ${aWins ? "text-emerald-700 dark:text-emerald-300" : ""}`}>
                <CountUp value={a} format={isCurrency ? "currency" : undefined} />
              </p>
              {subA && <p className="mt-0.5 text-[10px] text-muted-foreground">{subA}</p>}
            </div>
            <div className={bWins ? winnerSide : loserSide}>
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                B
                {bWins && <Trophy className="size-3 text-emerald-600 dark:text-emerald-400" />}
              </p>
              <p className={`text-xl font-bold tabular-nums ${bWins ? "text-emerald-700 dark:text-emerald-300" : ""}`}>
                <CountUp value={b} format={isCurrency ? "currency" : undefined} />
              </p>
              {subB && <p className="mt-0.5 text-[10px] text-muted-foreground">{subB}</p>}
            </div>
          </div>
        </div>
      </SpotlightCard>
    </StaggerItem>
  );
}

function OverlapTile({
  label,
  count,
  tone,
  hint,
}: {
  label: string;
  count: number;
  tone: "amber" | "sky" | "emerald";
  hint: string;
}) {
  const toneClass: Record<string, string> = {
    amber: "border-amber-500/30 bg-amber-500/[0.05] text-amber-700 dark:text-amber-300",
    sky: "border-sky-500/30 bg-sky-500/[0.05] text-sky-700 dark:text-sky-300",
    emerald: "border-emerald-500/30 bg-emerald-500/[0.05] text-emerald-700 dark:text-emerald-300",
  };
  const dotClass: Record<string, string> = {
    amber: "bg-amber-500",
    sky: "bg-sky-500",
    emerald: "bg-emerald-500",
  };
  return (
    <div className={`card-lift rounded-2xl border p-5 ${toneClass[tone]}`}>
      <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        <span className={`size-1.5 rounded-full ${dotClass[tone]}`} />
        {label}
      </p>
      <p className="mt-1.5 text-3xl font-bold tabular-nums text-foreground">
        <CountUp value={count} />
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function DecisionCard({
  summary,
  label,
  branchTimezone,
}: {
  summary: DecisionSummary;
  label: string;
  branchTimezone: string;
}) {
  return (
    <InvestorCard className="surface h-full">
      <InvestorCardHeader className="border-b border-border/60 pb-3">
        <InvestorCardTitle className="flex items-center justify-between gap-2 text-sm font-semibold">
          <span className="inline-flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-md bg-primary/10 text-[10px] font-bold text-primary">
              {label.endsWith("B") ? "B" : "A"}
            </span>
            {label}
          </span>
          <Badge variant="outline" className="font-mono text-[10px]">{summary.decision_id.slice(0, 16)}…</Badge>
        </InvestorCardTitle>
      </InvestorCardHeader>
      <InvestorCardContent className="space-y-2 text-sm">
        <Row label="Trigger" value={summary.trigger_type || "—"} />
        <Row label="Created" value={formatRestaurantDateTime(summary.created_at, branchTimezone)} />
        <Row label="Offer" value={summary.offer_description || "—"} />
        <Row label="Coupon" value={summary.coupon_code || "—"} mono />
        <Row label="SMS opt-in" value={summary.sms_opt_in_count.toLocaleString()} />
        <Row label="Email opt-in" value={summary.email_opt_in_count.toLocaleString()} />
      </InvestorCardContent>
    </InvestorCard>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/40 py-1.5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-sm ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}
