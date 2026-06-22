import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Clock,
  Crown,
  Database,
  Flame,
  Heart,
  Sparkles,
  Target,
  TrendingDown,
  Users,
} from "lucide-react";
import type { ComponentType } from "react";

import { Reveal } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  formatNumber,
  formatRestaurantDateTime,
} from "@/lib/utils/format";
import type { PulseSkipped, PulseSuggestion, TodayPlan } from "@/lib/api/today-plan";

/**
 * Map our internal segment keys to a friendly icon. Falls back to a generic
 * sparkle when a future segment ships before the icon table is updated.
 */
const SEGMENT_ICON: Record<string, ComponentType<{ className?: string }>> = {
  VIP: Crown,
  LOYAL: Heart,
  REGULAR: Users,
  NEW: Sparkles,
  OCCASIONAL: CircleDashed,
  AT_RISK: Flame,
  LOST: TrendingDown,
};

const URGENCY_STYLES: Record<PulseSuggestion["urgency"], string> = {
  high: "border-amber-500/40 bg-amber-500/5",
  medium: "border-primary/30 bg-primary/[0.03]",
  low: "border-border bg-background",
};

const URGENCY_PILL: Record<PulseSuggestion["urgency"], string> = {
  high: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  medium: "bg-primary/10 text-primary border-primary/25",
  low: "bg-muted text-muted-foreground border-border",
};

const URGENCY_LABEL: Record<PulseSuggestion["urgency"], string> = {
  high: "High priority",
  medium: "Worth doing",
  low: "Optional",
};

export function TodayPlanCard({ plan }: { plan: TodayPlan }) {
  const generatedAt = formatRestaurantDateTime(plan.generated_at, plan.branch_timezone);
  const hasSuggestions = plan.suggestions.length > 0;

  return (
    <Reveal direction="up">
      <Card className="surface card-lift relative overflow-hidden rounded-2xl border-primary/30">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-50">
          <div className="aurora-field" />
        </div>
        <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-white shadow-md shadow-primary/25 ring-1 ring-black/5">
              <Target className="size-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-semibold tracking-tight">Today&apos;s MIA Plan</CardTitle>
              <p className="text-xs text-muted-foreground">
                {plan.branch_name} · refreshed {generatedAt}
              </p>
            </div>
          </div>
          <PlanSummaryStats plan={plan} />
        </CardHeader>

        <CardContent className="space-y-5">
          {hasSuggestions ? (
            <SuggestionsGrid suggestions={plan.suggestions} />
          ) : (
            <NothingToDoState plan={plan} />
          )}

          {plan.skipped.length > 0 && (
            <>
              <Separator />
              <SkippedBlock skipped={plan.skipped} />
            </>
          )}

          <Separator />
          <LookedAtPanel plan={plan} />
        </CardContent>
      </Card>
    </Reveal>
  );
}

function PlanSummaryStats({ plan }: { plan: TodayPlan }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <Badge variant="outline" className="gap-1.5 rounded-full">
        <Users className="size-3.5" />
        {formatNumber(plan.summary.total_customers)} customers
      </Badge>
      {plan.summary.actionable_segments > 0 && (
        <Badge variant="outline" className="gap-1.5 rounded-full border-primary/30 bg-primary/5 text-primary">
          <Sparkles className="size-3.5" />
          {plan.summary.actionable_segments} suggestion
          {plan.summary.actionable_segments === 1 ? "" : "s"}
        </Badge>
      )}
      {plan.summary.skipped_segments > 0 && (
        <Badge variant="outline" className="gap-1.5 rounded-full text-muted-foreground">
          <Clock className="size-3.5" />
          {plan.summary.skipped_segments} cooling down
        </Badge>
      )}
    </div>
  );
}

function SuggestionsGrid({ suggestions }: { suggestions: PulseSuggestion[] }) {
  return (
    <div className="stagger-children grid gap-3 lg:grid-cols-2">
      {suggestions.map((s) => (
        <SuggestionCard key={s.archetype} s={s} />
      ))}
    </div>
  );
}

function SuggestionCard({ s }: { s: PulseSuggestion }) {
  const Icon = SEGMENT_ICON[s.segment] || Sparkles;
  return (
    <div
      className={`anim-fade-up card-lift group relative flex flex-col gap-3 rounded-2xl border p-4 ${URGENCY_STYLES[s.urgency]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-10 place-items-center rounded-xl border border-border bg-card text-foreground shadow-sm transition-transform duration-300 group-hover:scale-105">
            <Icon className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="line-clamp-1 text-sm font-semibold leading-tight">{s.title}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {s.label} · {formatNumber(s.customer_count)} customer
              {s.customer_count === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <Badge variant="outline" className={`shrink-0 rounded-full ${URGENCY_PILL[s.urgency]}`}>
          {URGENCY_LABEL[s.urgency]}
        </Badge>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">{s.body}</p>

      <div className="rounded-xl border border-border/60 bg-card/70 p-3 text-xs backdrop-blur-sm">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Suggested offer
        </p>
        <p className="mt-1 font-medium text-foreground">{s.default_offer.description}</p>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button asChild size="sm" className="shine shadow-sm">
          <Link href={s.prefill_url}>
            Generate this campaign{" "}
            <ArrowRight className="ml-1 size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function NothingToDoState({ plan }: { plan: TodayPlan }) {
  const isDataIssue = !plan.looked_at.rfm_summary_present || plan.looked_at.rfm_total_customers === 0;
  return (
    <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-8 text-center">
      <div
        className={`mx-auto grid size-12 place-items-center rounded-full ${
          isDataIssue ? "bg-amber-500/10" : "bg-emerald-500/10"
        }`}
      >
        {isDataIssue ? (
          <AlertCircle className="size-5 text-amber-600 dark:text-amber-400" />
        ) : (
          <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
        )}
      </div>
      <p className="mt-3 text-sm font-medium">
        {isDataIssue
          ? "Customer intelligence isn't ready yet for this restaurant"
          : "No campaigns to run right now"}
      </p>
      <p className="mx-auto mt-1.5 max-w-md text-xs text-muted-foreground">
        {isDataIssue
          ? "MIA needs computed customer segments before it can suggest campaigns. Refresh intelligence data and check back."
          : "Every customer segment is either too small or already received a recent campaign. MIA will check again automatically tomorrow."}
      </p>
      {!isDataIssue && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <CalendarClock className="size-3.5" />
          Next automatic check: tomorrow morning, branch-local time
        </p>
      )}
    </div>
  );
}

function SkippedBlock({ skipped }: { skipped: PulseSkipped[] }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Segments MIA chose to skip today
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {skipped.map((s) => (
          <div
            key={s.segment}
            className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">{s.label}</span>
              <span className="text-[10px] text-muted-foreground">
                {formatNumber(s.customer_count)} customer
                {s.customer_count === 1 ? "" : "s"}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{s.reason}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LookedAtPanel({ plan }: { plan: TodayPlan }) {
  const segments = Object.entries(plan.looked_at.rfm_segment_counts || {});
  return (
    <div className="rounded-xl border border-border/70 bg-muted/20 p-4 text-xs">
      <p className="mb-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        <Database className="size-3.5" />
        What MIA looked at today
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <p className="text-[10px] text-muted-foreground">Customer intelligence</p>
          <p className="mt-0.5 text-foreground">
            {plan.looked_at.rfm_summary_present
              ? `${formatNumber(plan.looked_at.rfm_total_customers)} customers across ${segments.length} segment${segments.length === 1 ? "" : "s"}`
              : "Not available yet"}
          </p>
          {plan.looked_at.rfm_computed_at && (
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              Computed{" "}
              {formatRestaurantDateTime(plan.looked_at.rfm_computed_at, plan.branch_timezone)}
            </p>
          )}
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground">Recent campaigns reviewed</p>
          <p className="mt-0.5 text-foreground">
            {formatNumber(plan.looked_at.decisions_inspected)} decision
            {plan.looked_at.decisions_inspected === 1 ? "" : "s"} · {plan.looked_at.cooldown_days}-day cooldown
          </p>
        </div>
      </div>
      {segments.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {segments
            .sort((a, b) => b[1] - a[1])
            .map(([seg, count]) => (
              <Badge key={seg} variant="outline" className="gap-1 text-[10px]">
                <span className="font-medium">{seg.toLowerCase().replace("_", " ")}</span>
                <span className="text-muted-foreground">{formatNumber(count)}</span>
              </Badge>
            ))}
        </div>
      )}
      {plan.looked_at.notes.length > 0 && (
        <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
          {plan.looked_at.notes.map((note, i) => (
            <li key={i} className="flex gap-1.5">
              <span className="mt-1 inline-block size-1 shrink-0 rounded-full bg-current opacity-50" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
