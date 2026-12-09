import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
});

const CSP_DIRECTIVES =
  "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://vercel.live https://*.vercel-scripts.com https://apis.google.com https://*.firebaseapp.com https://*.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://vercel.live https://fonts.gstatic.com data:; img-src 'self' http://res.cloudinary.com https://res.cloudinary.com https://vercel.com https://vercel.live https://*.vercel.com https://images.unsplash.com data: blob:; connect-src 'self' https://*.supabase.co https://*.googleapis.com https://*.firebaseio.com https://vercel.live wss://*.vercel.live ws: wss:; worker-src 'self' blob:; frame-ancestors 'none'; frame-src 'self' https://www.google.com https://maps.google.com https://vercel.live https://*.firebaseapp.com;";

const nextConfig: NextConfig = {
  // Zero-Cost Image Optimization: Offload transformations to Cloudinary/Unsplash CDNs
  images: {
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    deviceSizes: [640, 828, 1080, 1440],
    imageSizes: [32, 64, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  compress: true,
  poweredByHeader: false,
  experimental: {
    proxyClientMaxBodySize: "100mb",
  },
  serverExternalPackages: ["canvas"],
  turbopack: {},

  // Serve security headers & static asset cache headers directly from CDN Edge (0 Middleware CPU)
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          { key: "Content-Security-Policy", value: CSP_DIRECTIVES },
        ],
      },
      {
        source: "/(images|ads)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },

  // Intercept expired Supabase email recovery tokens at CDN edge with 0 Lambda CPU
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "query", key: "error_code", value: "otp_expired" }],
        destination: "/auth/forgot-password?error=expired",
        permanent: false,
      },
      {
        source: "/:path*",
        has: [{ type: "query", key: "error", value: "access_denied" }],
        destination: "/auth/forgot-password?error=expired",
        permanent: false,
      },
    ];
  },
};

export default withPWA(nextConfig);
