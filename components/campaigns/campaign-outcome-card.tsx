"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Loader2,
  Mail,
  MessageSquare,
  MousePointerClick,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { TriggerBadge } from "@/components/campaigns/trigger-badge";
import { formatNumber, formatRestaurantDateTime } from "@/lib/utils/format";
import type { Decision } from "@/lib/api/schemas";
import type { BusinessCampaign } from "@/lib/business/types";

interface FunnelStages {
  audience_analysed: number;
  policy_blocked: number;
  policy_block_reasons: Record<string, number>;
  approved: number;
  planned_sms: number;
  planned_email: number;
  sms: { sent: number; delivered: number; failed: number };
  email: { sent: number; delivered: number; opened: number; clicked: number; bounced: number };
  coupon_redeemed: number;
  orders_in_window: number;
  revenue_attributed: number;
  // Added by the funnel endpoint so the card can show HOW revenue matched
  // (coupon vs referral) and when attribution last ran. Optional so older
  // payloads still parse.
  revenue_by_method?: { coupon_id_join: number; click_then_order: number; referral_code_join: number };
  orders_by_method?: { coupon_id_join: number; click_then_order: number; referral_code_join: number };
  attribution_source?: string;
  last_attribution_run_at?: string | null;
}

interface FunnelKpis {
  response_rate: number | null;
  estimated_cost_usd: number;
  time_to_first_order_min: number | null;
  first_order_at: string | null;
}

interface FunnelEmptyState {
  reason: string | null;
  message: string | null;
}

interface FunnelResponse {
  decision_id: string;
  branch_id: string;
  dispatch_mode: string;
  dispatched_at: string | null;
  coupon_code: string | null;
  validity_hours: number;
  validity_window: { start: string; end: string; state: "pending" | "open" | "closed" | "unknown" };
  stages: FunnelStages;
  kpis: FunnelKpis;
  empty_state: FunnelEmptyState;
  generated_at: string;
}

/**
 * Full per-decision conversion funnel.
 *
 * Replaces the previous Wave-1 placeholder ("MIA waits 24 hours...") with
 * real data from the backend `/api/decisions/{id}/funnel` endpoint. The
 * funnel pulls live counts from:
 *   - decision row (audience, policy block reasons)
 *   - `sms_sends` + `email_sends` (delivery, opens, clicks)
 *   - `order` + `coupon` (orders attributed via coupon code in window)
 *
 * Empty-state safe: when no live send has happened, every stage reads 0
 * and a friendly explanation appears below.
 */
export function CampaignOutcomeCard({
  decision,
  campaign,
}: {
  decision: Decision;
  campaign: BusinessCampaign;
}) {
  const [funnel, setFunnel] = useState<FunnelResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFunnel = useCallback(
    (signal?: () => boolean) => {
      setLoading(true);
      fetch(`/api/proxy/decisions/${encodeURIComponent(decision.decision_id)}/funnel`)
        .then(async (r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return (await r.json()) as FunnelResponse;
        })
        .then((data) => {
          if (!signal?.()) {
            setFunnel(data);
            setError(null);
          }
        })
        .catch((e) => {
          if (!signal?.()) setError(String(e));
        })
        .finally(() => {
          if (!signal?.()) setLoading(false);
        });
    },
    [decision.decision_id],
  );

  useEffect(() => {
    let cancelled = false;
    loadFunnel(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadFunnel]);

  // Fall back to decision-envelope data while loading so the card never
  // shows blank state on first paint.
  const targeted = funnel?.stages.audience_analysed ?? decision.customers_targeted ?? campaign.audienceSize ?? 0;
  const approved = funnel?.stages.approved ?? decision.customers_approved ?? 0;
  const blocked = funnel?.stages.policy_blocked ?? decision.customers_blocked ?? 0;
  const blockReasons = Object.entries(
    funnel?.stages.policy_block_reasons ?? decision.policy?.block_reasons ?? {},
  );
  const smsSent = funnel?.stages.sms.sent ?? decision.channel?.sms_count ?? 0;
  const emailSent = funnel?.stages.email.sent ?? decision.channel?.email_count ?? 0;
  const emailDelivered = funnel?.stages.email.delivered ?? 0;
  const emailOpened = funnel?.stages.email.opened ?? 0;
  const emailClicked = funnel?.stages.email.clicked ?? 0;
  const smsDelivered = funnel?.stages.sms.delivered ?? 0;
  const couponRedeemed = funnel?.stages.coupon_redeemed ?? 0;
  const orders = funnel?.stages.orders_in_window ?? 0;
  const revenue = funnel?.stages.revenue_attributed ?? 0;
  const responseRate = funnel?.kpis.response_rate ?? null;
  const firstOrderMin = funnel?.kpis.time_to_first_order_min ?? null;
  const windowState = funnel?.validity_window?.state ?? "unknown";
  const couponCode = funnel?.coupon_code ?? null;

  const hasLiveSend = funnel?.dispatch_mode === "live_send";
  const revByMethod = funnel?.stages.revenue_by_method;
  const lastRun = funnel?.stages.last_attribution_run_at ?? null;
  const attrMatch = attributionMatch(orders, hasLiveSend, windowState, revByMethod);

  // First load only: mirror the real card layout with a brand-tinted skeleton
  // so the metrics resolve in place with no shift. Refetches keep the last
  // data on screen instead of flashing this.
  if (loading && !funnel) {
    return <OutcomeSkeleton />;
  }

  // First-load failure: friendly, compact, retryable. Once we have funnel data
  // a refetch error degrades to the inline note below instead of this block.
  if (error && !funnel) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <div className="grid size-10 place-items-center rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <Activity className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">Couldn&apos;t load the outcome funnel</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              The request didn&apos;t come back in time. Check your connection and try again.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadFunnel()}
            disabled={loading}
          >
            <RefreshCw className={"size-3.5" + (loading ? " animate-spin" : "")} />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-md bg-primary/10 text-primary">
            <Activity className="size-4" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">Outcome</CardTitle>
            <p className="text-[11px] text-muted-foreground">
              {hasLiveSend
                ? "Real campaign, real customers — funnel populated from delivery + order data"
                : "Simulation — no real customers contacted, funnel shows what would have happened"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {loading && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
          <p className="text-xs text-muted-foreground">
            Decision logged {formatRestaurantDateTime(decision.created_at, campaign.branchTimezone)}
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Trigger type — the "moment MIA spotted" — surfaced prominently
            so operators understand WHY this campaign exists */}
        <TriggerBadge
          triggerType={(decision.trigger as { type?: string } | undefined)?.type || (decision as unknown as { trigger_type?: string }).trigger_type}
          variant="card"
        />

        {/* Top tier — audience + policy outcome (always available) */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat
            icon={<Users className="size-4" />}
            label="Audience analysed"
            value={formatNumber(targeted)}
            sub={targeted === 0 ? "No eligible customers at decision time" : undefined}
          />
          <Stat
            icon={<ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />}
            label="Approved by safety guard"
            value={formatNumber(approved)}
            sub={
              targeted > 0
                ? `${Math.round((approved / Math.max(targeted, 1)) * 100)}% of audience`
                : undefined
            }
          />
          <Stat
            icon={<ShieldAlert className="size-4 text-amber-600 dark:text-amber-400" />}
            label="Filtered by policy"
            value={formatNumber(blocked)}
            sub={
              blocked === 0
                ? "Nothing blocked"
                : `${Math.round((blocked / Math.max(targeted, 1)) * 100)}% filtered`
            }
          />
        </div>

        {blockReasons.length > 0 && (
          <div className="rounded-md border border-amber-300/30 bg-amber-50/30 p-3 dark:bg-amber-950/10">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <ShieldX className="size-3.5" />
              Why customers were filtered
            </p>
            <div className="flex flex-wrap gap-1.5">
              {blockReasons
                .sort((a, b) => Number(b[1]) - Number(a[1]))
                .map(([reason, count]) => (
                  <Badge key={reason} variant="outline" className="gap-1 text-xs">
                    <span className="capitalize">
                      {formatBlockReason(reason)}
                    </span>
                    <span className="text-muted-foreground">{formatNumber(Number(count))}</span>
                  </Badge>
                ))}
            </div>
          </div>
        )}

        {/* Funnel — sends → delivery → opens → clicks */}
        <Separator />
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            <TrendingUp className="size-3.5" />
            Delivery & engagement funnel
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <FunnelTrack
              channel="SMS"
              icon={<MessageSquare className="size-4" />}
              stages={[
                { label: "Sent", value: smsSent },
                { label: "Delivered", value: smsDelivered },
              ]}
              planned={funnel?.stages.planned_sms ?? 0}
            />
            <FunnelTrack
              channel="Email"
              icon={<Mail className="size-4" />}
              stages={[
                { label: "Sent", value: emailSent },
                { label: "Delivered", value: emailDelivered },
                { label: "Opened", value: emailOpened, icon: <Eye className="size-3" /> },
                { label: "Clicked", value: emailClicked, icon: <MousePointerClick className="size-3" /> },
              ]}
              planned={funnel?.stages.planned_email ?? 0}
            />
          </div>
        </div>

        {/* Attribution — orders + revenue in validity window */}
        <Separator />
        <div>
          <p className="mb-2 flex flex-wrap items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            <Sparkles className="size-3.5" />
            Attribution {couponCode ? (
              <Badge variant="outline" className="ml-1 text-[10px]">code <span className="font-mono">{couponCode}</span></Badge>
            ) : null}
            {attrMatch && (
              <Badge
                variant="outline"
                className={"gap-1 text-[10px] normal-case " + ATTR_TONE[attrMatch.tone]}
              >
                {attrMatch.tone === "emerald" ? (
                  <CheckCircle2 className="size-3" />
                ) : attrMatch.tone === "amber" ? (
                  <Clock className="size-3" />
                ) : null}
                {attrMatch.label}
              </Badge>
            )}
            {lastRun && timeAgo(lastRun) && (
              <span className="ml-auto normal-case tracking-normal text-[10px] text-muted-foreground">
                updated {timeAgo(lastRun)}
              </span>
            )}
          </p>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat
              icon={<CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />}
              label="Orders attributed"
              value={formatNumber(orders)}
              sub={responseRate !== null ? `${(responseRate * 100).toFixed(1)}% response rate` : undefined}
            />
            <Stat
              icon={<DollarSign className="size-4 text-emerald-600 dark:text-emerald-400" />}
              label="Revenue attributed"
              value={`$${revenue.toFixed(2)}`}
              sub={orders > 0 ? `${(revenue / orders).toFixed(2)} avg ticket` : undefined}
            />
            <Stat
              icon={<Clock className="size-4" />}
              label="Time to first order"
              value={firstOrderMin !== null ? formatDuration(firstOrderMin) : "—"}
              sub={firstOrderMin !== null ? "after dispatch" : "no orders yet"}
            />
            <Stat
              icon={<Clock className="size-4" />}
              label="Validity window"
              value={windowState === "open" ? "Open" : windowState === "closed" ? "Closed" : windowState === "pending" ? "Pending" : "—"}
              sub={funnel ? `${funnel.validity_hours}h window` : undefined}
            />
          </div>
        </div>

        {/* Empty-state messaging */}
        {funnel?.empty_state?.message && (
          <div className="rounded-md border border-border/70 bg-muted/30 p-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {funnel.empty_state.message}
            </p>
          </div>
        )}

        {error && funnel && (
          <div className="flex flex-col gap-2 rounded-md border border-rose-300/30 bg-rose-50/30 p-3 dark:bg-rose-950/10 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-rose-700 dark:text-rose-300">
              Couldn&apos;t refresh the funnel — showing the last loaded values.
            </p>
            <Button
              variant="outline"
              size="xs"
              onClick={() => loadFunnel()}
              disabled={loading}
              className="self-start sm:self-auto"
            >
              <RefreshCw className={"size-3" + (loading ? " animate-spin" : "")} />
              Retry
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * First-load placeholder that mirrors the real Outcome card: header, trigger
 * badge, the 3-stat top tier, the SMS/Email funnel pair, and the 4-stat
 * attribution grid. Sizes track the live markup so data lands with no shift.
 */
function OutcomeSkeleton() {
  return (
    <Card aria-busy="true" aria-label="Loading campaign outcome">
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-9 rounded-md" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-20 rounded-md" />
            <Skeleton className="h-3 w-56 rounded-md" />
          </div>
        </div>
        <Skeleton className="h-3 w-40 rounded-md" />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Trigger badge */}
        <Skeleton className="h-6 w-44 rounded-full" />

        {/* Top tier — 3 stat tiles */}
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <StatSkeleton key={i} />
          ))}
        </div>

        {/* Delivery & engagement funnel — SMS + Email tracks */}
        <Separator />
        <div>
          <Skeleton className="mb-2 h-3 w-48 rounded-md" />
          <div className="grid gap-2 sm:grid-cols-2">
            <FunnelTrackSkeleton rows={2} />
            <FunnelTrackSkeleton rows={4} />
          </div>
        </div>

        {/* Attribution — 4 stat tiles */}
        <Separator />
        <div>
          <Skeleton className="mb-2 h-3 w-32 rounded-md" />
          <div className="grid gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <StatSkeleton key={i} />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatSkeleton() {
  return (
    <div className="rounded-md border border-border/70 bg-background p-3">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3 w-20 rounded-md" />
        <Skeleton className="size-4 rounded-md" />
      </div>
      <Skeleton className="mt-2 h-7 w-16 rounded-md" />
      <Skeleton className="mt-1.5 h-3 w-24 rounded-md" />
    </div>
  );
}

function FunnelTrackSkeleton({ rows }: { rows: number }) {
  return (
    <div className="rounded-md border border-border/70 bg-background p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="size-7 rounded-md" />
          <Skeleton className="h-4 w-14 rounded-md" />
        </div>
        <Skeleton className="h-3 w-16 rounded-md" />
      </div>
      <div className="space-y-1.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="h-3 w-24 rounded-md" />
            <Skeleton className="h-4 flex-1 rounded-sm" />
            <Skeleton className="h-3 w-10 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}

function FunnelTrack({
  channel,
  icon,
  stages,
  planned,
}: {
  channel: string;
  icon: React.ReactNode;
  stages: { label: string; value: number; icon?: React.ReactNode }[];
  planned: number;
}) {
  const top = stages[0]?.value || 0;
  return (
    <div className="rounded-md border border-border/70 bg-background p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-primary/10 text-primary">
            {icon}
          </span>
          {channel}
        </div>
        {planned > 0 && (
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
            planned {planned}
          </span>
        )}
      </div>
      <div className="space-y-1.5">
        {stages.map((s) => {
          const pct = top > 0 ? Math.round((s.value / top) * 100) : 0;
          return (
            <div key={s.label} className="flex items-center gap-2">
              <span className="flex w-24 items-center gap-1 text-[11px] text-muted-foreground">
                {s.icon} {s.label}
              </span>
              <div className="relative h-4 flex-1 overflow-hidden rounded-sm bg-muted">
                <div
                  className="h-full bg-primary/40"
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
              <span className="w-10 text-right text-xs font-semibold tabular-nums">
                {formatNumber(s.value)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({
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
    <div className="rounded-md border border-border/70 bg-background p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className="text-muted-foreground">{icon}</span>
      </div>
      <p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

function formatBlockReason(raw: string): string {
  const friendly: Record<string, string> = {
    sms_frequency_cap: "7-day SMS cap",
    email_frequency_cap: "7-day email cap",
    opt_out: "Opted out",
    sms_opt_out: "SMS opt-out",
    email_opt_out: "Email opt-out",
    quiet_hours: "Quiet hours",
    kill_switch: "Kill switch active",
    missing_contact: "No contact info",
    consent: "Consent missing",
  };
  if (friendly[raw]) return friendly[raw];
  // Best-effort: convert snake_case / colon-separated to Title Case
  return raw
    .split(/[:_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const ATTR_TONE: Record<"emerald" | "amber" | "muted", string> = {
  emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  amber: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  muted: "border-border bg-muted text-muted-foreground",
};

/**
 * Human-readable "how did this campaign's revenue match?" so a demo never
 * shows a silent $0 with no explanation. Mirrors the three backend attribution
 * methods (coupon_id_join / click_then_order / referral_code_join).
 */
function attributionMatch(
  orders: number,
  hasLiveSend: boolean,
  windowState: string,
  byMethod:
    | { coupon_id_join: number; click_then_order: number; referral_code_join: number }
    | undefined,
): { label: string; tone: "emerald" | "amber" | "muted" } | null {
  if (orders > 0) {
    const parts: string[] = [];
    if ((byMethod?.coupon_id_join ?? 0) > 0) parts.push("coupon");
    if ((byMethod?.click_then_order ?? 0) > 0) parts.push("click → order");
    if ((byMethod?.referral_code_join ?? 0) > 0) parts.push("referral");
    return {
      label: parts.length ? `Matched by ${parts.join(" + ")}` : "Matched",
      tone: "emerald",
    };
  }
  if (hasLiveSend && windowState === "open") return { label: "Awaiting order", tone: "amber" };
  if (hasLiveSend && windowState === "closed") return { label: "No orders matched", tone: "muted" };
  return null;
}

function timeAgo(iso: string | null): string | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
