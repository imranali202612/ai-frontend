import { cache } from "react";
import { z } from "zod";
import { ApiError, UnauthorizedError, apiFetch, apiJson } from "./client";
import { DecisionSchema, type Decision } from "./schemas";

/**
 * Request-scoped memoization. The operator dashboard renders multiple
 * server components (PageHeader counts, performance hero, ready-for-review
 * card, all-campaigns table) that all want the same decisions list — with
 * `cache()` they share a single backend round-trip per render.
 */
export const listDecisions = cache(async (branchId?: number): Promise<Decision[]> => {
  const data = await apiJson<unknown>("/api/decisions", {
    query: branchId ? { branch_id: branchId } : undefined,
  });
  const parsed = z.array(DecisionSchema).parse(data);
  // Dedupe by decision_id; DynamoDB sometimes carries duplicates from earlier
  // test runs. Keep the newest record per id.
  const byId = new Map<string, Decision>();
  for (const decision of parsed) {
    const existing = byId.get(decision.decision_id);
    if (!existing) {
      byId.set(decision.decision_id, decision);
      continue;
    }
    const newer =
      new Date(decision.created_at).getTime() > new Date(existing.created_at).getTime();
    if (newer) byId.set(decision.decision_id, decision);
  }
  return Array.from(byId.values());
});

/**
 * Fetch a single decision by id.
 *
 * The backend currently implements `GET /api/decisions/{id}` with a DynamoDB
 * scan + filter capped at 100 items, which silently misses recent decisions
 * once the table grows past that page (the classic scan-with-filter pitfall).
 * To keep the operator UX reliable until the backend exposes a query-by-id
 * path, we try the direct lookup first and fall back to the per-branch list,
 * which uses an indexed `Query` on `branch_id` and always sees recent rows.
 *
 * Pass `branchId` whenever it's available (e.g. from the operator's session)
 * for a fast, deterministic fallback.
 */
export async function getDecision(decisionId: string, branchId?: number | string | null): Promise<Decision> {
  try {
    const data = await apiJson<unknown>(`/api/decisions/${encodeURIComponent(decisionId)}`);
    return DecisionSchema.parse(data);
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    const isMissing =
      err instanceof ApiError && (err.status === 404 || err.status === 500);
    if (!isMissing) throw err;

    const numericBranch = branchId != null && branchId !== "" ? Number(branchId) : undefined;
    if (Number.isFinite(numericBranch as number)) {
      const items = await listDecisions(numericBranch as number);
      const hit = items.find((d) => d.decision_id === decisionId);
      if (hit) return hit;
    }
    // Last resort: full list (no branch filter). Slower, but accurate.
    const items = await listDecisions();
    const hit = items.find((d) => d.decision_id === decisionId);
    if (hit) return hit;
    throw err;
  }
}

export async function exportDecisionExcel(decisionId: string): Promise<Blob> {
  const res = await apiFetch(`/api/decisions/${decisionId}/export.xlsx`);
  if (!res.ok) throw new Error(`Export failed: ${res.status}`);
  return res.blob();
}

/**
 * URL the operator UI uses for the "Download Excel" link.
 *
 * Routes through the Next.js auth proxy at `/api/proxy/decisions/[id]/export.xlsx`
 * so the request is same-origin (the `mia_session` cookie is read) and the
 * Cognito Bearer token is attached server-side. Hitting the FastAPI backend
 * directly from a cross-origin `<a href>` link returns 401, which the browser
 * silently saves to disk as a 0–30 byte "Excel" file — the symptom that
 * surfaced as "Download Excel button is not working".
 */
export function decisionExportUrl(decisionId: string): string {
  return `/api/proxy/decisions/${encodeURIComponent(decisionId)}/export.xlsx`;
}

export async function rerunDecision(decisionId: string): Promise<{ name?: string; execution_arn?: string }> {
  return apiJson("/api/rerun-decision", { json: { decision_id: decisionId } });
}
