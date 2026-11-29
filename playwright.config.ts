import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  retries: 0,
  workers: 1,
  outputDir: ".verify-artifacts/results",
  reporter: [
    ["list"],
    ["html", { outputFolder: ".verify-artifacts/report", open: "never" }],
  ],
  use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
});
