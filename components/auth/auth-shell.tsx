import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BrainCircuit, HeartHandshake, ShieldCheck, TrendingUp } from "lucide-react";

import { Brand } from "@/components/app/brand";
import { ThemeToggle } from "@/components/app/theme-toggle";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, footer, children }: AuthShellProps) {
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-2">
      {/* Soft aurora background covers the whole left column */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-aurora opacity-80 lg:right-1/2" />

      {/* LEFT — form */}
      <div className="relative flex flex-col px-6 py-8 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <Brand href="/" />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center">
          <div className="anim-fade-up mx-auto w-full max-w-sm">
            <div className="rounded-2xl border border-border/60 bg-card/80 p-7 shadow-2xl shadow-primary/5 backdrop-blur-sm">
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
              </div>
              <div className="mt-6 space-y-4">{children}</div>
              {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
            </div>
            <p className="mt-4 px-1 text-center text-xs text-muted-foreground">
              <ShieldCheck className="mr-1 inline size-3" />
              Test mode by default. No customer is ever messaged without your tap.
            </p>
          </div>
        </div>
        <div className="mt-6 text-xs text-muted-foreground">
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

      {/* RIGHT — brand panel: outcomes, AI, restraint */}
      <aside className="relative hidden overflow-hidden bg-[oklch(0.22_0.04_215)] lg:block">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: [
              "radial-gradient(80% 60% at 20% 10%, oklch(0.74 0.10 200 / 0.16), transparent 60%)",
              "radial-gradient(70% 60% at 90% 90%, oklch(0.74 0.10 200 / 0.10), transparent 65%)",
              "linear-gradient(180deg, oklch(0.22 0.04 215) 0%, oklch(0.16 0.03 218) 100%)",
            ].join(", "),
          }}
        />
        <Image
          src="/brand/mia-monogram.png"
          alt=""
          aria-hidden
          width={1024}
          height={682}
          className="anim-float-soft pointer-events-none absolute -right-24 -top-12 h-80 w-auto opacity-[0.07]"
        />

        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          {/* Top: large MIA wordmark + Innowi attribution */}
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
              <span className="h-px w-8 bg-cyan-300/60" aria-hidden />
              <span className="mt-1 text-xs font-medium uppercase tracking-[0.2em] text-cyan-300">
                by Innowi
              </span>
            </span>
          </Link>

          {/* Middle: outcome-driven hero + three pillars */}
          <div className="anim-fade-up delay-200 space-y-8">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-cyan-200">
                <BrainCircuit className="size-3" />
                Autonomous restaurant intelligence
              </span>
              <h2 className="max-w-md text-balance text-3xl font-semibold leading-tight text-white">
                Up to <span className="text-cyan-300">35% more covers</span> when business slows down.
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

          {/* Bottom: brand attribution */}
          <p className="anim-fade-up delay-400 max-w-md text-sm text-white/55">
            Trusted by Innowi pilot restaurants. Built on the same intelligence powering live ordering,
            loyalty, and operations.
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
    <li className="flex items-start gap-3">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border border-cyan-300/25 bg-cyan-300/10 text-cyan-300">
        {icon}
      </span>
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-sm text-white/65">{body}</p>
      </div>
    </li>
  );
}
