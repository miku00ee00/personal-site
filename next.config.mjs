// @ts-check
import { bundledLanguagesInfo } from "shiki/langs";

/** @type {import("next").NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["*.*.*.*", "[::1]"],
  cacheComponents: true,
  compiler: {
    define: {
      SHIKI_LANGUAGE_OPTIONS: JSON.stringify(
        bundledLanguagesInfo.map(({ id, name, aliases }) => ({
          id,
          name,
          aliases: aliases ?? [],
        })),
      ),
    },
  },
  outputFileTracingIncludes: {
    "/dashboard/home": ["./node_modules/ffmpeg-static/ffmpeg"],
  },
  serverExternalPackages: [
    "ffmpeg-static",
    "@blocknote/core",
    "@blocknote/react",
    "@blocknote/server-util",
  ],
  reactCompiler: true,
  reactStrictMode: false,
  async redirects() {
    return [
      ...["", "/posts", "/thoughts", "/system"].map((path) => ({
        source: `/redesign${path}`,
        destination: path || "/",
        permanent: true,
      })),
      {
        source: "/dashboard/images",
        destination: "/dashboard/files",
        permanent: true,
      },
      {
        source: "/dashboard",
        destination: "/dashboard/posts",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
