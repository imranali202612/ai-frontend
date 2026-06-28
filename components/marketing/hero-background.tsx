"use client";

import { useEffect, useRef } from "react";

/**
 * Full-page premium "gradient world" background for the marketing site.
 * Mounted once at the page root so the brand mesh carries top-to-bottom.
 *
 *   - a vibrant, flowing brand colour mesh (teal + emerald + warm amber +
 *     coral + indigo) built from heavily-blurred drifting blobs
 *   - a cursor-reactive brand bloom
 *   - a fine grain overlay for a tactile, premium finish
 *
 * All animation is CSS (GPU-composited transforms) and disabled under
 * `prefers-reduced-motion`.
 */
export function HeroBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 100;
        const y = ((e.clientY - r.top) / r.height) * 100;
        el.style.setProperty("--hx", `${x}%`);
        el.style.setProperty("--hy", `${y}%`);
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="hero-bg" aria-hidden="true">
      <div className="hero-aurora hero-aurora-1" />
      <div className="hero-aurora hero-aurora-2" />
      <div className="hero-aurora hero-aurora-3" />
      <div className="hero-aurora hero-aurora-4" />
      <div className="hero-aurora hero-aurora-5" />
      <div className="hero-aurora hero-aurora-6" />
      <div className="hero-aurora hero-aurora-7" />
      <div className="hero-cursor-glow" />
      <div className="hero-grain" />
    </div>
  );
}
