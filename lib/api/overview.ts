import { z } from "zod";

import { apiJson } from "./client";
import {
  BranchSummarySchema,
  DecisionSchema,
  PipelineExecutionSchema,
  type BranchSummary,
  type Decision,
  type PipelineExecution,
} from "./schemas";

const SystemStatusSchema = z
  .object({
    operating_mode: z.string().nullish(),
    pilot_mode_enabled: z.boolean().nullish(),
    pilot_branch_ids: z.array(z.number().int()).default([]),
    trigger_scan_state: z.string().nullish(),
    queue_depth: z.number().int().nonnegative().default(0),
    dlq_depth: z.number().int().nonnegative().default(0),
    secrets_ready: z.record(z.string(), z.boolean()).default({}),
    last_checked: z.string().nullish(),
    error: z.string().nullish(),
  })
  .partial()
  .passthrough();

export type SystemStatus = z.infer<typeof SystemStatusSchema>;

export const AdminOverviewSchema = z.object({
  generated_at: z.string(),
  system: SystemStatusSchema,
  kpis: z.object({
    pilot_restaurants: z.number().int().nonnegative(),
    total_customers: z.number().int().nonnegative(),
    orders_24h: z.number().int().nonnegative(),
    orders_7d: z.number().int().nonnegative(),
    decisions_24h: z.number().int().nonnegative(),
    customers_targeted_24h: z.number().int().nonnegative(),
  }),
  decision_outcomes_24h: z.object({
    succeeded: z.number().int().nonnegative(),
    blocked: z.number().int().nonnegative(),
    no_audience: z.number().int().nonnegative(),
    pending_approval: z.number().int().nonnegative(),
  }),
  branches: z.array(BranchSummarySchema),
  recent_decisions: z.array(DecisionSchema),
  recent_executions: z.array(PipelineExecutionSchema),
  pilot_drift: z.object({
    api_only: z.array(z.number().int()),
    trigger_only: z.array(z.number().int()),
    in_drift: z.boolean(),
  }),
});

export type AdminOverview = z.infer<typeof AdminOverviewSchema>;

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const data = await apiJson<unknown>("/api/admin/overview");
  return AdminOverviewSchema.parse(data);
}

export type { BranchSummary, Decision, PipelineExecution };
