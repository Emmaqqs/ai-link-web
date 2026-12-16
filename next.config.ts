import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,         // Enable gzip/brotli compression in production
  poweredByHeader: false, // Remove X-Powered-By header (security + minor byte savings)

  images: {
    formats: ["image/avif", "image/webp"], // Prioritize AVIF (~30% smaller than WebP)
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },

  async headers() {
    return [
      {
        // Public product landings — serve fresh for 60s, revalidate in background
        source: "/p/:slug*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=3600",
          },
        ],
      },
      {
        // Static assets — immutable caching for 1 year (filenames are hashed by Next.js)
        source: "/:path*.(ico|png|svg|jpg|jpeg|webp|avif|woff2|woff|ttf)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
