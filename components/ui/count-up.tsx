"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Lightweight animated counter — no dependency, respects reduced-motion.
 *
 * Designed for the dashboard KPI tiles + the marketing landing's value
 * strip. Tweens from 0 (or the previous value) to `value` using
 * requestAnimationFrame and a cubic ease-out. When the prop changes, it
 * smoothly retargets without flashing through 0 again.
 *
 * Usage:
 *   <CountUp value={172} />              // "172"
 *   <CountUp value={1247.5} prefix="$" decimals={2} />  // "$1,247.50"
 *   <CountUp value={35} suffix="%" />    // "35%"
 *   <CountUp value={0.97} format="percent" />  // "97%"
 */
export function CountUp({
  value,
  duration = 900,
  decimals = 0,
  prefix = "",
  suffix = "",
  format,
  className,
}: {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  format?: "percent" | "currency";
  className?: string;
}) {
  const [display, setDisplay] = useState<number>(value);
  const previousRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    // Respect reduced-motion users — skip the animation entirely.
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setDisplay(value);
      previousRef.current = value;
      return;
    }

    const start = performance.now();
    const from = previousRef.current;
    const to = value;
    if (Math.abs(to - from) < 0.0001) {
      setDisplay(to);
      return;
    }
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const eased = ease(t);
      const current = from + (to - from) * eased;
      setDisplay(current);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        previousRef.current = to;
      }
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  let formatted: string;
  if (format === "percent") {
    formatted = `${(display * 100).toLocaleString(undefined, {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    })}%`;
  } else if (format === "currency") {
    formatted = display.toLocaleString(undefined, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    });
  } else {
    formatted = display.toLocaleString(undefined, {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    });
  }

  return (
    <span className={className} aria-live="polite">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
