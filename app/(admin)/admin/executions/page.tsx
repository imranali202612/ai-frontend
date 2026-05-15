import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { safeFetch } from "@/lib/api/client";
import { listExecutions } from "@/lib/api/executions";

export const dynamic = "force-dynamic";

export default async function AdminExecutionsPage() {
  const executions = await safeFetch(() => listExecutions(), []);

  return (
    <>
      <PageHeader title="Pipeline runs" description="Step Functions executions of the MIA decision pipeline." />
      <Card>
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
                {executions.map((e) => (
                  <TableRow key={e.execution_id}>
                    <TableCell className="font-mono text-xs">{e.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{e.status.toLowerCase()}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{new Date(e.start_time).toLocaleString()}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {e.stop_time ? new Date(e.stop_time).toLocaleString() : "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {executions.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                      No pipeline runs yet.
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
