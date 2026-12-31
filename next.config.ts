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
  redirects: async () =>
    Object.entries(moved).map(([source, destination]) => ({
      source,
      destination,
      permanent: false,
    })),
};

export default nextConfig;
