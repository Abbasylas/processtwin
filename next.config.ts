import type { NextConfig } from "next";

// Addresses from the earlier version of the app.
const moved: Record<string, string> = {
  "/welcome": "/",
  "/onboarding": "/sign-up",
  "/docs": "/help",
  "/simulations": "/projects",
  "/scenarios": "/projects",
  "/automations": "/projects",
  "/reports": "/projects",
  "/analytics": "/projects",
};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        {
          // Stops other sites from framing the app or redirecting its forms.
          key: "Content-Security-Policy",
          value:
            "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
        },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
  redirects: async () =>
    Object.entries(moved).map(([source, destination]) => ({
      source,
      destination,
      permanent: false,
    })),
};

export default nextConfig;
