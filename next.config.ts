import type { NextConfig } from "next";

const isMockMode = process.env.NEXT_PUBLIC_API_MODE === "mock";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
<<<<<<< HEAD
  images: {
    unoptimized: isMockMode,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
=======
>>>>>>> origin/main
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
