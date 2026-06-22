"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { BranchSummary } from "@/lib/api/schemas";
import type { PendingDecision, PendingDecisionsResponse } from "@/lib/api/pending-decisions";
import {
  formatNumber,
  formatRestaurantDateTime,
} from "@/lib/utils/format";

const POLL_INTERVAL_MS = 12_000;

/**
 * Operator inbox of MIA-proposed campaigns awaiting approval.
 *
 * Hydrates from a Server-Component-rendered initial response, then polls
 * `/api/proxy/pending-decisions` periodically so newly-detected triggers
 * surface without manual refresh. Approvals and rejections call the
 * matching Next proxies which forward to FastAPI under the operator's
 * session token.
 *
 * Hard-rules baked in:
 *   - Approve flips `execution.approval_status = "approved"` on the
 *     DynamoDB item but does NOT itself dispatch SMS to real customers.
 *     Real dispatch is gated downstream by `OPERATING_MODE` and the
 *     policy guard. This keeps the safety story honest.
 *   - Reject is final-for-this-decision; the operator is asked for an
 *     optional reason that's stored alongside the audit timestamp.
 *   - Card is hidden when there are zero pending decisions to keep the
 *     dashboard clean.
 */
export function PendingApprovalsCard({
  initial,
  branches,
}: {
  initial: PendingDecisionsResponse;
  branches: BranchSummary[];
}) {
  const router = useRouter();
  const [data, setData] = useState<PendingDecisionsResponse>(initial);
  const [busy, setBusy] = useState<{ id: string; action: "approve" | "reject" } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PendingDecision | null>(null);

  // Periodic refresh while at least one decision is pending. The interval
  // self-clears once the inbox is empty so we don't keep polling forever
  // for a quiet branch.
  useEffect(() => {
    if (data.total === 0) return;
    let cancelled = false;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch(
          `/api/proxy/pending-decisions${data.branch_id ? `?branch_id=${data.branch_id}` : ""}`,
        );
        if (!res.ok || cancelled) return;
        const next = (await res.json()) as PendingDecisionsResponse;
        if (!cancelled) setData(next);
      } catch {
        /* ignore — next tick will retry */
      }
    }, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [data.total, data.branch_id]);

  if (data.total === 0) return null;

  async function approve(d: PendingDecision) {
    setBusy({ id: d.decision_id, action: "approve" });
    try {
      const res = await fetch(`/api/proxy/decisions/${encodeURIComponent(d.decision_id)}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || "Approval failed");
      }
      toast.success("Approved", {
        description: "The decision is queued for delivery under current safety mode.",
      });
      setData((prev) => ({
        ...prev,
        pending: prev.pending.filter((p) => p.decision_id !== d.decision_id),
        total: Math.max(0, prev.total - 1),
      }));
      router.refresh();
    } catch (err) {
      toast.error("Approval failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setBusy(null);
    }
  }

  async function reject(
    d: PendingDecision,
    payload: { reason_category: string; reason: string; suppress_similar_days: number },
  ) {
    setBusy({ id: d.decision_id, action: "reject" });
    try {
      const res = await fetch(`/api/proxy/decisions/${encodeURIComponent(d.decision_id)}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason_category: payload.reason_category || undefined,
          reason: payload.reason || undefined,
          suppress_similar_days: payload.suppress_similar_days || undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || "Reject failed");
      }
      // Toast with one-click Undo CTA — calls /restore on click.
      toast.success("Campaign rejected", {
        description:
          payload.suppress_similar_days > 0
            ? `MIA will hold off on similar campaigns for ${payload.suppress_similar_days} days. You have 24 hours to undo.`
            : "You have 24 hours to undo this if you change your mind.",
        action: {
          label: "Undo",
          onClick: () => restore(d.decision_id),
        },
        duration: 12000,
      });
      setData((prev) => ({
        ...prev,
        pending: prev.pending.filter((p) => p.decision_id !== d.decision_id),
        total: Math.max(0, prev.total - 1),
      }));
      setRejectTarget(null);
      router.refresh();
    } catch (err) {
      toast.error("Reject failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setBusy(null);
    }
  }

  async function restore(decisionId: string) {
    try {
      const res = await fetch(`/api/proxy/decisions/${encodeURIComponent(decisionId)}/restore`, {
        method: "POST",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || "Restore failed");
      }
      toast.success("Restored", {
        description: "Campaign is back in your inbox awaiting review.",
      });
      router.refresh();
      // Re-fetch pending list immediately so the card repopulates.
      try {
        const r = await fetch(
          `/api/proxy/pending-decisions${data.branch_id ? `?branch_id=${data.branch_id}` : ""}`,
        );
        if (r.ok) setData(await r.json());
      } catch {
        /* ignore */
      }
    } catch (err) {
      toast.error("Couldn't restore", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <>
      <Reveal direction="up">
        <Card className="surface card-lift relative overflow-hidden rounded-2xl border-amber-500/35 bg-gradient-to-br from-amber-500/[0.07] via-card to-card shadow-md shadow-amber-500/10">
          <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 ring-1 ring-black/5">
                <Bell className="size-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-semibold tracking-tight">Awaiting your approval</CardTitle>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  MIA detected actionable conditions and prepared {data.total} campaign
                  {data.total === 1 ? "" : "s"}. Review and approve to send (test mode), or reject.
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className="gap-1.5 rounded-full border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            >
              <Inbox className="size-3.5" />
              {data.total} pending
            </Badge>
          </CardHeader>
          <CardContent>
            <Stagger className="space-y-3" gap={0.07}>
              {data.pending.map((d) => (
                <StaggerItem key={d.decision_id}>
                  <PendingRow
                    decision={d}
                    branches={branches}
                    busy={busy?.id === d.decision_id ? busy.action : null}
                    onApprove={() => approve(d)}
                    onRequestReject={() => setRejectTarget(d)}
                  />
                </StaggerItem>
              ))}
            </Stagger>
          </CardContent>
        </Card>
      </Reveal>

      <RejectDialog
        target={rejectTarget}
        busy={busy?.action === "reject" && rejectTarget != null && busy.id === rejectTarget.decision_id}
        onClose={() => setRejectTarget(null)}
        onConfirm={(payload) => rejectTarget && reject(rejectTarget, payload)}
      />
    </>
  );
}

function PendingRow({
  decision,
  branches,
  busy,
  onApprove,
  onRequestReject,
}: {
  decision: PendingDecision;
  branches: BranchSummary[];
  busy: "approve" | "reject" | null;
  onApprove: () => void;
  onRequestReject: () => void;
}) {
  const branchTimezone = lookupBranchTimezone(decision.branch_id, branches);
  const offer = decision.offer?.description?.trim() || "General invitation";
  const trigger = humanTrigger(decision.trigger_type);
  const detected = formatRestaurantDateTime(decision.created_at, branchTimezone);

  const sms = decision.channel?.sms_count || 0;
  const email = decision.channel?.email_count || 0;
  const audience = decision.customers_targeted || decision.segment?.customer_count || 0;

  return (
    <div className="card-lift rounded-2xl border border-border/70 bg-card/80 p-4 transition hover:border-amber-500/30">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1.5 rounded-full border-primary/30 bg-primary/5 text-primary">
              <Sparkles className="size-3.5" />
              {trigger}
            </Badge>
            <Badge variant="outline" className="gap-1.5 rounded-full">
              <Users className="size-3.5" />
              {formatNumber(audience)} customers
            </Badge>
            {(sms > 0 || email > 0) && (
              <Badge variant="outline" className="rounded-full text-[11px] text-muted-foreground">
                {sms > 0 && `SMS ×${sms}`}
                {sms > 0 && email > 0 && " · "}
                {email > 0 && `Email ×${email}`}
              </Badge>
            )}
          </div>
          <p className="text-sm font-semibold leading-snug">{offer}</p>
          <p className="text-[11px] text-muted-foreground">
            <Clock className="-mt-0.5 mr-1 inline size-3" />
            Detected {detected}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 lg:flex-nowrap">
          <Button asChild size="sm" variant="ghost">
            <Link href={`/studio/campaigns/${encodeURIComponent(decision.decision_id)}`}>
              Review <ArrowRight className="ml-1 size-3.5" />
            </Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy != null}
            onClick={onRequestReject}
          >
            {busy === "reject" ? (
              <Loader2 className="mr-1 size-3.5 animate-spin" />
            ) : (
              <X className="mr-1 size-3.5" />
            )}
            Reject
          </Button>
          <Button size="sm" className="shine" disabled={busy != null} onClick={onApprove}>
            {busy === "approve" ? (
              <Loader2 className="mr-1 size-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="mr-1 size-3.5" />
            )}
            Approve
          </Button>
        </div>
      </div>
    </div>
  );
}

const REJECT_REASONS = [
  { id: "wrong_audience", label: "Wrong audience", hint: "Targets the wrong segment of customers" },
  { id: "wrong_offer", label: "Wrong offer", hint: "Discount or item doesn't fit my margins" },
  { id: "wrong_timing", label: "Wrong timing", hint: "Bad time of day, week, or relative to events" },
  { id: "other", label: "Other", hint: "Explain in your own words below" },
] as const;

const SUPPRESS_OPTIONS = [
  { value: 0, label: "Don't suppress similar (allow MIA to retry)" },
  { value: 7, label: "Suppress similar campaigns for 7 days" },
  { value: 14, label: "Suppress similar campaigns for 14 days" },
  { value: 30, label: "Suppress similar campaigns for 30 days" },
] as const;

function RejectDialog({
  target,
  busy,
  onClose,
  onConfirm,
}: {
  target: PendingDecision | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: (payload: { reason_category: string; reason: string; suppress_similar_days: number }) => void;
}) {
  const [reasonCategory, setReasonCategory] = useState<string>("wrong_audience");
  const [reason, setReason] = useState("");
  const [suppressDays, setSuppressDays] = useState<number>(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!target) {
      setReason("");
      setReasonCategory("wrong_audience");
      setSuppressDays(0);
    }
  }, [target]);

  return (
    <Dialog open={target != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <X className="size-5 text-destructive" />
            Reject this campaign
          </DialogTitle>
          <DialogDescription>
            Tell MIA why so future suggestions improve. You&apos;ll have{" "}
            <strong>24 hours to undo</strong> if you change your mind.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Why are you rejecting?
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {REJECT_REASONS.map((opt) => {
                const active = reasonCategory === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReasonCategory(opt.id)}
                    disabled={busy || pending}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-destructive bg-destructive/5"
                        : "border-border hover:border-foreground/30 hover:bg-muted/30"
                    }`}
                  >
                    <p className="text-sm font-semibold">{opt.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{opt.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              More detail (optional)
            </p>
            <Input
              placeholder='e.g. "Discount is too high for VIPs" or "Send Tuesday instead"'
              maxLength={280}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy || pending}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Stop MIA from suggesting similar campaigns
            </p>
            <div className="space-y-1.5">
              {SUPPRESS_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-md border p-2 text-sm transition ${
                    suppressDays === opt.value
                      ? "border-primary/40 bg-primary/5"
                      : "border-border hover:border-foreground/20"
                  }`}
                >
                  <input
                    type="radio"
                    name="suppress"
                    value={opt.value}
                    checked={suppressDays === opt.value}
                    onChange={() => setSuppressDays(opt.value)}
                    disabled={busy || pending}
                    className="accent-primary"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy || pending}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={busy || pending}
            onClick={() =>
              startTransition(() =>
                onConfirm({
                  reason_category: reasonCategory,
                  reason: reason.trim(),
                  suppress_similar_days: suppressDays,
                }),
              )
            }
          >
            {(busy || pending) && <Loader2 className="mr-1 size-3.5 animate-spin" />}
            Confirm reject
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function lookupBranchTimezone(branchIdRaw: string, branches: BranchSummary[]): string {
  const id = Number(branchIdRaw);
  const match = branches.find((b) => b.branch_id === id);
  return match?.timezone || "UTC";
}

// humanTrigger now re-exported from the shared utility so every surface
// (Outcome card, inbox, performance, exports) speaks the same vocabulary.
import { humanTrigger as _humanTrigger } from "@/lib/utils/triggers";
function humanTrigger(triggerType: string): string {
  return _humanTrigger(triggerType);
}

// Re-export the sparkle for the empty-state placeholder branding.
export { CheckCircle2 };
