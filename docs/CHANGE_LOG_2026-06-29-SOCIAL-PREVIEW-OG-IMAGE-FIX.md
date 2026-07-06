# Change Log — 2026-06-29 — Social preview (OG image) not showing in WhatsApp

- **Date:** 2026-06-29
- **Symptom:** Sharing `dev-mia.innowi.com` on WhatsApp showed the title + description + domain but **no image thumbnail**.
- **Status:** Code fixes complete + verified via `pnpm build`. Two out-of-repo follow-ups required (Bitbucket var + cache refresh — see below).

## Root causes (three, compounding)

1. **Stale duplicate image.** Old *static* files `app/opengraph-image.png` and `app/twitter-image.png` (the June‑12 "white lockup on deep pine") were still committed **next to** the new dynamic `app/opengraph-image.tsx` / `app/twitter-image.tsx` green cards. Next.js emits an `og:image`/`twitter:image` tag for **each**, and crawlers (incl. WhatsApp/Facebook) use the **first** — the stale static PNG. So even a working preview would have shown the old card.

2. **Wrong image domain.** `metadataBase` ([app/layout.tsx](../app/layout.tsx)) is built from `NEXT_PUBLIC_SITE_URL`, which at deploy time was the raw App Runner host (`83iyij3why…awsapprunner.com`) rather than `dev-mia.innowi.com`. The og:image URL therefore pointed at an unrelated-looking domain. The Dockerfile fallback was also stale (`mia-test.innowi.com`).

3. **WhatsApp cache.** WhatsApp/Facebook cached the *imageless* preview from when the OG builds were failing (the `twitter-image` `runtime` re-export bug), and will not refetch on its own.

## Changes in this repo

- **Deleted** `app/opengraph-image.png` and `app/twitter-image.png` — only the dynamic green cards remain, so exactly **one** `og:image` / `twitter:image` tag is emitted. Verified: built `index.html` now has `og:image count: 1` → `https://dev-mia.innowi.com/opengraph-image?…`.
- **[Dockerfile](../Dockerfile)** — updated the `NEXT_PUBLIC_SITE_URL` build-arg default from `https://mia-test.innowi.com` → `https://dev-mia.innowi.com` (sane fallback; CI still overrides via the Bitbucket deployment variable).

## Required out-of-repo follow-ups

1. **Bitbucket → Repository settings → Deployments → `dev` → set `NEXT_PUBLIC_SITE_URL = https://dev-mia.innowi.com`** (it is currently the `*.awsapprunner.com` host). This was already flagged as pending polish in `CHANGE_LOG_2026-06-27`. Without it, the image still works but the og:image URL keeps the App Runner domain. (For `prod`, set the prod custom domain.)
2. **After the deploy lands, force a re-scrape** so WhatsApp drops the cached imageless preview:
   - Facebook Sharing Debugger → https://developers.facebook.com/tools/debug/ → enter `https://dev-mia.innowi.com` → **Scrape Again** (WhatsApp shares Facebook's OG cache).
   - Or test with a fresh URL e.g. `https://dev-mia.innowi.com/?v=2` (a new URL bypasses the cache).

## Verification

- `pnpm build` (with `NEXT_PUBLIC_SITE_URL=https://dev-mia.innowi.com`) — exit 0; `/opengraph-image` + `/twitter-image` each a single route; built home `index.html` emits one `og:image` at the correct domain.
- Live image routes already return `200 image/png` (1200×630, ~142 KB).
