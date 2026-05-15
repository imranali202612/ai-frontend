"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, FileText, Loader2, Send, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface SendConfig {
  branch_id: string;
  send_enabled: boolean;
  updated_by?: string | null;
  updated_at?: string | null;
  updated_reason?: string | null;
  has_row: boolean;
}

/**
 * Per-branch "Send campaigns to customers" toggle, embedded in operator
 * Settings. Defaults to OFF. Flipping it is admin-only on the backend;
 * the UI surfaces the audit trail (last-changed-by) and requires a
 * reason on every change.
 */
export function SendToggleSettings({ branchId }: { branchId: string | number }) {
  const [config, setConfig] = useState<SendConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<boolean | null>(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/proxy/branches/${encodeURIComponent(String(branchId))}/send-config`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setConfig(data as SendConfig);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [branchId]);

  async function flip(target: boolean) {
    if (!reason.trim()) {
      toast.error("A reason is required to change the send mode.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/proxy/branches/${encodeURIComponent(String(branchId))}/send-config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ send_enabled: target, reason }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error("Could not update", { description: body?.detail || `HTTP ${res.status}` });
        return;
      }
      setConfig(body as SendConfig);
      setPendingTarget(null);
      setReason("");
      toast.success(target ? "Live dispatch enabled" : "Reverted to simulation mode", {
        description: target
          ? "Approved decisions can be dispatched with operator password confirmation."
          : "No SMS or email will leave the system until you re-enable this toggle.",
      });
    } catch (e) {
      toast.error("Update failed", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-1 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-md bg-primary/10 text-primary">
            {config?.send_enabled ? <Send className="size-4" /> : <FileText className="size-4" />}
          </span>
          <div>
            <CardTitle className="text-sm font-semibold">Send campaigns to customers</CardTitle>
            <p className="text-[11px] text-muted-foreground">
              {config?.send_enabled
                ? "Live mode · real SMS and email reach customers when you confirm with your password"
                : "Simulation mode · MIA runs the full pipeline but no message leaves the system"}
            </p>
          </div>
        </div>
        {loading ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        ) : (
          <Switch
            checked={config?.send_enabled ?? false}
            onCheckedChange={(checked) => setPendingTarget(checked)}
            disabled={saving || pendingTarget !== null}
          />
        )}
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className={`rounded-md border p-3 ${config?.send_enabled ? "border-rose-500/30 bg-rose-500/5" : "border-fuchsia-500/25 bg-fuchsia-500/5"}`}>
          <div className="flex items-start gap-2">
            {config?.send_enabled ? (
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-500" />
            ) : (
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-fuchsia-500" />
            )}
            <p className="text-xs leading-relaxed text-muted-foreground">
              {config?.send_enabled ? (
                <>
                  <strong className="text-rose-700 dark:text-rose-400">ON</strong> — MIA will send real SMS and email to actual customers when you click <strong>Send to N customers</strong> on a campaign and confirm with your password.
                  All safety rails (policy guard, frequency caps, opt-outs, quiet hours, kill switch) remain enforced.
                </>
              ) : (
                <>
                  <strong className="text-fuchsia-700 dark:text-fuchsia-400">OFF</strong> — MIA runs the full pipeline against real data and writes a flat HTML report to S3 for every campaign. No SMS or email is dispatched. You can review the exact content per customer before going live.
                </>
              )}
            </p>
          </div>
        </div>

        {config?.updated_by && (
          <p className="font-mono text-[11px] text-muted-foreground">
            Last changed by {config.updated_by} at {config.updated_at}
            {config.updated_reason && <> — {config.updated_reason}</>}
          </p>
        )}

        {pendingTarget !== null && (
          <div className={`space-y-2 rounded-md border p-3 ${pendingTarget ? "border-rose-500/30 bg-rose-500/5" : "border-fuchsia-500/25 bg-fuchsia-500/5"}`}>
            <p className="text-sm font-semibold">
              Confirm: {pendingTarget ? "enable live send for this branch?" : "switch back to simulation?"}
            </p>
            <p className="text-xs text-muted-foreground">
              {pendingTarget
                ? "Real dispatch becomes possible once flipped. Each individual send still requires per-decision password confirmation."
                : "All future pipeline runs will produce HTML reports only. No live dispatches will occur until this is flipped back."}
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="toggle-reason" className="text-[11px] uppercase tracking-wider">
                Reason (audited)
              </Label>
              <Input
                id="toggle-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Owner approved going live for the weekend campaign."
                maxLength={280}
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => flip(pendingTarget)}
                disabled={saving || !reason.trim()}
                className={pendingTarget ? "bg-rose-600 hover:bg-rose-500 text-white" : "bg-fuchsia-600 hover:bg-fuchsia-500 text-white"}
                size="sm"
              >
                {saving ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : null}
                Confirm
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setPendingTarget(null);
                  setReason("");
                }}
                disabled={saving}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
