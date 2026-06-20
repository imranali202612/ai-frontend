"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2, RotateCcw, Trash2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  InvestorCard,
  InvestorCardContent,
  InvestorCardHeader,
  InvestorCardTitle,
} from "@/components/ui/investor-card";

interface ApprovedDecision {
  decision_id: string;
  trigger_type?: string | null;
  created_at?: string | null;
  offer?: { description?: string | null } | null;
  customers_targeted?: number | null;
  segment?: { customer_count?: number | null } | null;
}

function humanTrigger(t?: string | null): string {
  if (!t) return "Campaign";
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Approved Campaigns — campaigns the operator approved (mutually exclusive
 * with the Pending inbox). Supports per-item hard delete and a "Clear all"
 * reset so the same campaign can be re-detected for repeat demos.
 */
export function ApprovedCampaignsCard({ branchId }: { branchId: string | number }) {
  const router = useRouter();
  const [items, setItems] = useState<ApprovedDecision[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/proxy/approved-decisions?branch_id=${branchId}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data?.approved) ? data.approved : []);
      }
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 15_000);
    return () => clearInterval(t);
  }, [load]);

  const remove = useCallback(
    async (id: string) => {
      if (!confirm("Delete this campaign? MIA can re-detect it on the next scan.")) return;
      setBusyId(id);
      try {
        const res = await fetch(`/api/proxy/decisions/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setItems((prev) => prev.filter((d) => d.decision_id !== id));
          router.refresh();
        }
      } finally {
        setBusyId(null);
      }
    },
    [router],
  );

  const clearAll = useCallback(async () => {
    if (
      !confirm(
        "Clear ALL campaigns for this restaurant (pending + approved)? This is a hard reset for testing — MIA will re-detect from a clean slate.",
      )
    )
      return;
    setClearing(true);
    try {
      const res = await fetch(`/api/proxy/branches/${branchId}/decisions-clear`, {
        method: "POST",
      });
      if (res.ok) {
        setItems([]);
        router.refresh();
      }
    } finally {
      setClearing(false);
    }
  }, [branchId, router]);

  return (
    <InvestorCard>
      <InvestorCardHeader>
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20">
            <CheckCircle2 className="size-4" />
          </span>
          <InvestorCardTitle>Approved campaigns</InvestorCardTitle>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {items.length} approved
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void clearAll()}
            disabled={clearing}
            title="Hard-reset all campaigns for this branch (testing)"
          >
            {clearing ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <RotateCcw className="mr-1.5 size-3.5" />
            )}
            Clear all (reset)
          </Button>
        </div>
      </InvestorCardHeader>
      <InvestorCardContent className="space-y-3">
        {loading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No approved campaigns yet. Approve one from the pending inbox above.
          </p>
        ) : (
          items.map((d) => {
            const audience = d.customers_targeted || d.segment?.customer_count || 0;
            return (
              <div
                key={d.decision_id}
                className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug">
                    {d.offer?.description?.trim() || "General invitation"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {humanTrigger(d.trigger_type)} · <Users className="-mt-0.5 inline size-3" />{" "}
                    {audience} customers
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button asChild size="sm" variant="ghost">
                    <Link href={`/studio/campaigns/${encodeURIComponent(d.decision_id)}`}>
                      View <ArrowRight className="ml-1 size-3.5" />
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void remove(d.decision_id)}
                    disabled={busyId === d.decision_id}
                  >
                    {busyId === d.decision_id ? (
                      <Loader2 className="mr-1 size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="mr-1 size-3.5" />
                    )}
                    Delete
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}
