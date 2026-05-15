"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lightbulb, Loader2, Sparkles, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/proxy/branches/${encodeURIComponent(branchId)}/audience-suggestions`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled) setData(j || null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [branchId]);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 p-5 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Looking at your audience for high-impact suggestions…
        </CardContent>
      </Card>
    );
  }
  if (!data || data.suggestions.length === 0) {
    return null;
  }

  return (
    <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/[0.04] via-background to-background">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-[oklch(0.55_0.1_205)] text-primary-foreground">
            <Lightbulb className="size-4" />
          </span>
          Smart suggestions for your next campaign
        </CardTitle>
        <Badge variant="outline" className="gap-1.5 text-xs">
          <Sparkles className="size-3" />
          {data.suggestions.length} ideas
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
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
            <div
              key={s.id}
              className={`anim-fade-up card-lift relative flex flex-col gap-3 rounded-xl border p-4 ${tone.card}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={`text-[10px] ${tone.chip}`}>
                  {tone.label}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  {s.tag}
                </Badge>
                <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="size-3" /> {s.audience_count.toLocaleString()} customers
                </span>
              </div>
              <p className="text-sm font-semibold leading-snug">{s.headline}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{s.body}</p>
              <div className="rounded-md border border-border/60 bg-background p-3">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Suggested offer
                </p>
                <p className="mt-0.5 text-sm font-medium">{s.suggested_offer}</p>
              </div>
              <Button asChild size="sm" className="self-start">
                <Link href={`/studio/campaigns/new?${builderHref.toString()}`}>
                  Generate this campaign
                  <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
