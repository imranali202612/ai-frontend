import "server-only";

import { listBranches } from "@/lib/api/branches";
import { UnauthorizedError } from "@/lib/api/client";
import { listDecisions } from "@/lib/api/decisions";
import type { BranchSummary, Decision } from "@/lib/api/schemas";

import type { BusinessCampaign, BusinessCampaignStatus } from "./types";

export type { BusinessCampaign, BusinessCampaignStatus } from "./types";
export { formatCampaignStatus } from "./types";

const TRIGGER_LABELS: Record<string, string> = {
  slow_lunch: "Slow Lunch Win-back",
  slow_period: "Slow Period Outreach",
  slow_dinner: "Slow Dinner Win-back",
  weather_drop: "Weather-driven Boost",
  ui_dry_run: "Operator Test Campaign",
};

// Phrases that indicate the offer engine returned a *diagnostic* placeholder
// (no eligible coupon, missing co-occurrence data, etc.) rather than copy
// the operator can show to a guest. Only applied to *system-triggered*
// decisions; operator-authored dry-runs always trust the operator's text.
const TECHNICAL_OFFER_PHRASES = [
  "co-occurrence",
  "no qualifying offer",
  "no active coupons",
  "out of stock",
  "validity",
  "check coupons",
];

const OPERATOR_TRIGGER_TYPES = new Set(["ui_dry_run", "operator_test"]);

function friendlyTrigger(triggerType: string): string {
  if (!triggerType) return "AI Restaurant Campaign";
  if (TRIGGER_LABELS[triggerType]) return TRIGGER_LABELS[triggerType];
  return triggerType
    .replaceAll("_", " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

function looksLikeDiagnosticOffer(text: string | undefined | null): boolean {
  if (!text) return true;
  const lower = text.trim().toLowerCase();
  if (lower.length === 0) return true;
  return TECHNICAL_OFFER_PHRASES.some((p) => lower.includes(p));
}

function statusForDecision(decision: Decision): BusinessCampaignStatus {
  const approval = String((decision.execution as Record<string, unknown>)?.approval_status || "").toLowerCase();
  if (approval === "approved") return "approved_test";
  if (decision.status === "FAILED" || decision.status === "TIMED_OUT" || decision.status === "ABORTED") return "blocked";
  if (decision.status !== "SUCCEEDED") return "generating";
  const audience = decision.customers_targeted || decision.segment?.customer_count || 0;
  if (audience === 0) return "no_offer";

  // Operator-initiated runs: the operator wrote the offer text in the form,
  // so we trust it and surface the campaign for review as long as there is
  // an audience.
  if (OPERATOR_TRIGGER_TYPES.has(decision.trigger_type)) {
    return "ready_for_review";
  }

  // System-triggered decisions: only mark ready when the offer description
  // is real customer-facing copy, not a diagnostic placeholder.
  if (looksLikeDiagnosticOffer(decision.offer?.description)) return "no_offer";
  return "ready_for_review";
}

function titleForDecision(decision: Decision): string {
  const offer = decision.offer?.description?.trim();
  // Trust operator-authored copy verbatim. For system-triggered runs, only
  // use the offer description if it's not a diagnostic placeholder.
  if (offer) {
    if (OPERATOR_TRIGGER_TYPES.has(decision.trigger_type)) return offer;
    if (!looksLikeDiagnosticOffer(offer)) return offer;
  }
  const audience = decision.customers_targeted || decision.segment?.customer_count || 0;
  const triggerLabel = friendlyTrigger(decision.trigger_type);
  if (audience > 0) return `${triggerLabel} · ${audience} guests`;
  return triggerLabel;
}

export function mapDecisionToCampaign(decision: Decision, branches: BranchSummary[]): BusinessCampaign {
  const branchId = Number(decision.branch_id);
  const branch = branches.find((b) => b.branch_id === branchId);
  return {
    id: decision.decision_id,
    branchId,
    branchName: branch?.name || `Branch #${branchId}`,
    branchTimezone: branch?.timezone || "UTC",
    title: titleForDecision(decision),
    offer: decision.offer?.description || "General invitation",
    couponCode: decision.offer?.coupon_code,
    couponExpiresAt: decision.offer?.expires_at,
    orderLink: decision.offer?.order_link,
    status: statusForDecision(decision),
    createdAt: decision.created_at,
    audienceSize: decision.customers_targeted || decision.segment?.customer_count || 0,
    smsCount: decision.channel?.sms_count || 0,
    emailCount: decision.channel?.email_count || 0,
    operatingMode: decision.operating_mode,
    triggerType: friendlyTrigger(decision.trigger_type),
    segmentSummary: decision.segment?.segments || {},
    preview: decision.messages_sample?.[0],
  };
}

export interface BusinessWorkspace {
  branches: BranchSummary[];
  campaigns: BusinessCampaign[];
  metrics: {
    totalCampaigns: number;
    readyForReview: number;
    audienceAnalyzed: number;
    activeRestaurants: number;
  };
}

export async function getOperatorWorkspace(branchId?: string | null): Promise<BusinessWorkspace> {
  // Decisions is mandatory; branches enrichment may be slow so degrade gracefully.
  const decisionsPromise = listDecisions(branchId ? Number(branchId) : undefined);
  let branches: BranchSummary[] = [];
  try {
    branches = await Promise.race<BranchSummary[]>([
      listBranches(),
      new Promise<BranchSummary[]>((resolve) => setTimeout(() => resolve([]), 8000)),
    ]);
  } catch (err) {
    // Auth failures must propagate so the page can redirect to /login.
    // Everything else degrades to "no branches metadata" — campaigns still render.
    if (err instanceof UnauthorizedError) throw err;
    branches = [];
  }
  const decisions = await decisionsPromise;

  const deduped = Array.from(
    decisions
      .reduce((acc, d) => {
        const existing = acc.get(d.decision_id);
        if (!existing || new Date(d.created_at).getTime() > new Date(existing.created_at).getTime()) {
          acc.set(d.decision_id, d);
        }
        return acc;
      }, new Map<string, Decision>())
      .values(),
  );

  const campaigns = deduped
    .map((d) => mapDecisionToCampaign(d, branches))
    .filter((c) => (branchId ? String(c.branchId) === String(branchId) : true))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const isReady = (c: BusinessCampaign) =>
    c.status === "ready_for_review" || c.status === "approved_test";

  const readyForReview = campaigns.filter((c) => c.status === "ready_for_review").length;

  // "Audience analyzed" must count DISTINCT customers, not the running sum of
  // every campaign's audience. Each campaign re-analyzes the same branch
  // customer base, so summing audienceSize double-counts the same people
  // (7 -> 14 -> 21 ... as campaigns pile up). Campaign objects expose only an
  // audience COUNT (not customer IDs), so we approximate the distinct audience
  // as the largest single-campaign audience PER BRANCH, summed across branches.
  const maxAudienceByBranch = new Map<BusinessCampaign["branchId"], number>();
  for (const c of campaigns) {
    if (!isReady(c)) continue;
    const current = maxAudienceByBranch.get(c.branchId) ?? 0;
    if (c.audienceSize > current) maxAudienceByBranch.set(c.branchId, c.audienceSize);
  }
  const audienceAnalyzed = Array.from(maxAudienceByBranch.values()).reduce(
    (sum, n) => sum + n,
    0,
  );

  const activeRestaurants = new Set(
    campaigns.filter(isReady).map((c) => c.branchId),
  ).size;

  return {
    branches,
    campaigns,
    metrics: {
      totalCampaigns: campaigns.length,
      readyForReview,
      audienceAnalyzed,
      activeRestaurants,
    },
  };
}
