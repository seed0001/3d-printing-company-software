import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  // Next's dev server blocks cross-origin requests to /_next/* (HMR, JS chunks) by
  // default — without this, anyone loading the app through the Cloudflare tunnel (a
  // random *.trycloudflare.com host each time) gets a page that never hydrates, so
  // every button silently does nothing. Wildcarded so it survives tunnel restarts.
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
