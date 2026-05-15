import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { getWhoami } from "@/lib/api/auth";
import { safeFetch } from "@/lib/api/client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { user } = await requireRole("admin");
  const whoami = await safeFetch(() => getWhoami(), null);

  return (
    <>
      <PageHeader title="System settings" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Email" value={user.email} />
            <Row label="Role" value={user.role} />
            <Row label="Branch" value={user.branchId || "—"} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Backend</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Cognito configured" value={whoami?.cognito_configured ? "Yes" : "No"} />
            <Row label="Legacy users configured" value={String(whoami?.users_configured ?? "—")} />
          </CardContent>
        </Card>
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
