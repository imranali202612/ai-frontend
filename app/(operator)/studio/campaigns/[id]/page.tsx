import Link from "next/link";
import { ArrowLeft, FileSpreadsheet } from "lucide-react";
import { notFound } from "next/navigation";

import { CampaignOutcomeCard } from "@/components/campaigns/campaign-outcome-card";
import { CampaignReview } from "@/components/campaigns/campaign-review";
import { DispatchButton } from "@/components/campaigns/dispatch-button";
import { HtmlReportButton } from "@/components/campaigns/html-report-button";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { listBranches } from "@/lib/api/branches";
import { ApiError, safeFetch, UnauthorizedError } from "@/lib/api/client";
import { decisionExportUrl, getDecision } from "@/lib/api/decisions";
import { mapDecisionToCampaign } from "@/lib/business/campaigns";
import { requireRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ReviewCampaignPage({ params }: Props) {
  const { user } = await requireRole("business");
  const { id } = await params;

  let decision;
  try {
    decision = await getDecision(id, user.branchId);
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    // True backend "not found" — render the 404 page.
    if (err instanceof ApiError && err.status === 404) {
      console.warn("[studio] decision not found", { id, branchId: user.branchId });
      notFound();
    }
    // Anything else (Zod parse error, transient backend error) is logged
    // with full context so we can spot payload-shape regressions before
    // they 404 the operator. We re-throw so Next.js renders the nearest
    // error.tsx — the user sees an "Unable to load campaign" message
    // with a Reload button instead of a generic 404, AND their session
    // stays intact (no "back to home → looks logged out" experience).
    console.error("[studio] getDecision failed", {
      id,
      branchId: user.branchId,
      errorName: (err as Error)?.name,
      errorMessage: (err as Error)?.message,
      errorCause: (err as { cause?: unknown })?.cause,
    });
    throw err;
  }
  const branches = await safeFetch(() => listBranches(), []);
  const campaign = mapDecisionToCampaign(decision, branches);

  // Scope check: operator may only review own branch.
  if (user.branchId && String(campaign.branchId) !== String(user.branchId)) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title="Campaign review"
        description={campaign.title}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/studio">
                <ArrowLeft className="mr-1 size-4" />
                Back
              </Link>
            </Button>
            <Button asChild variant="outline">
              <a href={decisionExportUrl(campaign.id)} download>
                <FileSpreadsheet className="mr-1.5 size-4" />
                Download Excel
              </a>
            </Button>
            <HtmlReportButton decisionId={campaign.id} />
            <DispatchButton
              decisionId={campaign.id}
              branchId={campaign.branchId}
              audienceSize={decision.customers_approved || decision.policy?.approved || campaign.audienceSize || 0}
            />
          </div>
        }
      />
      <CampaignReview decision={decision} campaign={campaign} />
      <div className="mt-6">
        <CampaignOutcomeCard decision={decision} campaign={campaign} />
      </div>
    </>
  );
}
