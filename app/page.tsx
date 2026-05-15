import Link from "next/link";
import Image from "next/image";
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
} from "lucide-react";

import { Brand } from "@/components/app/brand";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";

export default function MarketingHome() {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/login">
                Open Studio <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO — side-by-side with product preview card */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute inset-x-0 top-[-10%] h-[44rem] bg-[radial-gradient(60%_55%_at_50%_0%,oklch(0.34_0.05_215/0.18),transparent_70%)] dark:bg-[radial-gradient(60%_55%_at_50%_0%,oklch(0.74_0.10_200/0.20),transparent_70%)]" />
            <Image
              src="/brand/mia-monogram.png"
              alt=""
              aria-hidden
              width={1024}
              height={682}
              priority
              className="anim-float-soft pointer-events-none absolute -right-44 top-12 h-[28rem] w-auto opacity-[0.045] dark:opacity-[0.07]"
            />
          </div>

          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <span className="anim-fade-up inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                <BrainCircuit className="size-3" />
                Autonomous restaurant intelligence
              </span>
              <h1 className="anim-fade-up delay-100 mt-6 max-w-2xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Stop watching empty seats.{" "}
                <span className="bg-gradient-to-r from-primary to-[oklch(0.55_0.1_205)] bg-clip-text text-transparent">
                  Fill them automatically.
                </span>
              </h1>
              <p className="anim-fade-up delay-200 mt-5 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
                MIA learns your patterns, spots a slowdown the moment it starts, decides which guests to
                bring back, and drafts the perfect outreach — then waits for your one-tap approval before
                anything reaches a customer.
              </p>
              <div className="anim-fade-up delay-300 mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/login">
                    Sign in to Studio <ArrowRight className="ml-1 size-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="#how">See how it works</Link>
                </Button>
              </div>
              <p className="anim-fade-up delay-400 mt-4 text-xs text-muted-foreground">
                Test mode by default. No customer is ever messaged without your tap.
              </p>
            </div>

            {/* Hero visual — product preview card */}
            <div className="anim-fade-up delay-200 relative">
              <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-[radial-gradient(60%_60%_at_50%_50%,oklch(0.74_0.10_200/0.18),transparent_70%)] blur-2xl" />
              <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl shadow-primary/10">
                {/* Window chrome */}
                <div className="flex items-center gap-1.5 border-b border-border/60 bg-muted/40 px-4 py-3">
                  <span className="size-2.5 rounded-full bg-rose-400/70" />
                  <span className="size-2.5 rounded-full bg-amber-400/70" />
                  <span className="size-2.5 rounded-full bg-emerald-400/70" />
                  <span className="ml-3 text-[11px] font-medium text-muted-foreground">MIA Studio · Today&apos;s plan</span>
                </div>
                <div className="space-y-4 p-5">
                  {/* Anomaly notice */}
                  <div className="flex items-start gap-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3">
                    <Radar className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        MIA noticed
                      </p>
                      <p className="text-sm">
                        Lunch is running <span className="font-semibold">28% below</span> your normal pace.
                      </p>
                    </div>
                  </div>

                  {/* Action drafted */}
                  <div className="space-y-2 rounded-lg border border-border/60 bg-background p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                        <Wand2 className="size-3.5" /> Drafted in your voice
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                        Coupon · 4h
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed">
                      &ldquo;Hi Sarah — your usual lunch combo, 15% off if you stop by before 3pm.
                      Code <span className="font-mono font-semibold">LUNCH-15</span>. Reply STOP to opt out.&rdquo;
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span>SMS · 142 guests</span>
                      <span>·</span>
                      <span>Email · 96 guests</span>
                    </div>
                  </div>

                  {/* Awaiting approval */}
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5">
                    <span className="inline-flex items-center gap-2 text-sm font-medium">
                      <ShieldCheck className="size-4 text-primary" />
                      Awaiting your approval
                    </span>
                    <span className="anim-accent-pulse size-2 rounded-full bg-primary" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* VALUE STRIP — outcome-led numbers with animated counters */}
        <section className="relative overflow-hidden border-y border-border/60 bg-gradient-to-b from-background via-muted/30 to-background">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-aurora opacity-60" />
          <div className="stagger-children mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:grid-cols-3 sm:px-6">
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
          </div>
        </section>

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
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 opacity-70">
              {[
                "Falafel Flare",
                "Izzy's Brooklyn Bagels",
                "Dosa Place",
                "Nizario's Pizza",
                "Urban Punjab",
                "Boil Daddy's",
                "Omega Burgers",
                "Pho Ha",
              ].map((name) => (
                <span
                  key={name}
                  className="text-sm font-semibold tracking-tight text-muted-foreground/80 transition hover:text-foreground"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS — reframed around AI + outcomes */}
        <section id="how" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="mb-12 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="size-3" />
              Built to act, not just analyze
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              An AI that knows your restaurant — and earns its keep.
            </h2>
            <p className="mt-3 text-muted-foreground">
              MIA is not another dashboard. It watches your real business in real time, decides when and
              who to act on, and waits for your nod. Built on the same Innowi intelligence powering live
              ordering, loyalty, and operations.
            </p>
          </div>
          <div className="stagger-children grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
          </div>
        </section>

        {/* CLOSED-LOOP ATTRIBUTION */}
        <section className="border-y border-border/60 bg-muted/20">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/5 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <ShoppingBag className="size-3" />
                Every dollar attributed
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Sent &rarr; Clicked &rarr; Ordered. We close the loop.
              </h2>
              <p className="mt-3 text-muted-foreground">
                MIA tags every link with a per-customer signed token, captures the click,
                then watches your POS for redemptions inside the coupon window. The
                dashboard shows you the full funnel for every campaign — not made-up
                attribution, real coupon hits in your own database.
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                <FunnelStep icon={<MessageSquare className="size-4" />} title="SMS sent" sub="Telnyx delivers, we record the receipt." />
                <FunnelStep icon={<Mail className="size-4" />} title="Email opened" sub="Brevo webhook → MIA records the open." tone="sky" />
                <FunnelStep icon={<MousePointerClick className="size-4" />} title="Link clicked" sub="HMAC-signed redirect → we know who, when, where." tone="violet" />
                <FunnelStep icon={<ShoppingBag className="size-4" />} title="Order placed" sub="Coupon code matched in your POS within the validity window." tone="amber" />
                <FunnelStep icon={<CheckCircle2 className="size-4" />} title="Revenue attributed" sub="Per-customer subtotal rolled up to campaign ROI." tone="emerald" />
              </ul>
            </div>

            {/* Funnel visual */}
            <div className="relative">
              <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-[radial-gradient(60%_60%_at_50%_50%,oklch(0.74_0.10_140/0.18),transparent_70%)] blur-2xl" />
              <div className="space-y-3 rounded-2xl border border-border/60 bg-card p-5 shadow-xl shadow-emerald-500/5">
                <FunnelBar label="Sent · 238" value={100} tone="bg-slate-500" />
                <FunnelBar label="Delivered · 232" value={97} tone="bg-sky-500" />
                <FunnelBar label="Opened · 168" value={71} tone="bg-violet-500" />
                <FunnelBar label="Clicked · 87" value={37} tone="bg-fuchsia-500" />
                <FunnelBar label="Ordered · 41 · $1,247" value={17} tone="bg-emerald-500" />
                <p className="pt-2 text-center text-[11px] text-muted-foreground">
                  Sample data · Real campaigns show the same shape, attributed to your POS
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* TRUST + COMPLIANCE */}
        <section className="border-y border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <div className="mb-12 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                <Lock className="size-3" />
                Built for US compliance, not bolted on
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Safety rails your customers (and your lawyer) will appreciate.
              </h2>
              <p className="mt-3 text-muted-foreground">
                MIA enforces every gate before a single message leaves the building.
                Your owner toggle is the final word; everything below it is automatic.
              </p>
            </div>

            <div className="stagger-children grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            </div>
          </div>
        </section>

        {/* CLOSING CTA */}
        <section className="border-t border-border/60 bg-gradient-to-b from-background to-muted/40">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-16 sm:px-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Quiet hours don&rsquo;t stay quiet for long.
              </h2>
              <p className="text-muted-foreground">
                Sign in, review MIA&rsquo;s first draft, and approve your first campaign in under a minute.
              </p>
            </div>
            <div className="flex gap-2">
              <Button asChild size="lg">
                <Link href="/login">
                  Open MIA Studio <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <span>&copy; {new Date().getFullYear()} Innowi. MIA Autonomous Decision System.</span>
          <span className="flex items-center gap-3">
            <a href="mailto:hello@innowi.com" className="hover:text-foreground">
              hello@innowi.com
            </a>
            <span className="opacity-50">·</span>
            <span>San Francisco, CA</span>
          </span>
        </div>
      </footer>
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

function FunnelBar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full ${tone} transition-all duration-700`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function ComplianceTile({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="anim-fade-up rounded-xl border border-border/60 bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
      <div className="mb-3 inline-flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{body}</p>
    </div>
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
    <div className="anim-fade-up group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-border/60 bg-card p-7 transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5">
      <div className="absolute inset-x-0 -top-1 h-1 bg-gradient-to-r from-primary via-[oklch(0.55_0.1_205)] to-[oklch(0.74_0.1_200)] opacity-0 transition group-hover:opacity-100" />
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-[oklch(0.55_0.1_205)] text-primary-foreground shadow-sm">
          {icon}
        </span>
        {label}
      </div>
      <p className="bg-gradient-to-br from-primary to-[oklch(0.45_0.08_210)] bg-clip-text text-4xl font-bold tracking-tight tabular-nums text-transparent sm:text-5xl">
        {showRange ? (
          <>
            <CountUp value={from} duration={900} />
            <span className="opacity-70">–</span>
            <CountUp value={to} duration={1100} />
            {suffix}
          </>
        ) : (
          <>
            {prefix}
            <CountUp value={to} duration={1200} />
            {suffix}
          </>
        )}
      </p>
      <p className="text-sm leading-relaxed text-muted-foreground">{sub}</p>
    </div>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="group anim-fade-up rounded-xl border border-border/60 bg-card p-6 transition duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
        {icon}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}
