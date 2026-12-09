import { defineConfig } from "@playwright/test";
const crossBrowser = process.env.ACX_CROSS_BROWSER === "1";
const port = crossBrowser ? 4185 : 4173;
const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  use: {
    baseURL,
  },
  projects: crossBrowser
    ? [
        { name: "firefox", use: { browserName: "firefox" } },
        { name: "webkit", use: { browserName: "webkit" } },
      ]
    : [
        {
          name: "chromium",
          use: {
            browserName: "chromium",
            launchOptions: { executablePath: process.env.ACX_BROWSER_PATH },
          },
        },
      ],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
