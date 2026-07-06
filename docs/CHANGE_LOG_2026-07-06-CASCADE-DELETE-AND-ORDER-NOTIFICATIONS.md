# Change Log — 2026-07-06 — Attributed-order notifications (frontend)

- **Date:** 2026-07-06
- **Scope:** Frontend half of the cascade-delete + attributed-order-notification work. Backend details (cascade semantics, notification writer, tenant hardening) in `innowi-mia-backend/docs/CHANGE_LOG_2026-07-06-CASCADE-DELETE-AND-ORDER-NOTIFICATIONS.md`.

## Changes

- **`app/api/proxy/branches/[id]/notifications/route.ts`** (new) — auth proxy: `GET` lists the branch notification feed (+ unread count), `POST` marks it read. Follows the canonical branches/[id] proxy pattern.
- **`components/app/attribution-notifier.tsx`** (new) — headless client watcher, mounted once per studio session:
  - Polls the feed every 30s (house pattern: `setInterval` + `cache: no-store` + silent-catch, per `pending-approval-badge.tsx`).
  - For each unread attributed order fires a sonner toast — **"New order attributed to MIA — Asif Rao R. placed $42.50 via MIABIG10 · clicked → ordered"** — with a **View** action → `/studio/performance`. Caps at 3 individual toasts per poll, rolls the rest into a "+N more attributed orders" summary.
  - Server-side `read` flag is the watermark (POST mark-read after showing), so re-scans, other tabs, or other devices never re-toast the same order.
  - In-flight guard prevents overlapping polls.
- **`components/app/app-shell.tsx`** — mounts `<AttributionNotifier branchId={user.branchId} />` for `role === "business"` only (admins have no branch), so it's alive on every studio page for **any** onboarded restaurant — nothing branch-specific.
- Campaign delete / "Clear all (reset)" flows need no frontend change: the backend now cascades the attribution data, so the Performance tiles read $0 immediately after a delete.

## Verification
- `pnpm exec tsc --noEmit` → exit 0; `pnpm build` → exit 0.
- Backend loop verified against dev tables (5 unread notifications with real customer name → mark-read → 0; tenant 403 for a foreign operator; cascade empties the feed).
