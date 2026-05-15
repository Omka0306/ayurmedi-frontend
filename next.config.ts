import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/proxy/auth/:path*", destination: `${process.env.NEXT_PUBLIC_AUTH_API_URL}/:path*` },
      { source: "/proxy/core/:path*", destination: `${process.env.NEXT_PUBLIC_CORE_API_URL}/:path*` },
      { source: "/proxy/clinical/:path*", destination: `${process.env.NEXT_PUBLIC_CLINICAL_API_URL}/:path*` },
      { source: "/proxy/billing/:path*", destination: `${process.env.NEXT_PUBLIC_BILLING_API_URL}/:path*` },
      { source: "/proxy/reports/:path*", destination: `${process.env.NEXT_PUBLIC_REPORTS_API_URL}/:path*` },
      { source: "/proxy/therapy/:path*", destination: `${process.env.NEXT_PUBLIC_THERAPY_API_URL}/:path*` },
    ];
  },
};

export default nextConfig;
