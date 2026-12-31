import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 90000,
  expect: { timeout: 18000 },
  use: {
    baseURL: "http://127.0.0.1:3188",
    viewport: { width: 1200, height: 760 },
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node --import ./e2e/mock-github.mjs scripts/start.mjs",
    env: { PORT: "3188", GITHUB_TOKEN: "" },
    url: "http://127.0.0.1:3188",
    timeout: 90000,
    reuseExistingServer: false,
  },
});
