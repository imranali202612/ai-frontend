"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Reveal } from "@/components/motion/primitives";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  InvestorCard,
  InvestorCardContent,
  InvestorCardHeader,
  InvestorCardTitle,
} from "@/components/ui/investor-card";
import { EmailPreviewFrame, SmsPreviewFrame } from "@/components/ui/message-preview";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CustomerAuditTable } from "@/components/campaigns/customer-audit-table";
import { StatusPill } from "@/components/campaigns/status-pill";
import type { Decision, MessageSample } from "@/lib/api/schemas";
import type { BusinessCampaign } from "@/lib/business/types";
import { formatRestaurantDateTime } from "@/lib/utils/format";

type ApprovalState = "pending" | "approved" | "rejected" | "indeterminate";

function initialApprovalState(decision: Decision): ApprovalState {
  const exec = (decision.execution as Record<string, unknown> | undefined) || {};
  const status = String(exec.approval_status || "").toLowerCase();
  if (status === "approved") return "approved";
  if (status === "rejected") return "rejected";
  const mode = String(exec.operating_mode || "").toLowerCase();
  // Only `notify_and_approve` runs are meaningfully "pending". Other modes
  // bypass the operator inbox entirely and don't show approve/reject CTAs.
  if (mode === "notify_and_approve") return "pending";
  return "indeterminate";
}

function safeHtml(html?: string) {
  return html || "<div style='font-family:Arial;padding:24px;color:#334155'>Email preview is not available for this sample.</div>";
}

export function CampaignReview({ decision, campaign }: { decision: Decision; campaign: BusinessCampaign }) {
  const router = useRouter();
  const samples = useMemo(() => decision.messages_sample.slice(0, 6), [decision.messages_sample]);
  const sample = samples[0];
  const [tab, setTab] = useState<"sms" | "email">("sms");
  const [approval, setApproval] = useState<ApprovalState>(() => initialApprovalState(decision));
  const [submitting, setSubmitting] = useState<"approve" | "reject" | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [dispatchInfo, setDispatchInfo] = useState<{
    dispatched: boolean;
    sms: number;
    email: number;
    reason?: string;
  } | null>(null);

  async function submitApproval(action: "approve" | "reject") {
    setSubmitting(action);
    try {
      const res = await fetch(
        `/api/proxy/decisions/${encodeURIComponent(decision.decision_id)}/${action}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        },
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.detail || `${action} failed`);
      }
      setApproval(action === "approve" ? "approved" : "rejected");
      if (action === "approve") {
        const d = (body?.dispatch || {}) as { dispatched?: boolean; sms_count?: number; email_count?: number; reason?: string };
        const info = {
          dispatched: !!d.dispatched,
          sms: Number(d.sms_count || 0),
          email: Number(d.email_count || 0),
          reason: d.reason,
        };
        setDispatchInfo(info);
        toast.success("Campaign approved", {
          description: info.dispatched
            ? `Sending now to ${info.sms} SMS + ${info.email} email.`
            : info.reason
              ? `Approved. Not sent: ${info.reason}`
              : "Approved.",
        });
      } else {
        toast.success("Rejected", {
          description: "Logged in the audit trail. MIA will not retry this exact campaign.",
        });
      }
      router.refresh();
    } catch (err) {
      toast.error(`${action === "approve" ? "Approval" : "Reject"} failed`, {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function copyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("Copy failed");
    }
  }

  async function sendTest(kind: "sms" | "email", s: MessageSample) {
    setSending(kind);
    try {
      const payload =
        kind === "sms"
          ? { kind: "sms", message: s.sms || s.message }
          : {
              kind: "email",
              subject: s.email_subject || "MIA campaign preview",
              html_content: s.email_html,
              message: !s.email_html ? s.message : "",
            };
      const res = await fetch("/api/proxy/test-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.sent) toast.success(`Test ${kind.toUpperCase()} sent`, { description: `to ${data.to}` });
      else toast.error(`Test ${kind.toUpperCase()} failed`, { description: data?.error || "Unknown" });
    } catch (e) {
      toast.error("Test send failed", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setSending(null);
    }
  }

  const offerDiagnostic = decision.offer?.diagnostic || "";
  const offerDiagnosticCode = decision.offer?.diagnostic_code || "";
  const actualCouponCode = (decision.offer?.coupon_code || "").trim();
  const actualOrderLink = (decision.offer?.order_link || "").trim();

  return (
    <div className="space-y-6">
      <Reveal direction="up">
        <InvestorCard accent className="surface overflow-hidden">
          <InvestorCardContent className="flex flex-wrap items-start justify-between gap-4 p-6">
            <div className="space-y-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary/80">
                Campaign review
              </p>
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{campaign.title}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="rounded-full bg-background/80">
                  {campaign.branchName}
                </Badge>
                <Badge variant="outline" className="rounded-full bg-background/80">
                  {formatRestaurantDateTime(campaign.createdAt, campaign.branchTimezone)}
                </Badge>
                <Badge variant="outline" className="rounded-full bg-background/80">
                  {campaign.audienceSize.toLocaleString()} guests analyzed
                </Badge>
                <StatusPill
                  status={
                    approval === "approved"
                      ? "approved_test"
                      : approval === "rejected"
                        ? "blocked"
                        : campaign.status
                  }
                />
              </div>
            </div>
            <ApprovalControls
              approval={approval}
              submitting={submitting}
              audienceSize={campaign.audienceSize}
              dispatchInfo={dispatchInfo}
              onApprove={() => submitApproval("approve")}
              onReject={() => submitApproval("reject")}
            />
          </InvestorCardContent>
        </InvestorCard>
      </Reveal>

      {offerDiagnostic && (
        <Alert className="border-amber-400/40 bg-amber-500/10">
          <TriangleAlert className="size-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="text-amber-900 dark:text-amber-200">
            {offerDiagnosticCode === "no_active_online_coupons"
              ? "No active online coupons — shipping as brand-only"
              : offerDiagnosticCode === "no_qualifying_offer"
                ? "No qualifying offer matched — shipping as brand-only"
                : "Heads up about this campaign's offer"}
          </AlertTitle>
          <AlertDescription className="text-amber-900/80">
            {offerDiagnostic}{" "}
            {offerDiagnosticCode && (
              <>
                Add an online-redeemable coupon in your POS to enable
                offer-driven campaigns next time.
              </>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Reveal direction="right">
          <InvestorCard className="surface h-full">
            <InvestorCardHeader className="border-b border-border/40 bg-muted/15 pb-4">
              <InvestorCardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                Why MIA chose this
              </InvestorCardTitle>
            </InvestorCardHeader>
            <InvestorCardContent className="space-y-2.5 pt-4 text-sm">
              <Reason title="Offer" text={decision.offer?.description || "General invitation"} />
              <Reason
                title="Order link"
                text={actualOrderLink || campaign.orderLink || "Not attached"}
              />
              <Reason
                title="Coupon"
                text={
                  actualCouponCode
                    ? `${actualCouponCode}${
                        campaign.couponExpiresAt
                          ? ` · expires ${formatRestaurantDateTime(
                              campaign.couponExpiresAt,
                              campaign.branchTimezone,
                            )}`
                          : ""
                      }`
                    : offerDiagnosticCode
                      ? "No POS coupon attached — brand-only message"
                      : "No coupon attached"
                }
              />
              <Reason
                title="Audience"
                text={`${decision.segment?.customer_count || campaign.audienceSize} customers matched.`}
              />
              <Reason
                title="Safety"
                text="Nothing is sent until you approve — MIA never messages your customers on its own."
              />
            </InvestorCardContent>
          </InvestorCard>
        </Reveal>

        <Reveal direction="left" delay={0.08}>
          <InvestorCard accent className="surface overflow-hidden">
            <InvestorCardHeader className="border-b border-border/40 bg-muted/15">
              <div>
                <InvestorCardTitle>AI message preview</InvestorCardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Showing 1 of {samples.length} personalized samples · full list in Excel export
                </p>
              </div>
            </InvestorCardHeader>
            <InvestorCardContent className="pt-5">
              {!sample ? (
                <div className="rounded-xl border border-dashed border-border bg-muted/30 p-10 text-center text-sm text-muted-foreground">
                  Message preview is not available yet.
                </div>
              ) : (
                <Tabs value={tab} onValueChange={(v) => setTab(v as "sms" | "email")}>
                  <TabsList className="grid w-full max-w-xs grid-cols-2 rounded-xl bg-muted/50 p-1">
                    <TabsTrigger value="sms" className="rounded-lg data-[state=active]:shadow-sm">
                      <MessageSquare className="mr-1.5 size-3.5" /> SMS
                    </TabsTrigger>
                    <TabsTrigger value="email" className="rounded-lg data-[state=active]:shadow-sm">
                      <Mail className="mr-1.5 size-3.5" /> Email
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="sms" className="mt-6 space-y-4">
                    <SmsPreviewFrame message={sample.sms || sample.message || ""} />
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyText(sample.sms || sample.message || "", "sms")}
                      >
                        {copied === "sms" ? <Check className="mr-1.5 size-3.5" /> : <Copy className="mr-1.5 size-3.5" />}
                        {copied === "sms" ? "Copied" : "Copy SMS"}
                      </Button>
                      <Button size="sm" onClick={() => sendTest("sms", sample)} disabled={sending === "sms"}>
                        {sending === "sms" ? (
                          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                        ) : (
                          <Send className="mr-1.5 size-3.5" />
                        )}
                        Send test SMS
                      </Button>
                    </div>
                  </TabsContent>
                  <TabsContent value="email" className="mt-6 space-y-4">
                    <EmailPreviewFrame subject={sample.email_subject || "MIA campaign preview"}>
                      <iframe
                        title="Email campaign preview"
                        srcDoc={safeHtml(sample.email_html)}
                        className="h-[520px] w-full border-0 bg-white"
                      />
                    </EmailPreviewFrame>
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyText(sample.email_html || "", "email")}
                      >
                        {copied === "email" ? <Check className="mr-1.5 size-3.5" /> : <Copy className="mr-1.5 size-3.5" />}
                        {copied === "email" ? "Copied" : "Copy HTML"}
                      </Button>
                      <Button size="sm" onClick={() => sendTest("email", sample)} disabled={sending === "email"}>
                        {sending === "email" ? (
                          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                        ) : (
                          <Send className="mr-1.5 size-3.5" />
                        )}
                        Send test email
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              )}
            </InvestorCardContent>
          </InvestorCard>
        </Reveal>
      </div>

      <CustomerAuditTable decision={decision} branchTimezone={campaign.branchTimezone} />
    </div>
  );
}

function Reason({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border border-border/50 bg-background/60 p-3 transition hover:border-primary/20 hover:bg-muted/30">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{title}</p>
      <p className="mt-1.5 break-words [overflow-wrap:anywhere] text-sm leading-relaxed">{text}</p>
    </div>
  );
}

function ApprovalControls({
  approval,
  submitting,
  audienceSize,
  dispatchInfo,
  onApprove,
  onReject,
}: {
  approval: ApprovalState;
  submitting: "approve" | "reject" | null;
  audienceSize: number;
  dispatchInfo: { dispatched: boolean; sms: number; email: number; reason?: string } | null;
  onApprove: () => void;
  onReject: () => void;
}) {
  if (approval === "approved") {
    const sent = dispatchInfo?.dispatched;
    const label = sent
      ? `Approved — sent to ${dispatchInfo!.sms} SMS + ${dispatchInfo!.email} email`
      : dispatchInfo && !dispatchInfo.dispatched
        ? "Approved — enable sending to deliver"
        : "Approved";
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 px-4 py-3 text-sm font-medium text-emerald-800 shadow-sm dark:text-emerald-300">
        <ShieldCheck className="size-4 shrink-0" />
        {label}
      </div>
    );
  }
  if (approval === "rejected") {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-destructive/35 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive shadow-sm">
        <X className="size-4 shrink-0" />
        Rejected — MIA will not retry this exact campaign
      </div>
    );
  }
  if (approval === "indeterminate") {
    // Either an older decision without operating_mode metadata, or one
    // run in autonomous / notify_only mode. No approve/reject controls
    // are meaningful here; show a quiet status hint instead.
    return (
      <Badge variant="outline" className="text-xs text-muted-foreground">
        Not awaiting approval
      </Badge>
    );
  }
  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="lg" disabled={submitting != null} onClick={onReject}>
          {submitting === "reject" ? (
            <Loader2 className="mr-1.5 size-4 animate-spin" />
          ) : (
            <X className="mr-1.5 size-4" />
          )}
          Reject
        </Button>
        <Button size="lg" className="shine" disabled={submitting != null} onClick={onApprove}>
          {submitting === "approve" ? (
            <Loader2 className="mr-1.5 size-4 animate-spin" />
          ) : (
            <Send className="mr-1.5 size-4" />
          )}
          Approve{audienceSize > 0 ? ` ${audienceSize.toLocaleString()} customers` : ""}
        </Button>
      </div>
      <p className="max-w-xs text-right text-[11px] text-muted-foreground">
        If live sending is on for this branch, approving sends SMS + email now.
        If the branch is in simulation, it&apos;s saved as a preview — nothing goes out.
      </p>
    </div>
  );
}
