"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, Sparkles, X } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Persisted handoff between the campaign builder and the operator
 * dashboard. When `launchBusinessCampaign` succeeds we drop a small
 * record in sessionStorage so the dashboard can render a pinned
 * "Generating…" banner that polls until the decision lands in DDB,
 * then offers a one-click "Review now" CTA.
 *
 * Keyed by branch so an operator who launches two campaigns back-to-back
 * sees both progressed through (most recent on top).
 */

const STORAGE_KEY = "mia.generating-campaigns";
// Max time to keep polling before assuming something went wrong and
// telling the operator to refresh manually.
const MAX_POLL_MS = 5 * 60 * 1000;

export interface GeneratingRecord {
  decisionId: string;
  branchId: string | number;
  branchName: string;
  startedAt: number;
  offerDescription?: string;
}

export function rememberGeneratingCampaign(record: GeneratingRecord) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const list: GeneratingRecord[] = raw ? JSON.parse(raw) : [];
    // Drop any older record for the same decision_id, then prepend.
    const next = [record, ...list.filter((r) => r.decisionId !== record.decisionId)].slice(0, 5);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    // Notify any listeners (the banner) — sessionStorage doesn't fire
    // `storage` in the same tab, so we use a custom event.
    window.dispatchEvent(new CustomEvent("mia-generating-changed"));
  } catch {
    // ignore quota / parse errors
  }
}

function readRecords(): GeneratingRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is GeneratingRecord =>
        r && typeof r.decisionId === "string" && typeof r.startedAt === "number",
    );
  } catch {
    return [];
  }
}

function writeRecords(list: GeneratingRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("mia-generating-changed"));
  } catch {
    // ignore
  }
}

type Status = "generating" | "ready" | "blocked" | "stale";

async function pollDecision(decisionId: string, branchId: string | number): Promise<Status> {
  try {
    const res = await fetch(
      `/api/proxy/decisions/${encodeURIComponent(decisionId)}?branch_id=${encodeURIComponent(String(branchId))}`,
      { cache: "no-store" },
    );
    if (res.status === 404) return "generating";
    if (!res.ok) return "generating";
    const json = await res.json();
    const status = String(json?.status || "").toUpperCase();
    if (status === "FAILED" || status === "TIMED_OUT" || status === "ABORTED") return "blocked";
    // Decision row exists with rendered messages → ready to review.
    return "ready";
  } catch {
    return "generating";
  }
}

export function GeneratingBanner() {
  const router = useRouter();
  const [records, setRecords] = useState<GeneratingRecord[]>([]);
  const [statuses, setStatuses] = useState<Record<string, Status>>({});

  // Hydrate from sessionStorage + listen for new launches.
  useEffect(() => {
    setRecords(readRecords());
    function onChange() {
      setRecords(readRecords());
    }
    window.addEventListener("mia-generating-changed", onChange);
    return () => window.removeEventListener("mia-generating-changed", onChange);
  }, []);

  // Poll every 6s while there's at least one generating record.
  useEffect(() => {
    if (records.length === 0) return;
    let cancelled = false;
    async function tick() {
      const updates: Record<string, Status> = {};
      for (const r of records) {
        // Stop polling if we've waited longer than MAX_POLL_MS.
        if (Date.now() - r.startedAt > MAX_POLL_MS) {
          updates[r.decisionId] = "stale";
          continue;
        }
        const s = await pollDecision(r.decisionId, r.branchId);
        if (cancelled) return;
        updates[r.decisionId] = s;
      }
      if (!cancelled) setStatuses((prev) => ({ ...prev, ...updates }));
    }
    tick();
    const id = window.setInterval(tick, 6000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [records]);

  function dismiss(decisionId: string) {
    writeRecords(records.filter((r) => r.decisionId !== decisionId));
  }

  if (records.length === 0) return null;

  return (
    <div className="space-y-2">
      {records.map((r) => {
        const status = statuses[r.decisionId] || "generating";
        return (
          <div
            key={r.decisionId}
            className={`anim-fade-up card-lift flex flex-col items-start gap-3 rounded-2xl border p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between ${
              status === "ready"
                ? "border-emerald-500/40 bg-gradient-to-r from-emerald-500/10 to-emerald-500/5"
                : status === "blocked"
                  ? "border-rose-500/40 bg-gradient-to-r from-rose-500/10 to-rose-500/5"
                  : status === "stale"
                    ? "border-amber-500/40 bg-gradient-to-r from-amber-500/10 to-amber-500/5"
                    : "border-primary/40 bg-gradient-to-r from-primary/10 via-primary/5 to-background"
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className={`grid size-10 place-items-center rounded-xl ring-1 ${
                  status === "ready"
                    ? "bg-emerald-500/15 text-emerald-600 ring-emerald-500/30 dark:text-emerald-400"
                    : status === "blocked"
                      ? "bg-rose-500/15 text-rose-600 ring-rose-500/30 dark:text-rose-400"
                      : status === "stale"
                        ? "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-400"
                        : "bg-primary/10 text-primary ring-primary/20"
                }`}
              >
                {status === "ready" ? (
                  <CheckCircle2 className="size-5" />
                ) : status === "blocked" ? (
                  <X className="size-5" />
                ) : (
                  <Loader2 className={`size-5 ${status === "stale" ? "" : "animate-spin"}`} />
                )}
              </span>
              <div className="min-w-0">
                <p className="font-semibold leading-tight">
                  {status === "ready" && "Your campaign is ready to review"}
                  {status === "generating" && "Generating your campaign…"}
                  {status === "blocked" && "Campaign generation failed"}
                  {status === "stale" &&
                    "Still working… this is taking longer than usual"}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  <Sparkles className="mr-1 inline size-3" />
                  {r.offerDescription
                    ? `"${r.offerDescription}"`
                    : "MIA is preparing personalized SMS and email"}
                  {" · "}
                  {r.branchName}
                  {status === "generating" && " · usually 30–60s"}
                  {status === "stale" && " · refresh if it doesn't finish soon"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {status === "ready" && (
                <Button
                  size="sm"
                  className="shine"
                  onClick={() => {
                    dismiss(r.decisionId);
                    router.push(`/studio/campaigns/${r.decisionId}`);
                  }}
                >
                  Review now
                  <ArrowRight className="ml-1 size-3.5" />
                </Button>
              )}
              {status !== "ready" && (
                <Button size="sm" variant="ghost" onClick={() => dismiss(r.decisionId)}>
                  Dismiss
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
