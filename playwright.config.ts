import { defineConfig } from "@playwright/test";

// The independent run must retain the smoke JSON, HTML report and trace.
const artifactDir = process.env.npm_lifecycle_event === "test:holdout"
  ? ".verify-artifacts/holdout"
  : ".verify-artifacts";

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  retries: 0,
  workers: 1,
  outputDir: `${artifactDir}/results`,
  reporter: [
    ["list"],
    ["html", { outputFolder: `${artifactDir}/report`, open: "never" }],
    ["json", { outputFile: `${artifactDir}/results.json` }],
  ],
  use: { trace: "on", screenshot: "only-on-failure" },
});
