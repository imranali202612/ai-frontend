# Change Log — 2026-06-28 — HTML report removal, honest send copy, performance-hero polish

- **Date:** 2026-06-28
- **Scope:** Remove the HTML-report feature, fix misleading/contradictory campaign copy, clarify the controls, and give the performance hero an investor-grade visual lift.
- **Status:** Complete — TypeScript clean (`tsc --noEmit`); hero verified rendering in the `/preview` harness. Deployed via CI/CD.
- **Companion:** see `../innowi-mia-backend/docs/CHANGE_LOG_2026-06-28-…` for the matching backend fixes (send recording, attribution, STOP suppression, email).

## HTML report removed
- Deleted `components/campaigns/html-report-button.tsx`.
- Removed the import + `<HtmlReportButton/>` usage from `app/(operator)/studio/campaigns/[id]/page.tsx` (the spreadsheet/Excel export is kept).
- Deleted the proxy route `app/api/proxy/decisions/[id]/html-report/route.ts`.
- (Backend `GET /api/decisions/{id}/html-report` endpoint removed in the companion backend change.)

## Honest, mode-aware copy
- `components/campaigns/campaign-review.tsx`: the approve CTA no longer claims "Approve & send … now" unconditionally (it sends only when the branch is in live mode; in simulation it's a preview). Button → "Approve N customers"; helper text now states the live-vs-simulation behavior accurately.
- `components/campaigns/send-toggle-settings.tsx`: de-jargoned the simulation-mode copy — "writes a flat HTML report to S3" → "builds a complete preview of every campaign … no SMS or email is dispatched"; "produce HTML reports only" → "preview-only".

## Clearer controls
- `components/campaigns/how-mia-works-strip.tsx`: the in-panel refresh is now **"Re-check signals"** (with `title`/`aria-label`) so it's distinct from the page-level Refresh; replaced the CloudWatch-jargon empty line ("no recent summary line in CloudWatch yet") with operator-friendly copy ("MIA checks your branch … the latest result will appear here right after the next check"). The backend now has the IAM permission for that line to populate.

## Performance hero — investor-grade polish
- `components/campaigns/performance-hero.tsx`:
  - Emphasized the **Revenue** KPI — `gradient-text-brand` numerals on an emerald-tinted accent surface — so the money metric leads.
  - Added a thin **brand accent rail** across the card's top edge, a gradient icon chip, a two-line header ("MIA performance · Attributed results · last 30 days"), and a **live-status pulse dot** on the "N live · N simulated" badge (emerald when live).
  - Larger, more confident KPI numerals.
  - Accepts an optional **`initialData`** prop so the card renders in the dev `/preview` harness without a backend.
- `app/preview/page.tsx`: added a populated `PerformanceHero` instance (mock data) to the dev-only design harness for screenshot iteration. `/preview` still 404s in production.

## Verification
- `pnpm exec tsc --noEmit` clean (after clearing stale `.next` generated route types from the deleted html-report route).
- Hero verified rendering live at `/preview` (gradient revenue, live pulse, accent rail, all 4 KPIs populated).

## Follow-ups
- Broader visual lift for the other Campaign cards (StudioOverview, branch-readiness, "Ready for review", campaign review) to match the hero.
- ROI multiple currently reads very large (backend cost basis is `messages × $0.005`) — decide on display/cost basis.
