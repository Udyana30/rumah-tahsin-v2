import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/portal/upload",
        destination: "/api/files",
      },
      {
        source: "/api/portal/files",
        destination: "/api/files",
      },
      {
        source: "/api/upload",
        destination: "/api/files",
      },
    ];
  },
  turbopack: {
    resolveAlias: {
      "react-remove-scroll": "./src/lib/remove-scroll-shim.tsx",
    },
  },
};

export default nextConfig;
