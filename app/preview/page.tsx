import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Building2, Radar } from "lucide-react";

import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { PerformanceHero } from "@/components/campaigns/performance-hero";
import { StudioOverview } from "@/components/campaigns/studio-overview";
import { StatusPill } from "@/components/campaigns/status-pill";
import { Button } from "@/components/ui/button";
import {
  InvestorCard,
  InvestorCardContent,
  InvestorCardHeader,
  InvestorCardTitle,
} from "@/components/ui/investor-card";
import type { SessionUser } from "@/lib/auth/roles";
import type { AdminOverview } from "@/lib/api/overview";
import type { BusinessCampaignStatus } from "@/lib/business/types";

// Dev-only design harness so the authenticated shell + dashboards can be
// reviewed without a live backend / Cognito session. Hidden in production.
export const dynamic = "force-dynamic";

const MOCK_USER: SessionUser = {
  sub: "preview-user",
  email: "sarah@falafelflare.com",
  name: "Sarah Chen",
  role: "business",
  branchId: "42",
  expiresAt: 9999999999999,
};

const MOCK_ADMIN_USER: SessionUser = {
  sub: "preview-admin",
  email: "admin@innowi.com",
  name: "Alex Rivera",
  role: "admin",
  expiresAt: 9999999999999,
};

const MOCK_OVERVIEW: AdminOverview = {
  generated_at: "2026-06-23T18:00:00Z",
  system: {
    operating_mode: "notify_and_approve",
    pilot_mode_enabled: true,
    pilot_branch_ids: [42, 17, 9],
    trigger_scan_state: "ENABLED",
    queue_depth: 3,
    dlq_depth: 0,
    secrets_ready: { telnyx_api_key: true, brevo_api_key: true, openweather_api_key: true },
    last_checked: "2026-06-23T18:00:00Z",
  },
  kpis: {
    pilot_restaurants: 3,
    total_customers: 41280,
    orders_24h: 612,
    orders_7d: 4188,
    decisions_24h: 9,
    customers_targeted_24h: 238,
  },
  decision_outcomes_24h: { succeeded: 6, blocked: 1, no_audience: 1, pending_approval: 1 },
  branches: [],
  recent_decisions: [],
  recent_executions: [],
  pilot_drift: { api_only: [], trigger_only: [], in_drift: false },
};

const READY: Array<{
  id: string;
  title: string;
  branchName: string;
  audienceSize: number;
  status: BusinessCampaignStatus;
  triggerType: string;
  time: string;
}> = [
  {
    id: "1",
    title: "Lunch slowdown — 15% off your usual combo",
    branchName: "Falafel Flare · Downtown",
    audienceSize: 142,
    status: "ready_for_review",
    triggerType: "Slowdown detected · lunch",
    time: "Today · 1:24 PM",
  },
  {
    id: "2",
    title: "We miss you — a treat on your next order",
    branchName: "Falafel Flare · Marina",
    audienceSize: 96,
    status: "ready_for_review",
    triggerType: "Lapsed regulars winback",
    time: "Today · 11:08 AM",
  },
];

export default async function PreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view } = await searchParams;

  if (view === "admin") {
    return (
      <AppShell user={MOCK_ADMIN_USER}>
        <PageHeader
          eyebrow="MIA Studio · Admin"
          title="System overview"
          description="Live health of the autonomous decision pipeline across all pilot restaurants."
        />
        <AdminDashboard overview={MOCK_OVERVIEW} />
      </AppShell>
    );
  }

  return (
    <AppShell user={MOCK_USER}>
      <PageHeader
        eyebrow="MIA Studio"
        title="Campaigns"
        description="MIA watches your restaurant around the clock, drafts a personalized campaign the moment an opportunity appears, and waits for your one-tap approval before anything reaches a customer."
        actions={
          <Button asChild>
            <Link href="/studio/campaigns/new">Create campaign</Link>
          </Button>
        }
      />

      <StudioOverview
        data={{
          greeting: "Good afternoon",
          userName: "Sarah",
          watching: 3,
          pendingCount: 2,
          metrics: {
            totalCampaigns: 48,
            readyForReview: 2,
            audienceAnalyzed: 1284,
            activeRestaurants: 3,
          },
          performance: { sent: 238, clicked: 87, ordered: 41, revenue: 1247 },
        }}
      />

      <div className="mt-6">
        <PerformanceHero
          branchId="42"
          initialData={{
            branch_id: "42",
            lookback_days: 30,
            summary: {
              total_campaigns: 12,
              dispatched: 5,
              simulated: 7,
              attributed_orders: 38,
              attributed_revenue: 2480.5,
              last_campaign_at: "2026-06-27T18:00:00Z",
            },
            campaigns: Array.from({ length: 5 }, (_, i) => ({
              decision_id: `live-${i}`,
              logged_at: "2026-06-26T12:00:00Z",
              audience_size: 120,
              channel_sms: 40,
              channel_email: 23,
              dispatch_mode: "live_send",
              attribution: {
                orders_count: 8,
                gross_revenue: 496,
                response_rate: 0.12,
                window_state: "closed",
              },
            })),
          }}
        />
      </div>

      <div id="ready" className="mt-6">
        <InvestorCard accent>
          <InvestorCardHeader>
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary shadow-sm ring-1 ring-primary/15">
                <Building2 className="size-4" />
              </span>
              <InvestorCardTitle>Ready for review</InvestorCardTitle>
            </div>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {READY.length} campaigns
            </span>
          </InvestorCardHeader>
          <InvestorCardContent className="space-y-3">
            {READY.map((c) => (
              <Link
                key={c.id}
                href={`/studio/campaigns/${c.id}`}
                className="group flex items-center gap-4 rounded-2xl border border-border/50 bg-muted/20 p-4 transition-all hover:border-primary/30 hover:bg-primary/[0.03]"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/10 to-brand/10 text-primary">
                  <Radar className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{c.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {c.branchName} · {c.triggerType} · {c.time}
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-semibold tabular-nums">{c.audienceSize}</p>
                  <p className="text-[11px] text-muted-foreground">guests</p>
                </div>
                <StatusPill status={c.status} />
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </InvestorCardContent>
        </InvestorCard>
      </div>
    </AppShell>
  );
}
