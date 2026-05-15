"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Top-of-page progress bar that fires on every client navigation.
 *
 * Next.js's App Router doesn't expose router events the way the old Pages
 * Router did, so we trigger on `usePathname`/`useSearchParams` change and
 * on link clicks. The bar finishes when the new route's server payload
 * arrives (we detect that via the pathname change firing a new effect).
 *
 * Subtle but important: closes the perceived gap between "I clicked a
 * link" and "the new page started rendering". For server-rendered pages
 * with several backend round-trips this is the difference between feeling
 * snappy and feeling broken.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  // Start animating whenever the user clicks a link to a different route.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const link = target.closest("a") as HTMLAnchorElement | null;
      if (!link) return;
      // Only same-origin internal navigations.
      if (link.target === "_blank" || link.hasAttribute("download")) return;
      const href = link.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      try {
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      } catch {
        return;
      }
      setVisible(true);
      setProgress(15);
      // Creep up while the browser is fetching.
      setTimeout(() => setProgress(45), 120);
      setTimeout(() => setProgress(70), 320);
      setTimeout(() => setProgress(85), 700);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // When the route actually changes (new pathname rendered), finish & hide.
  useEffect(() => {
    if (!visible) return;
    setProgress(100);
    const t = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 240);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, search?.toString()]);

  if (!visible) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 bg-transparent">
      <div
        className="h-full bg-gradient-to-r from-primary via-[oklch(0.55_0.1_205)] to-[oklch(0.74_0.1_200)] shadow-[0_0_8px_oklch(0.74_0.1_200/0.6)] transition-[width,opacity] duration-200 ease-out"
        style={{ width: `${progress}%`, opacity: progress >= 100 ? 0 : 1 }}
      />
    </div>
  );
}
