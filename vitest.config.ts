import { loadEnvConfig } from "@next/env";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { localMail } from "./tests/local-mail";

loadEnvConfig(process.cwd());

const alias = { "@": fileURLToPath(new URL(".", import.meta.url)) };
export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: { name: "unit", include: ["lib/**/*.test.ts"] },
      },
      {
        resolve: { alias },
        test: {
          name: "database",
          include: ["tests/**/*.test.ts"],
          globalSetup: "tests/setup.ts",
          // Point the app's own database module at the test database.
          env: {
            DATABASE_URL: process.env.TEST_DATABASE_URL ?? "",
            BETTER_AUTH_URL: "http://localhost:3000",
            ...localMail,
            GOOGLE_CLIENT_ID: "test-client",
            GOOGLE_CLIENT_SECRET: "test-secret",
          },
        },
      },
    ],
  },
});
