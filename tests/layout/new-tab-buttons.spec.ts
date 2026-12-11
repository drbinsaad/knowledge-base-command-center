import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test } from "@playwright/test";
import type { NewTabButtonsHarness } from "../browser/new-tab-buttons-harness";

declare global { interface Window { newTabButtonsHarness: NewTabButtonsHarness } }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let bundle: string;
test.beforeAll(async () => {
  const result = await build({ entryPoints: [path.join(root, "tests/browser/new-tab-buttons-harness.ts")], bundle: true, write: false,
    format: "iife", platform: "browser", target: "es2022", alias: { obsidian: path.join(root, "tests/browser/obsidian-browser.ts") } });
  bundle = result.outputFiles[0]?.text ?? "";
});
for (const width of [390, 900]) test(`new tab buttons survive real host rebuilds at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await page.goto("about:blank"); await page.setContent("<!doctype html><html><body></body></html>");
  await page.addScriptTag({ content: bundle });
  const buttons = page.locator("#valid .kbcc-new-tab-action");
  await expect(buttons).toHaveCount(0);
  await page.evaluate(() => window.newTabButtonsHarness.enable(true));
  await expect(buttons).toHaveCount(2);
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => window.newTabButtonsHarness.rebuild());
    await expect(buttons).toHaveCount(2);
    await expect(page.locator("#valid .empty-state-action-list > div")).toHaveText(["Knowledge base", "Quick entry", "New note", "New base"]);
  }
  await expect(page.locator("#wrong-type .kbcc-new-tab-action, #wrong-shape .kbcc-new-tab-action")).toHaveCount(0);
  for (const label of ["Knowledge base", "Quick entry"]) {
    const button = page.getByRole("button", { name: label, exact: true });
    await button.click(); await button.press("Enter"); await button.press("Space"); await button.press("Escape");
  }
  expect(await page.evaluate(() => window.newTabButtonsHarness.calls)).toEqual([3, 3]);
  await page.evaluate(() => window.newTabButtonsHarness.enable(false));
  await expect(page.locator(".kbcc-new-tab-action")).toHaveCount(0);
  await page.evaluate(() => window.newTabButtonsHarness.rebuild());
  await expect(page.locator(".kbcc-new-tab-action")).toHaveCount(0);
});
