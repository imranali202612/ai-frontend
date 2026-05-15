import { PageHeader } from "@/components/app/page-header";
import { SendToggleSettings } from "@/components/campaigns/send-toggle-settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function StudioSettingsPage() {
  const { user } = await requireRole("business");

  return (
    <>
      <PageHeader title="Settings" description="Send mode, account, and campaign defaults." />
      <div className="grid gap-4">
        {user.branchId && (
          <SendToggleSettings branchId={user.branchId} />
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Row label="Email" value={user.email} />
              <Row label="Role" value={user.role} />
              <Row label="Branch ID" value={user.branchId || "—"} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Campaign defaults</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Default offer text, coupon validity (now selectable from 4 hours up to 30 days), and channels are saved per-restaurant when you generate a campaign from the &quot;Create campaign&quot; page.
            </CardContent>
          </Card>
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
