# Change Log — 2026-07-06 — Real-time attribution (frontend)

- **Date:** 2026-07-06
- **Scope:** Frontend half of the real-time revenue-attribution work. See the backend changelog (`innowi-mia-backend/docs/CHANGE_LOG_2026-07-06-REALTIME-ATTRIBUTION.md`) for the engine, short-link resolver, and root-cause analysis.

## Changes

- **`middleware.ts`** — added `/r/` to `BACKEND_PUBLIC_PREFIXES` so the branded short campaign link **`https://dev-mia.innowi.com/r/{code}`** transparently proxies to the backend resolver (records the click → 302 to the ordering page). Refreshed the stale `mia-test.innowi.com` comment.
- **`app/api/proxy/branches/[id]/attribution/refresh/route.ts`** (new) — auth proxy for `POST /api/branches/{id}/attribution/refresh` (real-time recompute).
- **`components/campaigns/performance-client.tsx`** — the "Revenue attributed to MIA" card now:
  - fast-loads last-known revenue, then **auto-triggers a background recompute** so the figure is real-time on open;
  - has a **Refresh** button (spinner) to recompute on demand;
  - labels the new `click_then_order` attribution method ("Clicked → ordered").
- **`components/campaigns/campaign-outcome-card.tsx`** — added `click_then_order` to the `revenue_by_method`/`orders_by_method` types and the "how did this match?" badge (now "Matched by coupon + click → order + referral").
- **`next.config.ts`** — refreshed stale `mia-test.innowi.com` comments → `dev-mia.innowi.com`.

## Verification
- `pnpm exec tsc --noEmit` → exit 0.
- `pnpm build` → exit 0 (new proxy route + component edits build cleanly).

## Note
The customer-facing short link is `dev-mia.innowi.com/r/{code}`; `mia-test.innowi.com` is dead (see the `mia-dev-domain-topology` project note). The frontend's baked `NEXT_PUBLIC_SITE_URL` is still `mia-test.innowi.com` — set the Bitbucket build var to `https://dev-mia.innowi.com` (also fixes the OG/social image).
