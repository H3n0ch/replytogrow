import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Old links from before the MVP.
  async redirects() {
    return [
      { source: "/discover", destination: "/swipe", permanent: false },
      { source: "/matches", destination: "/network", permanent: false },
      { source: "/my-posts", destination: "/home", permanent: false },
      { source: "/queue", destination: "/home", permanent: false },
      { source: "/founders", destination: "/", permanent: false },
      { source: "/leaderboard", destination: "/", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
