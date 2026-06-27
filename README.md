# MIA Studio — Frontend (Next.js)

The Next.js (App Router) app that powers both the **public marketing site** and
the authenticated **MIA Studio** that operators and admins use to review,
approve, and dispatch campaigns. It pairs with the FastAPI backend in the
sibling repo `../innowi-mia-backend/`.

- **Live (dev):** https://dev-mia.innowi.com
- **API it talks to:** https://apidev-mia.innowi.com

## Stack

- Next.js 16 (App Router, Server Components, standalone output) · React 19
- TypeScript (strict) · Tailwind CSS v4 · shadcn/ui (radix-ui) · Framer Motion
- TanStack React Query · Zod · `react-hook-form`
- Amazon Cognito auth via `amazon-cognito-identity-js` (JWT)
- pnpm · deployed as a Docker container on **AWS App Runner** (via CI/CD)

> ⚠️ This is **not** the Next.js you may know — this version has breaking
> changes. See `AGENTS.md`; read the relevant guide in
> `node_modules/next/dist/docs/` before changing framework-level code.

## Project layout

```
innowi-mia-frontend/
├── app/
│   ├── (admin)/admin/...        Admin dashboard, branches, decisions, users
│   ├── (operator)/studio/...    Operator dashboard, audience, compare, performance, settings
│   ├── api/
│   │   ├── auth/                Session cookie set/clear (Cognito tokens)
│   │   ├── proxy/...            Per-resource backend proxies (attach Bearer JWT server-side)
│   │   └── contact/route.ts     Public Contact/Get-a-Demo handler → forwards to backend
│   ├── contact/                 Contact / Get-a-Demo / Pricing page (topic-aware)
│   ├── login, verify, forgot-password/   Auth flows
│   └── page.tsx                 Marketing landing
├── components/
│   ├── marketing/               Landing: site-header (scroll pill), site-footer, innowi-platform,
│   │                            testimonials, pricing-cta, contact-form, comparison, attribution
│   ├── app/                     Sidebar (side-nav), top-nav, brand, route progress
│   ├── auth/                    AuthShell + login/verify/forgot-password forms
│   ├── campaigns/               Operator widgets (builder, review, audience, performance, control)
│   ├── admin/                   Admin widgets (overview, restaurants, users, policy caps)
│   └── ui/                      shadcn primitives (Button, Card, Dialog, Table, Textarea, …)
├── lib/
│   ├── api/                     Server-only typed clients + schemas
│   ├── auth/                    Cognito + session cookie helpers + roles
│   ├── business/                Domain types + workspace aggregator
│   └── utils/                   Formatting, fetchWithTimeout, helpers
├── public/brand/                Logos (wordmarks, app tiles, mia-logo-mark)
├── middleware.ts                Auth gate + public-path routing (Node runtime)
├── next.config.ts               standalone build, /api rewrites, TS settings
└── Dockerfile                   Multi-stage standalone image (App Runner)
```

## Local development

```powershell
pnpm install

# Run the backend (sibling repo) — see ../innowi-mia-backend/scripts/run-dev-api.ps1
# Then configure local env:
cp .env.local.example .env.local   # edit values

pnpm dev      # http://localhost:3000
pnpm exec tsc --noEmit   # typecheck
pnpm build    # production (standalone) build
```

### Environment variables

`NEXT_PUBLIC_*` are **baked into the bundle at build time** (Docker build-args in
CI), so changing them requires a rebuild. `BACKEND_URL` is read server-side at
runtime by the middleware + proxy/route handlers.

```bash
NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-west-2_cgj9GZztR
NEXT_PUBLIC_COGNITO_CLIENT_ID=5hpanflg4fjcp77id9l0m0bb3r
NEXT_PUBLIC_COGNITO_REGION=us-west-2
NEXT_PUBLIC_SITE_URL=http://localhost:3000          # prod: https://dev-mia.innowi.com
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000       # prod: https://apidev-mia.innowi.com
BACKEND_URL=http://127.0.0.1:8000                   # server-side proxy target (loopback or backend URL)
```

## Routes

| Path | Access |
|------|--------|
| `/` · `/contact` | public (marketing + Get-a-Demo) |
| `/login` · `/verify` · `/forgot-password` | public (auth) |
| `/studio/...` | operator (business role) |
| `/admin/...` | admin role |
| `/api/proxy/*` | server-side proxy → backend (attaches Cognito Bearer) |
| `/api/contact` | public route handler → backend `/api/contact` |

`middleware.ts` gates routes by Cognito session + role; `app/api/proxy/*`
forwards authenticated requests to the backend with the token attached
server-side, so the JWT never lives in the browser bundle.

## Auth

Cognito only. Operators/admins sign in via `amazon-cognito-identity-js`
(`USER_PASSWORD_AUTH`/SRP); the session is stored in an httpOnly cookie and the
backend verifies the JWT against the pool's JWKS. There is no password form for
the API itself.

## Deploy (CI/CD → AWS App Runner)

This ships as a **Docker image** (multi-stage `Dockerfile`, Next.js standalone),
**not** a static/Vercel deploy.

- **Push to `main`** → Bitbucket Pipeline (`bitbucket-pipelines.yml`):
  typecheck/lint → `docker build` → push to ECR `mia-frontend-dev:<sha>` + `:latest`
  → `aws apprunner start-deployment` → poll. Live at **dev-mia.innowi.com**.
- **`prod` branch** → same pipeline, manual-gated, to the prod service.
- Pipeline needs Bitbucket deployment vars: `AWS_ACCESS_KEY_ID/SECRET`,
  `AWS_REGION`, `AWS_ACCOUNT_ID`, `MIA_ENV`, and the `NEXT_PUBLIC_*` build-args.
- The Docker build uses `size: 2x` + `docker` service `memory: 7128` and
  `NODE_OPTIONS=--max_old_space_size=4096` to avoid OOM during `next build`.

Custom domain + HTTPS are managed by App Runner (auto ACM cert); DNS CNAMEs live
in GoDaddy (innowi.com). See `../innowi-mia-backend/scripts/deploy-fullstack.ps1`
only for the legacy single-container path (now retired).
