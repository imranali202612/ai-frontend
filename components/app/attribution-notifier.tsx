"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

/**
 * Headless watcher that tells the operator, in near-real-time, when MIA
 * attributes a new order to one of their campaigns:
 *
 *   "New order attributed to MIA — Sarah M. ordered $42.50 via MIABIG10
 *    · clicked → ordered"
 *
 * Mounted once in AppShell (business role only) so it stays alive on every
 * studio page. Follows the house patterns: 30s polling (see
 * pending-approval-badge.tsx for the rationale vs SSE), silent-catch on
 * transient errors, and poll → detect transition → toast (see
 * intelligence-banner.tsx). The server-side `read` flag is the watermark —
 * after showing toasts we POST mark-read, so a re-scan or another device
 * never re-notifies the same order. Renders nothing.
 */

interface AttributionNotification {
  sk: string;
  type: string;
  campaign_label: string;
  customer_name: string;
  amount: number;
  attribution_method: string;
  created_at: string;
  read: boolean;
}

const METHOD_LABELS: Record<string, string> = {
  coupon_id_join: "coupon redeemed",
  click_then_order: "clicked → ordered",
  referral_code_join: "referral link",
};

const POLL_MS = 30_000;
/** Cap individual toasts per poll; roll the rest into one summary toast. */
const MAX_TOASTS = 3;

export function AttributionNotifier({ branchId }: { branchId?: string | null }) {
  const router = useRouter();
  // Guard against overlapping polls (slow network + interval tick).
  const inFlight = useRef(false);

  useEffect(() => {
    if (!branchId) return;
    let cancelled = false;

    async function poll() {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const res = await fetch(
          `/api/proxy/branches/${encodeURIComponent(branchId!)}/notifications?limit=25`,
          { cache: "no-store" },
        );
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as { items?: AttributionNotification[] };
        const unread = (json.items ?? []).filter((n) => !n.read);
        if (cancelled || unread.length === 0) return;

        const view = {
          label: "View",
          onClick: () => router.push("/studio/performance"),
        };
        unread.slice(0, MAX_TOASTS).forEach((n) => {
          const amount = n.amount > 0 ? `$${n.amount.toFixed(2)}` : "an order";
          const via = n.campaign_label ? ` via ${n.campaign_label}` : "";
          const how = METHOD_LABELS[n.attribution_method] ?? n.attribution_method;
          toast.success("New order attributed to MIA", {
            description: `${n.customer_name} placed ${amount}${via} · ${how}`,
            action: view,
            duration: 10_000,
          });
        });
        if (unread.length > MAX_TOASTS) {
          toast.success(
            `+${unread.length - MAX_TOASTS} more attributed orders`,
            { description: "Open Performance to see the full impact.", action: view, duration: 10_000 },
          );
        }

        // Server-side watermark: never re-toast these (any tab / device).
        await fetch(
          `/api/proxy/branches/${encodeURIComponent(branchId!)}/notifications`,
          { method: "POST", cache: "no-store" },
        ).catch(() => undefined);
      } catch {
        // Silent — transient API hiccups must never break the shell.
      } finally {
        inFlight.current = false;
      }
    }

    void poll();
    const intervalId = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [branchId, router]);

  return null;
}
