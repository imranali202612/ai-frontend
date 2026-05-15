# MIA Studio (frontend)

The Next.js (App Router) studio that operators and admins use to review,
approve, and dispatch MIA campaigns. Pairs with the FastAPI backend in
the sibling repo `../innowi-mia-backend/api/`.

## Stack

- Next.js 16 (App Router, Server Components)
- React 19
- TypeScript (strict)
- Tailwind CSS v4 + shadcn/ui primitives
- TanStack React Query (client-side state)
- Zod (request/response validation)
- Cognito (Amazon) for auth via `amazon-cognito-identity-js`
- pnpm package manager

## Project layout

```
innowi-mia-frontend/
├── app/                        Next.js App Router pages + API proxy routes
│   ├── (admin)/admin/...       Admin dashboard, branches, decisions, users
│   ├── (operator)/studio/...   Operator dashboard, audience, compare, performance
│   ├── api/                    Auth + per-resource backend proxies
│   ├── login/                  Sign-in flow
│   └── page.tsx                Marketing landing
│
├── components/
│   ├── admin/                  Admin-only widgets (overview, restaurants, users)
│   ├── campaigns/              Operator widgets (audit table, compare, generating banner)
│   ├── auth/                   AuthShell + login/verify/forgot-password forms
│   ├── app/                    Sidebar, top nav, brand mark, route progress bar
│   └── ui/                     shadcn primitives (Button, Card, Dialog, Table, …)
│
├── lib/
│   ├── api/                    Server-only typed clients (apiJson, schemas)
│   ├── auth/                   Cognito + session cookie helpers
│   ├── business/               Domain types + workspace aggregator
│   └── utils/                  Formatting, triggers, generic helpers
│
├── public/                     Static assets (brand monogram + wordmarks, default svgs)
└── middleware.ts               Edge middleware (renames to proxy.ts in Next 16+)
```

## Local development

```powershell
# 1. Install deps once
pnpm install

# 2. Make sure the backend is running (sibling project)
#    See ../innowi-mia-backend/scripts/run-dev-api.ps1
#    Default backend URL: http://127.0.0.1:8102

# 3. Configure local env (copy + edit)
cp .env.local.example .env.local

# 4. Start the dev server
pnpm dev
```

Open <http://localhost:3000>.

## Environment

`.env.local` should contain:

```bash
NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-west-2_cgj9GZztR
NEXT_PUBLIC_COGNITO_CLIENT_ID=5hpanflg4fjcp77id9l0m0bb3r
NEXT_PUBLIC_COGNITO_REGION=us-west-2

BACKEND_URL=http://localhost:8102
NEXT_PUBLIC_BACKEND_URL=http://localhost:8102

COGNITO_ISSUER=https://cognito-idp.us-west-2.amazonaws.com/us-west-2_cgj9GZztR
COGNITO_JWKS_URI=https://cognito-idp.us-west-2.amazonaws.com/us-west-2_cgj9GZztR/.well-known/jwks.json
```

## Routes

- `/` — marketing landing
- `/login`, `/verify`, `/forgot-password` — auth
- `/studio/...` — operator (business role)
- `/admin/...` — admin role

The Next.js API routes under `app/api/proxy/...` forward authenticated
requests to the FastAPI backend with the operator's session cookie attached
server-side, so the Cognito Bearer token never reaches the browser bundle.

## Deploy

Static deploy pipeline (Vercel or S3+CloudFront) — there is no Docker
container for this project. The backend deploys separately as the
Python container in `../innowi-mia-backend/api/`.
