# MIA Design System & ChironAI Reverse-Engineering Report

**Reference audited:** [ChironAI — Occupational Medicine](https://dev.om.chirongrid.ai/)
**Date:** 2026-06-11
**Status:** Phases 1–3 (analysis + system + roadmap). **Phase 4 (code) is NOT started — awaiting approval.**
**Goal:** Reverse-engineer ChironAI's *quality, principles, motion, and architecture* and apply them to MIA. Not a clone.

> Note on confidence: ChironAI ships minified production JS with no public source. Stack claims below are inferred from rendered DOM behavior, class-name patterns, animation signatures, and the MindHYVE.ai marketing footprint. Confidence is labelled per item.

---

## PHASE 1 — ChironAI Frontend Audit

### 1. Design System

#### Color palette (observed)
ChironAI is **dark-only**, deep teal-ink base with a single **emerald/spring-green** accent. (Earlier notes said "cyan" — corrected: the live accent is emerald-teal green, not sky-cyan.)

| Role | Approx value | Notes |
|------|-------------|-------|
| Base background | `#0b1418` → `#0e1c20` | Deep teal-ink, *not* pure black; faint vertical gradient |
| Surface / card | `#12211f` / `rgba(255,255,255,0.03)` | Slightly lifted from base |
| Primary accent | `#10b981` → `#34d399` | Emerald/spring green (CTAs, headline accent word, active nodes) |
| Accent gradient | `linear-gradient(135deg,#10b981,#2dd4bf)` | Buttons, "Five AI Specialists" word |
| Specialist colors | slate `#64748b`, emerald `#10b981`, violet `#8b5cf6`, red `#ef4444` | Per-agent node identity (Legal/Financial/Ethics/Risk) |
| Text high | `#f8fafc` (white) | Headings |
| Text mid | `rgba(255,255,255,0.70)` | Body |
| Text low | `rgba(255,255,255,0.45)` | Captions, eyebrows |
| Border | `rgba(255,255,255,0.08–0.10)` | Hairline glass borders |

- **Gradients:** restrained — accent word in hero, CTA fills, faint hero mesh. Background is near-flat with subtle radial glows.
- **Surfaces:** layered by lightness, not heavy shadow. Cards = base + 1px hairline border + faint inner lift.
- **Shadows:** soft, large-radius, low-opacity ambient (`0 24px 48px -24px rgba(0,0,0,.5)`); no hard drop shadows.
- **Glow:** accent glow on active nodes + connecting lines in the "Five Specialists" diagram.
- **Blur / glassmorphism:** sticky nav uses `backdrop-blur` over a translucent base. Cards are mostly solid surfaces, not heavy glass.
- **Dark mode:** the only mode. No light theme observed.

#### 2. Typography
- **Family (inferred):** a geometric/grotesk sans — **Inter or Plus Jakarta Sans / Geist** family (confidence: medium). Tight tracking on display headings is the signature.
- **Headings:** very large, `font-semibold`/`bold`, `tracking-tight`, `text-balance`. Accent word colored inline (not the whole line).
- **Hierarchy:**
  - Display H1 ~`clamp(2.5rem, 6vw, 4rem)` semibold tight
  - Section H2 ~`2rem–2.5rem`
  - Eyebrow: small-caps pill `text-xs uppercase tracking-[0.2em]`
  - Feature index: large light muted numerals (`01`, `02`)
  - Body: ~`1rem`/`1.125rem`, `leading-relaxed`, white/70
- **Mono:** used in the "agentic reasoning" trace mock (`01 Analyzing mechanism…`) — monospace for the AI-trace aesthetic.

#### 3. Layout System
- **Container:** centered, ~`max-w-6xl` (1152px) with generous `px-6`.
- **Spacing:** **8pt-based** with large vertical section rhythm (`py-20`–`py-28`). Tailwind-style scale.
- **Grid:** 12-col mental model; features use 2-col (copy + mock), roles use 3-col, stats use 4-col.
- **Responsive:** desktop-first polish, collapses to single column; comparison table becomes a drag-to-reveal slider on mobile.

#### 4. Component Inventory
Navbar (sticky, blur, logo + Features/How It Works/Compare + Login + Request Demo) · Hero (eyebrow pill, multi-line headline w/ accent word, dual CTA, trust line, scroll cue) · Specialist constellation (center node + 4 orbiting role nodes, connectors) · Numbered feature rows (index + title + body + UI mock card) · Mini UI mocks (chat bubbles, reasoning trace, causation graph, PDF report) · Comparison table (Metric / Traditional / With ChironAI, check accents) · Drag-to-reveal before/after slider · Role/persona cards (3-up with bullet benefits) · Animated stat band (4 counters) · Security badge row · Footer CTA split (Request Demo + Newsletter) · Auth (centered card, email/password, remember-me, social proof line).

States observed: button hover (slight lift + brightness), card hover (border + faint glow), focus rings on inputs, link underlines.

#### 5. Motion & Animation System
Signature is **calm, premium, scroll-driven** — not bouncy.

| Pattern | Duration | Easing | Trigger |
|---------|----------|--------|---------|
| Section fade-up + stagger | ~0.5–0.7s | ease-out / custom cubic | on scroll into view |
| Stat counters | ~1.5–2s | ease-out | viewport enter |
| Node/connector reveal | ~0.6s | ease-out | scroll |
| Hover lift (cards/buttons) | ~150–200ms | ease | hover |
| Decorative float / line waves | 6–9s loop | ease-in-out | ambient |
| Drag-to-reveal slider | realtime | — | pointer drag |

Likely **Framer Motion** `whileInView` + `staggerChildren` (confidence medium-high). Reduced-motion respected is a best-practice target.

#### 6. Tech Stack Detection (with confidence)
| Tech | Confidence | Evidence |
|------|-----------|----------|
| React | High | SPA hydration, component structure |
| Next.js | Medium-High | MindHYVE marketing pattern, routing/meta |
| Tailwind CSS | High | utility spacing/color rhythm, 8pt scale |
| Framer Motion | Medium | scroll reveal + stagger signatures |
| Lucide / custom SVG | Medium | clock/users/book icons + custom avatars |
| Radix / shadcn | Low-Medium | accessible primitives plausible, unconfirmed |
| GSAP / Motion One | Low | possible for the slider; can't confirm |
| Redux/Zustand/RQ | Low | marketing site — minimal client state |

Cannot confirm without DOM/source inspection; do not treat low-confidence items as fact.

#### 7. Styling Architecture
Utility-first (Tailwind) + design-token CSS variables for the accent/surface palette; a single dark theme. Minimal bespoke CSS beyond keyframes for float/wave and the slider.

#### 8. Why it feels premium
- **One disciplined accent** on a deep, slightly-warm ink base (restraint > rainbow).
- **Generous whitespace** and a slow vertical rhythm.
- **Tight display typography** with a single colored accent word.
- **Calm scroll motion** (fade-up + stagger), never bouncy; ambient float adds life.
- **Concrete product mocks** inside feature cards (chat, trace, graph, PDF) sell capability.
- **Hairline borders + soft ambient shadow** instead of heavy cards.
- **Consistent 8pt spacing** → everything aligns.

#### 9. Page Inventory (blueprint)
1. **Landing** — nav → hero → Five Specialists → numbered features (5) → comparison table → drag slider → roles (3) → stat band → security → footer CTA.
2. **Login / Auth** — centered card on dark mesh, email+password, remember-me, "Request a demo" link, back-to-home.
3. (Product/dashboard behind auth — not publicly observable.)

---

## PHASE 2 — MIA Design System

MIA keeps **its own identity** (ink-teal + cyan), borrowing ChironAI's *atmosphere, restraint, motion, and spacing*. Unlike ChironAI (dark-only), MIA runs **dual-surface**: a **pale investor workspace** for Studio/Admin and a **dark mesh** for marketing/auth. Much of this is already implemented in `app/globals.css` — values below are the canonical source of truth.

### Color Tokens
Authored in **oklch** (already in `globals.css`); hex equivalents for reference.

**Brand**
| Token | oklch | ~hex | Use |
|-------|-------|------|-----|
| `--primary` (light) | `0.34 0.05 215` | `#0c3e4a` | Ink-teal — primary actions, headings |
| `--primary` (dark) | `0.74 0.10 200` | `#3ec5d4` | Cyan rises in dark for contrast |
| `--ring` / accent | `0.74 0.10 200` | `#3ec5d4` | Focus ring, signal, links |
| accent light | `0.92 0.04 200` | `#d6eef2` | Soft cyan tint surface |
| brand gradient | `linear(100deg,#3ec5d4,#2aa8b8,#0c3e4a)` | — | `.gradient-text-brand` headline word |

**Neutrals (light / Studio default)**
| Token | oklch | ~hex |
|-------|-------|------|
| background | `1 0 0` | `#ffffff` |
| foreground | `0.18 0.02 220` | `#23272e` |
| muted-foreground | `0.5 0.02 220` | `#6b7785` |
| border | `0.92 0.01 220` | `#e6e9ec` |
| sidebar | `0.985 0.008 215` | `#fafcfc` |

**Neutrals (dark / marketing + auth hero)**
| Token | oklch | ~hex |
|-------|-------|------|
| background | `0.16 0.02 220` | `#0e1418` |
| card | `0.21 0.025 218` | `#161f24` |
| border | `0.30 0.025 218` | `#2a363c` |

**Semantic**
| Role | oklch | ~hex |
|------|-------|------|
| success | `0.65 0.2 150` | `#16a34a` |
| warning | `0.65 0.18 50` | `#d98324` |
| error/destructive | `0.6 0.22 25` | `#dc4633` |
| info | `0.74 0.10 200` | `#3ec5d4` |

**Charts:** `--chart-1..5` already defined (ink-teal, cyan, amber, green, magenta). Segment colors standardized in `components/ui/chart-donut.tsx`.

### Typography Tokens
- **Sans:** Inter (`--font-inter`) — already wired via `next/font`. **Mono:** JetBrains Mono.
- **Scale (8pt-aligned):**
  | Token | size / line | weight | tracking |
  |-------|------------|--------|----------|
  | display (H1) | `clamp(2.25rem,5vw,3.75rem)` | 600 | tight |
  | H2 | `1.875–2.25rem` | 600 | tight |
  | H3 | `1.25rem` | 600 | normal |
  | body-lg | `1.125rem` / 1.6 | 400 | normal |
  | body | `0.875–1rem` / 1.6 | 400 | normal |
  | eyebrow | `0.625rem` uppercase | 600 | `0.14–0.2em` |
  | mono/code | `0.75rem` | 500 | — |
- Headline accent word → `.gradient-text-brand`. Body → `text-muted-foreground`.

### Motion Tokens
Standardize in `components/motion/primitives.tsx` (already exists) + a token map.
| Token | Value |
|-------|-------|
| `duration.fast` | 150ms (hover/press) |
| `duration.base` | 220ms (UI transitions) |
| `duration.reveal` | 500ms (scroll fade-up) |
| `duration.counter` | 1500ms |
| `ease.standard` | `cubic-bezier(0.22,1,0.36,1)` (ease-out-expo-ish) |
| `ease.inout` | `cubic-bezier(0.65,0,0.35,1)` |
| stagger | 60–90ms children |
| float loop | 6–9s `ease-in-out` |
| **reduced-motion** | disable transforms; opacity-only |

### Component Tokens (specs)
- **Button:** radius `lg` (0.625rem) → `xl` for CTAs; primary = solid ink-teal (light) / cyan (dark); hover lift `translateY(-1px)` + brightness; focus ring `--ring` 3px; sizes sm/md/lg.
- **Card / InvestorCard:** radius `2xl`, hairline `border/50`, `bg-card/95`, accent top-hairline (`accent` prop), hover `border-primary/20 + shadow-primary/[0.06]`. (Implemented.)
- **GlassCard:** `.glass-panel` (translucent + blur) — dark hero/auth only.
- **Input:** h-11, radius `xl`, `bg-muted/30`, border `60`, focus ring.
- **Table:** `.investor-table` — hairline rows, hover `accent/30`, tabular-nums, sticky header optional.
- **Modal/Dialog:** radius `2xl`, blurred overlay, fade+scale-in 150ms.
- **Dashboard widget / MetricTile:** label eyebrow + 2xl/3xl tabular value + sub + accent icon chip. (Implemented.)
- **Message preview:** SMS bubble + email chrome (`message-preview.tsx`, wraps long URLs). (Implemented.)
- **Chart:** SVG donut + segmented bars, no chart lib (`chart-donut.tsx`). (Implemented.)

---

## PHASE 3 — Migration Roadmap (page-by-page)

Foundation already shipped (this is enhancement, not greenfield): tokens, motion primitives, InvestorCard/MetricTile/GlassCard/ChartDonut/MessagePreview, glass sidebar, mesh landing + auth, performance + review polish, coupon picker.

| Page | Current state | Gaps / weaknesses | Target steps |
|------|--------------|-------------------|--------------|
| **Landing** (`app/page.tsx`) | Mesh hero, five-agents strip, comparison table, glass cards | Stat counters static; no scroll-reveal on all sections; specialist "constellation" simpler than Chiron | Add `CountUp` on stats; `MotionInView` stagger per section; agent constellation with connectors |
| **Auth** (`components/auth/*`) | ✅ redesigned (mesh + InvestorCard + pillars) | Inputs could use motion focus; remember-me absent | Minor: focus motion, optional remember-me |
| **Studio dashboard** (`app/(operator)/studio/page.tsx`) | InvestorCard + MetricTile + HowMiaWorks strip | Weather card data gap (now fixed); no page-level stagger; widgets uniform | `PageMotion` stagger; vary widget hierarchy; live signal polish |
| **Campaign Builder** | ✅ coupon-driven Step 2, preview sidebar | Step transitions inst. ; mobile density | Animate step cards in; sticky preview refine on mobile |
| **Campaign Review** | ✅ InvestorCard hero, premium SMS/email previews | "Why MIA chose this" could use motion; outcome funnel card missing | Add `campaign-outcome-card`; stagger reasons |
| **Performance** | ✅ KPI tiles, donut, outcome bars, investor table | Compare page not yet polished; no trend sparkline | Add sparkline tile; carry treatment to Compare |
| **Audience / Settings / Compare** | Partial token adoption | Inconsistent card usage, some legacy `Card`, hardcoded spacing | Migrate to InvestorCard/MetricTile; remove ad-hoc styles |
| **Admin (all)** | `PageMotion` wrapper only | Legacy tables/cards, metric tiles missing | Apply InvestorCard/MetricTile + `investor-table`; admin KPI band |

**Cross-cutting cleanup**
- Remove remaining hardcoded colors/spacing; route everything through tokens.
- Replace legacy `Card` usages with `InvestorCard` where investor-facing.
- Centralize motion via `motion/primitives` + a `motion-tokens` map; enforce reduced-motion.
- Accessibility pass: focus-visible rings, aria on toggles/radios, color-contrast on muted text.
- Mobile: verify 2-col → 1-col collapses, sticky elements, table horizontal scroll.

---

## PHASE 4 — Implementation Plan (NOT started — awaiting approval)

Proposed order once approved:
1. **Token + Tailwind theme finalize** — lock the token map above; add `motion-tokens`; document do/don't.
2. **Motion layer** — standardize `MotionInView`, `MotionStagger`, `CountUp`, reduced-motion guard.
3. **Shared component pass** — ensure Button/Input/Card/Table/Dialog/MetricTile all consume tokens; remove duplicates.
4. **Page templates** — `StudioPage`, `AdminPage`, `MarketingSection` wrappers for consistent rhythm.
5. **Page-by-page migration** in the Phase 3 order (landing → studio → builder → review → performance → audience/settings/compare → admin).
6. **A11y + responsive + perf audit**; verify `pnpm build` + lighthouse pass.

**Guardrails:** production-grade, token-driven (no hardcoded color/spacing), mobile-first, accessible, no backend/API changes. Each page validated with `pnpm build` before moving on.

---

### Approval gate
Phases 1–3 complete. Decisions locked: **keep MIA cyan/ink-teal identity** + **dual-surface** (pale Studio + dark marketing/auth).

---

## PHASE 4 — Implementation Log (2026-06-11)

Approach: lift the whole app safely with **zero functional changes**.

- **Base `Card` component upgraded** (`components/ui/card.tsx`) → `rounded-2xl`, `border/50`, `bg-card/95`, premium hover (`border-primary/20` + primary-tinted shadow), `CardTitle` tracking-tight. This single change brings **every** Card-using surface to the investor bar at once: Audience, Settings (+ branch-profile, send-toggle, policy-caps sub-cards), Studio dashboard widgets, today-plan, pending-approvals, customer-audit, how-mia-works, branch-status, and all Admin pages (dashboard, branches, branch detail, decisions, decision detail, executions, users, settings).
- **Compare page** migrated to `InvestorCard` system (was the only studio page fully on legacy Card).
- **Motion**: reduced-motion guard added to `MotionInView` / `MotionItem` / `MotionFloat` (CountUp already had it).
- Surfaces already at target from prior session work (verified, untouched): landing (counters + stagger), auth (mesh + InvestorCard), campaign builder, campaign review, performance.

**Not done (deliberately):** per-file Card→InvestorCard rewrites on already-consistent functional components — redundant after the base upgrade and higher regression risk for no visual gain.

**Verification:** `pnpm build` green after each change; no lint errors; no API/logic changes.
