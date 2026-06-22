import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CountUp } from "@/components/ui/count-up";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listBranches } from "@/lib/api/branches";
import { listDecisions } from "@/lib/api/decisions";
import { safeFetch } from "@/lib/api/client";
import { formatNumber, formatRestaurantDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

// Shared status → tone map so the desktop table and the mobile card-list keep
// the exact same colour language as the admin dashboard execution badges.
function statusTone(status: string): string {
  const s = status.toUpperCase();
  if (s === "SUCCEEDED" || s === "APPROVED" || s === "SENT" || s === "COMPLETED")
    return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  if (s === "PENDING_APPROVAL" || s === "PENDING" || s === "AWAITING_APPROVAL" || s === "DRAFT")
    return "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400";
  if (s === "RUNNING" || s === "PROCESSING" || s === "QUEUED")
    return "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400";
  if (s === "BLOCKED" || s === "FAILED" || s === "ABORTED" || s === "NO_AUDIENCE" || s === "REJECTED")
    return "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400";
  return "";
}

export default async function AdminDecisionsPage() {
  const [decisions, branches] = await Promise.all([
    safeFetch(() => listDecisions(), []),
    safeFetch(() => listBranches(), []),
  ]);

  return (
    <>
      <PageHeader title="Decisions" description="All MIA decisions across pilot restaurants." />

      {decisions.length === 0 ? (
        <Reveal direction="up">
          <Card className="surface rounded-2xl border-dashed">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-primary/15 to-brand/10 text-primary ring-1 ring-primary/15">
                <Sparkles className="size-5" />
              </span>
              <p className="text-sm font-medium">No decisions yet.</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Once the trigger detector runs across your pilot restaurants, every MIA decision
                will appear here for review.
              </p>
            </CardContent>
          </Card>
        </Reveal>
      ) : (
        <Reveal direction="up">
          <Card className="surface card-lift overflow-hidden rounded-2xl">
            <CardContent className="px-0">
              {/* Desktop / tablet — full dense table (md+) */}
              <div className="hidden overflow-x-auto md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[260px]">Offer</TableHead>
                      <TableHead>Restaurant</TableHead>
                      <TableHead>Trigger</TableHead>
                      <TableHead className="text-right">Customers</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {decisions.map((d, i) => {
                      const branch = branches.find((b) => b.branch_id === Number(d.branch_id));
                      return (
                        <TableRow key={`${d.decision_id}-${i}`} className="group">
                          <TableCell>
                            <p className="line-clamp-1 font-medium">{d.offer?.description || d.trigger_type}</p>
                            <p className="line-clamp-1 text-xs font-mono text-muted-foreground">{d.decision_id}</p>
                          </TableCell>
                          <TableCell className="text-sm">{branch?.name || `#${d.branch_id}`}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{d.trigger_type}</TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            <CountUp value={d.customers_targeted} />
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`capitalize ${statusTone(d.status)}`}>
                              {d.status.toLowerCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {formatRestaurantDateTime(d.created_at, branch?.timezone)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button asChild size="sm" variant="ghost">
                              <Link href={`/admin/decisions/${d.decision_id}`}>
                                Open <ArrowRight className="ml-1 size-3.5 transition-transform group-hover:translate-x-0.5" />
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile — stacked card-list surfacing the key fields per row */}
              <Stagger className="space-y-3 p-4 md:hidden" gap={0.05}>
                {decisions.map((d, i) => {
                  const branch = branches.find((b) => b.branch_id === Number(d.branch_id));
                  return (
                    <StaggerItem key={`${d.decision_id}-${i}`}>
                      <Link
                        href={`/admin/decisions/${d.decision_id}`}
                        className="surface card-lift block rounded-2xl border p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="line-clamp-2 font-medium">{d.offer?.description || d.trigger_type}</p>
                            <p className="mt-0.5 line-clamp-1 font-mono text-[11px] text-muted-foreground">
                              {d.decision_id}
                            </p>
                          </div>
                          <Badge variant="outline" className={`shrink-0 capitalize ${statusTone(d.status)}`}>
                            {d.status.toLowerCase()}
                          </Badge>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/50 pt-3 text-xs">
                          <div className="min-w-0">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                              Restaurant
                            </p>
                            <p className="line-clamp-1 font-medium text-foreground">
                              {branch?.name || `#${d.branch_id}`}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                              Customers
                            </p>
                            <p className="font-medium tabular-nums text-foreground">
                              {formatNumber(d.customers_targeted)}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                              Trigger
                            </p>
                            <p className="line-clamp-1 text-muted-foreground">{d.trigger_type}</p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                              Created
                            </p>
                            <p className="line-clamp-1 text-muted-foreground">
                              {formatRestaurantDateTime(d.created_at, branch?.timezone)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-end text-xs font-medium text-primary">
                          Open <ArrowRight className="ml-1 size-3.5" />
                        </div>
                      </Link>
                    </StaggerItem>
                  );
                })}
              </Stagger>
            </CardContent>
          </Card>
        </Reveal>
      )}
    </>
  );
}
