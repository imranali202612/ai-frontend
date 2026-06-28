# Change Log — 2026-06-29 — Skeleton loaders for client-side data fetches

- **Date:** 2026-06-29
- **Scope:** Replaced spinners / blank states on the **client-side** data-fetching components (the slow AI/DB calls that load after the page shell) with structured **skeleton loaders**, plus error/retry and AI "drafting" states — so after login the dashboard shows its shape instantly and fills in without layout shift.
- **Status:** Complete — project-wide `tsc --noEmit` clean.

## Context
Route-level `loading.tsx` already covered page navigation (server-component fetches). The gap was **client components that fetch after mount** (React Query / `useEffect` + `fetch`), which previously showed spinners, raw `animate-pulse` blocks, or blanks.

## Components updated (skeleton + no-flash-on-refetch, error/retry where missing)
- **performance-hero.tsx** — 4 KPI-tile skeletons in the real card shell; first-load only (`loading && !data`); added an error+Retry state (errors were previously swallowed).
- **branch-status-card.tsx** — full layout-matching `BranchStatusSkeleton`; error+Retry; guarded by `loading && !why && !health && !config`.
- **mia-control-panel.tsx** — status-pill + buttons skeleton on first load only (`loading && !state`); existing error/refresh preserved (so the 30s poll never flashes).
- **how-mia-works-strip.tsx** — `SignalsGridSkeleton` mirroring the 2-column category grid; `SnapshotRow` pulse blocks upgraded to the brand `Skeleton`; Retry added to the error banner (`isLoading`-guarded, no flash on the 60s poll).
- **campaign-outcome-card.tsx** — `OutcomeSkeleton` (stat tiles + SMS/email funnel + attribution grid); error+Retry; refetch keeps last data.
- **audience-page-client.tsx** — table/card skeleton (11-col desktop, 8 stacked rows mobile).
- **customer-audit-table.tsx** — shimmer in the Clicked/Ordered cells while attribution loads (no premature em-dashes).
- **audience-suggestions.tsx** — AI content → **"MIA is drafting your next campaign ideas…"** labeled shimmer + error/Retry.
- **policy-caps-card.tsx** (admin) — structured skeleton replacing the generic pulse; Retry on error.
- **approved-campaigns-card.tsx** — 3-row list skeleton; error+Retry; first-load guard (`loading && !loaded`).
- **branch-profile-card.tsx** — 2-row readiness skeleton; existing error/"Check again" preserved.

## Intentionally unchanged (correct as-is)
- **pending-approvals-card.tsx**, **studio-overview.tsx**, **campaign-review.tsx** — prop-driven (server-fetched, covered by route `loading.tsx`); adding a skeleton would risk flashing over already-loaded data.
- **users-client.tsx** / **restaurants-client.tsx** — seeded with server `initialData` / render from props; no first-load blank.
- **generating-banner.tsx** — already has a purpose-built "Generating your campaign…" AI state.

## Principles applied
- Skeletons mirror the real layout → **zero layout shift** when data lands.
- **First-load only** — never flash a skeleton over already-loaded content during polls/refetches.
- **Error + Retry** added where client fetches previously failed silently.
- All use the brand-tinted `Skeleton` primitive (reduced-motion aware).

## Verification
- `pnpm exec tsc --noEmit` clean across the project.
