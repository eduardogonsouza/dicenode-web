import { defineConfig } from "@playwright/test";

const port = 4175;

export const FAKE_API = "http://api.dicenode.test";

export default defineConfig({
  testDir: "src/tests/e2e",
  testIgnore: "performance.spec.ts",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: `http://localhost:${port}`,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    env: { VITE_API_BASE_URL: FAKE_API },
  },
});
