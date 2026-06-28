"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  Check,
  Clock3,
  Mail,
  MessageSquare,
  Search,
  ShieldOff,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CountUp } from "@/components/ui/count-up";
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
import { fetchWithTimeout } from "@/lib/utils/fetch";

interface AudienceCustomer {
  customer_id: string;
  first_name?: string | null;
  last_name?: string | null;
  phone: string;
  email: string;
  segment?: string | null;
  rfm_score?: number | null;
  recency_days?: number | null;
  frequency?: number | null;
  monetary?: number | null;
  sms_opt_in?: boolean | null;
  email_opt_in?: boolean | null;
  opted_out_at_counter?: boolean | null;
  top_items?: string[];
  last_contacted_at?: string | null;
  last_contacted_decision_id?: string;
  last_trigger_type?: string;
  last_offer_description?: string;
  days_since_last_contact?: number | null;
  total_contacts_in_window?: number;
  do_not_contact?: boolean;
}

type Filter =
  | "all"
  | "never_contacted"
  | "contacted_30d"
  | "vip_loyal"
  | "lost"
  | "do_not_contact"
  | "no_consent";

const SEGMENT_TONE: Record<string, string> = {
  VIP: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
  LOYAL: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  REGULAR: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/30",
  NEW: "bg-pink-500/10 text-pink-700 dark:text-pink-400 border-pink-500/30",
  OCCASIONAL: "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/30",
  AT_RISK: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/30",
  LOST: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30",
};

function formatMoney(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function lastContactedLabel(days: number | null | undefined): string {
  if (days === null || days === undefined) return "never";
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  return `${days}d ago`;
}

function humanTrigger(t?: string): string {
  if (!t) return "—";
  return t.replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

export function AudiencePageClient({ branchId }: { branchId: string }) {
  const [data, setData] = useState<{ customers: AudienceCustomer[]; total_customers: number; do_not_contact_count: number; lookback_days: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sortKey, setSortKey] = useState<"recency" | "monetary" | "frequency" | "last_contact">("recency");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [pendingDnc, setPendingDnc] = useState<Set<string>>(new Set());

  // Fetch the audience once on mount + after every DNC mutation.
  function reload() {
    setLoading(true);
    setError(false);
    fetchWithTimeout(
      `/api/proxy/branches/${encodeURIComponent(branchId)}/audience?lookback_days=30`,
      { cache: "no-store" },
      12000,
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => {
        setData(j || null);
        setError(false);
      })
      .catch(() => {
        setData(null);
        setError(true);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  const totals = useMemo(() => {
    const all = data?.customers || [];
    let smsIn = 0;
    let emailIn = 0;
    let lostInWindow = 0;
    let neverContacted = 0;
    for (const c of all) {
      if (c.sms_opt_in) smsIn += 1;
      if (c.email_opt_in) emailIn += 1;
      if ((c.segment || "").toUpperCase() === "LOST") lostInWindow += 1;
      if (!c.last_contacted_at) neverContacted += 1;
    }
    return {
      total: all.length,
      smsIn,
      emailIn,
      lost: lostInWindow,
      never: neverContacted,
      dnc: data?.do_not_contact_count ?? 0,
    };
  }, [data]);

  const rows = useMemo(() => {
    const list = (data?.customers || []).filter((c) => {
      const seg = (c.segment || "").toUpperCase();
      if (filter === "never_contacted" && c.last_contacted_at) return false;
      if (filter === "contacted_30d" && !c.last_contacted_at) return false;
      if (filter === "vip_loyal" && !(seg === "VIP" || seg === "LOYAL")) return false;
      if (filter === "lost" && seg !== "LOST") return false;
      if (filter === "do_not_contact" && !c.do_not_contact) return false;
      if (filter === "no_consent" && (c.sms_opt_in || c.email_opt_in)) return false;
      const q = query.trim().toLowerCase();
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

    const sorted = [...list].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      function val(c: AudienceCustomer): number {
        switch (sortKey) {
          case "recency":
            return c.recency_days ?? Number.MAX_SAFE_INTEGER;
          case "monetary":
            return -(c.monetary ?? 0);
          case "frequency":
            return -(c.frequency ?? 0);
          case "last_contact":
            return c.days_since_last_contact ?? Number.MAX_SAFE_INTEGER;
        }
      }
      return (val(a) - val(b)) * dir;
    });
    return sorted;
  }, [data, query, filter, sortKey, sortDir]);

  async function toggleDnc(customerId: string, next: boolean) {
    setPendingDnc((s) => new Set(s).add(customerId));
    try {
      const res = await fetch(
        `/api/proxy/branches/${encodeURIComponent(branchId)}/do-not-contact`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customer_id: customerId, do_not_contact: next }),
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || `${res.status}`);
      }
      // Optimistic local update — avoid full reload + flicker.
      setData((prev) => {
        if (!prev) return prev;
        const customers = prev.customers.map((c) =>
          c.customer_id === customerId ? { ...c, do_not_contact: next } : c,
        );
        return {
          ...prev,
          customers,
          do_not_contact_count: customers.filter((c) => c.do_not_contact).length,
        };
      });
      toast.success(next ? "Added to do-not-contact list" : "Removed from do-not-contact list");
    } catch (err) {
      toast.error("Could not update", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setPendingDnc((s) => {
        const next = new Set(s);
        next.delete(customerId);
        return next;
      });
    }
  }

  return (
    <div className="space-y-6">
      {error && !loading && (
        <div className="surface anim-fade-up flex flex-col items-center gap-3 rounded-2xl border border-amber-500/30 p-8 text-center">
          <Users className="size-7 text-amber-500" />
          <div>
            <p className="font-semibold">Couldn&apos;t load your customers</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              The request timed out — the customer database didn&apos;t respond in time. Check your connection and try again.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={reload}>
            Retry
          </Button>
        </div>
      )}
      {/* KPI strip */}
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6" gap={0.07}>
        <KpiTile icon={<Users className="size-4" />} label="Customers" value={totals.total} accent="primary" />
        <KpiTile icon={<MessageSquare className="size-4" />} label="SMS opt-in" value={totals.smsIn} accent="good" />
        <KpiTile icon={<Mail className="size-4" />} label="Email opt-in" value={totals.emailIn} accent="info" />
        <KpiTile
          icon={<Sparkles className="size-4" />}
          label="Never contacted"
          value={totals.never}
          accent="warn"
          onClick={() => setFilter((f) => (f === "never_contacted" ? "all" : "never_contacted"))}
          active={filter === "never_contacted"}
        />
        <KpiTile
          icon={<ShoppingBag className="size-4" />}
          label="Lost"
          value={totals.lost}
          accent="warn"
          onClick={() => setFilter((f) => (f === "lost" ? "all" : "lost"))}
          active={filter === "lost"}
        />
        <KpiTile
          icon={<ShieldOff className="size-4" />}
          label="Do not contact"
          value={totals.dnc}
          accent="rose"
          onClick={() => setFilter((f) => (f === "do_not_contact" ? "all" : "do_not_contact"))}
          active={filter === "do_not_contact"}
        />
      </Stagger>

      <Reveal direction="up">
      <Card className="surface overflow-hidden rounded-2xl">
        <CardHeader className="flex flex-col gap-3 border-b border-border/50 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                <Users className="size-4" />
              </span>
              Your customers
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Built from your last {data?.lookback_days ?? 30} days of MIA decisions
              + your POS data. Click any row to mark a customer as &quot;do not contact&quot; —
              they&apos;ll be excluded from every future campaign for this restaurant.
            </p>
          </div>
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
              All
            </FilterChip>
            <FilterChip
              active={filter === "vip_loyal"}
              onClick={() => setFilter((f) => (f === "vip_loyal" ? "all" : "vip_loyal"))}
            >
              VIP / Loyal
            </FilterChip>
            <FilterChip
              active={filter === "no_consent"}
              onClick={() => setFilter((f) => (f === "no_consent" ? "all" : "no_consent"))}
            >
              No consent
            </FilterChip>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, phone, email"
                className="pl-8 sm:w-[260px]"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {loading && !data ? (
            <>
              {/* Mobile: stacked card skeletons mirroring the real cards */}
              <div className="space-y-3 p-4 md:hidden">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="surface rounded-2xl border border-border/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <Skeleton className="h-4 w-32 rounded-md" />
                        <Skeleton className="h-3 w-20 rounded-md" />
                      </div>
                      <Skeleton className="h-4 w-14 rounded-full" />
                    </div>
                    <div className="mt-3 space-y-1.5">
                      <Skeleton className="h-3 w-28 rounded-md" />
                      <Skeleton className="h-3 w-40 rounded-md" />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-border/50 bg-background/50 p-2.5">
                      {Array.from({ length: 3 }).map((_, j) => (
                        <div key={j} className="flex flex-col items-center gap-1.5">
                          <Skeleton className="h-2.5 w-10 rounded-md" />
                          <Skeleton className="h-4 w-8 rounded-md" />
                        </div>
                      ))}
                    </div>
                    <Skeleton className="mt-3 h-8 w-full rounded-md" />
                  </div>
                ))}
              </div>

              {/* Desktop: table-shaped skeleton mirroring the 11 columns */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border/60">
                      <TableHead className="w-[40px]">#</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Segment</TableHead>
                      <TableHead>Recency</TableHead>
                      <TableHead>Frequency</TableHead>
                      <TableHead className="text-right">LTV</TableHead>
                      <TableHead>Consent</TableHead>
                      <TableHead>Last contacted</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array.from({ length: 8 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-3 w-4 rounded-md" /></TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-28 rounded-md" />
                          <Skeleton className="mt-1 h-3 w-16 rounded-md" />
                        </TableCell>
                        <TableCell><Skeleton className="h-3 w-24 rounded-md" /></TableCell>
                        <TableCell><Skeleton className="h-3 w-32 rounded-md" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-16 rounded-full" /></TableCell>
                        <TableCell><Skeleton className="h-3 w-10 rounded-md" /></TableCell>
                        <TableCell><Skeleton className="h-3 w-8 rounded-md" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="ml-auto h-3 w-14 rounded-md" /></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Skeleton className="size-5 rounded-full" />
                            <Skeleton className="size-5 rounded-full" />
                          </div>
                        </TableCell>
                        <TableCell><Skeleton className="h-3 w-16 rounded-md" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="ml-auto h-8 w-28 rounded-md" /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          ) : rows.length === 0 ? (
            <div className="m-4 flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/70 bg-muted/20 py-16 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <Users className="size-5" />
              </span>
              <p className="text-sm font-medium">No customers match these filters</p>
              <p className="max-w-xs text-xs text-muted-foreground">
                Try clearing your search or switching back to “All” to see everyone MIA has touched.
              </p>
            </div>
          ) : (
            <>
            {/* Mobile: stacked card list */}
            <div className="space-y-3 p-4 md:hidden">
              {rows.map((c) => {
                const seg = (c.segment || "GENERAL").toUpperCase();
                const isDnc = !!c.do_not_contact;
                const isPending = pendingDnc.has(c.customer_id);
                return (
                  <div
                    key={c.customer_id}
                    className={`surface rounded-2xl border p-4 ${
                      isDnc
                        ? "border-rose-500/30 bg-rose-500/[0.05]"
                        : c.last_contacted_at
                          ? "border-amber-500/20 bg-amber-500/[0.04]"
                          : "border-border/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium leading-tight">
                          {[c.first_name, c.last_name].filter(Boolean).join(" ") || "Unknown"}
                        </p>
                        <p className="text-[11px] font-mono text-muted-foreground">#{c.customer_id}</p>
                      </div>
                      <Badge variant="outline" className={`shrink-0 text-[10px] ${SEGMENT_TONE[seg] || ""}`}>
                        {seg}
                      </Badge>
                    </div>

                    <div className="mt-3 space-y-1 text-xs">
                      <p className="flex items-center gap-1.5 font-mono text-muted-foreground">
                        <MessageSquare className="size-3 shrink-0" />
                        {c.phone || "—"}
                      </p>
                      <p className="flex items-center gap-1.5 truncate text-muted-foreground">
                        <Mail className="size-3 shrink-0" />
                        {c.email || "—"}
                      </p>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-border/50 bg-background/50 p-2.5 text-center">
                      <div>
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Recency</p>
                        <p className="mt-0.5 text-sm font-medium tabular-nums">
                          {c.recency_days != null ? `${c.recency_days}d` : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Visits</p>
                        <p className="mt-0.5 text-sm font-medium tabular-nums">
                          {c.frequency != null ? c.frequency : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">LTV</p>
                        <p className="mt-0.5 text-sm font-medium tabular-nums">{formatMoney(c.monetary ?? null)}</p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center">
                        <ConsentDot ok={!!c.sms_opt_in} label="SMS" />
                        <ConsentDot ok={!!c.email_opt_in} label="Email" />
                        {c.opted_out_at_counter && (
                          <Badge variant="destructive" className="ml-1 align-middle text-[10px]">STOPPED</Badge>
                        )}
                      </div>
                      <span className="text-xs">
                        {c.last_contacted_at ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                            <Clock3 className="size-3" />
                            {lastContactedLabel(c.days_since_last_contact ?? null)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">never contacted</span>
                        )}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      variant={isDnc ? "outline" : "ghost"}
                      disabled={isPending}
                      onClick={() => toggleDnc(c.customer_id, !isDnc)}
                      className={`mt-3 w-full ${isDnc ? "border-rose-500/40 text-rose-700 hover:bg-rose-500/5 dark:text-rose-400" : ""}`}
                    >
                      <ShieldOff className="mr-1 size-3.5" />
                      {isDnc ? "Reinstate" : "Do not contact"}
                    </Button>
                  </div>
                );
              })}
            </div>

            {/* Desktop: full data table */}
            <div className="hidden max-h-[680px] overflow-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/60">
                    <TableHead className="w-[40px]">#</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Segment</TableHead>
                    <SortableHead label="Recency" k="recency" sortKey={sortKey} sortDir={sortDir} setSortKey={setSortKey} setSortDir={setSortDir} />
                    <SortableHead label="Frequency" k="frequency" sortKey={sortKey} sortDir={sortDir} setSortKey={setSortKey} setSortDir={setSortDir} />
                    <SortableHead label="LTV" k="monetary" sortKey={sortKey} sortDir={sortDir} setSortKey={setSortKey} setSortDir={setSortDir} className="text-right" />
                    <TableHead>Consent</TableHead>
                    <SortableHead label="Last contacted" k="last_contact" sortKey={sortKey} sortDir={sortDir} setSortKey={setSortKey} setSortDir={setSortDir} />
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((c, i) => {
                      const seg = (c.segment || "GENERAL").toUpperCase();
                      const isDnc = !!c.do_not_contact;
                      const isPending = pendingDnc.has(c.customer_id);
                      const recentRow = c.last_contacted_at
                        ? "bg-amber-500/[0.04] hover:bg-amber-500/[0.08]"
                        : "hover:bg-accent/40";
                      return (
                        <TableRow
                          key={c.customer_id}
                          className={`${isDnc ? "bg-rose-500/[0.05] hover:bg-rose-500/10" : recentRow}`}
                        >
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
                          <TableCell className="text-xs tabular-nums">
                            {c.recency_days != null ? `${c.recency_days}d` : "—"}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {c.frequency != null ? c.frequency : "—"}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-sm">{formatMoney(c.monetary ?? null)}</TableCell>
                          <TableCell>
                            <ConsentDot ok={!!c.sms_opt_in} label="SMS" />
                            <ConsentDot ok={!!c.email_opt_in} label="Email" />
                            {c.opted_out_at_counter && (
                              <Badge variant="destructive" className="ml-1 align-middle text-[10px]">STOPPED</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {c.last_contacted_at ? (
                              <span
                                className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400"
                                title={`${humanTrigger(c.last_trigger_type)}${c.last_offer_description ? ` · "${c.last_offer_description}"` : ""}${c.total_contacts_in_window && c.total_contacts_in_window > 1 ? ` · ${c.total_contacts_in_window} contacts in window` : ""}`}
                              >
                                <Clock3 className="size-3" />
                                {lastContactedLabel(c.days_since_last_contact ?? null)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">never</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant={isDnc ? "outline" : "ghost"}
                              disabled={isPending}
                              onClick={() => toggleDnc(c.customer_id, !isDnc)}
                              className={isDnc ? "border-rose-500/40 text-rose-700 hover:bg-rose-500/5 dark:text-rose-400" : ""}
                            >
                              <ShieldOff className="mr-1 size-3.5" />
                              {isDnc ? "Reinstate" : "Do not contact"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>
            </>
          )}
        </CardContent>
      </Card>
      </Reveal>
    </div>
  );
}

function KpiTile({
  icon,
  label,
  value,
  accent,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent: "primary" | "good" | "info" | "warn" | "rose";
  active?: boolean;
  onClick?: () => void;
}) {
  const tone: Record<string, { card: string; icon: string; text: string }> = {
    primary: {
      card: "bg-gradient-to-br from-primary/[0.08] via-card to-card border-primary/20",
      icon: "bg-gradient-to-br from-primary to-brand text-primary-foreground",
      text: "bg-gradient-to-br from-primary to-brand bg-clip-text text-transparent",
    },
    good: {
      card: "bg-gradient-to-br from-emerald-500/[0.08] via-card to-card border-emerald-500/20",
      icon: "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white",
      text: "bg-gradient-to-br from-emerald-600 to-emerald-800 bg-clip-text text-transparent dark:from-emerald-300 dark:to-emerald-100",
    },
    info: {
      card: "bg-gradient-to-br from-sky-500/[0.08] via-card to-card border-sky-500/20",
      icon: "bg-gradient-to-br from-sky-500 to-sky-600 text-white",
      text: "bg-gradient-to-br from-sky-600 to-sky-800 bg-clip-text text-transparent dark:from-sky-300 dark:to-sky-100",
    },
    warn: {
      card: "bg-gradient-to-br from-amber-500/[0.08] via-card to-card border-amber-500/20",
      icon: "bg-gradient-to-br from-amber-500 to-orange-500 text-white",
      text: "bg-gradient-to-br from-amber-600 to-orange-700 bg-clip-text text-transparent dark:from-amber-300 dark:to-orange-200",
    },
    rose: {
      card: "bg-gradient-to-br from-rose-500/[0.08] via-card to-card border-rose-500/20",
      icon: "bg-gradient-to-br from-rose-500 to-rose-600 text-white",
      text: "bg-gradient-to-br from-rose-600 to-rose-800 bg-clip-text text-transparent dark:from-rose-300 dark:to-rose-100",
    },
  };
  const t = tone[accent];
  const interactive = !!onClick;
  return (
    <StaggerItem className="h-full">
      <button
        type="button"
        onClick={onClick}
        disabled={!interactive}
        className={`surface card-lift flex h-full w-full items-start justify-between gap-3 rounded-2xl border p-5 text-left transition ${t.card} ${active ? "ring-2 ring-primary/60" : ""} ${interactive ? "cursor-pointer" : "cursor-default"}`}
      >
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
          <p className={`mt-2 text-2xl font-bold tabular-nums tracking-tight ${t.text}`}>
            <CountUp value={value} />
          </p>
        </div>
        <div className={`grid size-10 shrink-0 place-items-center rounded-xl shadow-md shadow-black/5 ring-1 ring-black/5 ${t.icon}`}>
          {icon}
        </div>
      </button>
    </StaggerItem>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border bg-background text-muted-foreground hover:border-foreground/30"
      }`}
    >
      {children}
    </button>
  );
}

function ConsentDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      title={`${label} ${ok ? "opt-in" : "no opt-in"}`}
      className={`mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full ${
        ok
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
      }`}
    >
      {ok ? <Check className="size-3" /> : <X className="size-3" />}
    </span>
  );
}

function SortableHead({
  label,
  k,
  sortKey,
  sortDir,
  setSortKey,
  setSortDir,
  className,
}: {
  label: string;
  k: "recency" | "monetary" | "frequency" | "last_contact";
  sortKey: "recency" | "monetary" | "frequency" | "last_contact";
  sortDir: "asc" | "desc";
  setSortKey: (k: "recency" | "monetary" | "frequency" | "last_contact") => void;
  setSortDir: (d: "asc" | "desc") => void;
  className?: string;
}) {
  const active = sortKey === k;
  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => {
          if (active) setSortDir(sortDir === "asc" ? "desc" : "asc");
          else {
            setSortKey(k);
            setSortDir(k === "recency" || k === "last_contact" ? "asc" : "desc");
          }
        }}
        className={`inline-flex items-center gap-1 transition ${
          active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {label}
        <ArrowUpDown className={`size-3 transition ${active ? "opacity-100" : "opacity-30"}`} />
      </button>
    </TableHead>
  );
}
