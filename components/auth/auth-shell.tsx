import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BrainCircuit,
  ChefHat,
  Coffee,
  Croissant,
  HeartHandshake,
  Pizza,
  Radar,
  ShieldCheck,
  Soup,
  TrendingUp,
  UtensilsCrossed,
  Wand2,
  Wine,
} from "lucide-react";

import { Brand } from "@/components/app/brand";
import {
  MotionFloat,
  Reveal,
  Stagger,
  StaggerItem,
} from "@/components/motion/primitives";
import {
  InvestorCard,
  InvestorCardContent,
} from "@/components/ui/investor-card";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, footer, children }: AuthShellProps) {
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* LEFT — soft green-tinted workspace + sign-in (harmonizes with the
          deep-green right panel so the page reads as one green/white system) */}
      <div className="relative flex flex-col overflow-hidden px-6 py-8 sm:px-10 lg:px-14">
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ background: "linear-gradient(155deg, oklch(0.965 0.03 168) 0%, oklch(0.99 0.013 162) 48%, oklch(0.98 0.022 178) 100%)" }}
        />
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ background: "radial-gradient(52% 42% at 14% 6%, oklch(0.86 0.09 168 / 0.4), transparent 60%)" }}
        />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-30" />

        <div className="relative flex items-center justify-between">
          <Brand href="/" heightClass="h-8" />
        </div>

        {/* Mobile-only hero — the right panel is hidden < lg, so phones still
            get the value prop and a designed feel. */}
        <div className="relative mt-8 lg:hidden">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-primary">
            <BrainCircuit className="size-3" />
            Autonomous restaurant intelligence
          </span>
          <h2 className="mt-3 text-balance text-2xl font-semibold leading-tight tracking-tight">
            Up to <span className="gradient-text-brand">35% more covers</span>{" "}
            when business slows down.
          </h2>
        </div>

        <div className="relative flex flex-1 items-center py-8 lg:py-10">
          <Reveal direction="up" className="relative mx-auto w-full max-w-[23rem]">
            <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(60%_55%_at_50%_40%,var(--halo-brand),transparent_70%)] blur-2xl" />
            <InvestorCard
              accent
              className="gradient-border surface shadow-2xl shadow-primary/10"
            >
              <InvestorCardContent className="p-7">
                <div className="page-header-accent space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary/80">
                    MIA Studio
                  </p>
                  <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                  {subtitle && (
                    <p className="text-sm text-muted-foreground">{subtitle}</p>
                  )}
                </div>
                <div className="mt-6 space-y-4">{children}</div>
                {footer && (
                  <div className="mt-6 text-sm text-muted-foreground">{footer}</div>
                )}
              </InvestorCardContent>
            </InvestorCard>

            <p className="mt-5 rounded-xl border border-dashed border-border/60 bg-muted/25 px-4 py-3 text-center text-xs text-muted-foreground">
              <ShieldCheck className="mr-1.5 inline size-3.5 text-primary/70" />
              Test mode by default. No customer is ever messaged without your tap.
            </p>
          </Reveal>
        </div>

        <div className="relative mt-6 text-xs text-muted-foreground">
          By signing in, you agree to Innowi&rsquo;s{" "}
          <a
            href="https://innowi.com/terms-of-services/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 hover:underline"
          >
            Terms
          </a>{" "}
          and{" "}
          <a
            href="https://innowi.com/privacy-policy/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 hover:underline"
          >
            Privacy
          </a>
          .
        </div>
      </div>

      {/* RIGHT — premium dark hero (investor story) */}
      <aside className="relative hidden overflow-hidden lg:block">
        {/* Deep ink base (not flat green) + two vibrant brand glows for depth,
            a drifting aurora, and a faint grid. */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "linear-gradient(165deg, oklch(0.36 0.08 170) 0%, oklch(0.43 0.1 168) 52%, oklch(0.5 0.11 176) 100%)" }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(58% 48% at 16% 8%, oklch(0.66 0.14 168 / 0.4), transparent 60%)" }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(55% 50% at 92% 92%, oklch(0.72 0.13 178 / 0.3), transparent 62%)" }}
        />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-20" />
        {/* faint "MIA" watermark + floating food glyphs, matching the landing */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[40%] select-none text-center font-black leading-none tracking-tighter text-white/[0.05]"
          style={{ fontSize: "22vw" }}
        >
          MIA
        </div>
        {[
          { Icon: UtensilsCrossed, top: "9%", left: "74%", size: 34, o: 0.13, d: 0, dur: 7 },
          { Icon: ChefHat, top: "20%", left: "9%", size: 30, o: 0.11, d: 2.5, dur: 8.5 },
          { Icon: Coffee, top: "41%", left: "84%", size: 26, o: 0.1, d: 1.2, dur: 8 },
          { Icon: Pizza, top: "56%", left: "7%", size: 28, o: 0.1, d: 0.8, dur: 8 },
          { Icon: Wine, top: "69%", left: "82%", size: 28, o: 0.12, d: 3.5, dur: 7.5 },
          { Icon: Soup, top: "85%", left: "16%", size: 28, o: 0.1, d: 4, dur: 9 },
          { Icon: Croissant, top: "31%", left: "48%", size: 24, o: 0.08, d: 5, dur: 9 },
        ].map(({ Icon, top, left, size, o, d, dur }, i) => (
          <Icon
            key={i}
            className="hero-food pointer-events-none"
            strokeWidth={1.4}
            style={{
              top,
              left,
              width: size,
              height: size,
              opacity: o,
              animationDelay: `${d}s`,
              animationDuration: `${dur}s`,
            }}
          />
        ))}

        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Reveal direction="down" className="flex flex-col gap-2">
            <Link href="/" aria-label="MIA by Innowi">
              <Image
                src="/brand/mia-wordmark-dark.png"
                alt="MIA"
                width={484}
                height={181}
                priority
                className="h-10 w-auto self-start"
              />
            </Link>
            <span className="inline-flex items-center gap-2">
              <span className="h-px w-8 bg-brand-bright/60" aria-hidden />
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-brand-bright">
                by Innowi
              </span>
            </span>
          </Reveal>

          <div className="space-y-8">
            <div className="space-y-4">
              <Reveal direction="up">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-bright/30 bg-brand-bright/10 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-brand-bright">
                  <BrainCircuit className="size-3" />
                  Autonomous restaurant intelligence
                </span>
              </Reveal>
              <Reveal direction="up" delay={0.08}>
                <h2 className="max-w-md text-balance text-3xl font-semibold leading-tight text-white">
                  Up to{" "}
                  <span className="gradient-text-brand-dark">35% more covers</span>{" "}
                  when business slows down.
                </h2>
              </Reveal>
              <Reveal direction="up" delay={0.16}>
                <p className="max-w-md text-sm leading-relaxed text-white/70">
                  MIA learns your patterns, decides when and who to reach, and
                  brings guests back — without you spending an evening on
                  marketing.
                </p>
              </Reveal>
            </div>

            {/* Live mini "today's plan" preview — reinforces the product */}
            <Reveal direction="up" delay={0.24} className="max-w-md">
              <MotionFloat>
                <div className="accent-glow relative overflow-hidden rounded-2xl border border-black/5 bg-white shadow-2xl shadow-black/25 ring-1 ring-black/5">
                  <div className="flex items-center gap-1.5 border-b border-black/5 bg-black/[0.02] px-4 py-2.5">
                    <span className="size-2 rounded-full bg-rose-400/80" />
                    <span className="size-2 rounded-full bg-amber-400/80" />
                    <span className="size-2 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 text-[10px] font-medium text-slate-500">
                      MIA Studio · Today&apos;s plan
                    </span>
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex items-start gap-2.5">
                      <Radar className="mt-0.5 size-4 shrink-0 text-amber-500" />
                      <p className="text-xs text-slate-600">
                        Lunch is running{" "}
                        <span className="font-semibold text-slate-900">28% below</span>{" "}
                        normal — MIA drafted outreach for 142 guests.
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-600/20 bg-emerald-50 px-3 py-2">
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-800">
                        <ShieldCheck className="size-3.5 text-emerald-600" />
                        Awaiting your approval
                      </span>
                      <span className="relative flex size-2.5">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                        <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
                      </span>
                    </div>
                  </div>
                </div>
              </MotionFloat>
            </Reveal>

            <Stagger className="grid max-w-md gap-3 sm:grid-cols-3" gap={0.1}>
              <Pillar icon={<TrendingUp className="size-4" />} title="Recover slow hours" />
              <Pillar icon={<HeartHandshake className="size-4" />} title="Bring guests back" />
              <Pillar icon={<Wand2 className="size-4" />} title="Drafts in your voice" />
            </Stagger>
          </div>

          <Reveal delay={0.3} className="max-w-md text-sm text-white/55">
            Trusted by Innowi pilot restaurants. Built on the same intelligence
            powering live ordering, loyalty, and operations.
          </Reveal>
        </div>
      </aside>
    </div>
  );
}

function Pillar({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <StaggerItem>
      <div className="flex h-full flex-col items-start gap-2 rounded-xl border border-black/5 bg-white/92 p-3 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:bg-white">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-700 ring-1 ring-emerald-600/15">
          {icon}
        </span>
        <p className="text-xs font-semibold leading-snug text-slate-900">{title}</p>
      </div>
    </StaggerItem>
  );
}
