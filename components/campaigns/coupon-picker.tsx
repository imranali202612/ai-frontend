"use client";

import { BadgePercent, CalendarClock, CheckCircle2, Gift, Layers, Tag, Users } from "lucide-react";

import { cn } from "@/lib/utils";

/** One normalized coupon from `online_coupons.catalog` (branch-readiness). */
export interface CouponCatalogItem {
  coupon_id: number | null;
  code: string;
  name: string;
  description?: string;
  type?: string;
  rate?: number | null;
  min_order_limit?: number | null;
  effective_date_ms?: number | null;
  expiry_date_ms?: number | null;
  is_bogo?: boolean;
  max_uses_per_customer?: number | null;
  can_combine_with_other_offers?: boolean;
  auto_apply?: boolean;
  all_day_valid?: boolean;
}

function discountLabel(c: CouponCatalogItem): string {
  const type = (c.type || "").toUpperCase();
  const rate = c.rate ?? 0;
  if (c.is_bogo) return "Buy one get one";
  if (type === "PERCENTAGE" && rate) return `${Number.isInteger(rate) ? rate : rate.toFixed(0)}% off`;
  if (type === "AMOUNT" && rate) return `$${Number.isInteger(rate) ? rate : rate.toFixed(2)} off`;
  return c.name || "Discount";
}

function formatExpiry(ms?: number | null): string {
  if (!ms || ms <= 0) return "No expiry";
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "No expiry";
  }
}

export function CouponPicker({
  catalog,
  selectedCouponId,
  onSelect,
}: {
  catalog: CouponCatalogItem[];
  selectedCouponId: number | null;
  onSelect: (coupon: CouponCatalogItem) => void;
}) {
  if (catalog.length === 0) return null;

  return (
    <div className="space-y-2" role="radiogroup" aria-label="Select a POS coupon">
      {catalog.map((c) => {
        const active = c.coupon_id != null && c.coupon_id === selectedCouponId;
        return (
          <button
            key={c.coupon_id ?? c.code}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(c)}
            className={cn(
              "spotlight group relative w-full overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-300",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              active
                ? "border-primary/60 bg-primary/[0.06] shadow-md shadow-primary/10 ring-1 ring-primary/20"
                : "border-border/60 bg-background/60 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-muted/40 hover:shadow-md hover:shadow-primary/5",
            )}
          >
            {/* Selected accent rail */}
            <span
              className={cn(
                "pointer-events-none absolute inset-y-0 left-0 w-1 rounded-r-full bg-gradient-to-b from-primary to-brand transition-opacity duration-300",
                active ? "opacity-100" : "opacity-0",
              )}
              aria-hidden="true"
            />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-0.5 text-sm font-semibold text-primary">
                    {c.is_bogo ? <Gift className="size-3.5" /> : <BadgePercent className="size-3.5" />}
                    {discountLabel(c)}
                  </span>
                  <span className="truncate text-sm font-medium">{c.name}</span>
                </div>
                {c.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.description}</p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Tag className="size-3" />
                    <code className="font-mono text-[11px] text-foreground/80">{c.code}</code>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="size-3" />
                    Expires {formatExpiry(c.expiry_date_ms)}
                  </span>
                  {c.min_order_limit ? (
                    <span className="inline-flex items-center gap-1">
                      <Layers className="size-3" />${c.min_order_limit} min order
                    </span>
                  ) : null}
                  {c.max_uses_per_customer ? (
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3" />
                      {c.max_uses_per_customer} use{c.max_uses_per_customer === 1 ? "" : "s"}/guest
                    </span>
                  ) : null}
                  {c.can_combine_with_other_offers ? (
                    <span className="rounded bg-muted px-1.5 py-0.5">Combinable</span>
                  ) : null}
                </div>
              </div>
              <span
                className={cn(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-all duration-300",
                  active
                    ? "scale-100 border-primary bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-sm shadow-primary/25"
                    : "scale-90 border-border bg-background text-transparent group-hover:border-primary/40",
                )}
                aria-hidden
              >
                <CheckCircle2 className="size-3.5" />
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
