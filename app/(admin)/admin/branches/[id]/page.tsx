import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { PolicyCapsCard } from "@/components/admin/policy-caps-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getBranch } from "@/lib/api/branches";
import { safeFetch } from "@/lib/api/client";
import { listDecisions } from "@/lib/api/decisions";
import { formatNumber, formatRestaurantDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function BranchDetailPage({ params }: Props) {
  const { id } = await params;
  const branchId = Number(id);
  if (Number.isNaN(branchId)) notFound();

  const [branch, decisions] = await Promise.all([
    safeFetch(() => getBranch(branchId), null),
    safeFetch(() => listDecisions(branchId), []),
  ]);
  if (!branch) notFound();

  return (
    <>
      <PageHeader
        title={branch.name}
        description={`Branch #${branch.branch_id} · ${branch.timezone}`}
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/branches">
              <ArrowLeft className="mr-1 size-4" />
              Back
            </Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Customers" value={formatNumber(branch.customer_count)} />
        <Stat label="Orders 24h" value={formatNumber(branch.recent_orders_24h)} />
        <Stat label="Orders 7d" value={formatNumber(branch.orders_7d)} />
        <Stat label="Menu items" value={formatNumber(branch.menu_item_count)} />
      </div>

      <div className="mt-6">
        <PolicyCapsCard branchId={branch.branch_id} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Intelligence layers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Link
              href={`/admin/branches/${branch.branch_id}/rfm`}
              className="flex items-center justify-between rounded-md border border-border/60 p-3 hover:border-primary/40"
            >
              <span className="font-medium">RFM segments</span>
              <Badge variant="outline" className="capitalize">
                {branch.rfm_status}
              </Badge>
            </Link>
            <Link
              href={`/admin/branches/${branch.branch_id}/cooccurrence`}
              className="flex items-center justify-between rounded-md border border-border/60 p-3 hover:border-primary/40"
            >
              <span className="font-medium">Co-occurrence</span>
              <Badge variant="outline" className="capitalize">
                {branch.cooccurrence_status}
              </Badge>
            </Link>
            <Link
              href={`/admin/branches/${branch.branch_id}/baselines`}
              className="flex items-center justify-between rounded-md border border-border/60 p-3 hover:border-primary/40"
            >
              <span className="font-medium">Baselines</span>
              <Badge variant="outline" className="capitalize">
                {branch.baseline_status}
              </Badge>
            </Link>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Recent decisions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {decisions.slice(0, 8).map((d) => (
              <Link
                key={d.decision_id}
                href={`/admin/decisions/${d.decision_id}`}
                className="flex items-center justify-between rounded-md border border-border/60 p-3 hover:border-primary/40"
              >
                <div className="min-w-0">
                  <p className="line-clamp-1 font-medium">{d.offer?.description || d.trigger_type}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatRestaurantDateTime(d.created_at, branch.timezone)}
                  </p>
                </div>
                <Badge variant="outline" className="shrink-0 capitalize">
                  {d.status.toLowerCase()}
                </Badge>
              </Link>
            ))}
            {decisions.length === 0 && <p className="text-sm text-muted-foreground">No decisions yet.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}
