import Link from "next/link";
import { ArrowLeft, Layers, ShoppingBag, Sparkles, Users, UtensilsCrossed } from "lucide-react";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { PolicyCapsCard } from "@/components/admin/policy-caps-card";
import {
  Reveal,
  SpotlightCard,
  Stagger,
  StaggerItem,
} from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CountUp } from "@/components/ui/count-up";
import { getBranch } from "@/lib/api/branches";
import { safeFetch } from "@/lib/api/client";
import { listDecisions } from "@/lib/api/decisions";
import { formatRestaurantDateTime } from "@/lib/utils/format";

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

      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.08}>
        <Stat
          label="Customers"
          value={branch.customer_count}
          icon={<Users className="size-4" />}
          tone="info"
        />
        <Stat
          label="Orders 24h"
          value={branch.recent_orders_24h}
          icon={<ShoppingBag className="size-4" />}
          tone="good"
        />
        <Stat
          label="Orders 7d"
          value={branch.orders_7d}
          icon={<ShoppingBag className="size-4" />}
          tone="primary"
        />
        <Stat
          label="Menu items"
          value={branch.menu_item_count}
          icon={<UtensilsCrossed className="size-4" />}
          tone="warn"
        />
      </Stagger>

      <Reveal direction="up" className="mt-6">
        <PolicyCapsCard branchId={branch.branch_id} />
      </Reveal>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Reveal direction="up">
          <Card className="surface card-lift h-full rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Layers className="size-4 text-primary" />
                Intelligence layers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Link
                href={`/admin/branches/${branch.branch_id}/rfm`}
                className="flex items-center justify-between rounded-xl border border-border/60 bg-card/40 p-3 transition hover:border-primary/40 hover:bg-primary/5"
              >
                <span className="font-medium">RFM segments</span>
                <Badge variant="outline" className="capitalize">
                  {branch.rfm_status}
                </Badge>
              </Link>
              <Link
                href={`/admin/branches/${branch.branch_id}/cooccurrence`}
                className="flex items-center justify-between rounded-xl border border-border/60 bg-card/40 p-3 transition hover:border-primary/40 hover:bg-primary/5"
              >
                <span className="font-medium">Co-occurrence</span>
                <Badge variant="outline" className="capitalize">
                  {branch.cooccurrence_status}
                </Badge>
              </Link>
              <Link
                href={`/admin/branches/${branch.branch_id}/baselines`}
                className="flex items-center justify-between rounded-xl border border-border/60 bg-card/40 p-3 transition hover:border-primary/40 hover:bg-primary/5"
              >
                <span className="font-medium">Baselines</span>
                <Badge variant="outline" className="capitalize">
                  {branch.baseline_status}
                </Badge>
              </Link>
            </CardContent>
          </Card>
        </Reveal>

        <Reveal direction="up" delay={0.08} className="lg:col-span-2">
          <Card className="surface card-lift h-full rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="size-4 text-primary" />
                Recent decisions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {decisions.slice(0, 8).map((d) => (
                <Link
                  key={d.decision_id}
                  href={`/admin/decisions/${d.decision_id}`}
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-card/40 p-3 transition hover:border-primary/40 hover:bg-primary/5"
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
              {decisions.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/70 py-10 text-center">
                  <span className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground">
                    <Sparkles className="size-5" />
                  </span>
                  <p className="text-sm text-muted-foreground">No decisions yet.</p>
                  <p className="max-w-xs text-xs text-muted-foreground">
                    Once the trigger detector runs for this branch, recent activity will appear here.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </Reveal>
      </div>
    </>
  );
}

const STAT_TONE = {
  primary: { card: "from-primary/[0.08]", icon: "from-primary to-brand shadow-primary/25", value: "gradient-text-brand" },
  info: { card: "from-sky-500/[0.08]", icon: "from-sky-500 to-sky-600 shadow-sky-500/25", value: "text-sky-700 dark:text-sky-300" },
  good: { card: "from-emerald-500/[0.08]", icon: "from-emerald-500 to-emerald-600 shadow-emerald-500/25", value: "text-emerald-700 dark:text-emerald-300" },
  warn: { card: "from-amber-500/[0.08]", icon: "from-amber-500 to-orange-500 shadow-amber-500/25", value: "text-amber-700 dark:text-amber-300" },
} as const;

function Stat({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: keyof typeof STAT_TONE;
}) {
  const t = STAT_TONE[tone];
  return (
    <StaggerItem>
      <SpotlightCard className={`surface card-lift flex h-full items-start justify-between gap-3 rounded-2xl bg-gradient-to-br to-card p-5 ${t.card} via-card`}>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {label}
          </p>
          <p className={`mt-2 text-3xl font-bold tabular-nums tracking-tight ${t.value}`}>
            <CountUp value={value} />
          </p>
        </div>
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md ring-1 ring-black/5 ${t.icon}`}>
          {icon}
        </span>
      </SpotlightCard>
    </StaggerItem>
  );
}
