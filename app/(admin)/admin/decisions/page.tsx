import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listBranches } from "@/lib/api/branches";
import { listDecisions } from "@/lib/api/decisions";
import { safeFetch } from "@/lib/api/client";
import { formatNumber, formatRestaurantDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function AdminDecisionsPage() {
  const [decisions, branches] = await Promise.all([
    safeFetch(() => listDecisions(), []),
    safeFetch(() => listBranches(), []),
  ]);

  return (
    <>
      <PageHeader title="Decisions" description="All MIA decisions across pilot restaurants." />
      <Card>
        <CardContent className="px-0">
          <div className="overflow-x-auto">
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
                    <TableRow key={`${d.decision_id}-${i}`}>
                      <TableCell>
                        <p className="line-clamp-1 font-medium">{d.offer?.description || d.trigger_type}</p>
                        <p className="line-clamp-1 text-xs font-mono text-muted-foreground">{d.decision_id}</p>
                      </TableCell>
                      <TableCell className="text-sm">{branch?.name || `#${d.branch_id}`}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{d.trigger_type}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(d.customers_targeted)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">{d.status.toLowerCase()}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatRestaurantDateTime(d.created_at, branch?.timezone)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="ghost">
                          <Link href={`/admin/decisions/${d.decision_id}`}>
                            Open <ArrowRight className="ml-1 size-3.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {decisions.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                      No decisions yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
