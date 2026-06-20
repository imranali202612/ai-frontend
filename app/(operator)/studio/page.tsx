import Link from "next/link";
import { ArrowRight, BarChart3, Building2, Megaphone, PlusCircle, Users } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { BranchStatusCard } from "@/components/campaigns/branch-status-card";
import { HowMiaWorksStrip } from "@/components/campaigns/how-mia-works-strip";
import { IntelligenceStaleBanner } from "@/components/campaigns/intelligence-banner";
import { PendingApprovalsCard } from "@/components/campaigns/pending-approvals-card";
import { ApprovedCampaignsCard } from "@/components/campaigns/approved-campaigns-card";
import { MiaControlPanel } from "@/components/campaigns/mia-control-panel";
import { PerformanceHero } from "@/components/campaigns/performance-hero";
import { CampaignsRefreshButton } from "@/components/campaigns/refresh-button";
import { StatusPill } from "@/components/campaigns/status-pill";
import { TodayPlanCard } from "@/components/campaigns/today-plan-card";
import { Button } from "@/components/ui/button";
import {
  InvestorCard,
  InvestorCardContent,
  InvestorCardHeader,
  InvestorCardTitle,
} from "@/components/ui/investor-card";
import { MetricTile } from "@/components/ui/metric-tile";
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
        description="MIA watches your restaurant around the clock, drafts a personalized campaign the moment an opportunity appears, and waits for your one-tap approval before anything reaches a customer."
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

      {user.branchId && (
        <div className="mt-6">
          <MiaControlPanel branchId={user.branchId} />
        </div>
      )}

      {pending.total > 0 && (
        <div className="mt-6">
          <PendingApprovalsCard initial={pending} branches={workspace.branches} />
        </div>
      )}

      {user.branchId && (
        <div className="mt-6">
          <ApprovedCampaignsCard branchId={user.branchId} />
        </div>
      )}

      {todayPlan && (
        <div className="mt-6">
          <TodayPlanCard plan={todayPlan} />
        </div>
      )}

      <div className="anim-fade-up delay-100 mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          label="Total campaigns"
          value={workspace.metrics.totalCampaigns}
          icon={<Megaphone className="size-4" />}
          tone="primary"
          highlight
        />
        <MetricTile
          label="Ready for review"
          value={workspace.metrics.readyForReview}
          icon={<Building2 className="size-4" />}
          tone="warn"
        />
        <MetricTile
          label="Audience analyzed"
          value={workspace.metrics.audienceAnalyzed}
          icon={<Users className="size-4" />}
          tone="info"
        />
        <MetricTile
          label="Active restaurants"
          value={workspace.metrics.activeRestaurants}
          icon={<BarChart3 className="size-4" />}
          tone="good"
        />
      </div>

      <InvestorCard accent className="anim-fade-up delay-200 mt-6">
        <InvestorCardHeader>
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary shadow-sm ring-1 ring-primary/15">
              <Building2 className="size-4" />
            </span>
            <InvestorCardTitle>Ready for review</InvestorCardTitle>
          </div>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {ready.length} {ready.length === 1 ? "campaign" : "campaigns"}
          </span>
        </InvestorCardHeader>
        <InvestorCardContent className="px-0 pt-0">
          {ready.length === 0 ? (
            <ReadyEmptyState hasOthers={others.length > 0} hasGenerating={hasGenerating} />
          ) : (
            <CampaignsTable campaigns={ready} />
          )}
        </InvestorCardContent>
      </InvestorCard>

      {others.length > 0 && (
        <InvestorCard className="mt-6">
          <InvestorCardHeader>
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-muted text-muted-foreground">
                <Megaphone className="size-4" />
              </span>
              <InvestorCardTitle>All campaigns</InvestorCardTitle>
            </div>
            <span className="max-w-xs text-right text-xs text-muted-foreground">
              {others.length} {others.length === 1 ? "campaign" : "campaigns"} · includes generating, skipped, and blocked
            </span>
          </InvestorCardHeader>
          <InvestorCardContent className="px-0 pt-0">
            <CampaignsTable campaigns={others} showStatusHelp />
          </InvestorCardContent>
        </InvestorCard>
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
      <Table className="investor-table">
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

