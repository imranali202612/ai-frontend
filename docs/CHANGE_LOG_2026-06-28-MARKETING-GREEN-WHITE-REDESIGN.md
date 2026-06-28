# Change Log — 2026-06-28 — Marketing green/white redesign (landing + auth)

- **Date:** 2026-06-28
- **Scope:** Reworked the public marketing surfaces into one cohesive **green/white** system (MEDVi-inspired) — a brand-green hero, a green footer, and a green auth panel — with floating food/restaurant glyphs that signal the domain.
- **Status:** Complete — `tsc --noEmit` clean; verified live in the `/preview` dev harness.
- **Note:** Iterated through dark + light-green variants with the user; the **deep brand-green hero with white text** was the chosen direction.

## Landing hero (`app/page.tsx`)
- Replaced the old pale mesh hero with a **rich brand-green gradient** hero: white headline with **mint-green accent words**, white subtext, a white "Sign in to Studio" CTA + outline "Book a demo".
- **Floating food glyphs** — 13 line-icons (utensils, chef hat, coffee, croissant, pizza, wine, soup, cake, salad, beef, cookie, donut) gently bob across the hero (`.hero-food` / `@keyframes hero-bob`), with a faint **"MIA" watermark** behind.
- Smooth **green→white fade** (`h-56`) into the light body so the mix melts together instead of a hard edge.

## Page ambiance (`components/marketing/hero-background.tsx` — new)
- A page-root background mounted once: a soft **light green/teal mesh** (drifting aurora blobs) + cursor-reactive bloom + fine grain, carried behind the body sections so the white body still reads green-tinted, reduced-motion aware, SSR-stable.

## Header (`components/marketing/site-header.tsx`)
- Added an **`onDark`** prop. When floating over a dark/green hero (landing) the nav, logo (white wordmark) and CTAs render **white**; on light pages (e.g. `/contact`) they stay dark.
- **Fixes** a regression where the header was invisible (white-on-light) on the contact page.

## Footer (`components/marketing/site-footer.tsx`)
- Now a **deep brand-green** band with light text + white logo (wrapped in `dark` so tokens flip), bookending the green hero. Shared across landing + contact.

## Auth / login (`components/auth/auth-shell.tsx`)
- Right "investor" panel changed from near-black ink to the **landing brand-green** gradient (+ green glows, "MIA" watermark, 7 floating food glyphs).
- The product "Today's plan" card and the three feature cards are now **white / light-green** (emerald accents) instead of dark boxes, so they pop on the green panel — matching the landing's light-card-on-green treatment.
- Left sign-in panel given a **soft green-tinted** light wash (was flat gray-white) so the two halves read as one green/white system; the sign-in card stays crisp white.

## Global utilities (`app/globals.css`)
- `.hero-bg` page-ambient base wash (clean light green/white, no warm tones) + 5 drifting `.hero-aurora` blobs (teal/emerald/pine), `.hero-cursor-glow`, `.hero-grain`, `.hero-food` + `@keyframes hero-bob`, all `prefers-reduced-motion` aware.

## Verification
- `pnpm exec tsc --noEmit` clean (after clearing stale `.next` generated types).
- Rendered values verified in `/preview`: green hero gradient + white headline + 13 glyphs; green footer; green auth panel with white cards; contact header dark/legible.

## Post-merge polish (same day)
- **Header**: scroll transition sped up (500ms → 300ms) — snappier on laptop/Mac, still smooth; the brand logo no longer shrinks on scroll (stays `h-9`); the scrolled glass island is slightly taller/more solid (`h-[4.5rem]`, denser blur).
- **Hero**: the bottom green→white fade is routed through a light-green midtone (and made taller) so it no longer reads muddy/gray where the green hero meets the white body.

## Follow-ups
- Optional: per-restaurant brand colour/logo in the email + a richer body-section rhythm.
