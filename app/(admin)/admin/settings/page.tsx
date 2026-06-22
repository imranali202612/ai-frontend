import { CheckCircle2, KeyRound, Server, UserCog, XCircle } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Reveal } from "@/components/motion/primitives";
import { requireRole } from "@/lib/auth/session";
import { getWhoami } from "@/lib/api/auth";
import { safeFetch } from "@/lib/api/client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { user } = await requireRole("admin");
  const whoami = await safeFetch(() => getWhoami(), null);

  return (
    <>
      <PageHeader eyebrow="Configuration" title="System settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal direction="up">
          <Card className="surface card-lift h-full rounded-2xl">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25 ring-1 ring-black/5">
                <UserCog className="size-4" />
              </span>
              <CardTitle className="text-sm font-semibold">Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row label="Email" value={user.email} />
              <Row label="Role" value={user.role} />
              <Row label="Branch" value={user.branchId || "—"} />
            </CardContent>
          </Card>
        </Reveal>

        <Reveal direction="up" delay={0.08}>
          <Card className="surface card-lift h-full rounded-2xl">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-600 text-white shadow-md shadow-sky-500/25 ring-1 ring-black/5">
                <Server className="size-4" />
              </span>
              <CardTitle className="text-sm font-semibold">Backend</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row
                label={
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="size-3.5" /> Cognito configured
                  </span>
                }
                value={whoami?.cognito_configured ? "Yes" : "No"}
                ok={whoami ? !!whoami.cognito_configured : undefined}
              />
              <Row
                label="Legacy users configured"
                value={String(whoami?.users_configured ?? "—")}
              />
            </CardContent>
          </Card>
        </Reveal>
      </div>
    </>
  );
}

function Row({
  label,
  value,
  ok,
}: {
  label: React.ReactNode;
  value: string;
  ok?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/60 bg-card/40 px-3 py-2">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <span
        className={`flex items-center gap-1.5 font-medium ${
          ok === undefined
            ? ""
            : ok
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-amber-700 dark:text-amber-400"
        }`}
      >
        {ok !== undefined &&
          (ok ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />)}
        {value}
      </span>
    </div>
  );
}
