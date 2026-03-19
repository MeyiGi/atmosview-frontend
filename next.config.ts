import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 15 + webpack 5 natively supports:
  //   new Worker(new URL('./grid.worker.ts', import.meta.url))
  // No extra configuration needed for Web Workers.

  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "8000" },
    ],
  },
};

export default nextConfig;
