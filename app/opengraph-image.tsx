import { renderOgCard } from "@/lib/og-card";

// Social preview card shown when the site URL is shared (LinkedIn, X, Slack,
// iMessage, WhatsApp, etc.). Route-segment config is declared directly here
// (Next.js forbids re-exporting `runtime` from another route).
export const runtime = "nodejs";
export const alt = "MIA — Autonomous restaurant intelligence by Innowi";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgCard();
}
