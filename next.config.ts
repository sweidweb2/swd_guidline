import type { NextConfig } from "next";

/** Public images in the project-images bucket of this Supabase project. */
function supabaseImagePatterns() {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return [];
  try {
    const url = new URL(raw);
    return [
      {
        protocol: url.protocol.replace(":", "") as "https" | "http",
        hostname: url.hostname,
        port: url.port,
        pathname: "/storage/v1/object/public/project-images/**",
        search: "",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseImagePatterns(),
  },
  // The pricing guide moved so it isn't confused with /pricings.
  async redirects() {
    return [
      { source: "/pricing", destination: "/pricing-guide", permanent: true },
    ];
  },
};

export default nextConfig;
