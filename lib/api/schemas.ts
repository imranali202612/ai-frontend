import { z } from "zod";

export const WhoamiSchema = z.object({
  username: z.string(),
  role: z.enum(["admin", "business"]).default("admin"),
  branch_id: z.string().nullish(),
  users_configured: z.number().int().nonnegative().optional(),
  cognito_configured: z.boolean().optional(),
});
export type Whoami = z.infer<typeof WhoamiSchema>;

export const BranchSummarySchema = z.object({
  branch_id: z.number().int(),
  name: z.string(),
  timezone: z.string(),
  recent_orders_24h: z.number().int().nonnegative().default(0),
  orders_7d: z.number().int().nonnegative().default(0),
  customer_count: z.number().int().nonnegative().default(0),
  menu_item_count: z.number().int().nonnegative().default(0),
  baseline_status: z.string().default("pending"),
  rfm_status: z.string().default("pending"),
  cooccurrence_status: z.string().default("pending"),
  last_decision_id: z.string().nullish(),
  last_decision_time: z.string().nullish(),
});
export type BranchSummary = z.infer<typeof BranchSummarySchema>;

export const MessageSampleSchema = z.object({
  customer_id: z.string(),
  message: z.string().optional(),
  sms: z.string().optional(),
  email_subject: z.string().optional(),
  email_html: z.string().optional(),
  email_body: z.string().optional(),
  variant: z.string().optional(),
});
export type MessageSample = z.infer<typeof MessageSampleSchema>;

// Helpers to keep the schema robust to backend payload drift. Every
// "required with default" field here uses `.nullish().transform(... ?? d)`
// so that null on the wire (which `.default()` does NOT cover) can't
// blow up the parse and 404 the page. Cause of the 2026-05-14
// Boom Burgers incident.
const numberOrDefault = (d = 0) =>
  z
    .number()
    .nullish()
    .transform((v) => (typeof v === "number" ? v : d));
const stringOrDefault = (d = "") =>
  z
    .string()
    .nullish()
    .transform((v) => v ?? d);

export const DecisionSchema = z.object({
  decision_id: z.string(),
  branch_id: stringOrDefault(""),
  trigger_type: stringOrDefault("unknown"),
  created_at: stringOrDefault(""),
  status: stringOrDefault("UNKNOWN"),
  customers_targeted: numberOrDefault(0),
  customers_approved: numberOrDefault(0),
  customers_blocked: numberOrDefault(0),
  operating_mode: stringOrDefault("unknown"),
  trigger: z.object({
    type: stringOrDefault("unknown"),
    deficit_pct: z
      .number()
      .nullish()
      .transform((v) => v ?? 0),
    weather: z.record(z.string(), z.unknown()).nullish().transform((v) => v ?? {}),
  }),
  segment: z.object({
    strategy: stringOrDefault("unknown"),
    customer_count: numberOrDefault(0),
    segments: z.record(z.string(), z.number()).nullish().transform((v) => v ?? {}),
  }),
  offer: z.object({
    coupon_id: z.union([z.number(), z.string()]).nullable().optional(),
    deal_ids: z
      .array(z.union([z.number(), z.string()]))
      .nullish()
      .transform((v) => v ?? []),
    description: stringOrDefault(""),
    is_bundle: z
      .boolean()
      .nullish()
      .transform((v) => v ?? false),
    coupon_code: z.string().nullish(),
    order_link: z.string().nullish(),
    expires_at: z.string().nullish(),
    expires_in_hours: z.number().nullish(),
    timezone: z.string().nullish(),
    diagnostic: z.string().nullish(),
    diagnostic_code: z.string().nullish(),
  }),
  channel: z.object({
    sms_count: numberOrDefault(0),
    email_count: numberOrDefault(0),
  }),
  timing: z.object({
    send_at: z.string().nullish(),
    reason: z.string().nullish(),
  }),
  policy: z.object({
    approved: numberOrDefault(0),
    blocked: numberOrDefault(0),
    block_reasons: z
      .record(z.string(), z.number())
      .nullish()
      .transform((v) => v ?? {}),
  }),
  execution: z
    .record(z.string(), z.unknown())
    .nullish()
    .transform((v) => v ?? {}),
  reason_chain: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? []),
  content_meta: z
    .object({
      mode: z.string().optional(),
      approach: z.string().optional(),
      bedrock_generated: z.number().optional(),
      template_fallback: z.number().optional(),
      customer_count: z.number().optional(),
      vip_per_customer_count: z.number().optional(),
      variants_per_segment: z.number().optional(),
      sms_segments_with_variants: z.array(z.string()).optional(),
      email_segments_with_variants: z.array(z.string()).optional(),
      bedrock_calls: z.number().optional(),
    })
    .nullable()
    .default(null),
  messages_sample: z.array(MessageSampleSchema).default([]),
  // Each customer entry MUST be tolerant of null/missing on number and
  // boolean fields. `z.number().default(0)` only kicks in for `undefined`
  // — a null on the wire (e.g. when the segment_selector hasn't computed
  // an RFM score for a new branch yet) would blow up the parse, the
  // server page would catch the ZodError and render a generic 404, and
  // the operator would see "Page not found" for a perfectly valid
  // campaign. Using `.nullish()` + a transform here makes the schema
  // robust to backend payload drift across all 5+ pilot restaurants.
  customers_sample: z
    .array(
      z.object({
        customer_id: z.string(),
        first_name: z.string().nullish(),
        last_name: z.string().nullish(),
        phone: z
          .string()
          .nullish()
          .transform((v) => v ?? ""),
        email: z
          .string()
          .nullish()
          .transform((v) => v ?? ""),
        segment: z
          .string()
          .nullish()
          .transform((v) => v ?? ""),
        rfm_score: z
          .number()
          .nullish()
          .transform((v) => v ?? 0),
        recency_days: z
          .number()
          .nullish()
          .transform((v) => v ?? 0),
        frequency: z
          .number()
          .nullish()
          .transform((v) => v ?? 0),
        monetary: z
          .number()
          .nullish()
          .transform((v) => v ?? 0),
        sms_opt_in: z
          .boolean()
          .nullish()
          .transform((v) => v ?? false),
        email_opt_in: z
          .boolean()
          .nullish()
          .transform((v) => v ?? false),
        opted_out_at_counter: z
          .boolean()
          .nullish()
          .transform((v) => v ?? false),
        top_items: z
          .array(z.string())
          .nullish()
          .transform((v) => v ?? []),
      }),
    )
    .default([]),
});
export type Decision = z.infer<typeof DecisionSchema>;

export const PipelineExecutionSchema = z.object({
  execution_id: z.string(),
  name: z.string(),
  status: z.string(),
  start_time: z.string(),
  stop_time: z.string().nullish(),
});
export type PipelineExecution = z.infer<typeof PipelineExecutionSchema>;

export const OwnerConfigSchema = z.object({
  branch_id: z.number().int().nullish(),
  offer_type: z.string().default("percentage"),
  offer_value: z.number().default(15),
  offer_description: z.string().default(""),
  offer_items: z.string().default(""),
  offer_min_order: z.number().default(0),
  coupon_expiry_hours: z.number().default(4),
  coupon_code: z.string().default(""),
  order_link: z.string().default(""),
  custom_message_hint: z.string().default(""),
  max_customers_per_run: z.number().default(50),
  channels_enabled: z.array(z.string()).default(["sms", "email"]),
});
export type OwnerConfig = z.infer<typeof OwnerConfigSchema>;

export const DryRunResultSchema = z.object({
  execution_arn: z.string().optional(),
  name: z.string().optional(),
  started: z.string().optional(),
  branch_timezone: z.string().optional(),
  coupon_expires_at: z.string().optional(),
  owner_offer: z.record(z.string(), z.unknown()).optional(),
});
export type DryRunResult = z.infer<typeof DryRunResultSchema>;

/**
 * Per-trigger explainability for the Studio dashboard.
 * Mirrors what GET /api/branches/{id}/triggers-status returns.
 */
export const TriggerStatusItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  what_mia_checks: z.string(),
  business_outcome: z.string(),
  threshold: z.string(),
  current_context: z.string(),
  enabled: z.boolean(),
  category: z.string(),
});
export type TriggerStatusItem = z.infer<typeof TriggerStatusItemSchema>;

export const TriggersStatusSchema = z.object({
  branch_id: z.string(),
  branch_name: z.string(),
  branch_timezone: z.string(),
  branch_local_time: z.string(),
  branch_local_label: z.string(),
  scan: z.object({
    schedule: z.string(),
    last_run_at: z.string().nullish(),
    last_run_summary: z.string().nullish(),
    deficit_threshold_pct: z.number().int(),
    weather_deficit_threshold_pct: z.number().int(),
    hot_threshold_f: z.number().int(),
    cold_threshold_f: z.number().int(),
    current_baseline_orders_per_window: z.number().nullish(),
  }),
  weather: z.object({
    condition: z.string().nullish(),
    temperature_f: z.number().nullish(),
    as_of: z.string().nullish(),
  }),
  triggers_enabled_count: z.number().int(),
  triggers_total_count: z.number().int(),
  triggers: z.array(TriggerStatusItemSchema),
  generated_at: z.string(),
});
export type TriggersStatus = z.infer<typeof TriggersStatusSchema>;

export const AdminPilotBranchSchema = z.object({
  branch_id: z.number().int(),
  name: z.string(),
  source: z.enum(["baseline", "dynamic"]),
  added_by: z.string().nullish(),
  added_at: z.string().nullish(),
  send_enabled: z.boolean().default(false),
});
export type AdminPilotBranch = z.infer<typeof AdminPilotBranchSchema>;

export const AdminPilotBranchListSchema = z.object({
  branches: z.array(AdminPilotBranchSchema),
  baseline_ids: z.array(z.number().int()),
});
export type AdminPilotBranchList = z.infer<typeof AdminPilotBranchListSchema>;

/**
 * Campaign performance returned by GET /api/branches/{id}/campaign-performance.
 *
 * `attribution` is the precise but POS-dependent number (orders that
 * explicitly carried the campaign coupon code). It can be null if no code
 * was minted; zero if the POS hasn't yet been wired to honour MIA-minted
 * codes. `engagement` is the always-available signal from the MIA click
 * tracker — this is what the dashboard should lead with today.
 */
export const CampaignAttributionSchema = z
  .object({
    orders_count: z.number().int().nonnegative().default(0),
    gross_revenue: z.number().nonnegative().default(0),
    response_rate: z.number().nullish(),
    first_order_at: z.string().nullish(),
    last_order_at: z.string().nullish(),
    window_state: z.enum(["pending", "open", "closed", "unknown"]).optional(),
    mode: z.enum(["coupon_code", "no_pos_match"]).optional(),
    note: z.string().nullish(),
  })
  .nullish();

export const CampaignEngagementSchema = z.object({
  clicks_total: z.number().int().nonnegative().default(0),
  unique_clickers: z.number().int().nonnegative().default(0),
  delivered_count: z.number().int().nonnegative().default(0),
  click_through_rate: z.number().nullish(),
});

export const CampaignPerformanceRowSchema = z.object({
  decision_id: z.string(),
  logged_at: z.string(),
  trigger_type: z.string().nullish(),
  audience_size: z.number().int().nonnegative().default(0),
  channel_sms: z.number().int().nonnegative().default(0),
  channel_email: z.number().int().nonnegative().default(0),
  offer_description: z.string().nullish(),
  coupon_code: z.string().nullish(),
  send_at: z.string().nullish(),
  expires_at: z.string().nullish(),
  validity_hours: z.number().int().nonnegative().default(0),
  dispatch_mode: z.string().default("unknown"),
  messages_queued: z.number().int().nonnegative().default(0),
  live_dispatched_at: z.string().nullish(),
  live_dispatched_by: z.string().nullish(),
  live_reason: z.string().nullish(),
  attribution: CampaignAttributionSchema,
  engagement: CampaignEngagementSchema,
});
export type CampaignPerformanceRow = z.infer<typeof CampaignPerformanceRowSchema>;

export const CampaignPerformanceSummarySchema = z.object({
  total_campaigns: z.number().int().nonnegative().default(0),
  dispatched: z.number().int().nonnegative().default(0),
  simulated: z.number().int().nonnegative().default(0),
  attributed_orders: z.number().int().nonnegative().default(0),
  attributed_revenue: z.number().nonnegative().default(0),
  total_clicks: z.number().int().nonnegative().default(0),
  unique_clickers: z.number().int().nonnegative().default(0),
  total_delivered: z.number().int().nonnegative().default(0),
  overall_click_through_rate: z.number().nullish(),
  last_campaign_at: z.string().nullish(),
});
export type CampaignPerformanceSummary = z.infer<typeof CampaignPerformanceSummarySchema>;

export const BranchPerformanceSchema = z.object({
  branch_id: z.string(),
  lookback_days: z.number().int().positive(),
  summary: CampaignPerformanceSummarySchema,
  campaigns: z.array(CampaignPerformanceRowSchema),
  generated_at: z.string(),
});
export type BranchPerformance = z.infer<typeof BranchPerformanceSchema>;

export const BranchPreviewSchema = z.object({
  branch_id: z.number().int(),
  name: z.string(),
  timezone: z.string().nullish(),
  enabled: z.boolean().default(true),
  orders_24h: z.number().int().nonnegative().default(0),
  orders_7d: z.number().int().nonnegative().default(0),
  customer_count: z.number().int().nonnegative().default(0),
  menu_item_count: z.number().int().nonnegative().default(0),
  already_in_scope: z.boolean().default(false),
});
export type BranchPreview = z.infer<typeof BranchPreviewSchema>;

export const AdminUserSchema = z.object({
  username: z.string(),
  sub: z.string(),
  email: z.string(),
  name: z.string().nullish(),
  phone_number: z.string().nullish(),
  role: z.enum(["admin", "business"]),
  branch_id: z.string().nullish(),
  enabled: z.boolean(),
  status: z.string(),
  created_at: z.string().nullish(),
});
export type AdminUser = z.infer<typeof AdminUserSchema>;
