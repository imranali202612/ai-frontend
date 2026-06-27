# MIA Studio (Next.js v2) — frontend-only Docker image.
#
# Replaces the previous combined Dockerfile.fullstack which bundled both
# Next.js and FastAPI in one image. Now the frontend ships independently
# to its own App Runner service (mia-frontend-{env}), and Next.js
# rewrites unmatched `/api/*` paths to the public BACKEND_URL (the
# separate backend App Runner) instead of a loopback FastAPI.
#
# Build context: the workspace root containing this Dockerfile (i.e. the
# innowi-mia-frontend repo root). Bitbucket Pipelines does this
# automatically. To build locally:
#     docker build -t mia-frontend:latest .
#
# Build args:
#   NEXT_PUBLIC_COGNITO_USER_POOL_ID  — required, baked into the bundle
#   NEXT_PUBLIC_COGNITO_CLIENT_ID     — required
#   NEXT_PUBLIC_COGNITO_REGION        — defaults to us-west-2
#   NEXT_PUBLIC_SITE_URL              — public origin, e.g.
#                                       https://mia-test.innowi.com
#   NEXT_PUBLIC_BACKEND_URL           — public backend URL, e.g.
#                                       https://api.mia-test.innowi.com
#                                       Used at runtime by the Next.js
#                                       middleware + rewrites to forward
#                                       /api/* paths to the backend.

# ---------------------------------------------------------------------------
# Stage 1 — build the Next.js standalone bundle
# ---------------------------------------------------------------------------
FROM node:20-bookworm-slim AS web-builder

ARG NEXT_PUBLIC_COGNITO_USER_POOL_ID
ARG NEXT_PUBLIC_COGNITO_CLIENT_ID
ARG NEXT_PUBLIC_COGNITO_REGION=us-west-2
ARG NEXT_PUBLIC_SITE_URL=https://mia-test.innowi.com
ARG NEXT_PUBLIC_BACKEND_URL=https://api.mia-test.innowi.com
ENV NEXT_PUBLIC_COGNITO_USER_POOL_ID=$NEXT_PUBLIC_COGNITO_USER_POOL_ID \
    NEXT_PUBLIC_COGNITO_CLIENT_ID=$NEXT_PUBLIC_COGNITO_CLIENT_ID \
    NEXT_PUBLIC_COGNITO_REGION=$NEXT_PUBLIC_COGNITO_REGION \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_BACKEND_URL=$NEXT_PUBLIC_BACKEND_URL \
    BACKEND_URL=$NEXT_PUBLIC_BACKEND_URL \
    NEXT_TELEMETRY_DISABLED=1

WORKDIR /build

# Pin pnpm 10.x to match the user's `pnpm-workspace.yaml`'s use of the v10
# `ignoredBuiltDependencies` key. Older pnpm 9 sees the file, decides this
# is a workspace, and bails on the missing `packages:` field.
RUN corepack enable && corepack prepare pnpm@10.4.1 --activate

# Lockfile + manifest first so the deps layer caches across code-only changes.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts

# Now the rest of the source. We deliberately do NOT copy
# `pnpm-workspace.yaml` -- it would trigger a "missing packages" error in
# CI/container builds because the file lacks the workspace `packages:`
# field.
COPY app             ./app
COPY components      ./components
COPY lib             ./lib
COPY public          ./public
COPY middleware.ts   ./middleware.ts
COPY next.config.ts  ./next.config.ts
COPY postcss.config.mjs ./postcss.config.mjs
COPY tsconfig.json   ./tsconfig.json
COPY eslint.config.mjs ./eslint.config.mjs
COPY components.json ./components.json

# Give Next's compiler enough heap on the memory-constrained CI builder
# (the default V8 old-space can OOM-kill `next build` on large apps).
ENV NODE_OPTIONS=--max_old_space_size=4096
RUN pnpm build

# ---------------------------------------------------------------------------
# Stage 2 — runtime: minimal Node 20 with only the standalone output
# ---------------------------------------------------------------------------
FROM node:20-bookworm-slim AS runtime

# tini for proper PID 1 signal handling (App Runner sends SIGTERM on
# scaling/deploy events; without tini Node receives them but its
# children may not drain cleanly). curl for App Runner's /health probe.
RUN apt-get update && apt-get install -y --no-install-recommends \
        tini curl ca-certificates \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy the standalone output. This is a self-contained Next.js server
# with a minimal node_modules and a server.js entrypoint.
COPY --from=web-builder /build/.next/standalone ./
COPY --from=web-builder /build/.next/static     ./.next/static
COPY --from=web-builder /build/public           ./public

# Entrypoint script is the ONLY way to force HOSTNAME=0.0.0.0 reliably
# on App Runner -- see docker-entrypoint.sh for the full reasoning.
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh && \
    chmod +x /usr/local/bin/docker-entrypoint.sh

ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# Note: HOSTNAME is intentionally NOT set in ENV because App Runner
# overrides it at runtime. The entrypoint script enforces 0.0.0.0
# right before exec'ing node, which is too late for App Runner to
# clobber.

EXPOSE 3000

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
