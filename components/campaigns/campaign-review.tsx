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

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `${action} failed`);
      }
      setApproval(action === "approve" ? "approved" : "rejected");
      toast.success(action === "approve" ? "Approved" : "Rejected", {
        description:
          action === "approve"
            ? "MIA will dispatch this campaign under current safety mode."
            : "Logged in the audit trail. MIA will not retry this exact decision.",
      });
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
      <Card>
        <CardContent className="flex flex-wrap items-start justify-between gap-3 p-5">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">{campaign.title}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{campaign.branchName}</Badge>
              <Badge variant="outline">
                {formatRestaurantDateTime(campaign.createdAt, campaign.branchTimezone)}
              </Badge>
              <Badge variant="outline">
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
            onApprove={() => submitApproval("approve")}
            onReject={() => submitApproval("reject")}
          />
        </CardContent>
      </Card>

      {offerDiagnostic && (
        <Alert className="border-amber-300 bg-amber-50">
          <TriangleAlert className="size-4 text-amber-700" />
          <AlertTitle className="text-amber-900">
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

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Why MIA chose this</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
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
              <Reason title="Safety" text="Customers do not receive messages from this screen." />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-sm">AI message preview</CardTitle>
            <span className="text-xs text-muted-foreground">
              Showing one of {samples.length} samples · full details in Excel
            </span>
          </CardHeader>
          <CardContent>
            {!sample ? (
              <div className="rounded-md border border-border/60 bg-muted/40 p-8 text-center text-sm text-muted-foreground">
                Message preview is not available yet.
              </div>
            ) : (
              <Tabs value={tab} onValueChange={(v) => setTab(v as "sms" | "email")}>
                <TabsList>
                  <TabsTrigger value="sms">
                    <MessageSquare className="mr-1.5 size-3.5" /> SMS
                  </TabsTrigger>
                  <TabsTrigger value="email">
                    <Mail className="mr-1.5 size-3.5" /> Email
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="sms" className="mt-4 space-y-3">
                  <div className="mx-auto max-w-sm rounded-2xl border bg-card p-4 shadow-sm">
                    <p className="mb-2 text-center text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      SMS preview
                    </p>
                    <div className="rounded-2xl bg-primary px-4 py-3 text-sm text-primary-foreground">
                      {sample.sms || sample.message}
                    </div>
                  </div>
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
                <TabsContent value="email" className="mt-4 space-y-3">
                  <div className="rounded-md border border-border bg-muted/40 p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Subject</p>
                    <p className="mt-1 text-sm font-semibold">
                      {sample.email_subject || "MIA campaign preview"}
                    </p>
                  </div>
                  <iframe
                    title="Email campaign preview"
                    srcDoc={safeHtml(sample.email_html)}
                    className="h-[540px] w-full rounded-md border border-border bg-white"
                  />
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
          </CardContent>
        </Card>
      </div>

      <CustomerAuditTable decision={decision} branchTimezone={campaign.branchTimezone} />
    </div>
  );
}

function Reason({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-md border border-border/60 bg-muted/30 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{title}</p>
      <p className="mt-1 text-sm">{text}</p>
    </div>
  );
}

function ApprovalControls({
  approval,
  submitting,
  onApprove,
  onReject,
}: {
  approval: ApprovalState;
  submitting: "approve" | "reject" | null;
  onApprove: () => void;
  onReject: () => void;
}) {
  if (approval === "approved") {
    return (
      <div className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
        <ShieldCheck className="size-4" />
        Approved — queued for delivery under current safety mode
      </div>
    );
  }
  if (approval === "rejected") {
    return (
      <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
        <X className="size-4" />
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
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" disabled={submitting != null} onClick={onReject}>
        {submitting === "reject" ? (
          <Loader2 className="mr-1.5 size-4 animate-spin" />
        ) : (
          <X className="mr-1.5 size-4" />
        )}
        Reject
      </Button>
      <Button disabled={submitting != null} onClick={onApprove}>
        {submitting === "approve" ? (
          <Loader2 className="mr-1.5 size-4 animate-spin" />
        ) : (
          <ShieldCheck className="mr-1.5 size-4" />
        )}
        Approve
      </Button>
    </div>
  );
}
