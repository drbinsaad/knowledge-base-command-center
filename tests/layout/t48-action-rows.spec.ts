import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Locator, type Page } from "@playwright/test";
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
  await page.goto(`about:blank#mobile=${mobile}&count=8&scenario=export-portfolio`);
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

async function measureFooter(row: Locator) {
  const cancel = row.locator("button", { hasText: /^Cancel$/u });
  await expect(cancel).toBeVisible();
  return row.evaluate((el) => {
    const button = Array.from(el.querySelectorAll("button")).find((item) => item.textContent === "Cancel")!;
    const style = getComputedStyle(button);
    const footer = getComputedStyle(el);
    // In a host Setting, the control group owns the gap and the outer row owns the padding.
    return {
      button: {
        background: style.backgroundColor, borderWidth: style.borderWidth, borderStyle: style.borderStyle,
        borderColor: style.borderColor, minHeight: style.minHeight, height: button.getBoundingClientRect().height,
      },
      gap: getComputedStyle(button.parentElement!).gap, top: footer.paddingTop, bottom: parseFloat(footer.paddingBottom),
    };
  });
}

for (const [width, height] of devices) {
  test.describe(`T48 · ${width}×${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width !== 1440 });
    test("Cancel has one bordered secondary style and the action rows retain their safe area", async ({ page }) => {
      await openView(page, width);
      const windows = [
        ["attachment-import", ".ent-cc-attachment-footer"],
        ["clear-device-local-data", ".ent-cc-sync-recovery-actions"],
        ["portfolio", ".ent-cc-portfolio-footer"],
        ["portfolio-import", ".ent-cc-portfolio-footer"],
        ["taxonomy-repair", ".ent-cc-taxonomy-preview-actions"],
        ["library-profile-editor", ".ent-cc-library-profile-footer"],
        ["export", ".ent-cc-portability-center > .setting-item"],
        ["organizer", ".ent-cc-note-organizer-footer"],
      ] as const;
      let reference: Awaited<ReturnType<typeof measureFooter>>["button"] | undefined;
      for (const [kind, selector] of windows) {
        await test.step(kind, async () => {
          const dialog = await openModal(page, kind === "portfolio-import" ? "portfolio" : kind);
          if (kind === "portfolio-import") {
            await dialog.getByRole("tab", { name: "Import portfolio" }).click();
            await expect(dialog.getByRole("tabpanel", { name: "Import portfolio" })).toBeVisible();
          }
          const row = dialog.locator(selector).filter({ has: page.locator("button", { hasText: /^Cancel$/u }) });
          await expect(row).toHaveCount(1);
          const { button, gap, top, bottom } = await measureFooter(row);
          reference ??= button;
          expect.soft(button, kind).toEqual(reference);
          expect.soft(button, kind).toMatchObject({
            background: "rgb(255, 255, 255)", borderWidth: "1px", borderStyle: "solid",
          });
          if (width === 390 || width === 1440) {
            expect.soft({ gap, top }, kind).toEqual({ gap: "8px", top: "10px" });
          }
          if (width === 390) expect.soft(bottom, kind).toBeGreaterThanOrEqual(34);
        });
      }
    });
  });
}
