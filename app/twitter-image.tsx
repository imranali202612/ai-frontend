import { renderOgCard } from "@/lib/og-card";

// X/Twitter uses the same card. Config is declared directly here — Next.js
// does NOT support re-exporting route-segment config (e.g. `runtime`).
export const runtime = "nodejs";
export const alt = "MIA — Autonomous restaurant intelligence by Innowi";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function TwitterImage() {
  return renderOgCard();
}
