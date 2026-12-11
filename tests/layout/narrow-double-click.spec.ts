import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Page } from "@playwright/test";
import type { NoteOpeningHarness } from "../browser/note-opening-harness";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let bundle: string;
let styles: string;
test.use({ hasTouch: true });
test.beforeAll(async () => {
  const [built, host, product] = await Promise.all([
    build({ entryPoints: [path.join(root, "tests/browser/note-opening-harness.ts")], bundle: true, write: false,
      format: "iife", platform: "browser", target: "es2022", alias: { obsidian: path.join(root, "tests/browser/obsidian-browser.ts") } }),
    readFile(path.join(root, "tests/browser/host.css"), "utf8"),
    readFile(path.join(root, "styles.css"), "utf8"),
  ]);
  bundle = built.outputFiles[0]?.text ?? "";
  styles = `${host}\n${product}\n[hidden] { display: none !important; }`;
});

async function openScene(page: Page, mobile: boolean) {
  await page.setViewportSize({ width: mobile ? 390 : 600, height: 844 });
  await page.goto(`about:blank#mobile=${mobile}&count=8`);
  await page.setContent(`<!doctype html><html><body class="theme-light ${mobile ? "is-mobile" : ""}"><main id="kbcc-view" class="view-content"></main></body></html>`);
  await page.addStyleTag({ content: styles });
  await page.addScriptTag({ content: bundle });
  await page.waitForFunction(() => (window as unknown as { kbccNoteOpening: NoteOpeningHarness }).kbccNoteOpening.ready);
  await page.locator('.ent-cc-search-box input[type="search"]').fill("Research note 003");
  return page.locator(".ent-cc-subject-title").filter({ hasText: "Research note 003" }).first();
}

for (const mobile of [true, false]) {
  test(`narrow mobile=${mobile}: second pointer click cannot reach details`, async ({ page }) => {
    const title = await openScene(page, mobile);
    await expect(title).toBeVisible();
    await page.clock.setFixedTime(new Date("2026-01-01T00:00:00Z"));
    const bounds = await title.boundingBox();
    if (!bounds) throw new Error("Missing title bounds");
    const point = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    // Keep a fixed pointer position across the list-to-details replacement.
    await page.mouse.click(point.x, point.y);
    await page.evaluate(({ x, y }) => {
      const inspector = document.querySelector<HTMLElement>(".ent-cc-inspector");
      if (!inspector) throw new Error("Missing details");
      const probe = inspector.createEl("button");
      probe.textContent = "Synthetic details control";
      Object.assign(probe.style, { position: "fixed", left: `${x - 10}px`, top: `${y - 10}px`, width: "20px", height: "20px", zIndex: "9999" });
      probe.addEventListener("click", () => { document.body.dataset.strayClicks = "1"; });
      probe.addEventListener("dblclick", () => { document.body.dataset.strayDoubleClicks = "1"; });
    }, point);
    // The second half of a real double-click: one press with click count 2 at the same point.
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    await expect(page.getByRole("button", { name: "Open note", exact: true })).toBeVisible();
    await expect(page.locator(".modal")).toHaveCount(0);
    expect(await page.evaluate(() => [document.body.dataset.strayClicks, document.body.dataset.strayDoubleClicks])).toEqual([undefined, undefined]);
    expect(await page.evaluate(() => (window as unknown as { kbccNoteOpening: NoteOpeningHarness }).kbccNoteOpening.state().openCount)).toBe(0);
    await page.clock.setFixedTime(new Date("2026-01-01T00:00:00.550Z"));
    await page.getByRole("button", { name: "Open note", exact: true }).tap();
    await expect(page.getByRole("region", { name: "Synthetic note tab" })).toBeVisible();
  });

  for (const key of ["Enter", "Space"]) {
    test(`narrow mobile=${mobile}: immediate keyboard ${key} still opens the note`, async ({ page }) => {
      const title = await openScene(page, mobile);
      await expect(title).toBeVisible();
      await page.clock.setFixedTime(new Date("2026-01-01T00:00:00Z"));
      await title.click();
      await page.getByRole("button", { name: "Open note", exact: true }).press(key);
      await expect(page.getByRole("region", { name: "Synthetic note tab" })).toBeVisible();
      expect(await page.evaluate(() => (window as unknown as { kbccNoteOpening: NoteOpeningHarness }).kbccNoteOpening.state().openCount)).toBe(1);
    });
  }
}
