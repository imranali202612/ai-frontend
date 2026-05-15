import { z } from "zod";

/**
 * Per-customer attribution signals (clicks + redemptions) for one decision.
 *
 * Fetched from the Next.js proxy `/api/proxy/decisions/{id}/attribution`,
 * which forwards to the FastAPI backend with the operator's session
 * cookie attached server-side. The proxy keeps the Cognito Bearer token
 * out of the browser bundle.
 *
 * NOTE: this module is browser-safe (no `server-only` import) because the
 * customer-audit-table renders client-side and calls this fetcher directly.
 */

const AttributionEntrySchema = z
  .object({
    clicked_at: z.string().nullish(),
    click_destination: z.string().nullish(),
    ordered_at: z.string().nullish(),
    order_id: z.union([z.string(), z.number()]).nullish(),
    order_subtotal: z.union([z.string(), z.number()]).nullish(),
    order_status: z.string().nullish(),
  })
  .partial();

export type AttributionEntry = z.infer<typeof AttributionEntrySchema>;

const AttributionResponseSchema = z.object({
  by_customer: z.record(z.string(), AttributionEntrySchema),
});

export async function fetchDecisionAttribution(
  decisionId: string,
): Promise<Record<string, AttributionEntry>> {
  const res = await fetch(
    `/api/proxy/decisions/${encodeURIComponent(decisionId)}/attribution`,
    { cache: "no-store" },
  );
  if (!res.ok) {
    throw new Error(`Attribution lookup failed (${res.status})`);
  }
  const json = await res.json().catch(() => ({}));
  const parsed = AttributionResponseSchema.safeParse(json);
  if (!parsed.success) {
    return {};
  }
  return parsed.data.by_customer;
}
