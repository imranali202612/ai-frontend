import type { NextConfig } from "next";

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
};

export default nextConfig;
