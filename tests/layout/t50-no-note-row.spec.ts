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

test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as unknown as Host).kbccBrowserHarness?.close());
});

for (const [width, height] of devices) {
  test.describe(`T50 · ${width}×${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width !== 1440 });
    for (const dir of ["ltr", "rtl"] as const) {
      test(`${dir} normal Index rows retain a solid transparent start edge`, async ({ page }) => {
        await openView(page, width, dir);
        const normal = page.locator(".ent-cc-curriculum-row:not(.ent-cc-placeholder-row):not(.is-selected)").first();
        await expect(normal).toBeVisible();
        await expect(normal).toHaveCSS("direction", dir);
        await expect(normal).toHaveCSS("border-inline-start-style", "solid");
        await expect(normal).toHaveCSS("border-inline-start-color", "rgba(0, 0, 0, 0)");
      });

      test(`${dir} No note retains its dashed edge and uses the accent when selected`, async ({ page }) => {
        await openView(page, width, dir);
        const row = page.locator(".ent-cc-curriculum-row.ent-cc-placeholder-row");
        await expect(row).toContainText("No note");
        await expect(row).not.toHaveClass(/is-selected/u);
        await expect(row).toHaveCSS("direction", dir);
        const before = await row.evaluate((el) => getComputedStyle(el).borderInlineStartStyle);
        // Space selects a placeholder. A click would open the actions menu instead.
        await row.locator(".ent-cc-subject-title").press("Space");
        if (await page.locator(".is-inspector-route").count()) await page.locator(".ent-cc-inspector-close").click();
        await expect(row).toHaveClass(/is-selected/u);
        const selected = await row.evaluate((el) => {
          const style = getComputedStyle(el);
          return { style: style.borderInlineStartStyle, color: style.borderInlineStartColor };
        });
        // --interactive-accent in the synthetic light theme is #7952db.
        expect({ before, selected }).toEqual({ before: "dashed", selected: { style: "dashed", color: "rgb(121, 82, 219)" } });
      });
    }
  });
}
