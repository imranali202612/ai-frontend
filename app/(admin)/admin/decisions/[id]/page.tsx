import Link from "next/link";
import { ArrowLeft, FileSpreadsheet } from "lucide-react";
import { notFound } from "next/navigation";

import { CampaignReview } from "@/components/campaigns/campaign-review";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { listBranches } from "@/lib/api/branches";
import { ApiError, safeFetch, UnauthorizedError } from "@/lib/api/client";
import { decisionExportUrl, getDecision } from "@/lib/api/decisions";
import { mapDecisionToCampaign } from "@/lib/business/campaigns";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AdminDecisionDetailPage({ params }: Props) {
  const { id } = await params;
  let decision;
  try {
    decision = await getDecision(id);
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    if (err instanceof ApiError && err.status === 404) {
      console.warn("[admin] decision not found", { id });
      notFound();
    }
    // Non-404 errors (Zod parse, transient backend) re-throw to the
    // nearest error.tsx instead of masking as "not found", which would
    // hide payload-shape regressions and confuse the admin.
    console.error("[admin] getDecision failed", {
      id,
      errorName: (err as Error)?.name,
      errorMessage: (err as Error)?.message,
    });
    throw err;
  }
  const branches = await safeFetch(() => listBranches(), []);
  const campaign = mapDecisionToCampaign(decision, branches);

  return (
    <>
      <PageHeader
        title="Decision detail"
        description={campaign.title}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/decisions">
                <ArrowLeft className="mr-1 size-4" />
                Back
              </Link>
            </Button>
            <Button asChild variant="outline" className="shine">
              <a href={decisionExportUrl(campaign.id)} download>
                <FileSpreadsheet className="mr-1.5 size-4" />
                Download Excel
              </a>
            </Button>
          </div>
        }
      />
      <CampaignReview decision={decision} campaign={campaign} />
    </>
  );
}
