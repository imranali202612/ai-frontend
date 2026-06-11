# Change Log — New MIA Brand Assets + Emerald-Teal Palette (2026-06-12)

- **Date:** 2026-06-12
- **Scope:** Frontend brand refresh from the new `/logos` set (visual only, no logic)
- **Status:** Complete — built + verified; pending deploy

## Source analysis (`/logos`, 9 AI-generated drafts)
Sampled palette (exact, via pixel analysis → OKLCH):

| Token | Hex | OKLCH |
|-------|-----|-------|
| Deep pine teal (tiles/primary) | `#0d4a4e` | `oklch(0.375 0.059 201.7)` |
| Emerald-teal (letterforms/signal) | `#14998a` | `oklch(0.615 0.106 182.6)` |
| Emerald bright (dark-surface accent) | `#2cb9a5` | `oklch(0.709 0.118 180.7)` |
| Silver (the "I") | `#b3bac1` | `oklch(0.786 0.013 248)` |
| Dark slate (tagline) | `#27464f` | `oklch(0.374 0.040 218.5)` |

⚠️ Drafts with typos avoided: `Mia-Logo.png` ("Intelligencee"), `Mia-Logo-8` mono
("Autonornous"), `Mia-Logo-9` ("Restagrants"). Clean sources used: Logo-2
(lockup), Logo-4/5/6/7 (tiles/badge).

## Assets produced (all transparent, trimmed; scripts in `/logos/*.py`)
- `public/brand/mia-wordmark-light.png` — teal MIA™ letterform (replaced)
- `public/brand/mia-wordmark-dark.png` — white monochrome MIA™ (per Logo-8 system)
- `public/brand/mia-lockup-light|dark.png` — full lockup + official tagline (new)
- `public/brand/mia-monogram.png` — arch glyph (replaced old infinity mark)
- `public/brand/mia-tile-dark|light.png`, `mia-badge-circle.png`, `mia-app-tile.png` (new)
- `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico` — arch tile (replaced)
- `app/opengraph-image.png`, `app/twitter-image.png` — white lockup on deep pine (replaced)

## Token overhaul (`globals.css`)
- New brand ramp tokens: `--brand-deep`, `--brand`, `--brand-bright`,
  `--brand-glow`, `--halo-primary`, `--halo-brand`; registered as Tailwind
  colors (`to-brand`, `text-brand-bright`, …).
- Hue migration cyan→emerald across: `:root` + `.dark` palettes (primary, ring,
  accent, charts, sidebar), `.gradient-text-brand` (+ new `-dark` variant),
  `.bg-mesh-chiron(-light)`, `.bg-aurora`, `.card-lift`, `.accent-glow`,
  `.nav-active-glow`, `.section-number`, `.app-canvas`, `.page-header-accent`,
  `.studio-main`, `.investor-table`, nav/sidebar glass.
- **Removed all hardcoded cyan stops in components** (8 files) → brand utilities.

## Component updates
- `auth-shell.tsx` — hero now uses the official white lockup; badges/pillars on
  dark use `brand-bright`; heading uses `gradient-text-brand-dark`.
- `brand.tsx` — correct intrinsic dimensions for new wordmark (484×181).
- `five-agents-strip.tsx` — cyan tone → brand tokens.

## Verification
- All 9 logos inspected; every generated asset visually verified (wordmark crop,
  lockup, monogram, tiles, OG image).
- `pnpm build` → success; no lint errors; no API/logic changes.

## Next action
- Deploy fullstack; verify favicon + OG cards + sidebar/auth branding live.
