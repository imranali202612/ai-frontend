import { Workflow } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Reveal } from "@/components/motion/primitives";
import { safeFetch } from "@/lib/api/client";
import { listExecutions } from "@/lib/api/executions";

export const dynamic = "force-dynamic";

function statusTone(status: string): string {
  const s = status.toUpperCase();
  if (s === "SUCCEEDED") {
    return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  }
  if (s === "RUNNING") {
    return "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400";
  }
  if (s === "FAILED" || s === "ABORTED" || s === "TIMED_OUT") {
    return "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400";
  }
  return "";
}

export default async function AdminExecutionsPage() {
  const executions = await safeFetch(() => listExecutions(), []);

  return (
    <>
      <PageHeader
        eyebrow="Pipeline"
        title="Pipeline runs"
        description="Step Functions executions of the MIA decision pipeline."
      />

      <Reveal direction="up">
        <Card className="surface overflow-hidden rounded-2xl">
          {executions.length === 0 ? (
            <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Workflow className="size-5" />
              </span>
              <p className="text-sm font-medium">No pipeline runs yet.</p>
              <p className="max-w-xs text-xs text-muted-foreground">
                Once the trigger detector fires, Step Functions executions will appear here.
              </p>
            </CardContent>
          ) : (
            <CardContent className="px-0">
              {/* Desktop table — full detail for md+ screens */}
              <div className="hidden overflow-x-auto md:block">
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
                    {executions.map((e) => (
                      <TableRow key={e.execution_id}>
                        <TableCell className="font-mono text-xs">{e.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`capitalize ${statusTone(e.status)}`}>
                            {e.status.toLowerCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(e.start_time).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {e.stop_time ? new Date(e.stop_time).toLocaleString() : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile card-list — key fields per run for small screens */}
              <ul className="stagger-children divide-y divide-border/50 md:hidden">
                {executions.map((e) => (
                  <li key={e.execution_id} className="anim-fade-up px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 break-all font-mono text-xs">{e.name}</p>
                      <Badge variant="outline" className={`shrink-0 capitalize ${statusTone(e.status)}`}>
                        {e.status.toLowerCase()}
                      </Badge>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <dt className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          Started
                        </dt>
                        <dd className="mt-0.5 text-muted-foreground">
                          {new Date(e.start_time).toLocaleString()}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          Stopped
                        </dt>
                        <dd className="mt-0.5 text-muted-foreground">
                          {e.stop_time ? new Date(e.stop_time).toLocaleString() : "—"}
                        </dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
      </Reveal>
    </>
  );
}
