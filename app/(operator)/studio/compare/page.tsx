import { CampaignCompareClient } from "@/components/campaigns/campaign-compare-client";
import { PageHeader } from "@/components/app/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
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
        <Alert className="mt-6">
          <AlertTriangle className="size-4" />
          <AlertTitle>Need at least 2 campaigns</AlertTitle>
          <AlertDescription>
            You currently have {workspace.campaigns.length} campaign
            {workspace.campaigns.length === 1 ? "" : "s"}. Generate one or two more from the
            <span className="px-1 font-mono">Create campaign</span> page and they&apos;ll show up here.
          </AlertDescription>
        </Alert>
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
