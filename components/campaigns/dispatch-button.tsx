"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, Loader2, Send, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DispatchButtonProps {
  decisionId: string;
  branchId: string | number;
  audienceSize: number;
}

interface SendConfig {
  send_enabled: boolean;
  updated_by?: string | null;
  updated_reason?: string | null;
}

interface DispatchResult {
  dispatched: boolean;
  sms_count?: number;
  email_count?: number;
  failed_count?: number;
  receipts?: Array<{ customer_id: string; channel: string; to: string; message_id?: string }>;
  estimated_cost_usd?: number;
  // Surfaces the policy_guard outcome when 0 dispatches happen because
  // every customer was blocked upstream (frequency cap, opt-out, etc.).
  // Without this the operator just saw 0/0/0 with no failures and no
  // explanation — looked like the system silently lost the dispatch.
  policy_blocked_count?: number;
  policy_blocked_reasons?: Record<string, number>;
  policy_blocked_summary?: string;
  // Per-customer detail so the operator can see WHO was blocked and WHY,
  // not just "6 customers blocked".
  policy_blocked_customers?: Array<{
    customer_id: string;
    first_name?: string;
    channel?: string;
    reason: string;
    reason_code?: string;
  }>;
}

/**
 * Live-dispatch CTA on a campaign detail page.
 *
 * Shows nothing until we know the per-branch send toggle state. When the
 * toggle is OFF we surface a soft "simulation only" badge (no CTA). When
 * the toggle is ON we render a primary "Send to N customers" button that
 * opens a password confirmation dialog. On submit:
 *
 *   1. Operator types their password + a short audited reason
 *   2. Frontend POSTs /api/proxy/decisions/{id}/dispatch
 *   3. Backend verifies password, re-checks toggle, invokes executor
 *      with `dispatch_now=true`. Telnyx + Brevo calls happen there.
 *   4. We surface per-recipient receipts (Brevo/Telnyx message IDs)
 *
 * Failure paths: wrong password → 403 surfaced as toast. Toggle flipped
 * OFF between page load and submit → 409 surfaced as toast.
 */
export function DispatchButton({ decisionId, branchId, audienceSize }: DispatchButtonProps) {
  const router = useRouter();
  const [config, setConfig] = useState<SendConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<DispatchResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/proxy/branches/${encodeURIComponent(String(branchId))}/send-config`)
      .then(async (r) => (r.ok ? ((await r.json()) as SendConfig) : null))
      .then((data) => {
        if (!cancelled && data) setConfig(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setConfigLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [branchId]);

  async function submit() {
    if (!password.trim()) {
      toast.error("Password required to confirm dispatch");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/proxy/decisions/${encodeURIComponent(decisionId)}/dispatch`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password, reason }),
        },
      );
      const body = (await res.json().catch(() => ({}))) as DispatchResult & { detail?: string };
      if (!res.ok) {
        toast.error("Dispatch failed", { description: body.detail || `HTTP ${res.status}` });
        return;
      }
      if (!body.dispatched) {
        toast.error("Dispatch not performed", { description: "Executor returned without dispatching. Check audit log." });
        return;
      }
      setSuccess(body);
      setPassword("");
      setReason("");
      toast.success("Dispatched", {
        description: `${body.sms_count ?? 0} SMS · ${body.email_count ?? 0} email · $${(body.estimated_cost_usd ?? 0).toFixed(4)}`,
      });
      router.refresh();
    } catch (e) {
      toast.error("Dispatch error", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setSubmitting(false);
    }
  }

  if (configLoading) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" />
        Loading send mode…
      </div>
    );
  }
  if (!config) {
    // Backend couldn't tell us whether send is enabled. Be transparent
    // instead of silently hiding the dispatch context — the operator
    // shouldn't think the feature is broken when it's just a fetch error.
    return (
      <div className="flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
        <ShieldAlert className="size-3.5" />
        Couldn&apos;t verify send mode — defaulting to simulation. Refresh to retry.
      </div>
    );
  }

  if (!config.send_enabled) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
        <ShieldAlert className="size-3.5" />
        Simulation mode — toggle in Settings to enable live send
      </div>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setSuccess(null);
          setPassword("");
          setReason("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button className="bg-rose-600 hover:bg-rose-500 text-white">
          <Send className="mr-1.5 size-4" />
          Send to {audienceSize} customers
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {!success ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Send className="size-4 text-rose-500" /> Confirm live dispatch
              </DialogTitle>
              <DialogDescription>
                Real SMS via Telnyx and real email via Brevo will reach <strong>{audienceSize}</strong> approved customers immediately. All safety rails are already enforced — this is the last gate.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="dispatch-password" className="flex items-center gap-1.5">
                  <Lock className="size-3" /> Re-enter your password
                </Label>
                <Input
                  id="dispatch-password"
                  type="password"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !submitting) submit();
                  }}
                  placeholder="Your account password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dispatch-reason">Reason (audited)</Label>
                <Input
                  id="dispatch-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Owner approved this offer. Sending now."
                  maxLength={280}
                />
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button
                onClick={submit}
                disabled={submitting || !password.trim()}
                className="bg-rose-600 hover:bg-rose-500 text-white"
              >
                {submitting ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : <Send className="mr-1.5 size-4" />}
                {submitting ? "Dispatching..." : "Confirm & Send"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-500" />{" "}
                {(success.sms_count ?? 0) + (success.email_count ?? 0) > 0
                  ? "Dispatch complete"
                  : "Dispatch reviewed"}
              </DialogTitle>
              <DialogDescription>
                {(success.sms_count ?? 0) + (success.email_count ?? 0) > 0
                  ? "Messages have been queued with the providers."
                  : (success.policy_blocked_count ?? 0) > 0
                  ? "No messages were sent — every customer in the audience was blocked by MIA's safety policy. Details below."
                  : "No messages were queued. See details below."}
              </DialogDescription>
            </DialogHeader>
            {/* Honest, business-readable block when policy blocked everything.
                Without this card the operator saw 0/0/0 and "Dispatch complete"
                with no explanation. We now also list the blocked customers by
                name so the operator knows WHO can't receive, not just how many. */}
            {(success.policy_blocked_count ?? 0) > 0 &&
              (success.sms_count ?? 0) === 0 &&
              (success.email_count ?? 0) === 0 && (
                <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
                  <p className="font-semibold">
                    {success.policy_blocked_summary ||
                      `${success.policy_blocked_count} customers blocked by MIA safety policy`}
                  </p>
                  {success.policy_blocked_customers && success.policy_blocked_customers.length > 0 && (
                    <details className="mt-2" open>
                      <summary className="cursor-pointer text-[11px] font-medium opacity-90">
                        Per-customer detail ({success.policy_blocked_customers.length})
                      </summary>
                      <ul className="mt-1.5 max-h-44 space-y-1 overflow-auto rounded border border-amber-500/30 bg-background/40 p-2 text-[11px]">
                        {success.policy_blocked_customers.map((c, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-medium">
                              {c.first_name || `#${c.customer_id}`}
                            </span>
                            {c.channel && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono uppercase tracking-wider text-[9px]">
                                {c.channel}
                              </span>
                            )}
                            <span className="text-amber-900/80 dark:text-amber-200/80">
                              {c.reason}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {!success.policy_blocked_customers && success.policy_blocked_reasons && (
                    <ul className="mt-1.5 space-y-0.5 text-[11px]">
                      {Object.entries(success.policy_blocked_reasons).map(([reason, count]) => (
                        <li key={reason} className="font-mono">
                          {count}× <span className="font-sans">{reason.replace(/_/g, " ")}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-1.5 text-[11px] opacity-80">
                    Customers blocked by the weekly frequency cap will be reachable
                    again next week. An admin can adjust the per-week SMS / email cap
                    for this branch from <span className="font-mono">Admin → Branches → Open → Policy</span>.
                  </p>
                </div>
              )}
            <div className="grid grid-cols-2 gap-3 py-2">
              <Tile label="SMS sent" value={success.sms_count ?? 0} />
              <Tile label="Email sent" value={success.email_count ?? 0} />
              {(success.failed_count ?? 0) > 0 && (
                <Tile label="Failures" value={success.failed_count ?? 0} tone="rose" />
              )}
              {(success.policy_blocked_count ?? 0) > 0 && (
                <Tile
                  label="Blocked by policy"
                  value={success.policy_blocked_count ?? 0}
                  tone="amber"
                />
              )}
              <Tile label="Estimated cost" value={`$${(success.estimated_cost_usd ?? 0).toFixed(4)}`} />
            </div>
            {success.receipts && success.receipts.length > 0 && (
              <details className="text-xs">
                <summary className="cursor-pointer text-muted-foreground">View per-recipient receipts</summary>
                <ul className="mt-2 max-h-48 space-y-1 overflow-auto rounded-md border bg-muted/30 p-3 font-mono text-[11px]">
                  {success.receipts.map((r, idx) => (
                    <li key={idx} className="break-all">
                      <span className="text-emerald-600 dark:text-emerald-400">{r.channel.toUpperCase()}</span> → {r.to} <span className="text-muted-foreground">· {r.message_id}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <DialogFooter>
              <Button onClick={() => setOpen(false)} className="bg-emerald-600 hover:bg-emerald-500 text-white">
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Tile({
  label,
  value,
  tone = "muted",
}: {
  label: string;
  value: number | string;
  tone?: "muted" | "rose" | "amber";
}) {
  const border =
    tone === "rose"
      ? "border-rose-500/30"
      : tone === "amber"
      ? "border-amber-500/40"
      : "border-border/70";
  const valueColor =
    tone === "rose"
      ? "text-rose-600 dark:text-rose-400"
      : tone === "amber"
      ? "text-amber-700 dark:text-amber-300"
      : "";
  return (
    <div className={`rounded-md border bg-background p-3 ${border}`}>
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-0.5 text-lg font-semibold tabular-nums ${valueColor}`}>{value}</p>
    </div>
  );
}
