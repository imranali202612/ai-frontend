import Link from "next/link";
import {
  ArrowRight,
  BadgeDollarSign,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Coins,
  Database,
  HeartHandshake,
  Lock,
  Mail,
  MessageSquare,
  MousePointerClick,
  Radar,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Wand2,
  Beef,
  Cake,
  ChefHat,
  Coffee,
  Cookie,
  Croissant,
  Donut,
  Pizza,
  Salad,
  Soup,
  Utensils,
  UtensilsCrossed,
  Wine,
} from "lucide-react";

import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { HeroBackground } from "@/components/marketing/hero-background";
import { ComparisonTable } from "@/components/marketing/comparison-table";
import { FiveAgentsStrip } from "@/components/marketing/five-agents-strip";
import { InnowiPlatform } from "@/components/marketing/innowi-platform";
import { Testimonials } from "@/components/marketing/testimonials";
import { PricingCta } from "@/components/marketing/pricing-cta";
import { AttributionFunnel } from "@/components/marketing/attribution-funnel";
import { LogoMarquee } from "@/components/marketing/logo-marquee";
import {
  Reveal,
  SpotlightCard,
  Stagger,
  StaggerItem,
  TiltCard,
} from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";

const TRUSTED = [
  "Falafel Flare",
  "Izzy's Brooklyn Bagels",
  "Dosa Place",
  "Nizario's Pizza",
  "Urban Punjab",
  "Boil Daddy's",
  "Omega Burgers",
  "Pho Ha",
] as const;

export default function MarketingHome() {
  return (
    <div className="relative flex min-h-dvh flex-col">
      {/* Page-wide ambiance — a soft light green/teal mesh behind every section. */}
      <HeroBackground />

      {/* HEADER — scroll-reactive marketing nav (white over the green hero) */}
      <SiteHeader onDark />

      <main className="flex-1">
        {/* HERO — rich brand-green, white text (MEDVi-inspired) */}
        <section className="relative overflow-hidden">
          {/* Brand-green gradient backdrop + depth highlights + a faint MIA
              watermark, fading into the light page below. */}
          <div className="pointer-events-none absolute inset-0 -z-[5] overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(150deg, oklch(0.34 0.075 172) 0%, oklch(0.43 0.1 168) 46%, oklch(0.5 0.11 176) 100%)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(58% 58% at 16% 10%, oklch(0.62 0.13 168 / 0.5), transparent 60%), radial-gradient(54% 54% at 94% 26%, oklch(0.72 0.12 178 / 0.32), transparent 60%)",
              }}
            />
            <div
              aria-hidden
              className="absolute inset-x-0 top-[32%] select-none text-center font-black leading-none tracking-tighter text-white/[0.05]"
              style={{ fontSize: "27vw" }}
            >
              MIA
            </div>
            {/* Floating food / restaurant glyphs — green line-work on the light wash */}
            {[
              { Icon: UtensilsCrossed, top: "11%", left: "5%", size: 40, o: 0.16, d: 0, dur: 7 },
              { Icon: ChefHat, top: "24%", left: "15%", size: 32, o: 0.14, d: 2.5, dur: 8.5 },
              { Icon: Coffee, top: "52%", left: "6%", size: 28, o: 0.13, d: 1.2, dur: 8 },
              { Icon: Croissant, top: "74%", left: "12%", size: 26, o: 0.12, d: 0.6, dur: 7.5 },
              { Icon: Pizza, top: "12%", left: "80%", size: 30, o: 0.14, d: 0.8, dur: 8 },
              { Icon: Wine, top: "38%", left: "91%", size: 30, o: 0.15, d: 3.5, dur: 7.5 },
              { Icon: Soup, top: "62%", left: "87%", size: 30, o: 0.14, d: 4, dur: 9 },
              { Icon: Cake, top: "84%", left: "80%", size: 28, o: 0.12, d: 1.8, dur: 8 },
              { Icon: Salad, top: "82%", left: "20%", size: 30, o: 0.13, d: 2, dur: 8.5 },
              { Icon: Beef, top: "30%", left: "60%", size: 28, o: 0.11, d: 5, dur: 9 },
              { Icon: Utensils, top: "68%", left: "50%", size: 26, o: 0.1, d: 6, dur: 9.5 },
              { Icon: Cookie, top: "16%", left: "40%", size: 24, o: 0.1, d: 3, dur: 8 },
              { Icon: Donut, top: "48%", left: "34%", size: 24, o: 0.09, d: 4.5, dur: 9 },
            ].map(({ Icon, top, left, size, o, d, dur }, i) => (
              <Icon
                key={i}
                className="hero-food"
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
            <div className="hero-grain opacity-30" />
            {/* clean green -> light-green -> body melt (stays in-hue so it
                never goes muddy/gray where green meets white) */}
            <div
              className="absolute inset-x-0 bottom-0 h-64"
              style={{
                background:
                  "linear-gradient(to bottom, transparent 0%, oklch(0.9 0.05 170 / 0.55) 48%, oklch(0.965 0.03 168) 78%, var(--background) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 mx-auto grid max-w-6xl gap-12 px-4 pb-24 pt-28 sm:px-6 sm:pb-28 sm:pt-36 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <Reveal direction="up">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-200 opacity-70" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-300" />
                  </span>
                  Autonomous restaurant intelligence
                </span>
              </Reveal>
              <Reveal direction="up" delay={0.08}>
                <h1 className="mt-6 max-w-2xl text-balance text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
                  <span className="text-emerald-300">Faster</span> recovery.{" "}
                  <span className="text-emerald-300">Smarter</span> guests.{" "}
                  <span className="text-emerald-300">Five AI agents</span> on every
                  slowdown.
                </h1>
              </Reveal>
              <Reveal direction="up" delay={0.16}>
                <p className="mt-5 max-w-xl text-pretty text-base text-white/85 sm:text-lg">
                  MIA learns your patterns, spots a slowdown the moment it starts,
                  decides which guests to bring back, and drafts the perfect
                  outreach — then waits for your one-tap approval before anything
                  reaches a customer.
                </p>
              </Reveal>
              <Reveal direction="up" delay={0.24}>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button
                    asChild
                    size="lg"
                    className="bg-white text-[oklch(0.4_0.09_172)] shadow-lg shadow-black/10 hover:bg-white/90"
                  >
                    <Link href="/login">
                      Sign in to Studio <ArrowRight className="ml-1 size-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link href="/contact?topic=demo">Book a demo</Link>
                  </Button>
                </div>
              </Reveal>
              <Reveal direction="up" delay={0.32}>
                <p className="mt-4 text-xs text-white/70">
                  Test mode by default. No customer is ever messaged without your
                  tap.
                </p>
              </Reveal>
            </div>

            {/* Hero visual — product preview card with cursor tilt */}
            <Reveal direction="left" delay={0.2} className="relative">
              <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-[radial-gradient(60%_60%_at_50%_50%,var(--halo-brand),transparent_70%)] blur-2xl" />
              <TiltCard className="glass-panel accent-glow relative overflow-hidden rounded-3xl shadow-2xl shadow-primary/10">
                {/* Window chrome */}
                <div className="flex items-center gap-1.5 border-b border-border/60 bg-muted/40 px-4 py-3">
                  <span className="size-2.5 rounded-full bg-rose-400/70" />
                  <span className="size-2.5 rounded-full bg-amber-400/70" />
                  <span className="size-2.5 rounded-full bg-emerald-400/70" />
                  <span className="ml-3 text-[11px] font-medium text-muted-foreground">
                    MIA Studio · Today&apos;s plan
                  </span>
                </div>
                <div className="space-y-4 p-5">
                  {/* Anomaly notice */}
                  <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3">
                    <span className="relative mt-0.5">
                      <Radar className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        MIA noticed
                      </p>
                      <p className="text-sm">
                        Lunch is running{" "}
                        <span className="font-semibold">28% below</span> your
                        normal pace.
                      </p>
                    </div>
                  </div>

                  {/* Action drafted */}
                  <div className="space-y-2 rounded-xl border border-border/60 bg-background p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                        <Wand2 className="size-3.5" /> Drafted in your voice
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                        Coupon · 4h
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed">
                      &ldquo;Hi Sarah — your usual lunch combo, 15% off if you
                      stop by before 3pm. Code{" "}
                      <span className="font-mono font-semibold">LUNCH-15</span>.
                      Reply STOP to opt out.&rdquo;
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span>SMS · 142 guests</span>
                      <span>·</span>
                      <span>Email · 96 guests</span>
                    </div>
                  </div>

                  {/* Awaiting approval */}
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2.5">
                    <span className="inline-flex items-center gap-2 text-sm font-medium">
                      <ShieldCheck className="size-4 text-primary" />
                      Awaiting your approval
                    </span>
                    <span className="relative flex size-2.5">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
                      <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
                    </span>
                  </div>
                </div>
              </TiltCard>
            </Reveal>
          </div>
        </section>

        {/* VALUE STRIP — outcome-led numbers with animated counters */}
        <section className="relative overflow-hidden border-y border-border/60 bg-gradient-to-b from-background via-muted/30 to-background">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-aurora opacity-60" />
          <Stagger className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-3 sm:px-6">
            <AnimatedStat
              icon={<TrendingUp className="size-4" />}
              label="Sales recovery"
              prefix=""
              from={20}
              to={35}
              suffix="%"
              sub="lift in covers when MIA acts inside the first hour of a slowdown"
            />
            <AnimatedStat
              icon={<HeartHandshake className="size-4" />}
              label="Customer winback"
              from={0}
              to={30}
              suffix="%"
              sub="of lapsed regulars come back with the right item + a short window"
            />
            <AnimatedStat
              icon={<BadgeDollarSign className="size-4" />}
              label="Operator effort"
              from={0}
              to={60}
              suffix="s"
              prefix="<"
              sub="from MIA's draft to your one-tap approval — no campaign builder, no spreadsheets"
            />
          </Stagger>
        </section>

        <FiveAgentsStrip />

        {/* TRUSTED BY — Innowi installed base credibility strip */}
        <section className="border-b border-border/60 bg-muted/20">
          <div className="mx-auto max-w-6xl px-4 py-10 text-center sm:px-6">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Built on the Innowi platform · trusted by{" "}
              <CountUp value={300} duration={1400} className="font-bold text-foreground" suffix="+" />{" "}
              restaurants ·{" "}
              <CountUp value={30000000} duration={1800} className="font-bold text-foreground" suffix="+" />{" "}
              customers served
            </p>
            <div className="mt-6">
              <LogoMarquee names={TRUSTED} />
            </div>
          </div>
        </section>

        {/* HOW IT WORKS — reframed around AI + outcomes */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6 sm:py-24">
          <Reveal className="mb-12 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="size-3" />
              Built to act, not just analyze
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              An AI that knows your restaurant — and earns its keep.
            </h2>
            <p className="mt-3 text-muted-foreground">
              MIA is not another dashboard. It watches your real business in real
              time, decides when and who to act on, and waits for your nod. Built
              on the same Innowi intelligence powering live ordering, loyalty, and
              operations.
            </p>
          </Reveal>
          <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Feature
              icon={<Radar className="size-5" />}
              title="Spots slowdowns instantly"
              body="Compares today against your normal pace minute by minute. The moment business dips, MIA decides to act."
            />
            <Feature
              icon={<BrainCircuit className="size-5" />}
              title="Knows who to bring back"
              body="VIP regulars, occasional visitors, lapsed favorites — MIA picks the right guests using real RFM intelligence on your data."
            />
            <Feature
              icon={<Wand2 className="size-5" />}
              title="Writes in your voice"
              body="Per-customer copy for VIP guests and tasteful variants for the rest. Never templated, never generic."
            />
            <Feature
              icon={<Coins className="size-5" />}
              title="Drives same-day orders"
              body="Each campaign carries a time-limited coupon and an order link. Outcome-led, not vague brand promotion."
            />
            <Feature
              icon={<ShieldCheck className="size-5" />}
              title="Always asks first"
              body="One-tap approval before anything reaches a customer. Test mode is on by default. You stay in control."
            />
            <Feature
              icon={<BadgeDollarSign className="size-5" />}
              title="Shows the revenue earned"
              body="Per-restaurant attribution: coupon redemptions first, then time-window. See exactly what each campaign brought back."
            />
          </Stagger>
        </section>

        <InnowiPlatform />

        <ComparisonTable />

        {/* CLOSED-LOOP ATTRIBUTION */}
        <section id="attribution" className="scroll-mt-24 border-y border-border/60 bg-muted/20">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1fr] lg:items-center">
            <Reveal direction="right">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/5 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <ShoppingBag className="size-3" />
                Every dollar attributed
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Sent &rarr; Clicked &rarr; Ordered. We close the loop.
              </h2>
              <p className="mt-3 text-muted-foreground">
                MIA tags every link with a per-customer signed token, captures the
                click, then watches your POS for redemptions inside the coupon
                window. The dashboard shows you the full funnel for every campaign
                — not made-up attribution, real coupon hits in your own database.
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                <FunnelStep icon={<MessageSquare className="size-4" />} title="SMS sent" sub="Telnyx delivers, we record the receipt." />
                <FunnelStep icon={<Mail className="size-4" />} title="Email opened" sub="Brevo webhook → MIA records the open." tone="sky" />
                <FunnelStep icon={<MousePointerClick className="size-4" />} title="Link clicked" sub="HMAC-signed redirect → we know who, when, where." tone="violet" />
                <FunnelStep icon={<ShoppingBag className="size-4" />} title="Order placed" sub="Coupon code matched in your POS within the validity window." tone="amber" />
                <FunnelStep icon={<CheckCircle2 className="size-4" />} title="Revenue attributed" sub="Per-customer subtotal rolled up to campaign ROI." tone="emerald" />
              </ul>
            </Reveal>

            {/* Funnel visual */}
            <Reveal direction="left" delay={0.1}>
              <AttributionFunnel />
            </Reveal>
          </div>
        </section>

        {/* TRUST + COMPLIANCE */}
        <section id="compliance" className="scroll-mt-24 border-y border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <Reveal className="mb-12 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                <Lock className="size-3" />
                Built for US compliance, not bolted on
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Safety rails your customers (and your lawyer) will appreciate.
              </h2>
              <p className="mt-3 text-muted-foreground">
                MIA enforces every gate before a single message leaves the
                building. Your owner toggle is the final word; everything below it
                is automatic.
              </p>
            </Reveal>

            <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.06}>
              <ComplianceTile
                icon={<MessageSquare className="size-4" />}
                title="TCPA — STOP / HELP"
                body="Every SMS auto-appends opt-out instructions. Inbound STOP texts are captured by webhook and instantly blocked from future sends."
              />
              <ComplianceTile
                icon={<Mail className="size-4" />}
                title="CAN-SPAM email"
                body="One-click unsubscribe link signed per recipient. Your physical mailing address rendered in every footer. Brevo unsubscribe webhook syncs back to MIA."
              />
              <ComplianceTile
                icon={<Clock className="size-4" />}
                title="Quiet hours · 9am – 9pm"
                body="Restaurant-local time. Triggers that fire outside the window automatically defer to the next morning. No 11pm spam."
              />
              <ComplianceTile
                icon={<ShieldCheck className="size-4" />}
                title="Per-customer consent re-check"
                body="Even if approved hours ago, every send is re-validated against the latest opt-in / opt-out state at the moment of dispatch."
              />
              <ComplianceTile
                icon={<Database className="size-4" />}
                title="Full audit trail"
                body="Every decision, message body, recipient, consent state, and approval action is persisted for 4 years. Litigation-defensible from day one."
              />
              <ComplianceTile
                icon={<Lock className="size-4" />}
                title="Password gate on dispatch"
                body="The owner re-enters their password before any live dispatch. The send toggle is OFF by default; flipping it requires admin role."
              />
              <ComplianceTile
                icon={<Sparkles className="size-4" />}
                title="Frequency caps"
                body="Per-customer rolling 7-day caps (3 SMS / 2 email by default, owner-tunable). Per-restaurant audience cap. Cooldown between similar campaigns."
              />
              <ComplianceTile
                icon={<HeartHandshake className="size-4" />}
                title="Kill switches"
                body="Per-restaurant and global. The owner's toggle in Settings is the day-to-day switch; admin can yank everything in &lt;30 seconds if anything goes wrong."
              />
            </Stagger>
          </div>
        </section>

        <Testimonials />

        <PricingCta />

        {/* CLOSING CTA */}
        <section className="relative overflow-hidden border-t border-border/60 bg-gradient-to-b from-background to-muted/40">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="aurora-field opacity-40" />
          </div>
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="gradient-border surface relative overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-12">
              <Reveal>
                <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
                  Quiet hours don&rsquo;t stay quiet for long.
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
                  Sign in, review MIA&rsquo;s first draft, and approve your first
                  campaign in under a minute.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Button asChild size="lg" className="shine">
                    <Link href="/login">
                      Open MIA Studio <ArrowRight className="ml-1 size-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/contact?topic=demo">Book a demo</Link>
                  </Button>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function FunnelStep({
  icon,
  title,
  sub,
  tone = "slate",
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  tone?: "slate" | "sky" | "violet" | "amber" | "emerald";
}) {
  const toneClass: Record<string, string> = {
    slate: "bg-muted/60 text-muted-foreground",
    sky: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
    violet: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
    amber: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    emerald: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  };
  return (
    <li className="flex items-start gap-3">
      <span className={`mt-0.5 grid size-7 place-items-center rounded-md ${toneClass[tone]}`}>{icon}</span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">{sub}</span>
      </span>
    </li>
  );
}

function ComplianceTile({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <StaggerItem>
      <SpotlightCard className="surface card-lift h-full rounded-2xl p-5">
        <div className="mb-3 inline-flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {icon}
        </div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{body}</p>
      </SpotlightCard>
    </StaggerItem>
  );
}

function AnimatedStat({
  icon,
  label,
  from,
  to,
  prefix = "",
  suffix = "",
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  from: number;
  to: number;
  prefix?: string;
  suffix?: string;
  sub: string;
}) {
  // For ranges (e.g. 20-35%), show "from-to{suffix}". For single targets,
  // show the count animating up to `to`.
  const showRange = from > 0 && from < to;
  return (
    <StaggerItem>
      <SpotlightCard className="surface card-lift group relative flex h-full flex-col gap-3 overflow-hidden rounded-3xl p-7">
        <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-brand to-transparent opacity-0 transition group-hover:opacity-100" />
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-sm">
            {icon}
          </span>
          {label}
        </div>
        <p className="flex items-baseline gap-1 text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
          {showRange && (
            <span className="text-base font-semibold text-muted-foreground sm:text-lg">
              up to
            </span>
          )}
          <span className="bg-gradient-to-br from-primary to-brand bg-clip-text text-transparent">
            {prefix}
            <CountUp value={to} duration={1200} />
            {suffix}
          </span>
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">{sub}</p>
      </SpotlightCard>
    </StaggerItem>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <StaggerItem>
      <SpotlightCard className="surface card-lift group h-full rounded-2xl p-6">
        <div className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
          {icon}
        </div>
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
      </SpotlightCard>
    </StaggerItem>
  );
}
