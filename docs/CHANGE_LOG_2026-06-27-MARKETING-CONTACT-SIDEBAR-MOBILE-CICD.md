# Change Log — 2026-06-27 — Marketing completion, Contact flow, Sidebar, Mobile, CI/CD, Dev domains

- **Date:** 2026-06-23 → 2026-06-27
- **Scope:** Full marketing/UX reimagination, a Contact/Get-a-Demo flow, button + header + sidebar redesign, mobile polish, CI/CD fixes, and the dev custom-domain migration.
- **Status:** Complete — built + verified (tsc clean, prod build green, light/dark/mobile), deployed; dev live on HTTPS.

## Marketing site reimagination (2026-06-23)
- Landing page reimagined end-to-end with motion primitives (`Reveal`, `Stagger`/`StaggerItem`, `SpotlightCard`, `TiltCard`) and `globals.css` utilities (`surface`, `card-lift`, `spotlight`, `aurora-field`, `shine`, `gradient-text-animate`, `gradient-border`, `bg-grid`, `pulse-ring`).
- Fixed the "20 35%" stat → "up to 35%"; fixed "full team" contrast (`dark .gradient-text-brand`).
- Five-agents strip, comparison table, attribution funnel, logo marquee.

## Buttons — premium, consistent interaction (2026-06-27)
- Reworked the shared `Button` (`components/ui/button.tsx`): subtle lift on hover + crisp spring press; refined shadows. Propagates product-wide.
- Repurposed `.shine` from a cheap diagonal streak → a soft glassy top-sheen.
- **Removed the `Magnetic` cursor-pull** from all CTAs (hero, header, closing CTA, campaign builder).

## Header — scroll-reactive floating pill (2026-06-27)
- `components/marketing/site-header.tsx`: transparent full-width at top → condenses into a **centered rounded-full glass pill** on scroll (later enlarged to `h-[4.25rem]` + larger logo for presence). Brand reading-progress line.
- Removed the "Autonomous · 5 agents on watch" pill.
- Nav: How it works · The agents · Platform · Pricing · Attribution; "Book a demo" CTA + "Open Studio".

## New marketing sections (Innowi content)
- `innowi-platform.tsx` — "Part of the Innowi platform": MIA-brain card (now uses the MIA logo mark) + a 3×3 grid of data sources (POS, Online Ordering, Kiosk, KDS, Tabletop QR, **Restaurant Management App**, Loyalty & Rewards, OrderHub, InnowiDash).
- `testimonials.tsx` — real Innowi customer results (Omega Burgers +15%, Urban Punjab +10%, Queens Eggroll Express).
- `pricing-cta.tsx` — custom-quote model (mirrors innowi.com/pricing) → routes to `/contact`.
- `site-footer.tsx` — full footer: brand + tagline, **real Innowi product links** (each innowi.com product page), correct **social URLs** (Facebook/InnowInc, instagram/innowi.inc, linkedin/company/innowinc, the YouTube channel), a **Support** column (Terms/Privacy/Cookies → innowi.com), HQ address `3240 Scott Blvd, Santa Clara, CA 95054`, `(510) 588-7102`, `info@innowi.com`.

## Contact / Get-a-Demo / Pricing flow (2026-06-27)
- New `/contact` page (`app/contact/page.tsx`) — topic-aware (`?topic=demo|pricing|sales|contact`) with the Innowi contact details + form.
- `contact-form.tsx` — name/email/phone/restaurant/subject/message, honeypot, success state.
- **`app/api/contact/route.ts`** — Next route handler that reads the JSON body and forwards server-side to the backend (`/api/contact`). Needed because a Next middleware rewrite to the FastAPI loopback forwards GETs but **drops POST bodies**.
- `next.config.ts` rewrite excludes `contact` (`(?!proxy|admin|auth|contact)`); `middleware.ts` marks `/contact` + `/api/contact` public.
- CTAs added everywhere: header (Book a demo), hero, pricing card, closing CTA, footer (Book a demo / Contact us / Pricing), mobile menu.
- Added `components/ui/textarea.tsx`.

## Sidebar redesign (2026-06-27)
- `components/app/side-nav.tsx`: collapsed rail now shows the dedicated **MIA app-tile logo** (`public/brand/mia-logo-mark.png`); **floating circular edge toggle** for open/close; subtle top brand glow; active accent bar in both states; wider collapsed rail + larger tap targets.
- `sign-out-button.tsx` — icon-only collapsed variant.
- `top-nav.tsx` — mobile drawer restyled to match (sections, active highlight, gradient avatar card).

## Sign-in polish (2026-06-27)
- `login-form.tsx` — leading Mail/Lock icons + password show/hide toggle.
- `auth-shell.tsx` — mobile hero (the right panel is `lg`-only); Terms/Privacy now link to the real innowi.com legal pages (were `#`).

## Mobile pass
- Verified Studio dashboard, login, and the full marketing page on a 375px viewport (responsive, usable).

## CI/CD fixes (`bitbucket-pipelines.yml`)
- **OOM (exit 137) fix:** raised the Bitbucket `docker` service memory to `7128` MB (default 1 GB OOM-killed `pnpm install`/`next build` even on a 2x step) + `NODE_OPTIONS=--max_old_space_size=4096` before `next build` in the `Dockerfile`.
- **Deploy fix:** App Runner `start-deployment` collapsed to a single line (a folded `>` block with extra-indented continuations preserved newlines and broke `$( )`).
- Removed the invalid `eslint` key from `next.config.ts`; kept `typescript.ignoreBuildErrors`.

## Dev custom-domain migration (2026-06-27)
- Frontend now live at **https://dev-mia.innowi.com** (App Runner `mia-frontend-dev`, CI-deployed) on auto-managed HTTPS. Backend at **https://apidev-mia.innowi.com**.
- Flat hyphen names; innowi.com DNS at GoDaddy (validation records entered by Sajid). App Runner auto-manages the ACM cert (no ARN, not in Terraform).
- Pending polish: set Bitbucket dev vars `NEXT_PUBLIC_SITE_URL=https://dev-mia.innowi.com`, `NEXT_PUBLIC_BACKEND_URL=https://apidev-mia.innowi.com` + re-run the pipeline.

## Verification
- `tsc --noEmit` clean; `next build` green; zero console errors; light + dark + mobile checked via the preview harness.
- Live HTTPS verified: `dev-mia.innowi.com` (/, /login) 200, `apidev-mia.innowi.com/health` 200, frontend→backend wired (422 on bad contact payload).
