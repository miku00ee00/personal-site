import { resolve } from "node:path";
import { cwd, env } from "node:process";

import withStyleX from "@stylexswc/nextjs-plugin/turbopack";
import type { NextConfig } from "next";

import tsconfig from "./tsconfig.json" with { type: "json" };

// Turbopack evaluates PostCSS from the app root without import.meta.dirname.
const rootDir = cwd();
const workspace = resolve(rootDir, "../..");
const dev = env.NODE_ENV !== "production";

// Keep the Turbopack transform and both CSS extractors in sync.
const rsOptions = {
  aliases: Object.fromEntries(
    Object.entries(tsconfig.compilerOptions.paths).map(([alias, paths]) => [
      alias,
      paths.map((target) => resolve(rootDir, target)),
    ]),
  ),
  dev,
  debug: dev,
  styleResolution: "property-specificity",
  treeshakeCompensation: true,
  unstable_moduleResolution: { type: "commonJS", rootDir },
} as const;

export const stylexPostCSS = (include: string) => ({
  plugins: {
    "@stylexswc/postcss-plugin": {
      rsOptions,
      include: [include, "src/components/**/*.{ts,tsx}"],
      useCSSLayers: true,
    },
  },
});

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
  experimental: { turbopackRustReactCompiler: true },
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

export default withStyleX({ rsOptions })(nextConfig);
