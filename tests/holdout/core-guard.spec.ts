import { _electron, expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test("holdout: boot within 10s and complete an independent IPC round trip", async ({}, testInfo) => {
  const started = Date.now();
  const args = ["dist/main/index.js"];
  if (process.env.ELECTRON_DISABLE_SANDBOX === "1") {
    args.push("--no-sandbox", "--disable-gpu-sandbox");
  }
  const app = await _electron.launch({ args, timeout: 10_000 });
  const errors: string[] = [];
  function observe(page: Page) {
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
  }
  app.on("window", observe);
  app.windows().forEach(observe);
  const context = app.context();
  await context.tracing.start({ screenshots: true, snapshots: true });
  let failed = true;
  try {
    const page = await app.firstWindow({ timeout: Math.max(1, 10_000 - (Date.now() - started)) });
    await expect(page.getByTestId("app-version")).toHaveText(/\S+/, {
      timeout: Math.max(1, 10_000 - (Date.now() - started)),
    });
    expect(Date.now() - started).toBeLessThan(10_000);
    const result = await page.evaluate(async () => {
      const version = await window.api.invoke("app:getVersion");
      const before = await window.api.invoke("note:list");
      const created = await window.api.invoke("note:create", "Holdout 独立往返");
      const after = await window.api.invoke("note:list");
      return { version, before, created, after };
    });
    expect(result.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(result.before).toEqual([]);
    expect(result.created.id).toBeTruthy();
    expect(result.created.title).toBe("Holdout 独立往返");
    expect(result.after).toEqual([result.created]);
    await page.screenshot({ path: testInfo.outputPath("verified-holdout.png") });
    // Include buffered startup errors from before launch() returned.
    for (const window of app.windows()) {
      errors.push(...(await window.pageErrors()).map((error) => error.message));
      errors.push(...(await window.consoleMessages()).filter((message) => message.type() === "error").map((message) => message.text()));
    }
    expect(errors).toEqual([]);
    failed = false;
  } finally {
    try {
      if (failed) {
        for (const [index, page] of app.windows().entries()) {
          await page.screenshot({ path: testInfo.outputPath(`failure-${index}.png`) });
        }
      }
      await context.tracing.stop(failed ? { path: testInfo.outputPath("trace.zip") } : {});
    } finally {
      await app.close();
    }
  }
});
