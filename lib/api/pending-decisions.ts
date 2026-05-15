import "server-only";

import { cache } from "react";
import { z } from "zod";

import { apiJson } from "./client";
import { DecisionSchema, type Decision } from "./schemas";

export const PendingDecisionsResponseSchema = z.object({
  branch_id: z.number().int(),
  lookback_days: z.number().int().nonnegative(),
  pending: z.array(DecisionSchema),
  total: z.number().int().nonnegative(),
});
export type PendingDecisionsResponse = z.infer<typeof PendingDecisionsResponseSchema>;

/**
 * Fetch the operator's pending-approval inbox.
 *
 * Same auth pattern as ``fetchTodayPlan``: when called from a Server
 * Component, ``apiJson`` reads the session cookie via ``next/headers``
 * and the backend pins to the operator's branch via JWT claim.
 */
export const fetchPendingDecisions = cache(async (
  branchId?: number | string | null,
): Promise<PendingDecisionsResponse> => {
  const data = await apiJson<unknown>("/api/studio/pending-decisions", {
    query: branchId != null && branchId !== "" ? { branch_id: branchId } : undefined,
  });
  return PendingDecisionsResponseSchema.parse(data);
});

export interface ApprovalResult {
  decision_id: string;
  approval_status: "approved" | "rejected";
  approval_reason?: string | null;
}

export const ApprovalResultSchema = z.object({
  decision_id: z.string(),
  approval_status: z.enum(["approved", "rejected"]),
  approval_reason: z.string().nullable().optional(),
});

/**
 * Approve a pending decision (server-side / Server Component path).
 * Client components should use the ``/api/proxy/decisions/[id]/approve``
 * route instead so the same-origin session cookie flows correctly.
 */
export async function approveDecision(decisionId: string): Promise<ApprovalResult> {
  const data = await apiJson<unknown>(
    `/api/decisions/${encodeURIComponent(decisionId)}/approve`,
    { method: "POST", json: {} },
  );
  return ApprovalResultSchema.parse(data);
}

export async function rejectDecision(
  decisionId: string,
  reason?: string,
): Promise<ApprovalResult> {
  const data = await apiJson<unknown>(
    `/api/decisions/${encodeURIComponent(decisionId)}/reject`,
    { method: "POST", json: reason ? { reason } : {} },
  );
  return ApprovalResultSchema.parse(data);
}

export type PendingDecision = Decision;
