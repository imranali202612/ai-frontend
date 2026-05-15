"use client";

import { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/**
 * "HTML Report" download for a decision.
 *
 * Fetches a presigned S3 URL from /api/proxy/decisions/{id}/html-report and
 * opens the report in a new tab. The report contains the actual per-customer
 * rendered SMS bytes + the rendered HTML email (in a sandboxed iframe) for
 * every approved recipient. Useful for owner approval before live dispatch.
 *
 * Errors are surfaced as a toast (decision missing, report not yet
 * generated, S3 access failure).
 */
export function HtmlReportButton({ decisionId }: { decisionId: string }) {
  const [loading, setLoading] = useState(false);

  async function open() {
    setLoading(true);
    try {
      const res = await fetch(`/api/proxy/decisions/${encodeURIComponent(decisionId)}/html-report`);
      const body = await res.json();
      if (!res.ok) {
        toast.error("HTML report not available", { description: body?.detail || `HTTP ${res.status}` });
        return;
      }
      if (!body?.download_url) {
        toast.error("Empty response from server");
        return;
      }
      window.open(body.download_url, "_blank", "noopener");
    } catch (e) {
      toast.error("Could not load HTML report", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" onClick={open} disabled={loading}>
      {loading ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : <FileText className="mr-1.5 size-4" />}
      HTML Report
    </Button>
  );
}
