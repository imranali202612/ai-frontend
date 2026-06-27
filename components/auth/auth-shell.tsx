import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BrainCircuit,
  HeartHandshake,
  Radar,
  ShieldCheck,
  TrendingUp,
  Wand2,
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
      {/* LEFT — pale workspace + sign-in */}
      <div className="relative flex flex-col overflow-hidden px-6 py-8 sm:px-10 lg:px-14">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh-chiron-light dark:bg-mesh-chiron" />
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="aurora-field opacity-70" />
        </div>
        <div className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-40" />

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
          style={{ background: "linear-gradient(165deg, #0c2a31 0%, #07191f 55%, #050f14 100%)" }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(58% 48% at 16% 8%, oklch(0.62 0.13 172 / 0.32), transparent 60%)" }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(55% 50% at 92% 92%, oklch(0.5 0.11 212 / 0.26), transparent 62%)" }}
        />
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="aurora-field opacity-70" />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-25" />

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
                <div className="accent-glow relative overflow-hidden rounded-2xl border border-white/10 bg-[#0e2329]/90 shadow-2xl shadow-black/50 ring-1 ring-white/5 backdrop-blur-xl">
                  <div className="flex items-center gap-1.5 border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
                    <span className="size-2 rounded-full bg-rose-400/70" />
                    <span className="size-2 rounded-full bg-amber-400/70" />
                    <span className="size-2 rounded-full bg-emerald-400/70" />
                    <span className="ml-2 text-[10px] font-medium text-white/60">
                      MIA Studio · Today&apos;s plan
                    </span>
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex items-start gap-2.5">
                      <Radar className="mt-0.5 size-4 shrink-0 text-amber-300" />
                      <p className="text-xs text-white/80">
                        Lunch is running{" "}
                        <span className="font-semibold text-white">28% below</span>{" "}
                        normal — MIA drafted outreach for 142 guests.
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-brand-bright/30 bg-brand-bright/10 px-3 py-2">
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-white">
                        <ShieldCheck className="size-3.5 text-brand-bright" />
                        Awaiting your approval
                      </span>
                      <span className="relative flex size-2.5">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-bright opacity-60" />
                        <span className="relative inline-flex size-2.5 rounded-full bg-brand-bright" />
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
      <div className="flex h-full flex-col items-start gap-2 rounded-xl border border-white/10 bg-[#0e2329]/70 p-3 transition hover:border-brand-bright/35 hover:bg-[#0e2329]/90">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-bright/15 text-brand-bright ring-1 ring-brand-bright/25">
          {icon}
        </span>
        <p className="text-xs font-semibold leading-snug text-white">{title}</p>
      </div>
    </StaggerItem>
  );
}
