import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabaseUrl.replace(/^http/, "ws");

/**
 * Content Security Policy. Next.js injects inline bootstrap scripts, so
 * `'unsafe-inline'` stays on script-src (a nonce-based CSP would force every
 * page dynamic). Everything else is locked down: no third-party scripts,
 * no plugins, no framing of this app, forms post only to this origin.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseUrl} ${supabaseWs}`.trim(),
  // Inspiration previews embed third-party https sites.
  "frame-src https:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      // Legacy locale prefixes → same path without locale. The bare prefix
      // needs its own rule: `/:path*` with zero segments yields an empty
      // Location header, which browsers treat as a redirect to itself.
      { source: "/:locale(en|fr)", destination: "/", permanent: false },
      {
        source: "/:locale(en|fr)/:path*",
        destination: "/:path*",
        permanent: false,
      },
      // Public registration is closed.
      { source: "/register/:path*", destination: "/login", permanent: false },
    ];
  },
};

export default nextConfig;
