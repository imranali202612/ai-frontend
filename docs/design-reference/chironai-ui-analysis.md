# ChironAI UI Analysis (dev.om.chirongrid.ai)

**Reference:** [ChironAI — Occupational Medicine](https://dev.om.chirongrid.ai/)  
**Date:** 2026-06-11  
**Purpose:** Design DNA for MIA Studio redesign (visual only — no backend changes)

## Tech stack (observed / inferred)

| Layer | ChironAI | MIA adaptation |
|-------|----------|----------------|
| Framework | React (SPA/Next) | Next.js 16 App Router ✓ |
| Styling | Tailwind CSS | Tailwind v4 ✓ |
| Motion | Framer Motion (scroll reveals, counters) | `framer-motion` added |
| Components | Custom + glass cards | shadcn/ui + glass utilities |
| Icons | Custom avatars + icon set | lucide-react (keep; FA optional) |
| Typography | Sans-serif, tight tracking, gradient headlines | Inter ✓ |

## Visual DNA

### Color & atmosphere
- **Base:** Deep navy / ink (`~#0b1220` → `#0f1a2e`) — not flat black
- **Accent:** Electric cyan / sky blue gradient (`#38bdf8` → `#22d3ee`)
- **Secondary glow:** Soft violet-blue radial meshes behind hero
- **Text:** White headings, `white/70` body, `white/50` captions
- **Borders:** `white/10` glass borders on cards

### Layout patterns
1. **Sticky nav** — blur backdrop, logo left, Login + CTA right
2. **Hero** — Multi-part headline with **gradient accent words** inline (not whole headline)
3. **Trust strip** — Single line compliance badge under CTAs
4. **Specialist carousel** — Avatar cards in a row, subtle float animation
5. **Numbered features** — `01`, `02`… large muted numbers, title + body + mini UI mock inside card
6. **Comparison table** — Traditional vs AI columns, drag-to-reveal slider on mobile
7. **Stats band** — 4 counters with animated numbers (`0%`, `$0K`, `0x`)
8. **Role cards** — 3-column persona blocks with bullet benefits
9. **Security row** — Icon badges (HIPAA, Peer Reviewed, Legal)
10. **Footer CTA** — Split: Request Demo + Newsletter

### Motion
- Fade-up on scroll (staggered children)
- Soft float on decorative elements (6–9s loop)
- Counter animate on viewport enter
- Card hover: lift + border glow (not scale bounce)
- Reduced-motion: disable all

### Card style ("glass panel")
```css
background: rgba(255,255,255,0.04);
border: 1px solid rgba(255,255,255,0.08);
backdrop-filter: blur(12px);
border-radius: 1rem;
box-shadow: 0 24px 48px -24px rgba(0,0,0,0.5);
```

### Typography
- H1: `text-4xl` → `text-6xl`, `font-semibold`, `tracking-tight`, `text-balance`
- Section H2: `text-3xl` / `text-4xl`
- Eyebrow: `text-xs uppercase tracking-[0.2em]` pill badge
- Feature number: `text-5xl font-light text-white/20`

## MIA mapping

| ChironAI section | MIA equivalent |
|------------------|----------------|
| Five Specialists | MIA pipeline agents (Detect → Decide → Draft → Guard → Send) |
| Multi-HYVE Collaboration | Trigger + RFM + Offer + Content + Policy |
| Comparison table | Manual marketing vs MIA autonomous |
| Role cards | Operator / Manager / Admin personas |
| Stats band | 35% recovery, 30% winback, <60s approval |
| Security | Test mode, approval gate, audit trail |

## HTML mockups

- `chironai-reference-mockup.html` — faithful ChironAI structure reference
- `mia-chiron-adaptation-mockup.html` — MIA-branded adaptation
