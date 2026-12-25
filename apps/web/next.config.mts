import { resolve } from "node:path";

import type { NextConfig } from "next";

const workspace = resolve(import.meta.dirname, "../..");

const nextConfig: NextConfig = {
  outputFileTracingRoot: workspace,
  turbopack: { root: workspace },
  allowedDevOrigins: ["127.0.0.1", "[::1]"],
  cacheComponents: true,
  cacheLife: {
    default: { revalidate: Infinity, expire: Infinity },
  },
  partialPrefetching: false,
  serverExternalPackages: [
    "ffmpeg-static",
    "@blocknote/server-util",
    "drizzle-orm",
  ],
  reactCompiler: true,
  // An idle DevTools badge inside the desk iframe covers the editor controls.
  devIndicators: false,
  redirects() {
    return [
      {
        source: "/dashboard",
        destination: "/dashboard/posts",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
