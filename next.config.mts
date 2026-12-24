import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "[::1]"],
  cacheComponents: true,
  partialPrefetching: false,
  serverExternalPackages: ["ffmpeg-static", "@blocknote/server-util"],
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
