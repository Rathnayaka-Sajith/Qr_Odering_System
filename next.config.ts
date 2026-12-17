import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/admin",
        destination: "/adminlogin",
        permanent: false,
      },
    ];
  },
  allowedDevOrigins: [
    "djhww-192-248-9-141.free.pinggy.net",
    "idiig-192-248-9-141.run.pinggy-free.link"
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "commons.wikimedia.org",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
};

export default nextConfig;
