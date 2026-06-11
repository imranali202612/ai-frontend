import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BrainCircuit, HeartHandshake, ShieldCheck, TrendingUp } from "lucide-react";

import { Brand } from "@/components/app/brand";
import { ThemeToggle } from "@/components/app/theme-toggle";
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
    <div className="relative grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* LEFT — pale workspace + sign-in */}
      <div className="relative flex flex-col overflow-hidden px-6 py-8 sm:px-10 lg:px-14">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh-chiron-light dark:bg-mesh-chiron" />
        <Image
          src="/brand/mia-monogram.png"
          alt=""
          aria-hidden
          width={1024}
          height={682}
          className="anim-float-soft pointer-events-none absolute -left-24 top-8 h-72 w-auto opacity-[0.04] dark:opacity-[0.06]"
        />

        <div className="relative flex items-center justify-between">
          <Brand href="/" compact />
          <ThemeToggle />
        </div>

        <div className="relative flex flex-1 items-center py-10">
          <div className="anim-fade-up mx-auto w-full max-w-[22rem]">
            <InvestorCard accent className="shadow-xl shadow-primary/[0.08] ring-1 ring-border/40">
              <InvestorCardContent className="p-7">
                <div className="page-header-accent space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary/80">
                    MIA Studio
                  </p>
                  <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                  {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
                </div>
                <div className="mt-6 space-y-4">{children}</div>
                {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
              </InvestorCardContent>
            </InvestorCard>

            <p className="mt-5 rounded-xl border border-dashed border-border/60 bg-muted/25 px-4 py-3 text-center text-xs text-muted-foreground">
              <ShieldCheck className="mr-1.5 inline size-3.5 text-primary/70" />
              Test mode by default. No customer is ever messaged without your tap.
            </p>
          </div>
        </div>

        <div className="relative mt-6 text-xs text-muted-foreground">
          By signing in, you agree to Innowi&rsquo;s{" "}
          <Link href="#" className="underline-offset-4 hover:underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="#" className="underline-offset-4 hover:underline">
            Privacy
          </Link>
          .
        </div>
      </div>

      {/* RIGHT — Chiron mesh hero (investor story) */}
      <aside className="relative hidden overflow-hidden lg:block">
        <div className="pointer-events-none absolute inset-0 bg-mesh-chiron" />
        <Image
          src="/brand/mia-monogram.png"
          alt=""
          aria-hidden
          width={1024}
          height={682}
          className="anim-float-soft pointer-events-none absolute -right-24 -top-12 h-80 w-auto opacity-[0.07]"
        />

        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link href="/" aria-label="MIA by Innowi" className="anim-fade-up inline-flex items-center gap-3">
            <Image
              src="/brand/mia-wordmark-dark.png"
              alt="MIA"
              width={1024}
              height={682}
              priority
              className="h-20 w-auto"
            />
            <span className="flex flex-col leading-tight">
              <span className="h-px w-8 bg-primary/60" aria-hidden />
              <span className="mt-1 text-xs font-medium uppercase tracking-[0.2em] text-primary">
                by Innowi
              </span>
            </span>
          </Link>

          <div className="anim-fade-up delay-200 space-y-8">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-primary">
                <BrainCircuit className="size-3" />
                Autonomous restaurant intelligence
              </span>
              <h2 className="max-w-md text-balance text-3xl font-semibold leading-tight text-white">
                Up to <span className="gradient-text-brand">35% more covers</span> when business slows
                down.
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-white/70">
                MIA learns your patterns, decides when and who to reach, and brings guests back —
                without you spending an evening on marketing.
              </p>
            </div>

            <ul className="space-y-3">
              <Pillar
                icon={<TrendingUp className="size-4" />}
                title="Recover slow hours"
                body="Spots a slowdown the moment it happens and acts within minutes."
              />
              <Pillar
                icon={<HeartHandshake className="size-4" />}
                title="Bring guests back"
                body="Reaches the right regulars at the right time with what they actually love."
              />
              <Pillar
                icon={<ShieldCheck className="size-4" />}
                title="Always asks first"
                body="One-tap approval. Nothing reaches a customer without you."
              />
            </ul>
          </div>

          <p className="anim-fade-up delay-400 max-w-md text-sm text-white/55">
            Trusted by Innowi pilot restaurants. Built on the same intelligence powering live
            ordering, loyalty, and operations.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Pillar({
  icon,
  title,
  body,
}: {
  icon: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <li className="glass-panel flex items-start gap-3 rounded-xl p-3.5">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
        {icon}
      </span>
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-sm text-white/65">{body}</p>
      </div>
    </li>
  );
}
