import Link from "next/link";
import { ArrowRight, BarChart3, Building2, Megaphone, PlusCircle, Users } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { BranchStatusCard } from "@/components/campaigns/branch-status-card";
import { HowMiaWorksStrip } from "@/components/campaigns/how-mia-works-strip";
import { IntelligenceStaleBanner } from "@/components/campaigns/intelligence-banner";
import { PendingApprovalsCard } from "@/components/campaigns/pending-approvals-card";
import { PerformanceHero } from "@/components/campaigns/performance-hero";
import { CampaignsRefreshButton } from "@/components/campaigns/refresh-button";
import { StatusPill } from "@/components/campaigns/status-pill";
import { TodayPlanCard } from "@/components/campaigns/today-plan-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import {
  getOperatorWorkspace,
  type BusinessCampaign,
  type BusinessCampaignStatus,
} from "@/lib/business/campaigns";
import { GeneratingBanner } from "@/components/campaigns/generating-banner";
import { fetchPendingDecisions, type PendingDecisionsResponse } from "@/lib/api/pending-decisions";
import { fetchTodayPlan, type TodayPlan } from "@/lib/api/today-plan";
import { safeFetch } from "@/lib/api/client";
import { CountUp } from "@/components/ui/count-up";
import { formatNumber, formatRestaurantDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

const READY_STATUSES: BusinessCampaignStatus[] = ["ready_for_review", "approved_test"];

export default async function StudioCampaignsPage() {
  const { user } = await requireRole("business");
  // Each call uses safeFetch so an outage in one path doesn't break the page,
  // while still letting UnauthorizedError bubble up so /login redirects work.
  const [workspace, todayPlan, pending] = await Promise.all([
    safeFetch(() => getOperatorWorkspace(user.branchId), {
      branches: [],
      campaigns: [],
      metrics: { totalCampaigns: 0, readyForReview: 0, audienceAnalyzed: 0, activeRestaurants: 0 },
    }),
    safeFetch(() => fetchTodayPlan(user.branchId), null as TodayPlan | null),
    safeFetch(
      () => fetchPendingDecisions(user.branchId),
      { branch_id: 0, lookback_days: 0, pending: [], total: 0 } as PendingDecisionsResponse,
    ),
  ]);

  const ready = workspace.campaigns.filter((c) => READY_STATUSES.includes(c.status));
  const others = workspace.campaigns.filter((c) => !READY_STATUSES.includes(c.status));
  const hasGenerating = others.some((c) => c.status === "generating");
  const succeededCampaigns = workspace.campaigns.filter(
    (c) => c.status !== "generating" && c.status !== "blocked",
  );
  const zeroAudienceCount = succeededCampaigns.filter((c) => c.audienceSize === 0).length;

  return (
    <>
      <PageHeader
        title="Campaigns"
        description="Operator-friendly view of MIA campaign decisions for your restaurant."
        actions={
          <div className="flex flex-wrap gap-2">
            <CampaignsRefreshButton autoRefresh={hasGenerating} />
            <Button asChild>
              <Link href="/studio/campaigns/new">
                <PlusCircle className="mr-1.5 size-4" />
                Create campaign
              </Link>
            </Button>
          </div>
        }
      />

      {/* Pinned "Generating…" banner — appears the moment an operator
          launches a campaign. Polls /api/decisions/{id} every 6s and flips
          to "Ready to review" with a one-click CTA the moment the decision
          lands in DDB. Removes the "where did my campaign go?" friction. */}
      <div className="mt-6">
        <GeneratingBanner />
      </div>

      <div className="mt-6">
        <HowMiaWorksStrip branchId={user.branchId} />
      </div>

      <IntelligenceStaleBanner
        totalCampaigns={succeededCampaigns.length}
        zeroAudienceCount={zeroAudienceCount}
      />

      {user.branchId && (
        <div className="mt-6">
          <PerformanceHero branchId={user.branchId} />
        </div>
      )}

      {user.branchId && (
        <div className="mt-6">
          <BranchStatusCard branchId={user.branchId} />
        </div>
      )}

      {pending.total > 0 && (
        <div className="mt-6">
          <PendingApprovalsCard initial={pending} branches={workspace.branches} />
        </div>
      )}

      {todayPlan && (
        <div className="mt-6">
          <TodayPlanCard plan={todayPlan} />
        </div>
      )}

      <div className="stagger-children mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total campaigns"
          value={workspace.metrics.totalCampaigns}
          icon={<Megaphone className="size-4" />}
          tone="primary"
          highlight
        />
        <MetricCard
          label="Ready for review"
          value={workspace.metrics.readyForReview}
          icon={<Building2 className="size-4" />}
          tone="warn"
        />
        <MetricCard
          label="Audience analyzed"
          value={workspace.metrics.audienceAnalyzed}
          icon={<Users className="size-4" />}
          tone="info"
        />
        <MetricCard
          label="Active restaurants"
          value={workspace.metrics.activeRestaurants}
          icon={<BarChart3 className="size-4" />}
          tone="good"
        />
      </div>

      <Card className="anim-fade-up mt-6">
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-md bg-primary/10 text-primary">
              <Building2 className="size-3.5" />
            </span>
            <CardTitle className="text-base font-semibold">Ready for review</CardTitle>
          </div>
          <span className="text-xs text-muted-foreground">
            {ready.length} {ready.length === 1 ? "campaign" : "campaigns"}
          </span>
        </CardHeader>
        <CardContent className="px-0">
          {ready.length === 0 ? (
            <ReadyEmptyState hasOthers={others.length > 0} hasGenerating={hasGenerating} />
          ) : (
            <CampaignsTable campaigns={ready} />
          )}
        </CardContent>
      </Card>

      {others.length > 0 && (
        <Card className="anim-fade-up delay-100 mt-6">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-md bg-muted text-muted-foreground">
                <Megaphone className="size-3.5" />
              </span>
              <CardTitle className="text-base font-semibold">All campaigns</CardTitle>
            </div>
            <span className="text-xs text-muted-foreground">
              {others.length} {others.length === 1 ? "campaign" : "campaigns"} · includes generating, skipped, and blocked
            </span>
          </CardHeader>
          <CardContent className="px-0">
            <CampaignsTable campaigns={others} showStatusHelp />
          </CardContent>
        </Card>
      )}
    </>
  );
}

function CampaignsTable({
  campaigns,
  showStatusHelp,
}: {
  campaigns: BusinessCampaign[];
  showStatusHelp?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-b border-border/60">
            <TableHead className="min-w-[260px]">Campaign</TableHead>
            <TableHead>Restaurant</TableHead>
            <TableHead className="text-right">Audience</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Restaurant time</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {campaigns.map((campaign) => {
            const isGenerating = campaign.status === "generating";
            return (
              <TableRow
                key={campaign.id}
                className="group transition-colors hover:bg-accent/30 data-[state=selected]:bg-accent/40"
              >
                <TableCell>
                  <p className="line-clamp-1 font-medium leading-tight">{campaign.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                    {campaign.triggerType}
                  </p>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{campaign.branchName}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">
                  {formatNumber(campaign.audienceSize)}
                </TableCell>
                <TableCell>
                  <StatusPill status={campaign.status} />
                  {showStatusHelp && (
                    <p className="mt-1 line-clamp-2 max-w-[280px] text-[11px] text-muted-foreground">
                      {statusHelpText(campaign.status)}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatRestaurantDateTime(campaign.createdAt, campaign.branchTimezone)}
                </TableCell>
                <TableCell className="text-right">
                  {isGenerating ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
                      Processing…
                    </span>
                  ) : (
                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      className="opacity-70 transition-opacity group-hover:opacity-100"
                    >
                      <Link href={`/studio/campaigns/${campaign.id}`}>
                        Review <ArrowRight className="ml-1 size-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

function ReadyEmptyState({ hasOthers, hasGenerating }: { hasOthers: boolean; hasGenerating: boolean }) {
  if (hasGenerating) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
        <Megaphone className="size-6 opacity-50" />
        <p>MIA is still generating previews for your latest campaign. This usually takes 30–60 seconds.</p>
        <p className="text-xs">The page will refresh automatically.</p>
      </div>
    );
  }
  if (hasOthers) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
        <Megaphone className="size-6 opacity-50" />
        <p>None of your recent campaigns are awaiting review right now.</p>
        <p className="max-w-md text-xs">
          Scroll down to see every campaign — including ones MIA skipped due to no eligible audience or coupon. Click any
          campaign to see details and previews.
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
      <Megaphone className="size-6 opacity-50" />
      <p>No campaigns waiting for your review.</p>
      <Button asChild variant="outline" size="sm">
        <Link href="/studio/campaigns/new">
          Create your first campaign <ArrowRight className="ml-1 size-3.5" />
        </Link>
      </Button>
    </div>
  );
}

function statusHelpText(status: BusinessCampaignStatus): string {
  switch (status) {
    case "generating":
      return "MIA is preparing previews. Usually completes in 30–60 seconds.";
    case "no_offer":
      return "Skipped because there was no eligible audience or no qualifying offer at decision time.";
    case "blocked":
      return "The pipeline run did not finish. Open to see the reason chain.";
    case "draft":
      return "Saved but not yet generated.";
    default:
      return "Open to see the reason chain and message previews.";
  }
}

function MetricCard({
  icon,
  label,
  value,
  tone = "primary",
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone?: "primary" | "info" | "good" | "warn";
  highlight?: boolean;
}) {
  // Per-tone gradient + icon glow. Pulled apart from the simple solid-fill
  // version so each tile feels like its own colour story instead of four
  // identical tiles in different hues.
  const toneStyle: Record<
    NonNullable<typeof tone>,
    { card: string; iconBg: string; iconRing: string; valueGrad: string }
  > = {
    primary: {
      card: "bg-gradient-to-br from-primary/[0.08] via-card to-card",
      iconBg: "bg-gradient-to-br from-primary to-[oklch(0.55_0.1_205)] text-primary-foreground",
      iconRing: "ring-primary/20",
      valueGrad: "bg-gradient-to-br from-primary to-[oklch(0.45_0.08_210)] bg-clip-text text-transparent",
    },
    info: {
      card: "bg-gradient-to-br from-sky-500/[0.08] via-card to-card",
      iconBg: "bg-gradient-to-br from-sky-500 to-sky-600 text-white",
      iconRing: "ring-sky-500/20",
      valueGrad: "bg-gradient-to-br from-sky-600 to-sky-800 bg-clip-text text-transparent dark:from-sky-300 dark:to-sky-100",
    },
    good: {
      card: "bg-gradient-to-br from-emerald-500/[0.08] via-card to-card",
      iconBg: "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white",
      iconRing: "ring-emerald-500/20",
      valueGrad:
        "bg-gradient-to-br from-emerald-600 to-emerald-800 bg-clip-text text-transparent dark:from-emerald-300 dark:to-emerald-100",
    },
    warn: {
      card: "bg-gradient-to-br from-amber-500/[0.08] via-card to-card",
      iconBg: "bg-gradient-to-br from-amber-500 to-orange-500 text-white",
      iconRing: "ring-amber-500/20",
      valueGrad:
        "bg-gradient-to-br from-amber-600 to-orange-700 bg-clip-text text-transparent dark:from-amber-300 dark:to-orange-200",
    },
  };
  const t = toneStyle[tone];
  return (
    <Card
      className={`anim-fade-up card-lift relative overflow-hidden ${t.card} ${
        highlight ? "accent-glow border-primary/20" : ""
      }`}
    >
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className={`mt-1.5 text-3xl font-bold tabular-nums tracking-tight ${t.valueGrad}`}>
            <CountUp value={value} />
          </p>
        </div>
        <div
          className={`grid size-10 shrink-0 place-items-center rounded-xl shadow-md shadow-black/5 ring-1 ${t.iconBg} ${t.iconRing}`}
        >
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}
