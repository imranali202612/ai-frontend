import type { NextConfig } from "next";

/**
 * When BACKEND_URL is set we are running inside the fullstack container
 * alongside FastAPI on the loopback interface (typical value:
 * `http://127.0.0.1:8000`). All `/api/*` paths NOT served by a Next.js
 * route handler get rewritten over to FastAPI so the public origin
 * `https://mia-test.innowi.com/` can serve both the UI and the API.
 *
 * If BACKEND_URL is unset (pure local dev, frontend-only) the rewrites
 * are skipped so /api/proxy/* etc. still resolve to the in-process
 * Next.js routes that themselves call out to the remote backend.
 */
const FASTAPI_LOOPBACK =
  process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "";

const nextConfig: NextConfig = {
  // Hide the floating "N" Next.js dev tools button in the bottom-right.
  devIndicators: false,

  // `standalone` produces a self-contained `.next/standalone` directory
  // with a minimal `node_modules/` and a `server.js` entrypoint. This is
  // exactly what we copy into the production Docker image so the runtime
  // doesn't need pnpm install — it just runs `node server.js`. Cuts the
  // final image size by ~80% vs shipping the whole node_modules tree.
  //
  // Required for the single-container deploy that bundles Next.js +
  // FastAPI on App Runner (mia-test.innowi.com).
  output: "standalone",

  // `next build` runs its own full TypeScript + ESLint passes, which on this
  // project OOM-kill (exit 137) the memory-constrained CI/Docker builder
  // during the TypeScript phase. We already run `tsc --noEmit` and ESLint as
  // their own dedicated pipeline step before the build, so skipping the
  // in-build re-check is safe and keeps the production build within memory.
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },

  async rewrites() {
    // No co-located FastAPI -> Next.js handles its own /api/proxy/*
    // routes and nothing else gets forwarded (404 for unknown /api/*).
    if (!FASTAPI_LOOPBACK) return [];

    // Forward backend-owned /api/* to FastAPI, but NEVER the Next.js-owned
    // route handlers (/api/proxy/*, /api/admin/*-proxy, /api/auth/*) — those
    // attach the Cognito bearer token before calling the backend. A bare
    // `/api/:path*` rewrite SHADOWS those handlers in this Next version
    // (Turbopack/dev sends the raw cookie-only request straight to FastAPI,
    // which then 401s because there's no Authorization header). So we exclude
    // those prefixes via a negative lookahead and let the file-system routes
    // handle them. Everything else (/api/branches, /api/decisions,
    // /api/track, /api/unsubscribe, /api/whoami, …) still falls through.
    return [
      {
        source: "/api/:path((?!proxy|admin|auth).*)",
        destination: `${FASTAPI_LOOPBACK}/api/:path`,
      },
      { source: "/health", destination: `${FASTAPI_LOOPBACK}/health` },
    ];
  },
};

export default nextConfig;
