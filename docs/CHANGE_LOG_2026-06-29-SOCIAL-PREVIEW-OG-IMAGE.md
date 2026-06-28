# Change Log — 2026-06-29 — Social preview (Open Graph / Twitter card)

- **Date:** 2026-06-29
- **Scope:** Added a branded social-share preview image so the site URL renders a rich card on LinkedIn, X, Slack, iMessage, WhatsApp, etc.
- **Status:** Complete — `tsc --noEmit` clean; `/opengraph-image` returns `200 image/png`; verified visually in the dev preview.

## What was added
- **`app/opengraph-image.tsx`** — a dynamic 1200×630 card (`next/og` `ImageResponse`, nodejs runtime):
  - Brand-green gradient background matching the site.
  - **White MIA wordmark** (`public/brand/mia-wordmark-dark.png`) top-left + "BY INNOWI" top-right.
  - Headline on two balanced lines — "Faster recovery." / "Smarter guests." — + the autonomous-intelligence tagline + a "SMS + email · one-tap approval · revenue attributed" accent line.
  - A faint "MIA" watermark + food glyphs (utensils, coffee) on the right to fill the space and signal the restaurant domain.
- **`app/twitter-image.tsx`** — re-exports the same card for the X/Twitter `summary_large_image`.
- Next auto-wires `og:image` + `twitter:image` from these file conventions (the existing `metadataBase` + OG/Twitter title/description in `app/layout.tsx` already provide the rest).

## Fix
- **`middleware.ts`** — whitelisted `/opengraph-image` + `/twitter-image` as public. They were being **redirected to `/login`**, so social crawlers (which carry no session) couldn't fetch the image.

## Design iteration (resolved)
- First pass used the dark app-tile logo on the green card — it blended/looked "boxed-in". Switched to the clean white wordmark, fixed an orphaned headline line break, loosened spacing, and filled the empty right side with a watermark + glyphs.

## Verification
- `pnpm exec tsc --noEmit` clean.
- `GET /opengraph-image` → `200 image/png`, 1200×630; rendered card reviewed.
