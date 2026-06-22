import { CampaignCompareClient } from "@/components/campaigns/campaign-compare-client";
import { PageHeader } from "@/components/app/page-header";
import { Reveal } from "@/components/motion/primitives";
import { GitCompare, Sparkles } from "lucide-react";
import { safeFetch } from "@/lib/api/client";
import { requireRole } from "@/lib/auth/session";
import { getOperatorWorkspace } from "@/lib/business/campaigns";

export const dynamic = "force-dynamic";

/**
 * `/studio/compare` — operator picks any two of their recent campaigns and
 * sees a side-by-side diff: audience overlap, click + order rate, revenue
 * delta. Helps the operator answer "did the new offer beat the old one?"
 * without manually exporting two Excel files.
 */
export default async function StudioComparePage() {
  const { user } = await requireRole("business");
  const workspace = await safeFetch(() => getOperatorWorkspace(user.branchId), {
    branches: [],
    campaigns: [],
    metrics: { totalCampaigns: 0, readyForReview: 0, audienceAnalyzed: 0, activeRestaurants: 0 },
  });
  const branch = workspace.branches.find((b) => String(b.branch_id) === String(user.branchId));
  const branchTimezone = branch?.timezone || workspace.campaigns[0]?.branchTimezone || "America/Los_Angeles";

  return (
    <>
      <PageHeader
        title="Compare campaigns"
        description="Pick any two campaigns to see audience overlap, ROI delta, and click + order rates side-by-side."
      />
      {workspace.campaigns.length < 2 ? (
        <Reveal direction="up" className="mt-6">
          <div className="surface relative grid place-items-center overflow-hidden rounded-3xl border border-dashed border-border/70 px-6 py-16 text-center">
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60">
              <div className="aurora-field" />
            </div>
            <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-brand text-white shadow-lg shadow-primary/25">
              <GitCompare className="size-6" />
            </span>
            <h3 className="mt-5 text-lg font-semibold tracking-tight">
              Two campaigns unlock the diff
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              You currently have {workspace.campaigns.length} campaign
              {workspace.campaigns.length === 1 ? "" : "s"}. Generate one or two more from the{" "}
              <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs">
                Create campaign
              </span>{" "}
              page and they&apos;ll show up here for a side-by-side comparison.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" />
              MIA compares audience overlap, click + order rates, and revenue delta
            </p>
          </div>
        </Reveal>
      ) : (
        <div className="mt-6">
          <CampaignCompareClient
            campaigns={workspace.campaigns}
            branchTimezone={branchTimezone}
          />
        </div>
      )}
    </>
  );
}
