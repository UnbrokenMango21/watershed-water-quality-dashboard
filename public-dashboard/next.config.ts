import type { NextConfig } from "next";

// Baseline response hardening. No CSP yet: ArcGIS loads workers and tiles from
// several Esri hosts, so a policy needs its own browser-tested pass.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  output: "standalone",
  poweredByHeader: false,
  // The reviewer console lives on its own origin so reviewer sign-in never shares the public site's.
  async redirects() {
    return [
      { source: "/review", destination: "https://review.watershedwatch.app/review", permanent: false },
      { source: "/review/:path*", destination: "https://review.watershedwatch.app/review/:path*", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  outputFileTracingRoot: __dirname,
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
