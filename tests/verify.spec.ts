import { _electron, expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test("note-create: create a note through the desktop UI", async ({}, testInfo) => {
  const args = ["dist/main/index.js"];
  if (process.env.ELECTRON_DISABLE_SANDBOX === "1") {
    args.push("--no-sandbox", "--disable-gpu-sandbox");
  }
  const app = await _electron.launch({ args });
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
    const page = await app.firstWindow();
    await expect(page.getByTestId("app-version")).toHaveText(/\S+/);
    const input = page.getByTestId("note-title-input");
    const createButton = page.getByTestId("create-note-btn");
    await expect(input).toBeEnabled();
    await expect(createButton).toBeDisabled();
    await input.fill("   ");
    await expect(createButton).toBeDisabled();
    const noteTitle = "验证真实 IPC 创建笔记";
    await input.fill(noteTitle);
    await expect(createButton).toBeEnabled();
    await createButton.click();
    await expect(page.getByTestId("note-list")).toContainText(noteTitle);
    const item = page.getByTestId("note-list").getByRole("listitem").filter({ hasText: noteTitle });
    await item.getByTestId("note-delete-btn").click();
    await expect(page.getByTestId("note-list")).not.toContainText(noteTitle);
    await page.screenshot({ path: testInfo.outputPath("verified-main-flow.png") });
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
