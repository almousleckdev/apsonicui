import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const isDev = process.env.NODE_ENV !== "production";

const devImageHosts = isDev
  ? [
      { protocol: "http" as const, hostname: "localhost", port: "8080", pathname: "/**" },
      { protocol: "http" as const, hostname: "127.0.0.1", port: "8080", pathname: "/**" },
    ]
  : [];

const nextConfig: NextConfig = {
  // Self-contained server bundle (server.js + only the node_modules it needs) for a small container image.
  output: "standalone",
  experimental: {
    proxyClientMaxBodySize: "100mb",
    agentUpgrade: "security",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // The services page uses the visitor's location for the nearest-office map; nothing else is needed.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
          ...(isDev
            ? []
            : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
        ],
      },
      // The page-builder canvas frames the preview route from the same origin; everything else stays unframeable.
      // Later entries win for the same header key.
      {
        source: "/:locale(en|fr|zh)/preview/:path*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
      {
        source: "/preview/:path*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
  async redirects() {
    // /services/locations and /services/parts were hardcoded pages for whole parentType buckets
    // (not single categories), so there's no one category each should now point at; send both to
    // the Services hub instead of 404ing on old links/bookmarks/search results.
    return [
      { source: "/services/locations", destination: "/services", permanent: true },
      { source: "/:locale(fr|zh)/services/locations", destination: "/:locale/services", permanent: true },
      { source: "/services/parts", destination: "/services", permanent: true },
      { source: "/:locale(fr|zh)/services/parts", destination: "/:locale/services", permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.INTERNAL_API_URL || 'http://localhost:8080'}/api/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${process.env.INTERNAL_API_URL || 'http://localhost:8080'}/uploads/:path*`,
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    dangerouslyAllowSVG: true,
    // Optimised SVGs are served sandboxed so embedded script can never run on our origin.
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    contentDispositionType: "attachment",
    remotePatterns: [
      ...devImageHosts,
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.apsonic.africa",
        pathname: "/**",
      },
    ],
  },
  compress: true,
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(nextConfig);
