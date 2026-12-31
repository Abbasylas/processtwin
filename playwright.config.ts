import { loadEnvConfig } from "@next/env";
import { defineConfig } from "@playwright/test";
import { localMail } from "./tests/local-mail";

loadEnvConfig(process.cwd());
const baseURL = "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/setup.ts",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  use: { baseURL, channel: "msedge", trace: "retain-on-failure" },
  // Uses the last `npm run build`, and the test database instead of yours.
  webServer: {
    command: "pnpm start -p 3100",
    url: baseURL,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "",
      BETTER_AUTH_URL: baseURL,
      ...localMail,
      GOOGLE_CLIENT_ID: "test-client",
      GOOGLE_CLIENT_SECRET: "test-secret",
    },
  },
});
