import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Database,
  Mail,
  MessageSquare,
  Server,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Workflow,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CountUp } from "@/components/ui/count-up";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminOverview, SystemStatus } from "@/lib/api/overview";
import { formatNumber, formatRestaurantDateTime } from "@/lib/utils/format";

interface Props {
  overview: AdminOverview | null;
}

export function AdminDashboard({ overview }: Props) {
  if (!overview) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
          <Server className="size-6 opacity-50" />
          <p>Backend overview is unavailable right now.</p>
          <p className="text-xs">
            Verify the FastAPI service is running and your account has the{" "}
            <span className="font-mono">admin</span> role.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { system, kpis, decision_outcomes_24h, branches, recent_decisions, recent_executions, pilot_drift } = overview;

  return (
    <div className="space-y-6">
      <div className="anim-fade-up">
        <SystemHealthStrip system={system} pilotInDrift={pilot_drift.in_drift} />
      </div>

      <div className="stagger-children grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiTile icon={<Building2 className="size-4" />} label="Pilot restaurants" value={kpis.pilot_restaurants} accent="primary" />
        <KpiTile icon={<Users className="size-4" />} label="Customers" value={kpis.total_customers} accent="info" />
        <KpiTile icon={<Activity className="size-4" />} label="Orders · 24h" value={kpis.orders_24h} accent="good" />
        <KpiTile icon={<TrendingUp className="size-4" />} label="Orders · 7d" value={kpis.orders_7d} accent="good" />
        <KpiTile icon={<Sparkles className="size-4" />} label="Decisions · 24h" value={kpis.decisions_24h} accent="primary" />
        <KpiTile icon={<Mail className="size-4" />} label="Reached · 24h" value={kpis.customers_targeted_24h} accent="warn" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <DecisionOutcomesCard outcomes={decision_outcomes_24h} />
        <PipelineHealthCard system={system} />
        <DeliveryReadinessCard system={system} />
      </div>

      {pilot_drift.in_drift && <PilotDriftBanner drift={pilot_drift} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <PilotRestaurantsCard branches={branches} />
        <RecentDecisionsCard decisions={recent_decisions} branches={branches} />
      </div>

      <RecentExecutionsCard executions={recent_executions} />
    </div>
  );
}

function SystemHealthStrip({ system, pilotInDrift }: { system: SystemStatus; pilotInDrift: boolean }) {
  const triggerActive = (system.trigger_scan_state || "").toUpperCase() === "ENABLED";
  const queueOk = (system.queue_depth ?? 0) < 50;
  const dlqOk = (system.dlq_depth ?? 0) === 0;
  const allSecretsReady = Object.values(system.secrets_ready || {}).every(Boolean);
  const overallOk = triggerActive && queueOk && dlqOk && allSecretsReady && !pilotInDrift && !system.error;

  return (
    <div
      className={`surface relative flex flex-col items-start justify-between gap-4 overflow-hidden rounded-2xl border p-5 sm:flex-row sm:items-center ${
        overallOk
          ? "border-emerald-500/30"
          : "border-amber-500/40"
      }`}
    >
      {/* Ambient glow keyed to overall health */}
      <div
        className={`pointer-events-none absolute inset-0 -z-10 ${
          overallOk
            ? "bg-[radial-gradient(60%_120%_at_0%_0%,oklch(0.72_0.2_150/0.08),transparent_60%)]"
            : "bg-[radial-gradient(60%_120%_at_0%_0%,oklch(0.78_0.18_70/0.1),transparent_60%)]"
        }`}
      />
      <div className="flex items-center gap-3.5">
        <div
          className={`grid size-11 place-items-center rounded-2xl text-white shadow-md ${
            overallOk
              ? "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/25"
              : "bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/25"
          }`}
        >
          {overallOk ? <CheckCircle2 className="size-5" /> : <AlertTriangle className="size-5" />}
        </div>
        <div>
          <p className="flex items-center gap-2 font-semibold">
            {overallOk ? "All systems normal" : "Attention needed"}
            <span className="relative flex size-2">
              <span
                className={`absolute inline-flex size-full animate-ping rounded-full opacity-70 ${
                  overallOk ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span
                className={`relative inline-flex size-2 rounded-full ${
                  overallOk ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            Operating mode <span className="font-mono">{system.operating_mode || "unknown"}</span>
            {" · "}
            Trigger scan <span className="font-mono">{system.trigger_scan_state || "?"}</span>
            {" · "}
            Pilot mode {system.pilot_mode_enabled ? "ON" : "OFF"}
            {system.last_checked ? ` · refreshed ${new Date(system.last_checked).toLocaleTimeString()}` : ""}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <HealthChip ok={triggerActive} label={triggerActive ? "Trigger scanning" : "Trigger paused"} />
        <HealthChip ok={queueOk} label={`Exec queue ${system.queue_depth ?? 0}`} />
        <HealthChip ok={dlqOk} label={`DLQ ${system.dlq_depth ?? 0}`} />
        <HealthChip ok={allSecretsReady} label={allSecretsReady ? "Secrets loaded" : "Secrets missing"} />
        {pilotInDrift && <HealthChip ok={false} label="Pilot drift" />}
      </div>
    </div>
  );
}

function HealthChip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <Badge
      variant="outline"
      className={
        ok
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400"
      }
    >
      {ok ? <CheckCircle2 className="mr-1 size-3" /> : <AlertTriangle className="mr-1 size-3" />}
      {label}
    </Badge>
  );
}

function KpiTile({
  icon,
  label,
  value,
  accent = "primary",
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent?: "primary" | "info" | "good" | "warn";
}) {
  // Each tile carries its own gradient + icon pill so the dashboard reads
  // as a colour-rich panel instead of six identical cards. The values use
  // the shared CountUp animation so the dashboard feels alive instead of
  // dropping in static numbers.
  const tone: Record<
    string,
    { card: string; icon: string; valueGrad: string }
  > = {
    primary: {
      card: "bg-gradient-to-br from-primary/[0.08] via-card to-card border-primary/15",
      icon: "bg-gradient-to-br from-primary to-brand text-primary-foreground",
      valueGrad: "bg-gradient-to-br from-primary to-brand bg-clip-text text-transparent",
    },
    info: {
      card: "bg-gradient-to-br from-sky-500/[0.08] via-card to-card border-sky-500/15",
      icon: "bg-gradient-to-br from-sky-500 to-sky-600 text-white",
      valueGrad: "bg-gradient-to-br from-sky-600 to-sky-800 bg-clip-text text-transparent dark:from-sky-300 dark:to-sky-100",
    },
    good: {
      card: "bg-gradient-to-br from-emerald-500/[0.08] via-card to-card border-emerald-500/15",
      icon: "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white",
      valueGrad:
        "bg-gradient-to-br from-emerald-600 to-emerald-800 bg-clip-text text-transparent dark:from-emerald-300 dark:to-emerald-100",
    },
    warn: {
      card: "bg-gradient-to-br from-amber-500/[0.08] via-card to-card border-amber-500/15",
      icon: "bg-gradient-to-br from-amber-500 to-orange-500 text-white",
      valueGrad:
        "bg-gradient-to-br from-amber-600 to-orange-700 bg-clip-text text-transparent dark:from-amber-300 dark:to-orange-200",
    },
  };
  const t = tone[accent];
  return (
    <Card className={`anim-fade-up card-lift group relative overflow-hidden ${t.card}`}>
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className={`mt-1 text-2xl font-bold tabular-nums ${t.valueGrad}`}>
            <CountUp value={value} />
          </p>
        </div>
        <div className={`grid size-9 shrink-0 place-items-center rounded-xl shadow-md shadow-black/5 ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-110 ${t.icon}`}>
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

function DecisionOutcomesCard({ outcomes }: { outcomes: AdminOverview["decision_outcomes_24h"] }) {
  const total = outcomes.succeeded + outcomes.blocked + outcomes.no_audience + outcomes.pending_approval;
  const buckets: Array<{ key: string; label: string; value: number; tone: string; icon: React.ReactNode }> = [
    { key: "succeeded", label: "Succeeded", value: outcomes.succeeded, tone: "bg-emerald-500", icon: <CheckCircle2 className="size-3.5" /> },
    { key: "pending", label: "Awaiting approval", value: outcomes.pending_approval, tone: "bg-amber-500", icon: <Clock className="size-3.5" /> },
    { key: "no_aud", label: "No audience", value: outcomes.no_audience, tone: "bg-sky-500", icon: <Users className="size-3.5" /> },
    { key: "blocked", label: "Blocked / failed", value: outcomes.blocked, tone: "bg-rose-500", icon: <XCircle className="size-3.5" /> },
  ];
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4 text-primary" />
          Decision outcomes · last 24h
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {total === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No decisions in the last 24 hours.
          </p>
        ) : (
          <>
            <div className="flex h-2 overflow-hidden rounded-full bg-muted">
              {buckets.map((b) =>
                b.value > 0 ? (
                  <div
                    key={b.key}
                    className={b.tone}
                    style={{ width: `${(b.value / total) * 100}%` }}
                    title={`${b.label}: ${b.value}`}
                  />
                ) : null,
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {buckets.map((b) => (
                <div key={b.key} className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span className={`grid size-5 place-items-center rounded text-white ${b.tone}`}>
                      {b.icon}
                    </span>
                    {b.label}
                  </span>
                  <span className="font-semibold tabular-nums">{b.value}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PipelineHealthCard({ system }: { system: SystemStatus }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Workflow className="size-4 text-primary" />
          Pipeline health
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <Row
          label="Trigger scan"
          value={system.trigger_scan_state || "—"}
          ok={(system.trigger_scan_state || "").toUpperCase() === "ENABLED"}
        />
        <Row
          label="Operating mode"
          value={system.operating_mode || "—"}
          ok
        />
        <Row
          label="Pilot mode"
          value={system.pilot_mode_enabled ? "Enabled" : "Disabled"}
          ok={!!system.pilot_mode_enabled}
        />
        <Row
          label="Execution queue"
          value={`${system.queue_depth ?? 0} messages`}
          ok={(system.queue_depth ?? 0) < 50}
        />
        <Row
          label="Dead-letter queue"
          value={`${system.dlq_depth ?? 0} messages`}
          ok={(system.dlq_depth ?? 0) === 0}
        />
        <Row
          label="Pilot branches (Lambda)"
          value={(system.pilot_branch_ids || []).join(", ") || "—"}
          ok
        />
      </CardContent>
    </Card>
  );
}

function DeliveryReadinessCard({ system }: { system: SystemStatus }) {
  const secrets = Object.entries(system.secrets_ready || {});
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="size-4 text-primary" />
          Delivery readiness
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {secrets.length === 0 ? (
          <p className="text-muted-foreground">No secrets configured.</p>
        ) : (
          secrets.map(([name, ready]) => {
            const friendly = name.includes("telnyx")
              ? { label: "SMS · Telnyx API key", icon: <MessageSquare className="size-3.5" /> }
              : name.includes("brevo")
                ? { label: "Email · Brevo API key", icon: <Mail className="size-3.5" /> }
                : name.includes("openweather")
                  ? { label: "Weather · OpenWeatherMap", icon: <Activity className="size-3.5" /> }
                  : { label: name, icon: <Database className="size-3.5" /> };
            return (
              <Row
                key={name}
                label={
                  <span className="flex items-center gap-1.5">
                    {friendly.icon} {friendly.label}
                  </span>
                }
                value={ready ? "Loaded" : "Missing"}
                ok={ready}
              />
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function PilotDriftBanner({ drift }: { drift: AdminOverview["pilot_drift"] }) {
  return (
    <Card className="border-amber-500/40 bg-amber-500/5">
      <CardContent className="flex items-start gap-3 p-4 text-sm">
        <AlertTriangle className="mt-0.5 size-4 text-amber-600 dark:text-amber-400" />
        <div className="min-w-0">
          <p className="font-semibold text-amber-700 dark:text-amber-400">Pilot scope drift</p>
          <p className="text-muted-foreground">
            The admin API and the trigger-detector Lambda do not agree on the pilot
            branch list. Autonomous triggering uses the Lambda env var.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {drift.api_only.length > 0 && (
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Visible in admin only
                </p>
                <p className="font-mono text-xs">{drift.api_only.join(", ")}</p>
              </div>
            )}
            {drift.trigger_only.length > 0 && (
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Triggered in Lambda only
                </p>
                <p className="font-mono text-xs">{drift.trigger_only.join(", ")}</p>
              </div>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Run <span className="font-mono">terraform apply</span> in{" "}
            <span className="font-mono">infra/environments/dev</span> to bring the
            Lambda env var in line with the admin scope.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function PilotRestaurantsCard({ branches }: { branches: AdminOverview["branches"] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Building2 className="size-4 text-primary" />
          Pilot restaurants
        </CardTitle>
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/branches">
            Manage <ArrowRight className="ml-1 size-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {branches.length === 0 && (
          <p className="text-sm text-muted-foreground">No pilot restaurants enabled.</p>
        )}
        {branches.map((b) => (
          <Link
            key={b.branch_id}
            href={`/admin/branches/${b.branch_id}`}
            className="flex items-center justify-between rounded-md border border-border/60 p-3 transition hover:border-primary/40"
          >
            <div className="min-w-0">
              <p className="line-clamp-1 font-medium">{b.name}</p>
              <p className="text-xs text-muted-foreground">
                {b.timezone} · {formatNumber(b.customer_count)} customers ·{" "}
                {formatNumber(b.orders_7d)} orders 7d
              </p>
            </div>
            <Badge variant="outline" className="shrink-0 font-mono">
              #{b.branch_id}
            </Badge>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

function RecentDecisionsCard({
  decisions,
  branches,
}: {
  decisions: AdminOverview["recent_decisions"];
  branches: AdminOverview["branches"];
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4 text-primary" />
          Recent decisions
        </CardTitle>
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/decisions">
            See all <ArrowRight className="ml-1 size-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {decisions.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No decisions yet. Once the trigger detector runs, recent activity will appear here.
          </p>
        )}
        {decisions.slice(0, 6).map((d) => {
          const branch = branches.find((b) => b.branch_id === Number(d.branch_id));
          return (
            <Link
              key={d.decision_id}
              href={`/admin/decisions/${d.decision_id}`}
              className="flex items-center justify-between rounded-md border border-border/60 p-3 transition hover:border-primary/40"
            >
              <div className="min-w-0">
                <p className="line-clamp-1 font-medium">
                  {d.offer?.description || friendlyTrigger(d.trigger_type)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {branch?.name || `Branch #${d.branch_id}`} ·{" "}
                  {formatRestaurantDateTime(d.created_at, branch?.timezone)} ·{" "}
                  {formatNumber(d.customers_targeted)} guests
                </p>
              </div>
              <Badge variant="outline" className="shrink-0 capitalize">
                {d.status.toLowerCase()}
              </Badge>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}

function RecentExecutionsCard({ executions }: { executions: AdminOverview["recent_executions"] }) {
  if (executions.length === 0) return null;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Workflow className="size-4 text-primary" />
          Recent pipeline runs
        </CardTitle>
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/executions">
            See all <ArrowRight className="ml-1 size-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="px-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Stopped</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {executions.slice(0, 8).map((e) => {
                const status = e.status.toUpperCase();
                const tone =
                  status === "SUCCEEDED"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : status === "RUNNING"
                      ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400"
                      : status === "FAILED" || status === "ABORTED" || status === "TIMED_OUT"
                        ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                        : "";
                return (
                  <TableRow key={e.execution_id}>
                    <TableCell className="font-mono text-xs">{e.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`capitalize ${tone}`}>
                        {status.toLowerCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(e.start_time).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {e.stop_time ? new Date(e.stop_time).toLocaleString() : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function Row({
  label,
  value,
  ok,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  ok?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={`font-medium ${
          ok === undefined ? "" : ok ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function friendlyTrigger(t: string): string {
  if (!t) return "Decision";
  return t.replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());
}
