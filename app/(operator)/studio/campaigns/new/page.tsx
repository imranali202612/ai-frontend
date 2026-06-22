import Link from "next/link";
import { ArrowLeft, AlertTriangle } from "lucide-react";

import { CampaignBuilder, type CampaignPrefill } from "@/components/campaigns/campaign-builder";
import { PageHeader } from "@/components/app/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { listBranches } from "@/lib/api/branches";
import { safeFetch } from "@/lib/api/client";
import { requireRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Read prefill values from `?archetype=…&audience=…&offer_*=…`. The Today's
 * Plan card on `/studio` builds this URL when the operator clicks "Generate
 * this campaign" on a suggestion. We sanitise here so an unexpected query
 * string can never break the builder; everything is optional and validated.
 */
function parsePrefill(params: Record<string, string | string[] | undefined>): CampaignPrefill | null {
  const get = (k: string): string | undefined => {
    const v = params[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const archetype = get("archetype");
  const audience = get("audience");
  const offerType = get("offer_type");
  const offerValueRaw = get("offer_value");
  const offerDescription = get("offer_description");

  if (!archetype && !audience && !offerType && !offerValueRaw && !offerDescription) return null;

  const offerValue = offerValueRaw != null ? Number(offerValueRaw) : undefined;
  return {
    archetype: archetype || null,
    audience: (audience as CampaignPrefill["audience"]) || null,
    offerType: offerType || null,
    offerValue: Number.isFinite(offerValue as number) ? (offerValue as number) : null,
    offerDescription: offerDescription || null,
  };
}

export default async function NewCampaignPage({ searchParams }: PageProps) {
  const { user } = await requireRole("business");
  const [branches, params] = await Promise.all([
    safeFetch(() => listBranches(), []),
    searchParams,
  ]);

  // Operator users see only their own branch. If we ended up with an empty
  // list — either because the API failed (safeFetch returned []) or because
  // the JWT branch_id doesn't match any pilot branch — we MUST NOT silently
  // fall back to a hard-coded id (we previously defaulted to 505 which is
  // literally Falafel Flare Sunnyvale and would map every brand-new
  // California restaurant onto someone else's data).
  const operatorBranches = user.branchId
    ? branches.filter((b) => String(b.branch_id) === String(user.branchId))
    : branches;
  const visibleBranches = operatorBranches.length ? operatorBranches : branches;
  const resolvedBranch = Number(user.branchId) || visibleBranches[0]?.branch_id || 0;
  const prefill = parsePrefill(params);

  if (!resolvedBranch) {
    return (
      <>
        <PageHeader
          title="Create campaign"
          description="We couldn't load your restaurant. Please refresh or contact support."
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/studio">
                <ArrowLeft className="mr-1 size-4" />
                Back to campaigns
              </Link>
            </Button>
          }
        />
        <Alert variant="destructive" className="anim-fade-up mt-4 rounded-2xl">
          <AlertTriangle className="size-4" />
          <AlertTitle>Restaurant not found</AlertTitle>
          <AlertDescription>
            Your account isn&apos;t scoped to a pilot restaurant yet, or the
            backend couldn&apos;t load the list. Reload the page; if it keeps
            happening, ask your admin to verify your account is linked to a
            branch in <span className="font-mono">/admin/branches</span>.
          </AlertDescription>
        </Alert>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Create campaign"
        description={
          prefill
            ? "MIA pre-filled this campaign from today's plan. Review and adjust before generating previews."
            : "MIA generates personalized SMS and email previews. Approval stays in test mode."
        }
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link href="/studio">
              <ArrowLeft className="mr-1 size-4" />
              Back to campaigns
            </Link>
          </Button>
        }
      />
      <CampaignBuilder
        branches={visibleBranches}
        defaultBranchId={resolvedBranch}
        prefill={prefill}
      />
    </>
  );
}
