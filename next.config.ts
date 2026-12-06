import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Auth + SQLite CRUD are request-time. Keep Cache Components off for this
  // learning skeleton so cookies/DB access stay simple.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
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
