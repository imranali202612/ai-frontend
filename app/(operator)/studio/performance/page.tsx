import { PageHeader } from "@/components/app/page-header";
import { PerformanceClient } from "@/components/campaigns/performance-client";
import { safeFetch } from "@/lib/api/client";
import { requireRole } from "@/lib/auth/session";
import { getOperatorWorkspace } from "@/lib/business/campaigns";

export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  const { user } = await requireRole("business");
  const workspace = await safeFetch(() => getOperatorWorkspace(user.branchId), {
    branches: [],
    campaigns: [],
    metrics: { totalCampaigns: 0, readyForReview: 0, audienceAnalyzed: 0, activeRestaurants: 0 },
  });

  const branch = workspace.branches.find((b) => String(b.branch_id) === String(user.branchId));
  const branchName = branch?.name || workspace.campaigns[0]?.branchName || "Your restaurant";
  const branchTimezone = branch?.timezone || workspace.campaigns[0]?.branchTimezone || "America/Los_Angeles";

  return (
    <>
      <PageHeader
        title="Campaign history"
        description="Every MIA decision for your restaurant — what was proposed, who was targeted, what you approved, and how often."
      />
      <PerformanceClient
        campaigns={workspace.campaigns}
        branchName={branchName}
        branchTimezone={branchTimezone}
      />
    </>
  );
}
