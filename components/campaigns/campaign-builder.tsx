"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  Sparkles,
  Tag,
  TriangleAlert,
  Users,
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { OptionCard } from "@/components/campaigns/option-card";
import { CouponPicker, type CouponCatalogItem } from "@/components/campaigns/coupon-picker";
import { rememberGeneratingCampaign } from "@/components/campaigns/generating-banner";
import { Magnetic, Reveal, SpotlightCard } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { BranchSummary } from "@/lib/api/schemas";
import { formatExpiryWindow } from "@/lib/utils/format";

const audienceOptions = [
  { id: "all_active", label: "All active guests", detail: "Best for broad promotions." },
  { id: "vip_loyal", label: "VIP & loyal guests", detail: "Higher-value guests get stronger personalization." },
  { id: "regulars", label: "Regulars", detail: "Bring back guests who visit often." },
  { id: "at_risk", label: "At-risk", detail: "Win back guests who have not ordered recently." },
] as const;
type Audience = (typeof audienceOptions)[number]["id"];

const toneOptions = [
  { id: "friendly", label: "Friendly", detail: "Warm and casual." },
  { id: "premium", label: "Premium", detail: "Polished and brand-forward." },
  { id: "urgent", label: "Light urgency", detail: "Timely, not pushy." },
  { id: "family", label: "Family", detail: "Welcoming and easy to read." },
] as const;
type Tone = (typeof toneOptions)[number]["id"];

interface DraftState {
  branchId: number;
  offerType: string;
  offerValue: number;
  offerDescription: string;
  offerItems: string;
  offerMinOrder: number;
  couponCode: string;
  couponId: number | null;
  couponExpiryHours: number;
  orderLink: string;
  audience: Audience;
  tone: Tone;
  channels: string[];
  maxCustomers: number;
  messageHint: string;
}

interface ReadinessOrderingUrl {
  value: string | null;
  source: "online_order_prop" | null;
  status: "ok" | "missing" | "disabled" | "error";
  reason: string | null;
}

interface ReadinessCoupons {
  count: number;
  sample: { coupon_id: number; name: string; code: string }[];
  catalog?: CouponCatalogItem[];
  status: "ok" | "none_active" | "error";
}

interface ReadinessSnapshot {
  branch_id: string;
  branch_name?: string;
  ordering_url: ReadinessOrderingUrl;
  online_coupons: ReadinessCoupons;
  ready_to_launch: boolean;
  warnings: string[];
  /** ok = live DB check; stale_ok = cached URL during DB maintenance; transient = retry */
  check_status?: "ok" | "stale_ok" | "transient";
  last_verified_at?: string;
}

/** Auto-retry schedule when DB/readiness is temporarily unavailable (e.g. nightly backup). */
const READINESS_RETRY_MS = [
  5_000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 1_800_000,
] as const;

function isTransientReadiness(
  snapshot: ReadinessSnapshot | null,
  fetchError: string | null,
): boolean {
  if (fetchError) return true;
  if (!snapshot) return false;
  return (
    snapshot.ordering_url.status === "error" ||
    snapshot.check_status === "transient"
  );
}

/**
 * Optional prefill payload from the dashboard's "Today's Plan" card. All
 * fields are optional and individually nullable so the builder can apply
 * just the ones it received without resetting any others.
 */
export interface CampaignPrefill {
  archetype?: string | null;
  audience?: Audience | null;
  offerType?: string | null;
  offerValue?: number | null;
  offerDescription?: string | null;
}

function defaultDraft(branchId: number): DraftState {
  // NOTE: As of 2026-05-22 MIA resolves the redeemable coupon code and the
  // ordering URL at run time from `restaurant_db` (see services/decision_engine/
  // offer_selector and services/branch_readiness). We no longer seed synthetic
  // values here — the operator can override copy/items/min-order but the
  // `couponCode` and `orderLink` fields are now purely informational. Keep them
  // present in the draft for backwards-compat with the rest of the form code,
  // but always start empty so they cannot accidentally be sent down the pipe.
  return {
    branchId,
    offerType: "percentage",
    offerValue: 15,
    offerDescription: "15% off your next order",
    offerItems: "",
    offerMinOrder: 0,
    couponCode: "",
    couponId: null,
    couponExpiryHours: 4,
    orderLink: "",
    audience: "all_active",
    tone: "friendly",
    channels: ["sms", "email"],
    maxCustomers: 500,
    messageHint: "",
  };
}

/**
 * "No offer" mode — operator wants to send a pure brand-presence
 * message (no coupon, no order link, no expiry urgency). Used for
 * "we miss you" pulses, anniversary thank-yous, or new-menu teasers
 * where the goal is awareness rather than a measurable conversion.
 *
 * We zero out everything offer-related so the dry-run endpoint passes
 * empty strings through to the executor, which then skips the CTA
 * appender entirely.
 */
function applyNoOfferDefaults(draft: DraftState): DraftState {
  return {
    ...draft,
    offerType: "none",
    offerValue: 0,
    offerDescription:
      draft.offerDescription &&
      !/% off|\$\s*off|free|bogo|buy one/i.test(draft.offerDescription)
        ? draft.offerDescription
        : "We were thinking about you today",
    offerItems: "",
    offerMinOrder: 0,
    couponCode: "",
    couponId: null,
    orderLink: "",
  };
}

function applyPrefill(draft: DraftState, prefill: CampaignPrefill | null | undefined): DraftState {
  if (!prefill) return draft;
  const audienceIds = audienceOptions.map((o) => o.id) as readonly string[];
  const offerTypes = ["percentage", "fixed_amount", "bogo", "free_item", "custom"] as const;
  return {
    ...draft,
    offerType:
      prefill.offerType && (offerTypes as readonly string[]).includes(prefill.offerType)
        ? prefill.offerType
        : draft.offerType,
    offerValue:
      typeof prefill.offerValue === "number" && Number.isFinite(prefill.offerValue) && prefill.offerValue >= 0
        ? prefill.offerValue
        : draft.offerValue,
    offerDescription: prefill.offerDescription?.trim() ? prefill.offerDescription.trim() : draft.offerDescription,
    audience: prefill.audience && audienceIds.includes(prefill.audience)
      ? (prefill.audience as Audience)
      : draft.audience,
  };
}

// ---------------------------------------------------------------------------
// Coupon → offer derivation. Once the operator picks a POS coupon, the coupon
// IS the offer: discount, value, min order, and expiry all come from it. We
// derive these so no field on the page can contradict the real coupon/code.
// ---------------------------------------------------------------------------
function deriveOfferType(c: CouponCatalogItem): string {
  if (c.is_bogo) return "bogo";
  const type = (c.type || "").toUpperCase();
  if (type === "PERCENTAGE") return "percentage";
  if (type === "AMOUNT") return "fixed_amount";
  return "custom";
}

function deriveOfferText(c: CouponCatalogItem): string {
  if (c.is_bogo) return "Buy one get one free";
  const type = (c.type || "").toUpperCase();
  const rate = c.rate ?? 0;
  if (type === "PERCENTAGE" && rate) return `${rate}% off your next order`;
  if (type === "AMOUNT" && rate) return `$${rate} off your next order`;
  return c.name || "Special offer";
}

function couponDiscountLabel(c: CouponCatalogItem): string {
  if (c.is_bogo) return "Buy one get one";
  const type = (c.type || "").toUpperCase();
  const rate = c.rate ?? 0;
  if (type === "PERCENTAGE" && rate) return `${rate}% off`;
  if (type === "AMOUNT" && rate) return `$${rate} off`;
  return c.name || "Discount";
}

function couponHasOwnExpiry(c: CouponCatalogItem | null | undefined): boolean {
  return !!c && typeof c.expiry_date_ms === "number" && c.expiry_date_ms > 0;
}

function formatCouponExpiry(ms?: number | null): string {
  if (!ms || ms <= 0) return "No expiry";
  try {
    return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "No expiry";
  }
}

interface LaunchResult {
  name: string;
  decisionId: string;
  branchTimezone?: string;
  couponExpiresAt?: string;
}

export function CampaignBuilder({
  branches,
  defaultBranchId,
  prefill = null,
}: {
  branches: BranchSummary[];
  defaultBranchId: number;
  prefill?: CampaignPrefill | null;
}) {
  // Same safety as new/page.tsx: never silently fall back to a hard-coded
  // pilot branch id. The parent page handles the empty-branch case before
  // we ever render, so by the time we get here `defaultBranchId` is real.
  const initial = branches.find((b) => b.branch_id === defaultBranchId)?.branch_id || branches[0]?.branch_id || defaultBranchId;
  const [draft, setDraft] = useState<DraftState>(() => applyPrefill(defaultDraft(initial), prefill));
  const [result, setResult] = useState<LaunchResult | null>(null);

  // Fetch the effective audience ceiling for this branch so we can show the
  // operator: "you set 800; your branch ceiling is 2,000 → 800 will ship".
  // Without this the operator types 5,000, and the segment selector silently
  // clamps to 2,000 — which was a real complaint from the pilot run.
  const [audienceCap, setAudienceCap] = useState<{
    default: number;
    effective_ceiling: number;
    branch_override: number | null;
  } | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!initial) return;
    fetch(`/api/proxy/branches/${initial}/audience-cap`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j) return;
        setAudienceCap({
          default: Number(j.default ?? 2000),
          effective_ceiling: Number(j.effective_ceiling ?? 2000),
          branch_override: j.branch_override ?? null,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initial]);

  // Pre-flight readiness check: confirms the branch has a real ordering
  // URL and surfaces how many active online-redeemable coupons exist.
  // Driven off `draft.branchId` so changing the restaurant immediately
  // re-runs the check.
  const [readiness, setReadiness] = useState<ReadinessSnapshot | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(false);
  const [readinessError, setReadinessError] = useState<string | null>(null);
  const [readinessRetrying, setReadinessRetrying] = useState(false);
  const retryGenRef = useRef(0);

  const loadReadiness = useCallback(
    async (opts?: { background?: boolean }) => {
      if (!draft.branchId) return;
      const background = Boolean(opts?.background);
      if (!background) {
        setReadinessLoading(true);
        setReadinessError(null);
      } else {
        setReadinessRetrying(true);
      }
      try {
        const res = await fetch(
          `/api/proxy/branches/${draft.branchId}/campaign-readiness`,
          { cache: "no-store" },
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const j = (await res.json()) as ReadinessSnapshot;
        setReadiness(j);
        setReadinessError(null);
      } catch (e) {
        if (!background) {
          setReadinessError(e instanceof Error ? e.message : String(e));
        }
      } finally {
        if (!background) setReadinessLoading(false);
        setReadinessRetrying(false);
      }
    },
    [draft.branchId],
  );

  useEffect(() => {
    retryGenRef.current += 1;
    void loadReadiness();
  }, [loadReadiness]);

  // During nightly DB maintenance, auto-retry until readiness recovers or we exhaust the schedule.
  useEffect(() => {
    if (!isTransientReadiness(readiness, readinessError)) return;
    const gen = retryGenRef.current;
    const timers: ReturnType<typeof setTimeout>[] = [];
    READINESS_RETRY_MS.forEach((delayMs, idx) => {
      timers.push(
        setTimeout(() => {
          if (retryGenRef.current !== gen) return;
          void loadReadiness({ background: true });
          if (idx === READINESS_RETRY_MS.length - 1) {
            setReadinessRetrying(false);
          }
        }, delayMs),
      );
    });
    return () => timers.forEach(clearTimeout);
  }, [readiness, readinessError, loadReadiness]);

  const launch = useMutation({
    mutationFn: async (): Promise<LaunchResult> => {
      const ownerConfigPayload = {
        offer_type: draft.offerType,
        offer_value: draft.offerValue,
        offer_description: draft.offerDescription,
        offer_items: draft.offerItems,
        offer_min_order: draft.offerMinOrder,
        coupon_expiry_hours: draft.couponExpiryHours,
        coupon_code: draft.couponCode,
        coupon_id: draft.couponId,
        order_link: draft.orderLink,
        custom_message_hint: [
          draft.messageHint,
          toneCopy(draft.tone),
          audienceCopy(draft.audience),
        ]
          .filter(Boolean)
          .join(" "),
        max_customers_per_run: draft.maxCustomers,
        channels_enabled: draft.channels,
        // Critical: the operator's audience pick (all_active / vip_loyal /
        // regulars / at_risk) must flow through to segment_selector. Without
        // this, the audience pick was only inlined into the AI hint and the
        // pipeline picked every segment.
        audience_filter: draft.audience,
      };

      const saveRes = await fetch("/api/proxy/owner-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branch_id: draft.branchId, config: ownerConfigPayload }),
      });
      if (!saveRes.ok) throw new Error("Could not save campaign settings");

      const dryRes = await fetch("/api/proxy/dry-run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branch_id: draft.branchId }),
      });
      if (!dryRes.ok) {
        const detail = await dryRes.text().catch(() => "");
        throw new Error(detail || "Dry-run failed");
      }
      const data = await dryRes.json();
      return {
        name: data.name || "campaign-started",
        decisionId: data.decision_id || data.name || "",
        branchTimezone: data.branch_timezone,
        couponExpiresAt: data.coupon_expires_at,
      };
    },
    onSuccess: (r) => {
      setResult(r);
      // Drop a record into sessionStorage so /studio renders the pinned
      // "Generating…" banner with auto-poll + a one-click Review CTA.
      if (r.decisionId) {
        const branch = branches.find((b) => b.branch_id === draft.branchId);
        rememberGeneratingCampaign({
          decisionId: r.decisionId,
          branchId: draft.branchId,
          branchName: branch?.name || `Branch #${draft.branchId}`,
          startedAt: Date.now(),
          offerDescription: draft.offerDescription,
        });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success("Campaign generation started", {
        description: "MIA is preparing your AI previews. Check back on the campaigns page.",
      });
    },
    onError: (err) => {
      toast.error("Could not start campaign", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    },
  });

  function update<K extends keyof DraftState>(key: K, value: DraftState[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function changeOfferType(nextType: string) {
    setDraft((prev) => {
      if (nextType === "none") return applyNoOfferDefaults(prev);
      // Switching FROM "none" back to a real offer — restore the offer
      // description if it was the no-offer placeholder. We no longer
      // touch `couponCode` / `orderLink` here because MIA resolves both
      // at run time from restaurant_db.
      const dflt = defaultDraft(prev.branchId);
      return {
        ...prev,
        offerType: nextType,
        offerValue: prev.offerValue || dflt.offerValue,
        offerDescription:
          prev.offerDescription === "We were thinking about you today" ||
          !prev.offerDescription
            ? dflt.offerDescription
            : prev.offerDescription,
      };
    });
  }

  const isNoOffer = draft.offerType === "none";

  function changeBranch(newBranchId: number) {
    // Coupon catalog is per-branch, so clear any prior selection — the
    // operator must re-pick from the new branch's coupons.
    setDraft((prev) => ({ ...prev, branchId: newBranchId, couponId: null, couponCode: "" }));
  }

  function selectCoupon(coupon: CouponCatalogItem) {
    // The coupon defines the offer. Auto-derive type/value/min-order and the
    // customer-facing text so copy can never contradict the code. The operator
    // can still refine the wording afterward (discount stays locked).
    setDraft((prev) => ({
      ...prev,
      couponId: coupon.coupon_id,
      couponCode: coupon.code,
      offerType: deriveOfferType(coupon),
      offerValue: coupon.rate ?? prev.offerValue,
      offerMinOrder: coupon.min_order_limit ?? 0,
      offerDescription: deriveOfferText(coupon),
    }));
  }

  function setOfferMode(mode: "coupon" | "brand") {
    if (mode === "brand") {
      changeOfferType("none");
    } else {
      // Re-enter coupon mode. Offer fields get derived when a coupon is picked;
      // launch is blocked until then, so a neutral type is fine here.
      changeOfferType("percentage");
    }
  }

  function toggleChannel(channel: string) {
    setDraft((prev) => {
      const next = prev.channels.includes(channel)
        ? prev.channels.filter((c) => c !== channel)
        : [...prev.channels, channel];
      return { ...prev, channels: next.length ? next : [channel] };
    });
  }

  const selectedBranch = branches.find((b) => b.branch_id === draft.branchId);

  if (result) {
    return (
      <Reveal direction="up">
        <SpotlightCard className="surface relative overflow-hidden rounded-3xl border-emerald-500/30">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-50">
            <div className="aurora-field" />
          </div>
          <div className="flex items-start gap-4 p-6 sm:p-8">
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25">
              <CheckCircle2 className="size-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                Generation started
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                MIA is building your campaign now.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Personalized SMS and email previews for{" "}
                <span className="font-medium text-foreground">{selectedBranch?.name}</span> are being generated.
                This usually takes 30 to 60 seconds.
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:max-w-md">
                <Field
                  label="Coupon"
                  value={
                    isNoOffer
                      ? "Brand-only · no code"
                      : draft.couponCode || "Picked from POS at send"
                  }
                />
                <Field
                  label="Expires"
                  value={
                    isNoOffer
                      ? "—"
                      : result.couponExpiresAt
                      ? new Date(result.couponExpiresAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : formatExpiryWindow(draft.couponExpiryHours)
                  }
                />
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild className="shine">
                  <Link href="/studio">
                    View campaigns <ArrowRight className="ml-1 size-4" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setResult(null);
                    setDraft(defaultDraft(draft.branchId));
                  }}
                >
                  <Plus className="mr-1 size-4" />
                  Create another
                </Button>
              </div>
              <p className="mt-3 font-mono text-[11px] text-muted-foreground">{result.name}</p>
            </div>
          </div>
        </SpotlightCard>
      </Reveal>
    );
  }

  const readinessUrl = readiness?.ordering_url;
  const readinessCoupons = readiness?.online_coupons;
  // Manual selection (operator decision 2026-06-11): when this branch has
  // coupons, the operator MUST pick one before launching. If the branch has
  // no coupons, a brand-only send is still allowed.
  const catalogCount = readinessCoupons?.catalog?.length ?? 0;
  const couponSelectionMissing = !isNoOffer && catalogCount > 0 && draft.couponId == null;
  const selectedCoupon =
    readinessCoupons?.catalog?.find(
      (c) => c.coupon_id != null && c.coupon_id === draft.couponId,
    ) ?? null;
  const selectedCouponSummary = selectedCoupon
    ? `${
        selectedCoupon.is_bogo
          ? "BOGO"
          : (selectedCoupon.type || "").toUpperCase() === "AMOUNT" && selectedCoupon.rate
            ? `$${selectedCoupon.rate} off`
            : (selectedCoupon.type || "").toUpperCase() === "PERCENTAGE" && selectedCoupon.rate
              ? `${selectedCoupon.rate}% off`
              : selectedCoupon.name
      } · ${selectedCoupon.code}`
    : null;
  const offerExpiryLabel =
    selectedCoupon && couponHasOwnExpiry(selectedCoupon)
      ? `expires ${formatCouponExpiry(selectedCoupon.expiry_date_ms)}`
      : formatExpiryWindow(draft.couponExpiryHours);
  const launchBlocked =
    (readiness ? !readiness.ready_to_launch : readinessLoading || Boolean(readinessError)) ||
    couponSelectionMissing;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        {/* Pre-flight readiness banner — always shown so the operator
            sees the branch state before configuring anything. Red when
            URL missing (blocks launch); amber when no online coupons
            (will send brand-only); green when both healthy. */}
        <Reveal direction="up">
          <PreflightBanner
            loading={readinessLoading}
            retrying={readinessRetrying}
            error={readinessError}
            readiness={readiness}
            isNoOffer={isNoOffer}
            onRetry={() => void loadReadiness()}
          />
        </Reveal>

        <Reveal direction="up" delay={0.05}>
          <SectionCard step="Step 1" title="Restaurant" subtitle="Pick the location this campaign is for.">
            <Select value={String(draft.branchId)} onValueChange={(v) => changeBranch(Number(v))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {branches.map((b) => (
                  <SelectItem key={b.branch_id} value={String(b.branch_id)}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SectionCard>
        </Reveal>

        <Reveal direction="up" delay={0.1}>
        <SectionCard
          step="Step 2"
          title={isNoOffer ? "Brand-presence message" : "Offer & coupon"}
          subtitle={
            isNoOffer
              ? "Pure brand-presence pulse — no coupon, no discount. MIA writes a warm note tailored to each segment."
              : "Pick the POS coupon this campaign advertises — it defines the discount, minimum order, and expiry."
          }
        >
          {/* Mode: coupon-backed offer vs brand-presence (no offer). */}
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Campaign type">
            <OptionCard
              title="Offer with a coupon"
              detail="Advertise a real POS coupon (discount + code)."
              active={!isNoOffer}
              onSelect={() => setOfferMode("coupon")}
            />
            <OptionCard
              title="Brand presence · no offer"
              detail="Warm message with no coupon or discount."
              active={isNoOffer}
              onSelect={() => setOfferMode("brand")}
            />
          </div>

          {isNoOffer ? (
            <div className="space-y-1.5">
              <Label htmlFor="offer-desc">Message theme</Label>
              <Input
                id="offer-desc"
                value={draft.offerDescription}
                onChange={(e) => update("offerDescription", e.target.value)}
                placeholder="We were thinking about you today"
              />
              <p className="text-[11px] text-muted-foreground">
                MIA uses this as a tone hint, not literal copy. It still
                personalises per segment — VIP gets a warmer anniversary-style
                note, win-back gets a gentler invitation.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Tag className="size-3.5" /> Choose a coupon
                  <span className="text-destructive">*</span>
                </Label>
                {(readinessCoupons?.catalog?.length ?? 0) > 0 ? (
                  <>
                    <p className="text-[11px] text-muted-foreground">
                      Pick the exact POS coupon this campaign should advertise.
                      The discount, minimum order, and expiry below come straight
                      from that coupon — so the message can never contradict the code.
                    </p>
                    <CouponPicker
                      catalog={readinessCoupons?.catalog ?? []}
                      selectedCouponId={draft.couponId}
                      onSelect={selectCoupon}
                    />
                  </>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/10 px-3.5 py-3 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                    <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                    <span>
                      No active online coupons were found for this branch. Create an
                      online-redeemable coupon in your POS and refresh — or switch
                      to “Brand presence · no offer” above to send without a discount.
                    </span>
                  </div>
                )}
              </div>

              {/* Once a coupon is chosen, everything below is derived from it. */}
              {selectedCoupon && (
                <div className="space-y-4 rounded-xl border border-primary/20 bg-primary/[0.03] p-4">
                  <div className="flex flex-wrap gap-2">
                    <DerivedFact label="Discount" value={couponDiscountLabel(selectedCoupon)} />
                    <DerivedFact
                      label="Minimum order"
                      value={selectedCoupon.min_order_limit ? `$${selectedCoupon.min_order_limit}` : "None"}
                    />
                    <DerivedFact label="Expires" value={formatCouponExpiry(selectedCoupon.expiry_date_ms)} />
                    <DerivedFact label="Code" value={selectedCoupon.code} mono />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="offer-desc">Customer-facing offer text</Label>
                    <Input
                      id="offer-desc"
                      value={draft.offerDescription}
                      onChange={(e) => update("offerDescription", e.target.value)}
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Auto-filled from <code className="font-mono">{selectedCoupon.code}</code>. Edit the
                      wording if you like — the discount and code always stay locked to the coupon.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="offer-items">Items to highlight (optional)</Label>
                    <Input
                      id="offer-items"
                      value={draft.offerItems}
                      onChange={(e) => update("offerItems", e.target.value)}
                      placeholder="Falafel wrap, hummus plate"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Menu items MIA should mention in the copy. Doesn’t change the discount.
                    </p>
                  </div>

                  {/* Voucher validity only matters when the coupon has no expiry
                      of its own — otherwise the coupon's real expiry wins. */}
                  {!couponHasOwnExpiry(selectedCoupon) && (
                    <div className="space-y-1.5">
                      <Label>Voucher validity</Label>
                      <Select
                        value={String(draft.couponExpiryHours)}
                        onValueChange={(v) => update("couponExpiryHours", Number(v))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="4">4 hours · Urgent same-day</SelectItem>
                          <SelectItem value="24">24 hours · One full day</SelectItem>
                          <SelectItem value="72">3 days · Weekend window</SelectItem>
                          <SelectItem value="168">7 days · One week</SelectItem>
                          <SelectItem value="336">14 days · Two weeks</SelectItem>
                          <SelectItem value="720">30 days · One month</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-[10px] text-muted-foreground">
                        This coupon has no expiry in your POS, so MIA frames it as a
                        limited-time window for urgency.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-muted-foreground">Ordering link</Label>
                <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                  {readinessUrl?.value ? (
                    <a
                      href={readinessUrl.value}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all text-primary underline-offset-2 hover:underline"
                    >
                      {readinessUrl.value}
                      <ExternalLink className="ml-0.5 inline size-3" />
                    </a>
                  ) : (
                    <Link
                      href="/studio/settings#branch-profile"
                      className="text-primary underline-offset-2 hover:underline"
                    >
                      not configured — set it in Settings
                    </Link>
                  )}
                  <p className="mt-1">
                    MIA attaches this URL with UTM tracking so orders from this
                    campaign are attributed back automatically.
                  </p>
                </div>
              </div>
            </>
          )}
        </SectionCard>
        </Reveal>

        <Reveal direction="up" delay={0.15}>
        <SectionCard
          step="Step 3"
          title="Audience"
          subtitle="Operator-friendly choices over the same customer intelligence used by the admin console."
        >
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Audience">
            {audienceOptions.map((opt) => (
              <OptionCard
                key={opt.id}
                title={opt.label}
                detail={opt.detail}
                active={draft.audience === opt.id}
                onSelect={() => update("audience", opt.id)}
              />
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="max" className="flex items-center gap-1.5">
              <Users className="size-3.5" /> Maximum customers for this run
            </Label>
            <Input
              id="max"
              type="number"
              min={1}
              max={audienceCap?.effective_ceiling ?? 2000}
              value={draft.maxCustomers}
              onChange={(e) => update("maxCustomers", Number(e.target.value))}
            />
            {audienceCap && (() => {
              const ceiling = audienceCap.effective_ceiling;
              const willShip = Math.min(Math.max(1, draft.maxCustomers || 0), ceiling);
              const clamped = (draft.maxCustomers || 0) > ceiling;
              return (
                <p
                  className={`text-xs ${clamped ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`}
                >
                  {clamped ? (
                    <>
                      You asked for <strong>{draft.maxCustomers.toLocaleString()}</strong> but your branch
                      ceiling is <strong>{ceiling.toLocaleString()}</strong>. We&apos;ll send to{" "}
                      <strong>{willShip.toLocaleString()}</strong>.
                      {audienceCap.branch_override == null && (
                        <> Ask your admin to lift the ceiling on your branch in the admin portal.</>
                      )}
                    </>
                  ) : (
                    <>
                      Your branch ceiling is{" "}
                      <strong>{ceiling.toLocaleString()}</strong>
                      {audienceCap.branch_override != null && (
                        <> (custom limit set by admin)</>
                      )}
                      . MIA will only target eligible, opted-in guests up to that number.
                    </>
                  )}
                </p>
              );
            })()}
          </div>
        </SectionCard>
        </Reveal>

        <Reveal direction="up" delay={0.2}>
        <SectionCard
          step="Step 4"
          title="Tone & channels"
          subtitle="Choose the voice and which previews MIA should generate."
        >
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Tone">
            {toneOptions.map((opt) => (
              <OptionCard
                key={opt.id}
                title={opt.label}
                detail={opt.detail}
                active={draft.tone === opt.id}
                onSelect={() => update("tone", opt.id)}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "sms", label: "SMS", icon: MessageSquare },
              { id: "email", label: "Email", icon: Mail },
            ].map((ch) => {
              const active = draft.channels.includes(ch.id);
              return (
                <Button
                  key={ch.id}
                  type="button"
                  variant={active ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleChannel(ch.id)}
                >
                  <ch.icon className="mr-1.5 size-3.5" />
                  {ch.label}
                </Button>
              );
            })}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hint">Extra guidance for MIA (optional)</Label>
            <textarea
              id="hint"
              value={draft.messageHint}
              onChange={(e) => update("messageHint", e.target.value)}
              rows={3}
              placeholder="Example: mention fresh ingredients and keep it short."
              className="flex w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </div>
        </SectionCard>
        </Reveal>

        {launch.error && (
          <Alert variant="destructive">
            <AlertTitle>Generation failed</AlertTitle>
            <AlertDescription>
              {launch.error instanceof Error ? launch.error.message : "Unknown error"}
            </AlertDescription>
          </Alert>
        )}

        <Reveal direction="up" delay={0.25}>
        <SpotlightCard
          className={
            launchBlocked
              ? "surface relative overflow-hidden rounded-3xl border-destructive/30"
              : "surface relative overflow-hidden rounded-3xl border-primary/25"
          }
        >
          {!launchBlocked && (
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60">
              <div className="aurora-field" />
            </div>
          )}
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p
                className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${
                  launchBlocked ? "text-destructive" : "text-primary"
                }`}
              >
                {launchBlocked ? "Cannot launch yet" : "Ready to generate"}
              </p>
              <p className="mt-1.5 text-base font-semibold">
                {selectedBranch?.name || "Restaurant"} · {audienceOptions.find((a) => a.id === draft.audience)?.label} ·{" "}
                {toneOptions.find((t) => t.id === draft.tone)?.label}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {draft.channels.map((c) => c.toUpperCase()).join(" + ")} ·{" "}
                {isNoOffer
                  ? "No coupon · No order link · Brand presence"
                  : selectedCouponSummary
                  ? `${selectedCouponSummary} · ${offerExpiryLabel}`
                  : couponSelectionMissing
                  ? "Select a coupon below to continue"
                  : "No active POS coupons · brand-only message"}
              </p>
            </div>
            <Magnetic>
              <Button
                size="lg"
                className="shine"
                disabled={
                  launch.isPending ||
                  !draft.offerDescription.trim() ||
                  draft.channels.length === 0 ||
                  launchBlocked
                }
                onClick={() => launch.mutate()}
              >
                {launch.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                {launch.isPending
                  ? "Generating..."
                  : couponSelectionMissing
                  ? "Select a coupon to launch"
                  : launchBlocked
                  ? "Fix setup to launch"
                  : "Generate AI Preview"}
              </Button>
            </Magnetic>
          </div>
        </SpotlightCard>
        </Reveal>
      </div>

      <Reveal direction="left" delay={0.1} className="lg:sticky lg:top-24">
      <aside className="space-y-4">
        <SpotlightCard className="surface overflow-hidden rounded-2xl">
          <CardHeader className="border-b border-border/40 bg-muted/25 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <span className="grid size-7 place-items-center rounded-xl bg-primary/10 text-primary">
                <Sparkles className="size-3.5" />
              </span>
              Campaign preview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <PreviewRow label="Restaurant" value={selectedBranch?.name || `Branch #${draft.branchId}`} />
            <PreviewRow label="Restaurant time" value={selectedBranch?.timezone || "UTC"} />
            <PreviewRow
              label={isNoOffer ? "Theme" : "Offer"}
              value={
                isNoOffer
                  ? draft.offerDescription || "—"
                  : draft.couponId
                  ? draft.offerDescription || "—"
                  : "Select a coupon"
              }
            />
            {isNoOffer ? (
              <PreviewRow label="Coupon" value="No coupon · brand presence" />
            ) : (
              <PreviewRow
                label="Coupon"
                value={
                  selectedCouponSummary
                    ? selectedCouponSummary
                    : catalogCount > 0
                    ? "Select a coupon"
                    : "No active POS coupons"
                }
              />
            )}
            <PreviewRow
              label="Ordering URL"
              value={
                readinessUrl?.value
                  ? readinessUrl.value
                  : "Not configured"
              }
            />
            <PreviewRow label="Audience" value={audienceOptions.find((a) => a.id === draft.audience)?.label || "—"} />
            <PreviewRow label="Tone" value={toneOptions.find((t) => t.id === draft.tone)?.label || "—"} />
            <PreviewRow label="Channels" value={draft.channels.map((c) => c.toUpperCase()).join(" + ") || "—"} />
          </CardContent>
        </SpotlightCard>
        {isNoOffer ? (
          <p className="text-xs text-muted-foreground">
            MIA writes a warm, brand-only SMS and email built around{" "}
            <span className="font-medium text-foreground">{draft.offerDescription || "your theme"}</span>.{" "}
            <span className="font-medium text-foreground">No coupon, no order link, no expiry urgency.</span>{" "}
            Best for anniversary notes, new-menu teasers, or &quot;we miss you&quot; pulses.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            MIA generates SMS and email variants around{" "}
            <span className="font-medium text-foreground">{draft.offerDescription || "your offer"}</span>,
            advertises{" "}
            <span className="font-medium text-foreground">
              {selectedCoupon ? `your selected coupon (${selectedCoupon.code})` : "your selected POS coupon"}
            </span>
            , attaches your ordering URL with UTM tags, and frames it as a limited-time offer.
          </p>
        )}
      </aside>
      </Reveal>
    </div>
  );
}

function SectionCard({
  step,
  title,
  subtitle,
  children,
}: {
  step: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  // "Step 1" → "1" for the numbered chip; full label still announced for a11y.
  const stepNumber = step.replace(/[^0-9]/g, "") || step;
  return (
    <Card className="surface card-lift overflow-hidden rounded-2xl">
      <CardHeader className="border-b border-border/40 bg-muted/20 pb-4">
        <div className="flex items-center gap-2.5">
          <span
            className="grid size-7 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-xs font-bold tabular-nums text-primary-foreground shadow-sm shadow-primary/25"
            aria-hidden="true"
          >
            {stepNumber}
          </span>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary/80">{step}</p>
        </div>
        <CardTitle className="mt-2 text-base font-semibold">{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">{children}</CardContent>
    </Card>
  );
}

function PreviewRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/50 pb-2 last:border-0 last:pb-0">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className={`max-w-[60%] break-words [overflow-wrap:anywhere] text-right text-sm font-medium ${mono ? "font-mono text-[12px]" : ""}`}>{value}</span>
    </div>
  );
}

function DerivedFact({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/70 px-3 py-1.5 transition-colors hover:border-primary/30">
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className={`text-sm font-semibold ${mono ? "font-mono text-[12px]" : ""}`}>{value}</p>
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/60 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-1 text-sm font-semibold ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}

function toneCopy(tone: Tone): string {
  switch (tone) {
    case "premium":
      return "Keep the tone polished, high-quality, and brand-forward.";
    case "urgent":
      return "Create light urgency without sounding pushy.";
    case "family":
      return "Keep the tone family-friendly and easy to understand.";
    default:
      return "Keep the tone warm, simple, and neighborly.";
  }
}

function audienceCopy(a: Audience): string {
  switch (a) {
    case "vip_loyal":
      return "Prioritize VIP and loyal customers with stronger personalization.";
    case "regulars":
      return "Focus on regular customers who may respond to a timely offer.";
    case "at_risk":
      return "Win back customers who have not ordered recently.";
    default:
      return "Target active customers who are likely to order again.";
  }
}

function PreflightBanner({
  loading,
  retrying,
  error,
  readiness,
  isNoOffer,
  onRetry,
}: {
  loading: boolean;
  retrying: boolean;
  error: string | null;
  readiness: ReadinessSnapshot | null;
  isNoOffer: boolean;
  onRetry: () => void;
}) {
  if (loading && !readiness) {
    return (
      <Alert className="border-muted bg-muted/40">
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
        <AlertTitle>Checking your branch...</AlertTitle>
        <AlertDescription>
          Looking up the ordering URL and online coupons configured in your POS.
        </AlertDescription>
      </Alert>
    );
  }

  if (error || !readiness) {
    return (
      <Alert className="border-amber-500/40 bg-amber-500/10">
        <TriangleAlert className="size-4 text-amber-600 dark:text-amber-400" />
        <AlertTitle className="text-amber-700 dark:text-amber-300">
          {retrying ? "Reconnecting to your branch..." : "Could not check branch readiness"}
        </AlertTitle>
        <AlertDescription className="space-y-2 text-amber-700/90 dark:text-amber-300/90">
          <p>
            {error ||
              "MIA could not reach the readiness check (often during nightly database maintenance). This does not mean your ordering URL is missing."}
          </p>
          <p className="text-xs">
            MIA will retry automatically for up to 30 minutes. You can also check again manually.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry} disabled={loading || retrying}>
            {retrying ? (
              <>
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                Checking again...
              </>
            ) : (
              "Check again"
            )}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const url = readiness.ordering_url;
  const coupons = readiness.online_coupons;

  if (url.status === "error") {
    return (
      <Alert className="border-amber-500/40 bg-amber-500/10">
        {retrying ? (
          <Loader2 className="size-4 animate-spin text-amber-600 dark:text-amber-400" />
        ) : (
          <TriangleAlert className="size-4 text-amber-600 dark:text-amber-400" />
        )}
        <AlertTitle className="text-amber-700 dark:text-amber-300">
          {retrying
            ? "Waiting for database — checking again..."
            : "Temporary issue — not a missing URL"}
        </AlertTitle>
        <AlertDescription className="space-y-2 text-amber-700/90 dark:text-amber-300/90">
          <p>
            {url.reason ||
              "restaurant_db is temporarily unreachable (common during nightly backups). Your ordering link is probably still fine."}
          </p>
          <p className="text-xs">
            MIA retries automatically. Launch stays paused until the check succeeds.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
            {retrying ? (
              <>
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                Checking again...
              </>
            ) : (
              "Check again now"
            )}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (readiness.check_status === "stale_ok") {
    return (
      <Alert className="border-amber-500/30 bg-amber-500/10">
        <TriangleAlert className="size-4 text-amber-600 dark:text-amber-400" />
        <AlertTitle className="text-amber-700 dark:text-amber-300">Using last-known-good branch profile</AlertTitle>
        <AlertDescription className="text-amber-700/90 dark:text-amber-300/90">
          Database is in a short maintenance window, so MIA is using your cached ordering URL
          {readiness.last_verified_at
            ? ` (last verified ${readiness.last_verified_at})`
            : ""}
          . Coupons were refreshed from the API. You can launch; MIA will re-verify before send.
        </AlertDescription>
      </Alert>
    );
  }

  if (url.status !== "ok") {
    const title =
      url.status === "disabled"
        ? "Cannot launch — online ordering is turned off"
        : "Cannot launch — no online ordering URL";
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>
          {url.reason ||
            "This branch has no active online ordering URL set up in the POS."}{" "}
          <Link
            href="/studio/settings#branch-profile"
            className="font-medium underline underline-offset-2"
          >
            Open Branch Profile
          </Link>
        </AlertDescription>
      </Alert>
    );
  }

  if (!isNoOffer && coupons.count === 0) {
    // Soft warning — campaign will still launch but as brand-only.
    return (
      <Alert className="border-amber-500/40 bg-amber-500/10">
        <TriangleAlert className="size-4 text-amber-600 dark:text-amber-400" />
        <AlertTitle className="text-amber-700 dark:text-amber-300">
          Heads up — no active POS coupons
        </AlertTitle>
        <AlertDescription className="text-amber-700/90 dark:text-amber-300/90">
          MIA can still send this campaign, but{" "}
          <span className="font-medium">without a discount code</span> (a
          warm brand message instead). To send an offer, create a coupon in
          your POS with online redemption enabled, then refresh.
        </AlertDescription>
      </Alert>
    );
  }

  // Healthy — quietly green so the operator's eye isn't drawn here.
  return (
    <Alert className="border-emerald-500/30 bg-emerald-500/10">
      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
      <AlertTitle className="text-emerald-700 dark:text-emerald-300">Branch ready</AlertTitle>
      <AlertDescription className="text-emerald-700/90 dark:text-emerald-300/90">
        Ordering link{" "}
        <a
          href={url.value || "#"}
          target="_blank"
          rel="noreferrer"
          className="font-medium underline underline-offset-2"
        >
          {url.value}
        </a>{" "}
        ·{" "}
        {coupons.count} active POS coupon{coupons.count === 1 ? "" : "s"}.
        Choose one below to attach it to this campaign.
      </AlertDescription>
    </Alert>
  );
}
