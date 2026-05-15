"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

interface Props {
  /**
   * When true, the page is auto-refreshed every {@link intervalMs} until either
   * the prop becomes false on the next render or the component unmounts.
   */
  autoRefresh?: boolean;
  intervalMs?: number;
}

export function CampaignsRefreshButton({ autoRefresh = false, intervalMs = 8000 }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
      startTransition(() => router.refresh());
    }, Math.max(3000, intervalMs));
    return () => window.clearInterval(id);
  }, [autoRefresh, intervalMs, router]);

  // tick is referenced only to keep React aware of activity; not needed for UI.
  void tick;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => startTransition(() => router.refresh())}
      disabled={isPending}
      title={autoRefresh ? "Auto-refreshing while campaigns finish generating" : "Refresh campaigns"}
    >
      {isPending ? (
        <Loader2 className="mr-1.5 size-4 animate-spin" />
      ) : (
        <RefreshCw className="mr-1.5 size-4" />
      )}
      {autoRefresh ? "Auto-refreshing" : "Refresh"}
    </Button>
  );
}
