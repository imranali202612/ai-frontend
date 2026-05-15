"use client";

import { cn } from "@/lib/utils";
import { TRIGGER_TONE_CLS, triggerMeta } from "@/lib/utils/triggers";

interface TriggerBadgeProps {
  triggerType: string | null | undefined;
  /** "chip" = small inline pill. "card" = full-width tile with icon + description. */
  variant?: "chip" | "card";
  className?: string;
}

/**
 * Surfaces what kind of moment MIA spotted (slow period, birthday, rain,
 * VIP anniversary, etc.) in a consistent way across:
 *   - Campaign Outcome card header
 *   - Pending Approvals inbox rows
 *   - Campaign History tables
 *   - Performance row cards
 *
 * Uses centralised TRIGGER_META so labels, icons, and colors stay in sync.
 * Unknown trigger types degrade to a slate "Unknown" badge instead of
 * crashing.
 */
export function TriggerBadge({ triggerType, variant = "chip", className }: TriggerBadgeProps) {
  const meta = triggerMeta(triggerType);
  const cls = TRIGGER_TONE_CLS[meta.tone];
  const Icon = meta.icon;

  if (variant === "card") {
    return (
      <div className={cn("flex items-start gap-3 rounded-md border p-3", cls.badge, className)}>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-md", cls.iconBg)}>
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold">{meta.label}</p>
            <span className="rounded-full bg-background/60 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider opacity-80">
              {meta.audience === "per_customer" ? "1 customer" : "Branch"}
            </span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{meta.description}</p>
        </div>
      </div>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        cls.badge,
        className,
      )}
      title={meta.description}
    >
      <Icon className="size-3" />
      {meta.short}
    </span>
  );
}
