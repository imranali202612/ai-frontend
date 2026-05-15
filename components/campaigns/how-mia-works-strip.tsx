"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Radar,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Investor-facing visibility strip showing exactly how often MIA acts and
 * what triggers what. Operators frequently ask "how does this thing know?"
 * — answering it inline turns a black-box AI into a transparent system.
 *
 * Three rows:
 *   1. Trigger scan      — every 15 minutes, runs against branch baselines
 *   2. Intelligence rebuild — nightly, recomputes RFM + baselines + co-occurrence
 *   3. Approval delivery — instant after operator approval, gated by safety mode
 *
 * The component is collapsible so it doesn't dominate the dashboard once
 * the operator has seen it. Default-expanded on first render so the demo
 * lands with full context, then folds away on subsequent visits.
 */

const TRIGGER_INTERVAL_MIN = 15;
const STORAGE_KEY = "mia.studio.howItWorksOpen";

export function HowMiaWorksStrip() {
  const [open, setOpen] = useState<boolean>(true);
  const [now, setNow] = useState<Date>(() => new Date());

  // Restore the operator's preferred fold state across visits.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "false") setOpen(false);
    } catch {
      /* localStorage may be unavailable (Safari private mode) — accept default */
    }
  }, []);

  function setOpenAndPersist(next: boolean) {
    setOpen(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "true" : "false");
    } catch {
      /* ignore */
    }
  }

  // Tick once a minute so the "next scan in N min" countdown stays fresh
  // without burning CPU. We do not need second-precision.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const minutesUntilNextScan = computeMinutesUntilNextScan(now, TRIGGER_INTERVAL_MIN);

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/[0.04] via-background to-background">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold">How MIA works for your restaurant</p>
              <p className="text-xs text-muted-foreground">
                Always-on intelligence with a human-in-the-loop. Nothing reaches a customer without your
                approval.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="outline" className="hidden gap-1.5 border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-700 dark:text-emerald-400 sm:inline-flex">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/60 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Live
            </Badge>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setOpenAndPersist(!open)}
              aria-expanded={open}
              aria-label={open ? "Hide details" : "Show details"}
            >
              {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </Button>
          </div>
        </div>

        {open && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Step
              icon={<Radar className="size-4" />}
              title="Detects in real time"
              cadence={`Every ${TRIGGER_INTERVAL_MIN} minutes`}
              detail="MIA compares your current order rate to your branch baseline (12-week DOW + hour). When you're ≥30% behind, it acts."
              footnote={
                minutesUntilNextScan != null
                  ? `Next automatic check in ~${minutesUntilNextScan} min`
                  : undefined
              }
              accent="primary"
            />
            <Step
              icon={<Database className="size-4" />}
              title="Refreshes intelligence"
              cadence="Nightly · 11pm restaurant time"
              detail="RFM segments (VIP, Loyal, Regular, At-risk, Lost), order baselines, and item co-occurrence matrices recomputed from your live data."
              footnote="Manual refresh available from the dashboard banner if needed."
              accent="info"
            />
            <Step
              icon={<ShieldCheck className="size-4" />}
              title="You approve before sending"
              cadence="Notify-and-approve mode"
              detail="When MIA proposes a campaign, it lands in your inbox above. One tap to approve, real-time delivery — or reject with a reason."
              footnote="Auto-promotion to autonomous mode is gated on 30 days of clean approvals per capability."
              accent="good"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Step({
  icon,
  title,
  cadence,
  detail,
  footnote,
  accent,
}: {
  icon: React.ReactNode;
  title: string;
  cadence: string;
  detail: string;
  footnote?: string;
  accent: "primary" | "info" | "good";
}) {
  const accentClass: Record<typeof accent, string> = {
    primary: "bg-primary/10 text-primary border-primary/25",
    info: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25",
    good: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  };

  return (
    <div className="rounded-lg border border-border bg-background p-4">
      <div className="flex items-center gap-2">
        <span className={cn("inline-flex size-7 items-center justify-center rounded-md border", accentClass[accent])}>
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight">{title}</p>
          <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Clock className="size-3" />
            {cadence}
          </p>
        </div>
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{detail}</p>
      {footnote && (
        <p className="mt-2 flex items-start gap-1 text-[11px] text-foreground/80">
          <Zap className="mt-0.5 size-3 shrink-0 text-primary" />
          {footnote}
        </p>
      )}
    </div>
  );
}

/**
 * The trigger detector runs on a `rate(15 minutes)` EventBridge rule that
 * starts at AWS account creation. We don't have that timestamp, so this
 * is a pragmatic approximation — it shows roughly how long until the next
 * 15-minute boundary in the operator's wall clock. Close enough to be
 * useful demo info; not promised to be cycle-accurate.
 */
function computeMinutesUntilNextScan(now: Date, intervalMin: number): number {
  const minutes = now.getMinutes();
  const remainder = minutes % intervalMin;
  const minutesLeft = remainder === 0 ? intervalMin : intervalMin - remainder;
  return minutesLeft;
}

// Placeholder so the import surface stays small even if Activity becomes used elsewhere.
export { Activity };
