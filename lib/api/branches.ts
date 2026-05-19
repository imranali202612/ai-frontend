import { cache } from "react";
import { z } from "zod";
import { apiJson } from "./client";
import {
  AdminPilotBranchListSchema,
  BranchPerformanceSchema,
  BranchPreviewSchema,
  BranchSummarySchema,
  TriggersStatusSchema,
  type AdminPilotBranchList,
  type BranchPerformance,
  type BranchPreview,
  type BranchSummary,
  type TriggersStatus,
} from "./schemas";

/**
 * Branch list lookups are wrapped in React's request-scoped `cache()` so
 * a single page render that calls `listBranches()` from multiple server
 * components (operator dashboard does this from PageHeader, MetricCard,
 * BranchStatusCard, and the campaigns table at minimum) issues exactly
 * ONE backend round-trip instead of 4.  Branch metadata changes hourly
 * at most, so per-render dedup is the right granularity.
 */
export const listBranches = cache(async (): Promise<BranchSummary[]> => {
  const data = await apiJson<unknown>("/api/branches");
  return z.array(BranchSummarySchema).parse(data);
});

export const getBranch = cache(async (branchId: number): Promise<BranchSummary> => {
  const data = await apiJson<unknown>(`/api/branches/${branchId}`);
  return BranchSummarySchema.parse(data);
});

export async function listAdminPilotBranches(): Promise<AdminPilotBranchList> {
  const data = await apiJson<unknown>("/api/admin/branches");
  return AdminPilotBranchListSchema.parse(data);
}

export async function previewBranch(branchId: number): Promise<BranchPreview> {
  const data = await apiJson<unknown>(`/api/admin/branches/preview/${branchId}`);
  return BranchPreviewSchema.parse(data);
}

export async function addPilotBranch(payload: { branch_id: number; display_name?: string }) {
  return apiJson<{ branch_id: number; added: boolean; warning?: string; reason?: string }>(
    "/api/admin/branches",
    { json: payload },
  );
}

export async function removePilotBranch(branchId: number) {
  return apiJson<{ branch_id: number; removed: boolean }>(
    `/api/admin/branches/${branchId}`,
    { method: "DELETE" },
  );
}

/**
 * Real campaign performance (clicks from `mia-clicks-{env}` + best-effort
 * coupon attribution from POS). Authoritative source for the operator's
 * Performance page — replaces the seeded `buildPreviewAttribution` we used
 * during early development.
 */
export async function getBranchPerformance(
  branchId: number,
  lookbackDays = 30,
): Promise<BranchPerformance> {
  const data = await apiJson<unknown>(
    `/api/branches/${branchId}/campaign-performance?days=${lookbackDays}`,
  );
  return BranchPerformanceSchema.parse(data);
}

/**
 * Per-branch, per-trigger explainability. Powers the "What MIA is
 * watching for you" panel on the operator dashboard.
 */
export async function getTriggersStatus(branchId: number): Promise<TriggersStatus> {
  const data = await apiJson<unknown>(
    `/api/branches/${branchId}/triggers-status`,
  );
  return TriggersStatusSchema.parse(data);
}
