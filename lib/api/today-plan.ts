import "server-only";

import { cache } from "react";
import { z } from "zod";

import { apiJson } from "./client";

export const PulseSuggestionSchema = z.object({
  segment: z.string(),
  label: z.string(),
  archetype: z.string(),
  audience_filter: z.string(),
  urgency: z.enum(["high", "medium", "low"]),
  customer_count: z.number().int().nonnegative(),
  title: z.string(),
  body: z.string(),
  days_since_last_campaign: z.number().int().nullable().optional(),
  default_offer: z.object({
    type: z.string(),
    value: z.number(),
    description: z.string(),
  }),
  prefill_url: z.string(),
});
export type PulseSuggestion = z.infer<typeof PulseSuggestionSchema>;

export const PulseSkippedSchema = z.object({
  segment: z.string(),
  label: z.string(),
  customer_count: z.number().int().nonnegative(),
  reason: z.string(),
  days_since_last_campaign: z.number().int().nullable().optional(),
});
export type PulseSkipped = z.infer<typeof PulseSkippedSchema>;

export const TodayPlanSchema = z.object({
  branch_id: z.number().int(),
  branch_name: z.string(),
  branch_timezone: z.string(),
  generated_at: z.string(),
  summary: z.object({
    total_customers: z.number().int().nonnegative(),
    actionable_segments: z.number().int().nonnegative(),
    skipped_segments: z.number().int().nonnegative(),
  }),
  suggestions: z.array(PulseSuggestionSchema),
  skipped: z.array(PulseSkippedSchema),
  looked_at: z.object({
    rfm_summary_present: z.boolean(),
    rfm_total_customers: z.number().int().nonnegative(),
    rfm_segment_counts: z.record(z.string(), z.number().int().nonnegative()),
    rfm_computed_at: z.string().nullable().optional(),
    decisions_inspected: z.number().int().nonnegative(),
    cooldown_days: z.number().int().nonnegative(),
    notes: z.array(z.string()),
  }),
});
export type TodayPlan = z.infer<typeof TodayPlanSchema>;

/**
 * Fetch the operator's daily plan from the FastAPI backend.
 *
 * Designed to be called from a React Server Component (uses `apiJson`
 * which reads the session cookie via `next/headers`). For client-side
 * fetches use `/api/proxy/today-plan` directly.
 */
export const fetchTodayPlan = cache(async (branchId?: number | string | null): Promise<TodayPlan> => {
  const data = await apiJson<unknown>("/api/studio/today-plan", {
    query: branchId != null && branchId !== "" ? { branch_id: branchId } : undefined,
  });
  return TodayPlanSchema.parse(data);
});
