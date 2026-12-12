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
  await page.goto(`about:blank#mobile=${mobile}&count=8&scenario=paths`);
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
  test.describe(`T45 · ${width}×${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width !== 1440 });
    if (width === 344 || width === 390 || width === 1440) {
      test("bulk tree reserves space for the first path", async ({ page }) => {
        await openView(page, width);
        const dialog = await openModal(page, "organizer");
        const first = dialog.locator(".ent-cc-note-organizer-tree-path").first();
        await expect(first).toBeVisible();
        const available = await first.evaluate((el) => el.clientWidth);
        // F012 measured 122 px folded, 168 px on iPhone, and 543.33 px on Mac.
        if (width === 1440) expect(Math.abs(available - 543.33)).toBeLessThanOrEqual(1);
        else expect(available).toBeGreaterThanOrEqual(width === 344 ? 122 + 40 : 168);
      });
    }

    test("mixed selected paths align to the same physical start edge in RTL", async ({ page }) => {
      await openView(page, width, "rtl");
      const paths = (await openModal(page, "organizer")).locator(".ent-cc-note-organizer-selected-item > span");
      await expect(paths).toHaveCount(3);
      const edges = await paths.evaluateAll((items) => Object.fromEntries(items.map((item) => {
        const { direction, textAlign } = getComputedStyle(item);
        const start = direction === "ltr" ? "left" : "right";
        const end = direction === "ltr" ? "right" : "left";
        return [item.textContent, textAlign === "start" ? start : textAlign === "end" ? end : textAlign];
      })));
      expect(edges).toEqual({
        "Knowledge Base/مجلد تجريبي/ملاحظة تجريبية ١.md": "left",
        "المعرفة/Sample Folder/Sample note.md": "right",
        "Knowledge Base/Sample Folder/ملاحظة تجريبية.md": "left",
      });
    });
  });
}
