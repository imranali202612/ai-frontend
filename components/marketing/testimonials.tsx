"use client";

import { Quote, Star } from "lucide-react";

import { Reveal, SpotlightCard, Stagger, StaggerItem } from "@/components/motion/primitives";

/**
 * Social proof — real operators on the Innowi platform. Outcomes are grounded
 * in published Innowi customer results; MIA is the marketing layer that makes
 * results like these repeatable and autonomous.
 */

const QUOTES = [
  {
    metric: "+15%",
    metricLabel: "sales in two months",
    quote:
      "Online ordering paid for itself fast — we saw a 15% sales boost in the first two months, with the kitchen never missing a beat.",
    name: "Tarek",
    business: "Omega Burgers",
  },
  {
    metric: "+10%",
    metricLabel: "web traffic",
    quote:
      "The marketing tools brought a 10% lift in web traffic. Reaching our regulars at the right moment is what keeps tables full.",
    name: "Amina",
    business: "Urban Punjab",
  },
  {
    metric: "Fewer",
    metricLabel: "order errors",
    quote:
      "The self-serve kiosk cut our order mistakes and kept the line moving — guests order exactly what they want, every time.",
    name: "Hanh Thi Le",
    business: "Queens Eggroll Express",
  },
] as const;

export function Testimonials() {
  return (
    <section className="border-b border-border/60 bg-muted/20">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/5 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-400">
            <Star className="size-3 fill-current" />
            Loved by operators
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            Real restaurants. Real results.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Operators across the Innowi platform are already growing with smarter
            tools. MIA makes outcomes like these autonomous — and attributed.
          </p>
        </Reveal>

        <Stagger className="mt-12 grid gap-6 md:grid-cols-3" gap={0.1}>
          {QUOTES.map((q) => (
            <StaggerItem key={q.business}>
              <SpotlightCard className="surface card-lift relative flex h-full flex-col rounded-3xl p-6">
                <Quote className="size-7 text-brand/30" />
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="bg-gradient-to-br from-primary to-brand bg-clip-text text-3xl font-bold tracking-tight text-transparent">
                    {q.metric}
                  </span>
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {q.metricLabel}
                  </span>
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-foreground/90">
                  &ldquo;{q.quote}&rdquo;
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-border/60 pt-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-brand text-sm font-bold text-primary-foreground">
                    {q.name.charAt(0)}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{q.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {q.business}
                    </span>
                  </span>
                  <span className="ml-auto flex gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="size-3.5 fill-current" />
                    ))}
                  </span>
                </div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
