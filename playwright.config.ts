import { defineConfig, devices } from "@playwright/test";

// Runs against a fresh local copy of the demo on its own port.
export default defineConfig({
  testDir: "e2e", fullyParallel: false, workers: 1, retries: 0, reporter: "list",
  use: { baseURL: "http://localhost:3100", locale: "bn-BD" },
  webServer: [{ command: "npm run db:reset && npx next start -p 3100", url: "http://localhost:3100/api/health", reuseExistingServer: false, // Made-up keys and a stand-in for Google's reply, so no test leaves this computer.
    env: { DATA_DIR: ".data/e2e", GOOGLE_CLIENT_ID: "test-client", GOOGLE_CLIENT_SECRET: "test-secret", NODE_OPTIONS: "--import ./e2e/fake-google.mjs" }, timeout: 60_000 },
  // A second copy with four extra made-up places, so the other tests keep their usual samples.
  { command: "npm run db:reset && npm run db:nearby && npx next start -p 3102", url: "http://localhost:3102/api/health", reuseExistingServer: false, env: { DATA_DIR: ".data/e2e-nearby" }, timeout: 60_000 }],
  projects: [
    { name: "desktop", testIgnore: /nearby/, use: { ...devices["Desktop Chrome"] } },
    { name: "nearby", testMatch: /nearby/, use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3102" } },
  ],
});
