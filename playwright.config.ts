import { defineConfig, devices } from "@playwright/test";

// Runs against a fresh local copy of the demo on its own port.
export default defineConfig({
  testDir: "e2e", fullyParallel: false, workers: 1, retries: 0, reporter: "list",
  use: { baseURL: "http://localhost:3100", locale: "bn-BD" },
  webServer: { command: "npm run db:reset && npx next start -p 3100", url: "http://localhost:3100/api/health", reuseExistingServer: false, env: { DATA_DIR: ".data/e2e" }, timeout: 60_000 },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
});
