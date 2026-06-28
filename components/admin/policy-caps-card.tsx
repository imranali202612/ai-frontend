"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Save, ShieldCheck, RotateCcw, AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface PolicyCaps {
  branch_id: string;
  sms_per_week_cap: number;
  email_per_week_cap: number;
  defaults: {
    sms_per_week_cap: number;
    email_per_week_cap: number;
  };
  has_override: {
    sms: boolean;
    email: boolean;
  };
  updated_by?: string | null;
  updated_at?: string | null;
  updated_reason?: string | null;
}

/**
 * Admin-facing card to tighten or loosen the per-week SMS / email
 * frequency caps for a single branch.
 *
 * These caps are MIA's primary defence against the system over-messaging
 * a customer: by default, no customer receives more than 3 SMS or 2
 * emails in a 7-day window across all campaigns. Operators occasionally
 * need to lower these (e.g. "no more than 1 SMS this month") or raise
 * them temporarily for a verified-VIP burst. Both directions are
 * audited.
 *
 * Bounds:
 *   * cap >= 1 (use the kill-switch table to truly suspend a branch)
 *   * cap <= 30 (anything higher reads as "no real limit"; that is
 *     reserved for development MIA_TEST_MODE)
 */
export function PolicyCapsCard({ branchId }: { branchId: number | string }) {
  const qc = useQueryClient();
  const [smsInput, setSmsInput] = useState<string>("");
  const [emailInput, setEmailInput] = useState<string>("");
  const [reason, setReason] = useState<string>("");

  const query = useQuery({
    queryKey: ["policy-caps", String(branchId)],
    queryFn: async (): Promise<PolicyCaps> => {
      const res = await fetch(`/api/proxy/branches/${branchId}/policy-caps`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new Error(detail || `Failed to load (${res.status})`);
      }
      return res.json();
    },
    staleTime: 30_000,
  });

  // Seed the inputs from the server response on every refetch. We keep
  // them as strings so the user can clear them while editing without
  // ESC-flipping back to NaN.
  useEffect(() => {
    if (query.data) {
      setSmsInput(String(query.data.sms_per_week_cap));
      setEmailInput(String(query.data.email_per_week_cap));
    }
  }, [query.data]);

  const save = useMutation({
    mutationFn: async (payload: {
      sms_per_week_cap?: number | null;
      email_per_week_cap?: number | null;
      reason: string;
    }) => {
      const res = await fetch(`/api/proxy/branches/${branchId}/policy-caps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          (body && (body.detail || body.error)) || `Save failed (${res.status})`,
        );
      }
      return body as PolicyCaps;
    },
    onSuccess: (next) => {
      qc.setQueryData(["policy-caps", String(branchId)], next);
      setReason("");
      toast.success("Caps updated", {
        description: `${next.sms_per_week_cap} SMS / ${next.email_per_week_cap} emails per customer / week.`,
      });
    },
    onError: (err) => {
      toast.error("Could not save caps", {
        description: err instanceof Error ? err.message : String(err),
      });
    },
  });

  function parseCap(s: string): number | undefined {
    const trimmed = s.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) && Number.isInteger(n) ? n : undefined;
  }

  function handleSave() {
    if (!reason.trim()) {
      toast.warning("Add a reason", {
        description: "Any cap change is audited. Please explain why in one line.",
      });
      return;
    }
    const sms = parseCap(smsInput);
    const email = parseCap(emailInput);
    if (sms === undefined || email === undefined) {
      toast.error("Invalid number", {
        description: "Caps must be whole numbers between 1 and 30.",
      });
      return;
    }
    save.mutate({
      sms_per_week_cap: sms,
      email_per_week_cap: email,
      reason: reason.trim(),
    });
  }

  function handleResetToDefaults() {
    if (!reason.trim()) {
      toast.warning("Add a reason", {
        description: "Reverting is audited too — explain why.",
      });
      return;
    }
    save.mutate({
      sms_per_week_cap: null,
      email_per_week_cap: null,
      reason: reason.trim(),
    });
  }

  if (query.isLoading) {
    return (
      <Card className="surface rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
              <ShieldCheck className="size-4" />
            </span>
            Frequency caps
          </CardTitle>
          <Skeleton className="mt-1 h-3 w-full max-w-[28rem] rounded-md" />
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Mirror the two cap tiles so there's no layout shift when data lands. */}
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="space-y-1.5 rounded-xl border border-border/60 bg-card/40 p-3"
              >
                <Skeleton className="h-3.5 w-36 rounded-md" />
                <Skeleton className="h-9 w-full rounded-md" />
                <Skeleton className="h-2.5 w-28 rounded-md" />
              </div>
            ))}
          </div>
          {/* Reason input */}
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28 rounded-md" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
          {/* Action buttons */}
          <div className="flex items-center gap-2 pt-1">
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-40 rounded-md" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card className="surface rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
              <ShieldCheck className="size-4" />
            </span>
            Frequency caps
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertTriangle className="size-4" />
            <AlertTitle>Could not load caps</AlertTitle>
            <AlertDescription className="text-xs">
              {(query.error as Error)?.message ?? "Unknown error"}
            </AlertDescription>
          </Alert>
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            onClick={() => query.refetch()}
            disabled={query.isFetching}
          >
            {query.isFetching ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <RotateCcw className="mr-1.5 size-3.5" />
            )}
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const data = query.data!;
  const smsParsed = parseCap(smsInput);
  const emailParsed = parseCap(emailInput);
  const dirty =
    smsParsed !== undefined &&
    emailParsed !== undefined &&
    (smsParsed !== data.sms_per_week_cap ||
      emailParsed !== data.email_per_week_cap);
  const hasOverride = data.has_override.sms || data.has_override.email;

  return (
    <Card className="surface rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
            <ShieldCheck className="size-4" />
          </span>
          Frequency caps
        </CardTitle>
        <p className="text-[11px] text-muted-foreground">
          Maximum SMS + email this branch can send to any one customer in a
          rolling 7-day window. MIA enforces this across every campaign —
          changes apply to the next dispatch.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 rounded-xl border border-border/60 bg-card/40 p-3">
            <Label htmlFor="sms-cap" className="flex items-center gap-2 text-xs">
              SMS per customer / week
              {!data.has_override.sms && (
                <Badge variant="outline" className="text-[9px]">
                  default
                </Badge>
              )}
            </Label>
            <Input
              id="sms-cap"
              type="number"
              inputMode="numeric"
              min={1}
              max={30}
              value={smsInput}
              onChange={(e) => setSmsInput(e.target.value)}
              disabled={save.isPending}
            />
            <p className="text-[10px] text-muted-foreground">
              System default: {data.defaults.sms_per_week_cap}
            </p>
          </div>
          <div className="space-y-1.5 rounded-xl border border-border/60 bg-card/40 p-3">
            <Label htmlFor="email-cap" className="flex items-center gap-2 text-xs">
              Email per customer / week
              {!data.has_override.email && (
                <Badge variant="outline" className="text-[9px]">
                  default
                </Badge>
              )}
            </Label>
            <Input
              id="email-cap"
              type="number"
              inputMode="numeric"
              min={1}
              max={30}
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              disabled={save.isPending}
            />
            <p className="text-[10px] text-muted-foreground">
              System default: {data.defaults.email_per_week_cap}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cap-reason" className="text-xs">
            Reason (audited)
          </Label>
          <Input
            id="cap-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Promotional week — temporarily lift SMS cap to 5"
            disabled={save.isPending}
            maxLength={280}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            size="sm"
            onClick={handleSave}
            disabled={save.isPending || !dirty}
            className={cn(dirty && "bg-primary shine")}
          >
            {save.isPending ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <Save className="mr-1.5 size-3.5" />
            )}
            Save caps
          </Button>
          {hasOverride && (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleResetToDefaults}
              disabled={save.isPending}
            >
              <RotateCcw className="mr-1.5 size-3.5" />
              Reset to system defaults
            </Button>
          )}
          {data.updated_by && (
            <span className="ml-auto text-[10px] text-muted-foreground">
              Last edited by {data.updated_by}
              {data.updated_at ? ` · ${new Date(data.updated_at).toLocaleString()}` : ""}
            </span>
          )}
        </div>

        {data.updated_reason && (
          <p className="rounded-xl border border-dashed border-border bg-muted/30 px-2.5 py-1.5 text-[10px] text-muted-foreground">
            <span className="font-medium text-foreground">Last reason:</span>{" "}
            {data.updated_reason}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
