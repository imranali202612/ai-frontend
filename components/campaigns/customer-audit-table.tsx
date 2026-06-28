"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  CheckCircle2,
  Clock3,
  Mail,
  MessageSquare,
  MousePointerClick,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";

import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Decision } from "@/lib/api/schemas";
import {
  type AttributionEntry,
  fetchDecisionAttribution,
} from "@/lib/api/attribution";

type CustomerRow = Decision["customers_sample"][number];

type SortKey =
  | "first_name"
  | "segment"
  | "monetary"
  | "phone"
  | "email"
  | "clicked_at"
  | "ordered_at"
  | "last_contacted";
type SortDir = "asc" | "desc";

interface AttributionMap {
  [customerId: string]: AttributionEntry;
}

interface ContactHistoryEntry {
  decision_id: string;
  decision_timestamp: string;
  trigger_type: string;
  offer_description: string;
  days_ago: number | null;
}

interface ContactHistoryMap {
  [customerId: string]: ContactHistoryEntry;
}

const SEGMENT_TONE: Record<string, string> = {
  VIP: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
  LOYAL: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  REGULAR: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/30",
  NEW: "bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-500/30",
  OCCASIONAL: "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/30",
  AT_RISK: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/30",
  LOST: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30",
};

function formatTimestamp(s?: string | null): string {
  if (!s) return "—";
  try {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function formatMoney(n: number | string | null | undefined): string {
  if (n === null || n === undefined || n === "") return "—";
  const v = typeof n === "string" ? Number(n) : n;
  if (!Number.isFinite(v)) return "—";
  return v.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function preferredChannel(c: CustomerRow): "sms" | "email" | "none" {
  if (c.sms_opt_in && c.phone) return "sms";
  if (c.email_opt_in && c.email) return "email";
  return "none";
}

export function CustomerAuditTable({
  decision,
  branchTimezone,
}: {
  decision: Decision;
  branchTimezone?: string;
}) {
  const [attribution, setAttribution] = useState<AttributionMap>({});
  const [loadingAttribution, setLoadingAttribution] = useState(true);
  const [contactHistory, setContactHistory] = useState<ContactHistoryMap>({});
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("monetary");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [filter, setFilter] = useState<"all" | "sms_opt_in" | "email_opt_in" | "clicked" | "ordered" | "recently_contacted">("all");

  // Pull per-customer attribution (clicks + orders) once; the operator can
  // refresh by reloading the page. Best-effort — if the attribution
  // endpoint has nothing, the columns just show em-dashes.
  useEffect(() => {
    let cancelled = false;
    setLoadingAttribution(true);
    fetchDecisionAttribution(decision.decision_id)
      .then((data) => {
        if (!cancelled) setAttribution(data || {});
      })
      .catch(() => {
        if (!cancelled) setAttribution({});
      })
      .finally(() => {
        if (!cancelled) setLoadingAttribution(false);
      });
    return () => {
      cancelled = true;
    };
  }, [decision.decision_id]);

  // Per-customer "last contacted" lookup — surfaces customers MIA already
  // messaged in the last 30 days so the operator can decide whether to
  // exclude them or accept the duplicate-contact risk before flipping the
  // send toggle ON. Excludes the current decision so we only show prior
  // contacts.
  useEffect(() => {
    let cancelled = false;
    const branchId = decision.branch_id;
    if (!branchId) return;
    const qs = new URLSearchParams({
      lookback_days: "30",
      exclude_decision_id: decision.decision_id,
    });
    fetch(`/api/proxy/branches/${encodeURIComponent(branchId)}/contact-history?${qs.toString()}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j?.by_customer) return;
        setContactHistory(j.by_customer as ContactHistoryMap);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [decision.decision_id, decision.branch_id]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = decision.customers_sample.filter((c) => {
      if (filter === "sms_opt_in" && !c.sms_opt_in) return false;
      if (filter === "email_opt_in" && !c.email_opt_in) return false;
      const a = attribution[c.customer_id] || {};
      if (filter === "clicked" && !a.clicked_at) return false;
      if (filter === "ordered" && !a.ordered_at) return false;
      if (filter === "recently_contacted" && !contactHistory[c.customer_id]) return false;
      if (!q) return true;
      const haystack = [
        c.customer_id,
        c.first_name,
        c.last_name,
        c.phone,
        c.email,
        c.segment,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    list = [...list].sort((a, b) => {
      const av = pickSortValue(a, attribution, contactHistory, sortKey);
      const bv = pickSortValue(b, attribution, contactHistory, sortKey);
      const direction = sortDir === "asc" ? 1 : -1;
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      return av < bv ? -1 * direction : 1 * direction;
    });

    return list;
  }, [decision.customers_sample, attribution, contactHistory, query, sortKey, sortDir, filter]);

  // Headline counters for the strip above the table.
  const totals = useMemo(() => {
    const total = decision.customers_sample.length;
    let smsIn = 0;
    let emailIn = 0;
    let clicked = 0;
    let ordered = 0;
    let revenue = 0;
    let recentlyContacted = 0;
    let withPhone = 0;
    let withEmail = 0;
    let unreachable = 0;
    for (const c of decision.customers_sample) {
      if (c.sms_opt_in) smsIn += 1;
      if (c.email_opt_in) emailIn += 1;
      if (c.phone) withPhone += 1;
      if (c.email) withEmail += 1;
      // "Unreachable" = no phone AND no email in the customer record.
      // This is a POS data-quality signal: those customers ordered once
      // but the cashier never captured contact info, so MIA can't message
      // them no matter what we do on our side.
      if (!c.phone && !c.email) unreachable += 1;
      const a = attribution[c.customer_id];
      if (a?.clicked_at) clicked += 1;
      if (a?.ordered_at) ordered += 1;
      const sub = a?.order_subtotal;
      if (sub !== undefined && sub !== null && sub !== "") {
        const n = typeof sub === "string" ? Number(sub) : sub;
        if (Number.isFinite(n)) revenue += n;
      }
      if (contactHistory[c.customer_id]) recentlyContacted += 1;
    }
    return {
      total,
      smsIn,
      emailIn,
      clicked,
      ordered,
      revenue,
      recentlyContacted,
      withPhone,
      withEmail,
      unreachable,
    };
  }, [decision.customers_sample, attribution, contactHistory]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "monetary" ? "desc" : "asc");
    }
  }

  return (
    <Reveal direction="up">
    <Card className="surface overflow-hidden rounded-3xl">
      <CardHeader className="flex flex-col gap-3 border-b border-border/60 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <span className="grid size-8 place-items-center rounded-xl bg-primary/10 text-primary">
              <ShoppingBag className="size-4" />
            </span>
            <span>
              Audience &amp; attribution ·{" "}
              <span className="gradient-text-brand tabular-nums">{totals.total.toLocaleString()}</span>{" "}
              customers
            </span>
          </CardTitle>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Real customer phone &amp; email visible to you; never sent unless the send toggle is ON
            and you re-enter your password.
          </p>
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, email"
            className="rounded-xl pl-8"
          />
        </div>
      </CardHeader>

      {totals.unreachable > 0 && totals.total > 0 && (
        <div className="border-b border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 sm:px-6">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid size-7 place-items-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="size-3.5" />
            </span>
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-amber-700 dark:text-amber-400">
                {totals.unreachable.toLocaleString()} of {totals.total.toLocaleString()} customers (
                {pct(totals.unreachable, totals.total)}%) have no phone or email in your POS database
              </p>
              <p className="mt-1 text-xs text-amber-700/80 dark:text-amber-400/80">
                MIA can&apos;t message customers we don&apos;t have contact info for. To raise this number,
                ask your cashiers to capture phone or email at checkout — once it&apos;s in your POS,
                MIA will pick it up automatically on the next overnight refresh.
              </p>
              <p className="mt-1 text-xs text-amber-700/70 dark:text-amber-400/60">
                Reachable today:{" "}
                <strong>{totals.withPhone.toLocaleString()} by SMS</strong>,{" "}
                <strong>{totals.withEmail.toLocaleString()} by email</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      <Stagger
        className="grid gap-2.5 border-b border-border/60 px-4 py-4 sm:grid-cols-3 sm:px-6 lg:grid-cols-6"
        gap={0.06}
      >
        <StaggerItem className="h-full">
          <Stat
            icon={<MessageSquare className="size-3.5" />}
            label="SMS opt-in"
            value={totals.smsIn.toLocaleString()}
            sub={`${pct(totals.smsIn, totals.total)}%`}
            tone="emerald"
            active={filter === "sms_opt_in"}
            onClick={() =>
              setFilter((f) => (f === "sms_opt_in" ? "all" : "sms_opt_in"))
            }
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <Stat
            icon={<Mail className="size-3.5" />}
            label="Email opt-in"
            value={totals.emailIn.toLocaleString()}
            sub={`${pct(totals.emailIn, totals.total)}%`}
            tone="sky"
            active={filter === "email_opt_in"}
            onClick={() =>
              setFilter((f) => (f === "email_opt_in" ? "all" : "email_opt_in"))
            }
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <Stat
            icon={<MousePointerClick className="size-3.5" />}
            label="Clicked link"
            value={totals.clicked.toLocaleString()}
            sub={loadingAttribution ? "loading…" : `${pct(totals.clicked, totals.total)}%`}
            tone="violet"
            active={filter === "clicked"}
            onClick={() => setFilter((f) => (f === "clicked" ? "all" : "clicked"))}
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <Stat
            icon={<ShoppingBag className="size-3.5" />}
            label="Placed order"
            value={totals.ordered.toLocaleString()}
            sub={loadingAttribution ? "loading…" : `${pct(totals.ordered, totals.total)}%`}
            tone="amber"
            active={filter === "ordered"}
            onClick={() => setFilter((f) => (f === "ordered" ? "all" : "ordered"))}
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <Stat
            icon={<CheckCircle2 className="size-3.5" />}
            label="Revenue attributed"
            value={formatMoney(totals.revenue)}
            sub={loadingAttribution ? "loading…" : "from coupon redemptions"}
            tone="emerald"
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <Stat
            icon={<Clock3 className="size-3.5" />}
            label="Recently contacted"
            value={totals.recentlyContacted.toLocaleString()}
            sub={
              totals.recentlyContacted > 0
                ? "in the last 30 days · review carefully"
                : "no recent overlap — safe to send"
            }
            tone={totals.recentlyContacted > 0 ? "amber" : "emerald"}
            active={filter === "recently_contacted"}
            onClick={() =>
              setFilter((f) => (f === "recently_contacted" ? "all" : "recently_contacted"))
            }
          />
        </StaggerItem>
      </Stagger>

      <CardContent className="px-0">
        {/* Desktop: full 11-column audit table (md and up). */}
        <div className="hidden max-h-[640px] overflow-auto md:block">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/60">
                <TableHead className="w-[40px]">#</TableHead>
                <SortableHead label="Customer" k="first_name" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <SortableHead label="Phone" k="phone" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <SortableHead label="Email" k="email" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <SortableHead label="Segment" k="segment" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <TableHead>Channel</TableHead>
                <TableHead className="text-center">Consent</TableHead>
                <SortableHead label="LTV" k="monetary" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} className="text-right" />
                <SortableHead label="Last contacted" k="last_contacted" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <SortableHead label="Clicked" k="clicked_at" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <SortableHead label="Ordered" k="ordered_at" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="py-12 text-center text-sm text-muted-foreground">
                    {query
                      ? `No customers match "${query}".`
                      : filter !== "all"
                        ? "No customers match the selected filter."
                        : "No customers were targeted in this campaign."}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((c, i) => {
                  const a = attribution[c.customer_id] || {};
                  const h = contactHistory[c.customer_id];
                  const ch = preferredChannel(c);
                  const seg = (c.segment || "GENERAL").toUpperCase();
                  // Tint the row amber if MIA already messaged this
                  // customer recently — operator should think twice before
                  // sending again.
                  // Row tint priority (most-severe wins):
                  //   1. Unreachable (no phone AND no email) → strike-through gray
                  //   2. Recently contacted in last 30d → amber
                  //   3. Default → hover only
                  const isUnreachable = !c.phone && !c.email;
                  const rowClass = isUnreachable
                    ? "bg-muted/40 text-muted-foreground hover:bg-muted/60"
                    : h
                      ? "bg-amber-500/[0.04] hover:bg-amber-500/[0.08]"
                      : "hover:bg-accent/40";
                  return (
                    <TableRow key={c.customer_id} className={rowClass}>
                      <TableCell className="text-xs font-mono text-muted-foreground">{i + 1}</TableCell>
                      <TableCell>
                        <p className="font-medium leading-tight">
                          {[c.first_name, c.last_name].filter(Boolean).join(" ") || "Unknown"}
                        </p>
                        <p className="text-[11px] font-mono text-muted-foreground">#{c.customer_id}</p>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {c.phone || <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-xs">
                        {c.email || <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] ${SEGMENT_TONE[seg] || ""}`}>
                          {seg}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {ch === "sms" ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                            <MessageSquare className="size-3" /> SMS
                          </span>
                        ) : ch === "email" ? (
                          <span className="inline-flex items-center gap-1 text-xs text-sky-700 dark:text-sky-400">
                            <Mail className="size-3" /> Email
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">No consent</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <ConsentBadge label="SMS" granted={c.sms_opt_in} />
                        <ConsentBadge label="Email" granted={c.email_opt_in} />
                        {c.opted_out_at_counter && (
                          <Badge variant="destructive" className="ml-1 align-middle text-[10px]">
                            STOPPED
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoney(c.monetary)}</TableCell>
                      <TableCell className="text-xs">
                        {h ? (
                          <span
                            className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400"
                            title={`Last contacted ${h.days_ago ?? "?"} days ago in the "${humanTrigger(h.trigger_type)}" campaign${h.offer_description ? ` · "${h.offer_description}"` : ""}`}
                          >
                            <Clock3 className="size-3" />
                            {h.days_ago === 0
                              ? "today"
                              : h.days_ago === 1
                                ? "yesterday"
                                : h.days_ago != null
                                  ? `${h.days_ago}d ago`
                                  : "—"}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">never</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {a.clicked_at ? (
                          <span className="inline-flex items-center gap-1 text-violet-700 dark:text-violet-400">
                            <MousePointerClick className="size-3" /> {formatTimestamp(a.clicked_at)}
                          </span>
                        ) : loadingAttribution ? (
                          <Skeleton className="h-3 w-16 rounded-md" />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {a.ordered_at ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                            <ShoppingBag className="size-3" />
                            {formatTimestamp(a.ordered_at)}
                            {a.order_subtotal !== undefined && a.order_subtotal !== null && (
                              <span className="ml-1 font-mono">
                                {formatMoney(a.order_subtotal as number)}
                              </span>
                            )}
                          </span>
                        ) : loadingAttribution ? (
                          <Skeleton className="h-3 w-20 rounded-md" />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile: stacked card list (below md). Surfaces the key fields per
            recipient so phones stay usable without horizontal scrolling. */}
        <div className="max-h-[640px] space-y-2.5 overflow-auto px-4 py-3 md:hidden">
          {rows.length === 0 ? (
            <div className="grid place-items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-12 text-center">
              <span className="grid size-11 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <Search className="size-5" />
              </span>
              <p className="text-sm text-muted-foreground">
                {query
                  ? `No customers match "${query}".`
                  : filter !== "all"
                    ? "No customers match the selected filter."
                    : "No customers were targeted in this campaign."}
              </p>
            </div>
          ) : (
            rows.map((c, i) => {
              const a = attribution[c.customer_id] || {};
              const h = contactHistory[c.customer_id];
              const ch = preferredChannel(c);
              const seg = (c.segment || "GENERAL").toUpperCase();
              const isUnreachable = !c.phone && !c.email;
              const cardClass = isUnreachable
                ? "border-border/60 bg-muted/40 text-muted-foreground"
                : h
                  ? "border-amber-500/30 bg-amber-500/[0.05]"
                  : "border-border/60 bg-card";
              return (
                <div
                  key={c.customer_id}
                  className={`rounded-2xl border p-4 transition ${cardClass}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium leading-tight">
                        {[c.first_name, c.last_name].filter(Boolean).join(" ") || "Unknown"}
                      </p>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        #{i + 1} · {c.customer_id}
                      </p>
                    </div>
                    <Badge variant="outline" className={`shrink-0 text-[10px] ${SEGMENT_TONE[seg] || ""}`}>
                      {seg}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="text-muted-foreground">Channel</span>
                      {ch === "sms" ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <MessageSquare className="size-3" /> SMS
                        </span>
                      ) : ch === "email" ? (
                        <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400">
                          <Mail className="size-3" /> Email
                        </span>
                      ) : (
                        <span className="text-muted-foreground">No consent</span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="text-muted-foreground">Consent</span>
                      <ConsentBadge label="SMS" granted={c.sms_opt_in} />
                      <ConsentBadge label="Email" granted={c.email_opt_in} />
                      {c.opted_out_at_counter && (
                        <Badge variant="destructive" className="text-[10px]">
                          STOPPED
                        </Badge>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="text-muted-foreground">LTV</span>
                      <span className="font-medium tabular-nums">{formatMoney(c.monetary)}</span>
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/50 pt-3 text-xs">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        Clicked
                      </p>
                      {a.clicked_at ? (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-violet-700 dark:text-violet-400">
                          <MousePointerClick className="size-3" /> {formatTimestamp(a.clicked_at)}
                        </span>
                      ) : loadingAttribution ? (
                        <Skeleton className="mt-1 h-3 w-16 rounded-md" />
                      ) : (
                        <span className="mt-0.5 block text-muted-foreground">—</span>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        Ordered
                      </p>
                      {a.ordered_at ? (
                        <span className="mt-0.5 inline-flex flex-wrap items-center gap-1 text-amber-700 dark:text-amber-400">
                          <ShoppingBag className="size-3" />
                          {formatTimestamp(a.ordered_at)}
                          {a.order_subtotal !== undefined && a.order_subtotal !== null && (
                            <span className="font-mono">
                              {formatMoney(a.order_subtotal as number)}
                            </span>
                          )}
                        </span>
                      ) : loadingAttribution ? (
                        <Skeleton className="mt-1 h-3 w-20 rounded-md" />
                      ) : (
                        <span className="mt-0.5 block text-muted-foreground">—</span>
                      )}
                    </div>
                  </div>

                  {h && (
                    <p
                      className="mt-3 inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400"
                      title={`Last contacted ${h.days_ago ?? "?"} days ago in the "${humanTrigger(h.trigger_type)}" campaign${h.offer_description ? ` · "${h.offer_description}"` : ""}`}
                    >
                      <Clock3 className="size-3" />
                      {h.days_ago === 0
                        ? "Contacted today"
                        : h.days_ago === 1
                          ? "Contacted yesterday"
                          : h.days_ago != null
                            ? `Contacted ${h.days_ago}d ago`
                            : "Recently contacted"}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
    </Reveal>
  );
}

function pickSortValue(
  c: CustomerRow,
  attribution: AttributionMap,
  history: ContactHistoryMap,
  key: SortKey,
): string | number | null {
  switch (key) {
    case "first_name":
      return (c.first_name || "").toLowerCase();
    case "segment":
      return (c.segment || "").toLowerCase();
    case "monetary":
      return Number(c.monetary || 0);
    case "phone":
      return (c.phone || "").toLowerCase();
    case "email":
      return (c.email || "").toLowerCase();
    case "clicked_at":
      return attribution[c.customer_id]?.clicked_at || "";
    case "ordered_at":
      return attribution[c.customer_id]?.ordered_at || "";
    case "last_contacted":
      // Treat "never contacted" as the most-recent (sort to bottom in desc).
      return history[c.customer_id]?.days_ago ?? Number.MAX_SAFE_INTEGER;
  }
}

function humanTrigger(t: string): string {
  if (!t) return "campaign";
  return t.replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

function pct(n: number, d: number): string {
  if (!d) return "0";
  return ((n / d) * 100).toFixed(0);
}

function ConsentBadge({ label, granted }: { label: string; granted: boolean }) {
  return (
    <span
      title={`${label} ${granted ? "opt-in" : "no opt-in"}`}
      className={`mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full ${
        granted
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
      }`}
    >
      {granted ? <Check className="size-3" /> : <X className="size-3" />}
    </span>
  );
}

function SortableHead({
  label,
  k,
  sortKey,
  sortDir,
  onClick,
  className,
}: {
  label: string;
  k: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onClick: (k: SortKey) => void;
  className?: string;
}) {
  const active = sortKey === k;
  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onClick(k)}
        className={`inline-flex items-center gap-1 transition ${
          active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {label}
        <ArrowUpDown className={`size-3 transition ${active ? "opacity-100" : "opacity-30"}`} />
        {active && (
          <span className="text-[10px] uppercase tracking-wider">{sortDir}</span>
        )}
      </button>
    </TableHead>
  );
}

function Stat({
  icon,
  label,
  value,
  sub,
  tone = "slate",
  active = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  tone?: "emerald" | "sky" | "violet" | "amber" | "slate";
  active?: boolean;
  onClick?: () => void;
}) {
  const toneClass: Record<string, string> = {
    emerald: "border-emerald-500/30 hover:border-emerald-500/60",
    sky: "border-sky-500/30 hover:border-sky-500/60",
    violet: "border-violet-500/30 hover:border-violet-500/60",
    amber: "border-amber-500/30 hover:border-amber-500/60",
    slate: "border-border hover:border-foreground/30",
  };
  const iconTone: Record<string, string> = {
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    slate: "bg-muted text-muted-foreground",
  };
  const interactive = !!onClick;
  return (
    <button
      type={interactive ? "button" : "button"}
      onClick={onClick}
      disabled={!interactive}
      className={`surface flex h-full w-full items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition ${toneClass[tone]} ${
        active ? "ring-2 ring-primary/60" : ""
      } ${interactive ? "card-lift cursor-pointer" : "cursor-default"}`}
    >
      <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-xl ${iconTone[tone]}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className="block truncate text-base font-semibold tabular-nums">{value}</span>
        <span className="block text-[10px] text-muted-foreground">{sub}</span>
      </span>
    </button>
  );
}
