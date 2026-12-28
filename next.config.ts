/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
  async headers() {
    return [
      {
        // Immutable cache for Next.js static assets (hashed filenames)
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Short cache for public static files (favicon, images, fonts, txt)
        source: "/:file((?:favicon.*|.*\\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|webmanifest|txt)))",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        // API routes: no caching
        source: "/api/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store",
          },
        ],
      },
      {
        // HTML pages: allow CDN/shared caching with revalidation
        source: "/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=3600, stale-while-revalidate=86400",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "supplementdecoded.com",
          },
        ],
        destination: "https://www.supplementdecoded.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "http://supplementdecoded.com",
          },
        ],
        destination: "https://www.supplementdecoded.com/:path*",
        permanent: true,
      },
      {
        source: "/ingredients/omega 3 fatty acids",
        destination: "/ingredients/omega-3",
        permanent: true,
      },
      {
        source: "/ingredients/omega%203%20fatty%20acids",
        destination: "/ingredients/omega-3",
        permanent: true,
      },
      {
        source: "/ingredients/omega-3-fatty-acids",
        destination: "/ingredients/omega-3",
        permanent: true,
      },
      {
        source: "/how-to-choose-the-best-joint-pain-supplement-safely",
        destination: "/joint-pain/joint-pain-management-guide",
        permanent: true,
      },
      {
        source: "/blog",
        destination: "/category/supplement-safety",
        permanent: true,
      },
      {
        source: "/category/ingredients",
        destination: "/ingredients",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/images/:path*",
        destination: "/api/images/:path*",
      },
    ];
  },
};

export default nextConfig;
