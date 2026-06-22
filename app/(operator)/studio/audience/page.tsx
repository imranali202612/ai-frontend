import { AudiencePageClient } from "@/components/campaigns/audience-page-client";
import { AudienceSuggestions } from "@/components/campaigns/audience-suggestions";
import { PageHeader } from "@/components/app/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { requireRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * `/studio/audience` — CRM-style customer history page.
 *
 * One row per unique customer MIA has ever targeted at this branch in
 * the lookback window (default 30 days), with last-contacted timestamp,
 * the campaign they were part of, RFM stats, opt-in status, and a
 * one-click "do not contact" toggle. Designed to answer the operator
 * questions:
 *   - Who haven't I messaged in a month?
 *   - Which customers should I exclude from the next campaign?
 *   - Did MIA over-contact anyone in the last 30 days?
 */
export default async function StudioAudiencePage() {
  const { user } = await requireRole("business");
  const branchId = user.branchId ? String(user.branchId) : "";

  return (
    <>
      <PageHeader
        title="Your customers"
        description="Every customer MIA has touched at your restaurant in the last 30 days, plus their full contact history."
      />
      {!branchId ? (
        <Alert variant="destructive" className="anim-fade-up mt-4 rounded-2xl">
          <AlertTriangle className="size-4" />
          <AlertTitle>Restaurant not linked to your account</AlertTitle>
          <AlertDescription>
            Your account isn&apos;t scoped to a restaurant yet. Ask your admin to
            link you to a branch in <span className="font-mono">/admin/branches</span>.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="mt-6 space-y-6">
          <AudienceSuggestions branchId={branchId} />
          <AudiencePageClient branchId={branchId} />
        </div>
      )}
    </>
  );
}
