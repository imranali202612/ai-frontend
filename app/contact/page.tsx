import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";

import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { ContactForm, type ContactTopic } from "@/components/marketing/contact-form";
import { Reveal } from "@/components/motion/primitives";

export const metadata: Metadata = { title: "Contact · MIA by Innowi" };

const COPY: Record<ContactTopic, { eyebrow: string; title: string; sub: string }> = {
  demo: {
    eyebrow: "Book a demo",
    title: "See MIA work on your restaurant.",
    sub: "A 20-minute walkthrough on how MIA spots slowdowns, drafts outreach, and brings guests back — with your one-tap approval.",
  },
  pricing: {
    eyebrow: "Pricing",
    title: "Pricing built around your restaurant.",
    sub: "Tell us what you run and we'll put together tailored pricing for MIA and the Innowi platform — no obligation.",
  },
  sales: {
    eyebrow: "Talk to sales",
    title: "Let's grow your restaurant together.",
    sub: "Our team will help you find the right fit and get you set up fast.",
  },
  contact: {
    eyebrow: "Contact us",
    title: "Let's talk.",
    sub: "Questions about MIA or the Innowi platform? Send us a note and our team will reach out as soon as possible.",
  },
};

function asTopic(v: string | undefined): ContactTopic {
  return v === "demo" || v === "pricing" || v === "sales" ? v : "contact";
}

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic: rawTopic } = await searchParams;
  const topic = asTopic(rawTopic);
  const copy = COPY[topic];

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh-chiron-light dark:bg-mesh-chiron" />
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="aurora-field opacity-50" />
        </div>
        <div className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-40" />

        <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-28 sm:px-6 sm:pb-28 sm:pt-36 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          {/* Left — pitch + contact details */}
          <Reveal direction="up">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">
              {copy.eyebrow}
            </span>
            <h1 className="mt-5 text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
              {copy.title}
            </h1>
            <p className="mt-4 max-w-md text-pretty text-base text-muted-foreground">
              {copy.sub}
            </p>

            <dl className="mt-10 space-y-5">
              <ContactRow icon={<Mail className="size-5" />} label="Email">
                <a href="mailto:info@innowi.com" className="hover:text-foreground">
                  info@innowi.com
                </a>
              </ContactRow>
              <ContactRow icon={<Phone className="size-5" />} label="Phone">
                <a href="tel:+15105887102" className="hover:text-foreground">
                  (510) 588-7102
                </a>
              </ContactRow>
              <ContactRow icon={<Clock className="size-5" />} label="Hours">
                Customer service 9am – 9pm
              </ContactRow>
              <ContactRow icon={<MapPin className="size-5" />} label="Offices">
                3240 Scott Blvd, Santa Clara, CA 95054
                <br />
                2680 Santiago Blvd, Suite 300, Orange, CA 92867
              </ContactRow>
            </dl>
          </Reveal>

          {/* Right — the form */}
          <Reveal direction="left" delay={0.1}>
            <div className="gradient-border surface relative overflow-hidden rounded-3xl p-6 shadow-2xl shadow-primary/10 sm:p-8">
              <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(60%_55%_at_70%_0%,var(--halo-brand),transparent_70%)] blur-2xl" />
              <h2 className="text-lg font-semibold tracking-tight">Send us a message</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Contact us today and our team will reach out as soon as possible.
              </p>
              <div className="mt-6">
                <ContactForm topic={topic} />
              </div>
            </div>
          </Reveal>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

function ContactRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5">
      <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </span>
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </dt>
        <dd className="mt-0.5 text-sm leading-relaxed text-foreground/90">{children}</dd>
      </div>
    </div>
  );
}
