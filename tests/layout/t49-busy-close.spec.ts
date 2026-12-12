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
  await page.evaluate((name) => (window as unknown as Host).kbccBrowserHarness.openModal(name, true), kind);
  const dialog = page.locator(".modal[role=dialog]").last();
  await expect(dialog).toBeVisible();
  return dialog;
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as unknown as Host).kbccBrowserHarness?.close());
});

function readClose(el: Element) {
  const { opacity, pointerEvents } = getComputedStyle(el);
  return { disabled: (el as HTMLButtonElement).disabled, aria: el.getAttribute("aria-disabled"), opacity, pointerEvents };
}

function expectIdle(state: ReturnType<typeof readClose>) {
  expect(state.disabled).toBe(false);
  expect([null, "false"]).toContain(state.aria);
  expect(state.opacity).toBe("1");
  expect(state.pointerEvents).not.toBe("none");
}

async function finishSave(close: Locator, fail: boolean) {
  // A successful save immediately closes the dialog. Read computed styles while it is still mounted.
  if (!fail) {
    return close.evaluate((el) => {
      const container = el.closest<HTMLElement>(".modal-container")!;
      return new Promise<ReturnType<typeof readClose>>((resolve) => {
        const remove = container.remove.bind(container);
        container.remove = () => {
          const { opacity, pointerEvents } = getComputedStyle(el);
          resolve({ disabled: (el as HTMLButtonElement).disabled, aria: el.getAttribute("aria-disabled"), opacity, pointerEvents });
          remove();
        };
        (window as unknown as Host).kbccBrowserHarness.settleSave(false);
      });
    });
  }
  await close.page().evaluate(() => (window as unknown as Host).kbccBrowserHarness.settleSave(true));
  await expect(close.page().locator(".modal")).not.toHaveAttribute("aria-busy", "true");
  return close.evaluate(readClose);
}

for (const [width, height] of devices) {
  test.describe(`T49 · ${width}×${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width !== 1440 });
    for (const kind of ["note", "quick-append"] as const) {
      for (const fail of [false, true]) {
        test(`${kind} disables and dims Close until save ${fail ? "fails" : "succeeds"}`, async ({ page }) => {
          await openView(page, width);
          const dialog = await openModal(page, kind);
          const close = dialog.locator(".modal-close-button");
          const idle = await close.evaluate(readClose);
          expectIdle(idle);
          const field = kind === "note" ? dialog.getByLabel("note title", { exact: true }) : dialog.locator("textarea");
          await field.fill("Sample entry");
          await dialog.getByRole("button", { name: kind === "note" ? "Create note" : "Append to note", exact: true }).click();
          await expect(dialog).toHaveAttribute("aria-busy", "true");
          const busy = await close.evaluate(readClose);
          const restored = await finishSave(close, fail);
          if (fail) await expect(dialog.locator(".ent-cc-form-error")).toHaveText("Synthetic save failed");
          else await expect(dialog).toHaveCount(0);
          expect.soft(busy).toEqual({ disabled: true, aria: "true", opacity: "0.45", pointerEvents: "none" });
          expectIdle(restored);
        });
      }
    }
  });
}
