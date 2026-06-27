"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarClock } from "lucide-react";

import { Reveal } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";

const INCLUDED = [
  "Autonomous campaigns — detect, draft, and recover, hands-free",
  "Per-restaurant revenue attribution on real coupon redemptions",
  "TCPA & CAN-SPAM compliance, quiet hours, and kill switches built in",
  "Works with the Innowi POS, ordering, and loyalty you already run",
  "One-tap owner approval before anything reaches a guest",
] as const;

/**
 * Pricing section — mirrors Innowi's custom-quote model (no public tiers).
 * Pricing is tailored to each restaurant's setup, so both CTAs route to the
 * contact flow, which emails the Innowi sales team.
 */
export function PricingCta() {
  return (
    <section
      id="pricing"
      className="relative scroll-mt-24 overflow-hidden border-y border-border/60 bg-muted/20"
    >
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-40">
        <div className="aurora-field" />
      </div>

      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="gradient-border surface relative overflow-hidden rounded-3xl px-6 py-12 sm:px-12 sm:py-14">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <Reveal direction="right">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">
                Pricing
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Pricing built around your restaurant.
              </h2>
              <p className="mt-3 max-w-xl text-muted-foreground">
                MIA plugs into the Innowi platform you may already run — so
                pricing is tailored to your setup, not a one-size-fits-all plan.
                Tell us what you run and we&rsquo;ll put together a quote, no
                obligation.
              </p>

              <ul className="mt-6 space-y-2.5">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm">
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="text-foreground/90">{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal direction="left" delay={0.1} className="lg:justify-self-end">
              <div className="surface rounded-2xl border border-border/60 p-6 text-center shadow-lg shadow-primary/5 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Custom quote
                </p>
                <p className="mt-3 flex items-baseline justify-center gap-1">
                  <span className="text-2xl font-medium text-muted-foreground">$</span>
                  <span className="bg-gradient-to-br from-primary to-brand bg-clip-text text-5xl font-bold tracking-tight text-transparent">
                    Tailored
                  </span>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  to your restaurant&rsquo;s size &amp; setup
                </p>

                <div className="mt-6 space-y-3">
                  <Button asChild size="lg" className="shine w-full rounded-xl">
                    <Link href="/contact?topic=pricing">
                      Get tailored pricing <ArrowRight className="ml-1 size-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="w-full rounded-xl">
                    <Link href="/contact?topic=demo">
                      <CalendarClock className="mr-1 size-4" /> Book a demo
                    </Link>
                  </Button>
                </div>

                <p className="mt-4 text-xs text-muted-foreground">
                  Or call <a href="tel:+15105887102" className="font-medium text-foreground hover:underline">(510) 588-7102</a>
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
