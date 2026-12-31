import { defineConfig } from "@playwright/test";

const port = 4175;
const baseURL = `http://localhost:${port}`;

export const FAKE_API = "http://api.dicenode.test";

export default defineConfig({
  testDir: "src/tests/e2e",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL,
    storageState: {
      cookies: [],
      origins: [
        { origin: baseURL, localStorage: [{ name: "dicenode-table-tour", value: "true" }] },
      ],
    },
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    env: { VITE_API_BASE_URL: FAKE_API },
  },
});
