"use client";

import { cn } from "@/lib/utils";
import { formatNumber, formatPercent } from "@/lib/utils/format";

export function ChartDonut({
  entries,
  total,
  centerLabel = "customers",
  size = 156,
  stroke = 24,
}: {
  entries: [string, number][];
  total: number;
  centerLabel?: string;
  size?: number;
  stroke?: number;
}) {
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;

  const segments = entries.map(([seg, count]) => {
    const fraction = total === 0 ? 0 : count / total;
    return { seg, count, fraction };
  });

  let offsetAcc = 0;
  const arcs = segments.map(({ seg, fraction }) => {
    const length = circ * fraction;
    const offset = circ * offsetAcc;
    offsetAcc += fraction;
    return { seg, length, offset };
  });

  return (
    <div className="relative">
      <div
        className="absolute inset-0 m-auto size-[70%] rounded-full bg-primary/5 blur-xl"
        aria-hidden
      />
      <svg width={size} height={size} className="relative -rotate-90 drop-shadow-sm">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted/30"
        />
        {arcs.map(({ seg, length, offset }) => (
          <circle
            key={seg}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeDasharray={`${length} ${circ - length}`}
            strokeDashoffset={-offset}
            strokeLinecap="round"
            className={segmentStrokeClass(seg)}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-2xl font-bold tabular-nums tracking-tight">{formatNumber(total)}</p>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {centerLabel}
        </p>
      </div>
    </div>
  );
}

export function segmentStrokeClass(seg: string): string {
  switch (seg) {
    case "VIP":
      return "text-amber-500";
    case "LOYAL":
      return "text-emerald-500";
    case "REGULAR":
      return "text-sky-500";
    case "NEW":
      return "text-pink-500";
    case "OCCASIONAL":
      return "text-violet-500";
    case "AT_RISK":
      return "text-orange-500";
    case "LOST":
      return "text-rose-500";
    default:
      return "text-primary";
  }
}

export function segmentDotClass(seg: string): string {
  switch (seg) {
    case "VIP":
      return "bg-amber-500";
    case "LOYAL":
      return "bg-emerald-500";
    case "REGULAR":
      return "bg-sky-500";
    case "NEW":
      return "bg-pink-500";
    case "OCCASIONAL":
      return "bg-violet-500";
    case "AT_RISK":
      return "bg-orange-500";
    case "LOST":
      return "bg-rose-500";
    default:
      return "bg-primary";
  }
}

export function SegmentLegendRow({
  seg,
  count,
  total,
  label,
  colorClass,
}: {
  seg: string;
  count: number;
  total: number;
  label: string;
  colorClass: string;
}) {
  const pct = total === 0 ? 0 : count / total;
  return (
    <li className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition hover:bg-muted/40">
      <div className="flex items-center gap-2.5">
        <span className={cn("inline-block size-2.5 rounded-full", segmentDotClass(seg))} aria-hidden />
        <span className={cn("text-sm font-medium", colorClass)}>{label}</span>
      </div>
      <span className="tabular-nums text-sm text-muted-foreground">
        {formatNumber(count)}{" "}
        <span className="text-[11px]">({formatPercent(pct)})</span>
      </span>
    </li>
  );
}
