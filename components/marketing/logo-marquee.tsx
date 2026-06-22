"use client";

import { useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";

/**
 * Infinite, gradient-masked marquee of restaurant names. The track is
 * duplicated and translated -50% over the loop so it scrolls seamlessly.
 * Pauses on hover; static (wraps) under reduced-motion.
 */
export function LogoMarquee({ names }: { names: readonly string[] }) {
  const reduce = useReducedMotion();

  if (reduce) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 opacity-70">
        {names.map((name) => (
          <span
            key={name}
            className="text-sm font-semibold tracking-tight text-muted-foreground/80"
          >
            {name}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div
        className={cn(
          "flex w-max gap-12 pr-12",
          "animate-[marquee_38s_linear_infinite] group-hover:[animation-play-state:paused]",
        )}
      >
        {[...names, ...names].map((name, i) => (
          <span
            key={`${name}-${i}`}
            className="shrink-0 text-sm font-semibold tracking-tight text-muted-foreground/70 transition-colors hover:text-foreground"
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
