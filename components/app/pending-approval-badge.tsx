"use client";

import { useEffect, useState } from "react";

/**
 * Small numeric badge that polls the pending-approvals proxy.
 *
 * Designed to live inline inside the SideNav "Campaigns" item. Renders
 * NOTHING when there are zero pending decisions or while the first poll
 * is still in flight — operators never see a confusing "0" badge that
 * draws their eye for no reason.
 *
 * Why client-side polling (vs SSE/WebSocket)?
 *   - The /studio/pending-decisions endpoint is cheap (single DDB scan,
 *     branch-scoped via JWT).
 *   - Operators historically miss notifications. A visible badge they
 *     glance at every few minutes is more reliable than a one-shot toast.
 *   - 30s interval keeps load trivial (~2 req/min per active operator)
 *     while feeling responsive after they approve/reject an item.
 *
 * The badge falls back silently on fetch errors (transient API hiccups
 * should never break the nav layout).
 */
export function PendingApprovalBadge({
  branchId,
  className,
}: {
  branchId?: string | null;
  className?: string;
}) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const url = branchId
          ? `/api/proxy/pending-decisions?branch_id=${encodeURIComponent(branchId)}`
          : "/api/proxy/pending-decisions";
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as { total?: number };
        if (cancelled) return;
        setCount(typeof json.total === "number" ? json.total : 0);
      } catch {
        // Silent — keep showing the last known count rather than flashing.
      }
    }

    void poll();
    const intervalId = setInterval(poll, 30_000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [branchId]);

  if (count == null || count <= 0) return null;

  return (
    <span
      className={
        className ||
        "ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300"
      }
      aria-label={`${count} campaign${count === 1 ? "" : "s"} pending approval`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
