import { PageHeader } from "@/components/app/page-header";
import { PerformanceClient } from "@/components/campaigns/performance-client";
import { getBranchPerformance } from "@/lib/api/branches";
import { safeFetch } from "@/lib/api/client";
import { requireRole } from "@/lib/auth/session";
import { getOperatorWorkspace } from "@/lib/business/campaigns";

export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  const { user } = await requireRole("business");

  // Two data sources running in parallel:
  //   - `workspace`  : MIA's internal decision view (segments, statuses,
  //                    audience size) — drives the campaign log table.
  //   - `performance`: real engagement signal — actual customer clicks
  //                    and (if POS coupons match) attributed orders +
  //                    revenue. This is the data the CEO actually wants
  //                    to see; without it the Performance page was just
  //                    showing seeded preview numbers.
  //
  // Both fetches are wrapped in `safeFetch` because we never want a
  // performance API hiccup to blank the campaign log for the operator.
  const branchIdNumber = Number(user.branchId);
  const [workspace, performance] = await Promise.all([
    safeFetch(() => getOperatorWorkspace(user.branchId), {
      branches: [],
      campaigns: [],
      metrics: { totalCampaigns: 0, readyForReview: 0, audienceAnalyzed: 0, activeRestaurants: 0 },
    }),
    Number.isFinite(branchIdNumber) && branchIdNumber > 0
      ? safeFetch(() => getBranchPerformance(branchIdNumber, 30), null)
      : Promise.resolve(null),
  ]);

  const branch = workspace.branches.find((b) => String(b.branch_id) === String(user.branchId));
  const branchName = branch?.name || workspace.campaigns[0]?.branchName || "Your restaurant";
  const branchTimezone = branch?.timezone || workspace.campaigns[0]?.branchTimezone || "America/Los_Angeles";

  return (
    <>
      <PageHeader
        title="Campaign performance"
        description="Real engagement from your customers — every link tap MIA recorded, plus order attribution where the POS has been wired to honor MIA coupons."
      />
      <PerformanceClient
        campaigns={workspace.campaigns}
        branchId={user.branchId || null}
        branchName={branchName}
        branchTimezone={branchTimezone}
        performance={performance}
      />
    </>
  );
}
