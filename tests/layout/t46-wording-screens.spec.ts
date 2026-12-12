import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Page } from "@playwright/test";
import type { BrowserHarness } from "../browser/view-harness";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
type Host = Window & { kbccBrowserHarness: BrowserHarness };
const devices = [[390, 844], [344, 882], [690, 829], [820, 1180], [1180, 820], [1440, 900]] as const;
let renderer: string;
let styles: string;

test.beforeAll(async () => {
  const [bundle, host, product] = await Promise.all([
    build({
      entryPoints: [path.join(root, "tests/browser/view-harness.ts")],
      bundle: true, write: false, format: "iife", platform: "browser", target: "es2022",
      alias: { obsidian: path.join(root, "tests/browser/obsidian-browser.ts") },
    }),
    readFile(path.join(root, "tests/browser/host.css"), "utf8"),
    readFile(path.join(root, "styles.css"), "utf8"),
  ]);
  renderer = bundle.outputFiles[0].text;
  styles = host + "\n" + product;
});

async function openView(page: Page, width: number, dir: "ltr" | "rtl" = "ltr") {
  const mobile = width !== 1440;
  await page.goto(`about:blank#mobile=${mobile}&count=8&scenario=index`);
  const classes = `theme-light${mobile ? " is-mobile" : ""}${width === 390 ? " kbcc-browser-iphone" : ""}`;
  await page.setContent(`<!doctype html><html dir="${dir}" lang="${dir === "rtl" ? "ar" : "en"}"><body class="${classes}"><main id="kbcc-view" class="view-content"></main></body></html>`);
  // The emulated iPhone has no native safe area. Supply the same insets as the design sweep.
  const css = width === 390 ? styles.replace(/env\(safe-area-inset-(top|bottom)(?:,\s*0px)?\)/gu,
    (_, edge) => edge === "top" ? "47px" : "34px") + "\n:root { --safe-area-inset-top: 47px; --safe-area-inset-bottom: 34px; }" : styles;
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ content: renderer });
  await expect.poll(() => page.evaluate(() => (window as unknown as Host).kbccBrowserHarness?.ready)).toBe(true);
  await expect(page.locator(".ent-cc-shell")).toBeVisible();
}

async function openModal(page: Page, kind: Parameters<BrowserHarness["openModal"]>[0]) {
  await page.evaluate((name) => (window as unknown as Host).kbccBrowserHarness.openModal(name), kind);
  const dialog = page.locator(".modal[role=dialog]").last();
  await expect(dialog).toBeVisible();
  return dialog;
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as unknown as Host).kbccBrowserHarness?.close());
});

for (const [width, height] of devices) {
  test.describe(`T46 · ${width}×${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width !== 1440 });
    test("Quick append and Why included use the same names as Settings", async ({ page }) => {
      await openView(page, width);
      const append = await openModal(page, "quick-append");
      await expect(append.locator(".modal-title")).toHaveText("Quick append");
      const sources = await openModal(page, "index-manager-sources");
      await expect(sources.locator(".ent-cc-manager-section-title")).toHaveText("Linked index folders");
    });

    for (const dir of ["ltr", "rtl"] as const) {
      test(`taxonomy health shows heading and Library names in ${dir}`, async ({ page }) => {
        await openView(page, width, dir);
        const dialog = await openModal(page, "taxonomy-health");
        const scopes = dialog.locator('[data-taxonomy-kind="duplicate-name"] .ent-cc-taxonomy-scope');
        await expect(scopes).toHaveCount(2);
        const labels = await scopes.allTextContents();
        expect(labels).toEqual(expect.arrayContaining([
          expect.stringContaining(dir === "rtl" ? "عنوان رئيسي تجريبي" : "Sample heading"),
          expect.stringContaining("Reading"),
        ]));
        await expect(dialog).not.toContainText(/(?:index|library)-records:/u);
      });
    }

    test("an empty vault explains how to start organizing", async ({ page }) => {
      await openView(page, width);
      const dialog = await openModal(page, "organizer-empty");
      await expect(dialog.getByText("No Markdown notes are available.", { exact: true })).toBeVisible();
      await expect(dialog.getByText("Create a Markdown note, then reopen Organize.", { exact: true })).toBeVisible();
      await expect(dialog).not.toContainText("Choose notes from the vault tree.");
    });

    test("an unselected populated vault still invites selection", async ({ page }) => {
      await openView(page, width);
      const dialog = await openModal(page, "organizer-unselected");
      await expect(dialog.getByRole("treeitem").first()).toBeVisible();
      await expect(dialog.getByText("Choose notes from the vault tree.", { exact: true })).toBeVisible();
      await expect(dialog).not.toContainText("Create a Markdown note, then reopen Organize.");
    });
  });
}
