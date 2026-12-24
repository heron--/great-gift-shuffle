import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The pictures are already small WebP files, so skip on-demand optimization.
  images: { unoptimized: true },
};

export default nextConfig;
