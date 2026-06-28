"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lightbulb, Sparkles, Users } from "lucide-react";

import { Reveal, SpotlightCard, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CountUp } from "@/components/ui/count-up";
import { Skeleton } from "@/components/ui/skeleton";

interface Suggestion {
  id: string;
  headline: string;
  body: string;
  audience_count: number;
  priority: "high" | "medium" | "low";
  suggested_offer: string;
  audience_filter: string;
  tag: string;
}

interface SuggestionsResponse {
  branch_id: string;
  generated_at: string;
  audience_size: number;
  suggestions: Suggestion[];
}

const PRIORITY_TONE: Record<string, { card: string; chip: string; label: string }> = {
  high: {
    card: "border-amber-500/40 bg-gradient-to-br from-amber-500/[0.06] via-card to-card",
    chip: "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-400",
    label: "High priority",
  },
  medium: {
    card: "border-sky-500/30 bg-gradient-to-br from-sky-500/[0.06] via-card to-card",
    chip: "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-400",
    label: "Worth doing",
  },
  low: {
    card: "border-border bg-card",
    chip: "border-border bg-muted text-muted-foreground",
    label: "Optional",
  },
};

export function AudienceSuggestions({ branchId }: { branchId: string }) {
  const [data, setData] = useState<SuggestionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Load suggestions once on mount + on demand from the Retry button.
  function load() {
    setLoading(true);
    setError(false);
    fetch(`/api/proxy/branches/${encodeURIComponent(branchId)}/audience-suggestions`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => {
        setData(j || null);
        setError(false);
      })
      .catch(() => {
        setError(true);
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  // First load only — "MIA is drafting…" shimmer that mirrors the
  // header + suggestion-card grid so there's no shift when ideas arrive.
  if (loading && !data) {
    return (
      <Card className="surface relative overflow-hidden rounded-2xl border-primary/20">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 pb-4">
          <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25 ring-1 ring-black/5">
              <Sparkles className="size-4 animate-pulse" />
            </span>
            MIA is drafting your next campaign ideas…
          </CardTitle>
          <Skeleton className="h-6 w-16 rounded-full" />
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="surface flex h-full flex-col gap-3 rounded-2xl border p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Skeleton className="h-4 w-20 rounded-full" />
                  <Skeleton className="h-4 w-16 rounded-full" />
                  <Skeleton className="ml-auto h-4 w-24 rounded-md" />
                </div>
                <Skeleton className="h-4 w-3/4 rounded-md" />
                <Skeleton className="h-3 w-full rounded-md" />
                <Skeleton className="h-3 w-5/6 rounded-md" />
                <div className="rounded-xl border border-border/60 bg-background/70 p-3">
                  <Skeleton className="h-2.5 w-24 rounded-md" />
                  <Skeleton className="mt-1.5 h-4 w-2/3 rounded-md" />
                </div>
                <Skeleton className="mt-auto h-8 w-40 rounded-md" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
  if (error && !data) {
    return (
      <Card className="surface rounded-2xl border-amber-500/30">
        <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
          <span className="grid size-9 place-items-center rounded-xl bg-amber-500/10 text-amber-500">
            <Lightbulb className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Couldn&apos;t load suggestions</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              MIA couldn&apos;t draft ideas just now. Give it another try.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={load}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }
  if (!data || data.suggestions.length === 0) {
    return null;
  }

  return (
    <Reveal direction="up">
      <Card className="surface relative overflow-hidden rounded-2xl border-primary/20">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60">
          <div className="aurora-field" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 pb-4">
          <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25 ring-1 ring-black/5">
              <Lightbulb className="size-4" />
            </span>
            Smart suggestions for your next campaign
          </CardTitle>
          <Badge variant="outline" className="gap-1.5 rounded-full bg-background/80 text-xs">
            <Sparkles className="size-3 text-primary" />
            {data.suggestions.length} ideas
          </Badge>
        </CardHeader>
        <CardContent className="p-4">
          <Stagger className="grid gap-4 sm:grid-cols-2" gap={0.08}>
            {data.suggestions.map((s) => {
              const tone = PRIORITY_TONE[s.priority] || PRIORITY_TONE.low;
              // Deep-link the campaign builder with a prefill query string so
              // the operator's first interaction with this suggestion is
              // already a generated campaign — not a blank form.
              const builderHref = new URLSearchParams({
                archetype: s.id,
                audience: s.audience_filter,
                offer_type: "percentage",
                offer_description: s.suggested_offer,
              });
              return (
                <StaggerItem key={s.id} className="h-full">
                  <SpotlightCard
                    className={`surface card-lift relative flex h-full flex-col gap-3 rounded-2xl border p-5 ${tone.card}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className={`text-[10px] ${tone.chip}`}>
                        {tone.label}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {s.tag}
                      </Badge>
                      <span className="ml-auto inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                        <Users className="size-3" />{" "}
                        <CountUp value={s.audience_count} /> customers
                      </span>
                    </div>
                    <p className="text-sm font-semibold leading-snug">{s.headline}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{s.body}</p>
                    <div className="rounded-xl border border-border/60 bg-background/70 p-3">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        Suggested offer
                      </p>
                      <p className="mt-0.5 text-sm font-medium">{s.suggested_offer}</p>
                    </div>
                    <Button asChild size="sm" className="shine mt-auto self-start">
                      <Link href={`/studio/campaigns/new?${builderHref.toString()}`}>
                        Generate this campaign
                        <ArrowRight className="ml-1 size-3.5" />
                      </Link>
                    </Button>
                  </SpotlightCard>
                </StaggerItem>
              );
            })}
          </Stagger>
        </CardContent>
      </Card>
    </Reveal>
  );
}
