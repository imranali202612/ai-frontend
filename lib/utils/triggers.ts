/**
 * Shared trigger-type labels, icons, and colors.
 *
 * Every Lambda that emits a `mia.trigger.detected` event sets one of the
 * canonical `trigger_type` strings below. The Studio surfaces them on:
 *   - Campaign Outcome card header
 *   - Pending Approvals inbox
 *   - Campaign History / Performance row cards
 *   - Excel export (label only)
 *
 * Adding a new trigger:
 *   1. Add a new entry to TRIGGER_META keyed by the exact `trigger_type` string
 *      the Lambda emits.
 *   2. Pick an existing tone or add a new one in TONE_CLS.
 */

import {
  AlertTriangle,
  Award,
  Cake,
  CloudRain,
  Flame,
  HandHeart,
  Hourglass,
  Snowflake,
  Sparkles,
  TestTube2,
  TrendingDown,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type TriggerTone = "amber" | "violet" | "blue" | "sky" | "rose" | "fuchsia" | "emerald" | "slate";

export interface TriggerMeta {
  label: string;
  short: string;
  description: string;
  icon: LucideIcon;
  tone: TriggerTone;
  audience: "branch" | "per_customer";
}

export const TRIGGER_META: Record<string, TriggerMeta> = {
  slow_period: {
    label: "Slow period detected",
    short: "Slow period",
    description: "Order rate has fallen significantly below the historical baseline for this branch / day / hour.",
    icon: TrendingDown,
    tone: "amber",
    audience: "branch",
  },
  weather_rain: {
    label: "Rainy weather opportunity",
    short: "Rain",
    description: "Rain or thunderstorm conditions plus a softer-than-normal order rate — push delivery + comfort food.",
    icon: CloudRain,
    tone: "sky",
    audience: "branch",
  },
  weather_hot: {
    label: "Hot weather opportunity",
    short: "Hot weather",
    description: "Temperature crossed the hot threshold. Push cold items: smoothies, salads, iced drinks.",
    icon: Flame,
    tone: "rose",
    audience: "branch",
  },
  weather_cold: {
    label: "Cold weather opportunity",
    short: "Cold weather",
    description: "Temperature dropped below the cold threshold. Push warm comfort items: soups, hot drinks, baked entrees.",
    icon: Snowflake,
    tone: "blue",
    audience: "branch",
  },
  birthday: {
    label: "Customer birthday today",
    short: "Birthday",
    description: "It's the customer's birthday window. Send a personal, warm offer that earns goodwill more than revenue.",
    icon: Cake,
    tone: "fuchsia",
    audience: "per_customer",
  },
  first_order_followup: {
    label: "First-order follow-up",
    short: "First-order",
    description: "Customer placed their first ever order a few days ago and hasn't returned yet — perfect moment for a thank-you + return coupon.",
    icon: HandHeart,
    tone: "emerald",
    audience: "per_customer",
  },
  vip_anniversary: {
    label: "VIP 1-year anniversary",
    short: "VIP anniversary",
    description: "It's been one year since this loyal customer's first ever order. Celebrate them.",
    icon: Award,
    tone: "violet",
    audience: "per_customer",
  },
  big_spender_plateau: {
    label: "Big-spender plateau",
    short: "Spender plateau",
    description: "30-day spend has dropped significantly versus the prior 30 days for a customer who used to spend well. Re-engage before they're lost.",
    icon: Hourglass,
    tone: "amber",
    audience: "per_customer",
  },
  ui_dry_run: {
    label: "Operator test",
    short: "Operator test",
    description: "Triggered manually from the Studio. Used to validate AI message generation against real data.",
    icon: TestTube2,
    tone: "slate",
    audience: "branch",
  },
  auto_trigger: {
    label: "Auto trigger",
    short: "Auto",
    description: "Scheduled automation trigger.",
    icon: Sparkles,
    tone: "violet",
    audience: "branch",
  },
};

/**
 * Per-tone Tailwind class bundles. Centralised so we change the palette in
 * one place and every trigger badge updates consistently.
 */
export const TRIGGER_TONE_CLS: Record<TriggerTone, { badge: string; iconBg: string; ring: string }> = {
  amber: {
    badge: "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300",
    iconBg: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    ring: "ring-amber-500/30",
  },
  violet: {
    badge: "bg-violet-500/15 text-violet-700 border-violet-500/30 dark:text-violet-300",
    iconBg: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
    ring: "ring-violet-500/30",
  },
  blue: {
    badge: "bg-blue-500/15 text-blue-700 border-blue-500/30 dark:text-blue-300",
    iconBg: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    ring: "ring-blue-500/30",
  },
  sky: {
    badge: "bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300",
    iconBg: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    ring: "ring-sky-500/30",
  },
  rose: {
    badge: "bg-rose-500/15 text-rose-700 border-rose-500/30 dark:text-rose-300",
    iconBg: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    ring: "ring-rose-500/30",
  },
  fuchsia: {
    badge: "bg-fuchsia-500/15 text-fuchsia-700 border-fuchsia-500/30 dark:text-fuchsia-300",
    iconBg: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400",
    ring: "ring-fuchsia-500/30",
  },
  emerald: {
    badge: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
    iconBg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    ring: "ring-emerald-500/30",
  },
  slate: {
    badge: "bg-slate-500/15 text-slate-700 border-slate-500/30 dark:text-slate-300",
    iconBg: "bg-slate-500/15 text-slate-600 dark:text-slate-400",
    ring: "ring-slate-500/30",
  },
};

const FALLBACK_TONE: TriggerTone = "slate";
const FALLBACK_ICON: LucideIcon = AlertTriangle;

/**
 * Resolve trigger meta, falling back to a slate "unknown" if the trigger
 * type isn't recognised yet (e.g., a new trigger we haven't taught the UI
 * about). UI keeps rendering instead of crashing.
 */
export function triggerMeta(triggerType: string | null | undefined): TriggerMeta {
  if (!triggerType) {
    return {
      label: "Unknown trigger",
      short: "Unknown",
      description: "No trigger type recorded.",
      icon: FALLBACK_ICON,
      tone: FALLBACK_TONE,
      audience: "branch",
    };
  }
  const key = String(triggerType).toLowerCase();
  if (TRIGGER_META[key]) return TRIGGER_META[key];
  // Best-effort prettification for any unknown trigger type.
  return {
    label: key.replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase()),
    short: key.replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase()),
    description: "Trigger details not yet documented in the Studio.",
    icon: FALLBACK_ICON,
    tone: FALLBACK_TONE,
    audience: "branch",
  };
}

/** Convenience: just the short label, for tables / chips. */
export function humanTrigger(triggerType: string | null | undefined): string {
  return triggerMeta(triggerType).short;
}
