import { PageHeader } from "@/components/app/page-header";
import { BranchProfileCard } from "@/components/campaigns/branch-profile-card";
import { SendToggleSettings } from "@/components/campaigns/send-toggle-settings";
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
      <PageHeader title="Settings" description="Send mode, branch profile, and campaign defaults." />
      <div className="grid gap-4">
        {user.branchId && (
          <section id="branch-profile" className="scroll-mt-24">
            <BranchProfileCard branchId={user.branchId} />
          </section>
        )}
        {user.branchId && (
          <SendToggleSettings branchId={user.branchId} />
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          <InvestorCard>
            <InvestorCardHeader>
              <InvestorCardTitle>Account</InvestorCardTitle>
            </InvestorCardHeader>
            <InvestorCardContent className="space-y-3 pt-0 text-sm">
              <Row label="Email" value={user.email} />
              <Row label="Role" value={user.role} />
              <Row label="Branch ID" value={user.branchId || "—"} />
            </InvestorCardContent>
          </InvestorCard>
          <InvestorCard>
            <InvestorCardHeader>
              <InvestorCardTitle>Campaign defaults</InvestorCardTitle>
            </InvestorCardHeader>
            <InvestorCardContent className="pt-0 text-sm text-muted-foreground">
              Default offer text, coupon validity (now selectable from 4 hours up to 30 days), and channels are saved per-restaurant when you generate a campaign from the &quot;Create campaign&quot; page.
              <br /><br />
              The redeemable coupon <em>code</em> itself comes from your POS — MIA reads
              <code className="mx-1 rounded bg-muted px-1 py-0.5 text-xs">restaurant_db.coupon</code>
              at run time and picks an online-redeemable code automatically. No need to
              type a code here.
            </InvestorCardContent>
          </InvestorCard>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/50 py-1.5 last:border-0">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
