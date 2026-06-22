import { Building2, Info, Mail, Settings2, ShieldCheck, Tag, User2 } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { BranchProfileCard } from "@/components/campaigns/branch-profile-card";
import { SendToggleSettings } from "@/components/campaigns/send-toggle-settings";
import { Reveal } from "@/components/motion/primitives";
import {
  InvestorCard,
  InvestorCardContent,
  InvestorCardHeader,
  InvestorCardTitle,
} from "@/components/ui/investor-card";
import { requireRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function StudioSettingsPage() {
  const { user } = await requireRole("business");

  return (
    <>
      <PageHeader
        eyebrow="Studio · Controls"
        title="Settings"
        description="Send mode, branch profile, and campaign defaults — the controls that keep MIA safe and on-brand."
      />
      <div className="space-y-8">
        {user.branchId && (
          <Reveal direction="up">
            <SettingsSection
              icon={<ShieldCheck className="size-4" />}
              title="Send mode"
              hint="The single switch that decides whether MIA can ever reach a real customer."
            >
              <SendToggleSettings branchId={user.branchId} />
            </SettingsSection>
          </Reveal>
        )}

        {user.branchId && (
          <Reveal direction="up" delay={0.08}>
            <SettingsSection
              icon={<Building2 className="size-4" />}
              title="Branch profile"
              hint="What MIA reads from your POS before every campaign."
            >
              <section id="branch-profile" className="scroll-mt-24">
                <BranchProfileCard branchId={user.branchId} />
              </section>
            </SettingsSection>
          </Reveal>
        )}

        <Reveal direction="up" delay={0.16}>
          <SettingsSection
            icon={<Settings2 className="size-4" />}
            title="Account & defaults"
            hint="Who you are signed in as, and how new campaigns are pre-filled."
          >
            <div className="grid gap-4 lg:grid-cols-2">
              <InvestorCard accent className="surface card-lift">
                <InvestorCardHeader>
                  <InvestorCardTitle className="flex items-center gap-2">
                    <User2 className="size-4 text-primary" />
                    Account
                  </InvestorCardTitle>
                </InvestorCardHeader>
                <InvestorCardContent className="space-y-1 pt-0 text-sm">
                  <Row icon={<Mail className="size-3.5" />} label="Email" value={user.email} />
                  <Row icon={<ShieldCheck className="size-3.5" />} label="Role" value={user.role} />
                  <Row icon={<Building2 className="size-3.5" />} label="Branch ID" value={user.branchId || "—"} />
                </InvestorCardContent>
              </InvestorCard>

              <InvestorCard accent className="surface card-lift">
                <InvestorCardHeader>
                  <InvestorCardTitle className="flex items-center gap-2">
                    <Tag className="size-4 text-primary" />
                    Campaign defaults
                  </InvestorCardTitle>
                </InvestorCardHeader>
                <InvestorCardContent className="space-y-4 pt-0 text-sm leading-relaxed text-muted-foreground">
                  <p>
                    Default offer text, coupon validity (now selectable from 4 hours up to 30 days), and channels are saved per-restaurant when you generate a campaign from the &quot;Create campaign&quot; page.
                  </p>
                  <div className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/[0.04] p-3 text-xs text-muted-foreground">
                    <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>
                      The redeemable coupon <em>code</em> itself comes from your POS — MIA reads
                      <code className="mx-1 rounded bg-muted px-1 py-0.5 text-xs">restaurant_db.coupon</code>
                      at run time and picks an online-redeemable code automatically. No need to type a code here.
                    </span>
                  </div>
                </InvestorCardContent>
              </InvestorCard>
            </div>
          </SettingsSection>
        </Reveal>
      </div>
    </>
  );
}

function SettingsSection({
  icon,
  title,
  hint,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function Row({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/50 py-2 last:border-0">
      <span className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="truncate font-medium">{value}</span>
    </div>
  );
}
