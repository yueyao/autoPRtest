import { _electron, expect, test } from "@playwright/test";
import type { ConsoleMessage } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

test("note-create: create a note through the desktop UI", async ({}, testInfo) => {
  const args = ["dist/main/index.js"];
  if (process.env.ELECTRON_DISABLE_SANDBOX === "1") {
    args.push("--no-sandbox", "--disable-gpu-sandbox");
  }
  const screenshots = path.resolve(".verify-artifacts", "screenshots");
  fs.mkdirSync(screenshots, { recursive: true });
  const started = performance.now();
  const app = await _electron.launch({ args });
  const context = app.context();
  const errors: string[] = [];
  const warnings: string[] = [];
  function observe(message: ConsoleMessage) {
    if (message.type() === "error") errors.push(message.text());
    if (message.type() === "warning") warnings.push(message.text());
  }
  context.on("weberror", (event) => errors.push(event.error().message));
  // Buffered messages are separate objects. Use their event time to count each once.
  const listeningSince = Date.now();
  context.on("console", (message) => {
    if (message.timestamp() > listeningSince) observe(message);
  });
  let failed = true;
  try {
    const page = await app.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    const bootMs = Math.round(performance.now() - started);
    testInfo.annotations.push({ type: "metric", description: `首屏启动耗时: ${bootMs}ms` });
    await context.tracing.start({ screenshots: true, snapshots: true });
    await expect(page.getByTestId("app-version")).toHaveText(/\S+/);
    const input = page.getByTestId("note-title-input");
    const createButton = page.getByTestId("create-note-btn");
    await expect(input).toBeEnabled();
    await expect(createButton).toBeDisabled();
    await page.screenshot({ path: path.join(screenshots, "01-initial.png") });
    await input.fill("   ");
    await expect(createButton).toBeDisabled();
    const noteTitle = "验证真实 IPC 创建笔记";
    await input.fill(noteTitle);
    await expect(createButton).toBeEnabled();
    await createButton.click();
    await expect(page.getByTestId("note-list")).toContainText(noteTitle);
    await page.screenshot({ path: path.join(screenshots, "02-after-create.png") });
    const item = page.getByTestId("note-list").getByRole("listitem").filter({ hasText: noteTitle });
    await item.getByTestId("note-delete-btn").click();
    await expect(page.getByTestId("note-list")).not.toContainText(noteTitle);
    await page.screenshot({ path: testInfo.outputPath("verified-main-flow.png") });
    // Include messages emitted before the live listener was installed.
    for (const window of app.windows()) {
      errors.push(...(await window.pageErrors()).map((error) => error.message));
      (await window.consoleMessages()).filter(message => message.timestamp() <= listeningSince).forEach(observe);
    }
    expect(errors).toEqual([]);
    failed = false;
  } finally {
    testInfo.annotations.push({ type: "metric", description: `控制台 Warning 数: ${warnings.length}` });
    try {
      if (failed) {
        for (const [index, page] of app.windows().entries()) {
          await page.screenshot({ path: testInfo.outputPath(`failure-${index}.png`) });
        }
      }
    } finally {
      try {
        const trace = testInfo.outputPath("electron-trace.zip");
        await context.tracing.stop({ path: trace });
        if (fs.existsSync(trace)) await testInfo.attach("trace", { path: trace });
      } finally {
        await app.close();
      }
    }
  }
});
