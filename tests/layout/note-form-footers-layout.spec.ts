import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Locator, type Page } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const devices = [
  { name: "iPhone", width: 390, height: 844, mobile: true },
  { name: "folded phone", width: 344, height: 882, mobile: true },
  { name: "unfolded phone", width: 690, height: 829, mobile: true },
  { name: "iPad", width: 820, height: 1180, mobile: true },
  { name: "landscape iPad", width: 1180, height: 820, mobile: true },
  { name: "Mac", width: 1440, height: 900, mobile: false },
];
const windows = [
  { kind: "note", action: "Create note" },
  { kind: "topic-editor", action: "Create in Topic Inbox" },
  { kind: "quick-append", action: "Append to note" },
  { kind: "legacy-review", action: "Apply review & unlink" },
] as const;
type ModalKind = typeof windows[number]["kind"];
type HarnessWindow = Window & { kbccBrowserHarness: { ready: boolean; openModal(kind: ModalKind): void; close(): Promise<void> } };
let rendererBundle: string;
let productStyles: string;
let hostStyles: string;

test.beforeAll(async () => {
  const [bundle, styles, host] = await Promise.all([
    build({
      entryPoints: [path.join(root, "tests/browser/view-harness.ts")],
      bundle: true, write: false, format: "iife", platform: "browser", target: "es2022",
      alias: { obsidian: path.join(root, "tests/browser/obsidian-browser.ts") },
    }),
    readFile(path.join(root, "styles.css"), "utf8"),
    readFile(path.join(root, "tests/browser/host.css"), "utf8"),
  ]);
  rendererBundle = bundle.outputFiles[0].text;
  productStyles = styles;
  hostStyles = host;
});

async function openView(page: Page, { name, width, height, mobile }: typeof devices[number]): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto(`about:blank#mobile=${mobile}&count=8`);
  const classes = `theme-light${mobile ? " is-mobile" : ""}${name === "iPhone" ? " kbcc-browser-iphone" : ""}`;
  await page.setContent(`<!doctype html><html lang="en"><body class="${classes}"><main id="kbcc-view" class="view-content"></main></body></html>`);
  await page.addStyleTag({ content: hostStyles });
  await page.addStyleTag({ content: productStyles });
  await page.addScriptTag({ content: rendererBundle });
  await expect.poll(() => page.evaluate(() => (window as unknown as HarnessWindow).kbccBrowserHarness?.ready)).toBe(true);
  await expect(page.locator(".ent-cc-shell")).toBeVisible();
}

async function openModal(page: Page, kind: ModalKind): Promise<Locator> {
  await page.evaluate((value) => (window as unknown as HarnessWindow).kbccBrowserHarness.openModal(value), kind);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.evaluate(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))));
  if (page.viewportSize()?.width === 390) {
    const insets = await dialog.evaluate((el) => ["top", "bottom"].map((edge) =>
      parseFloat(getComputedStyle(el).getPropertyValue(`--safe-area-inset-${edge}`))));
    expect(insets).toEqual([47, 34]);
  }
  return dialog;
}



test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as unknown as HarnessWindow).kbccBrowserHarness?.close());
});

const phones = ["iPhone", "folded phone", "unfolded phone"];

// The bar is the sticky footer (forms) or the sticky pager (Legacy index review).
const barSelector = (kind: ModalKind) => kind === "legacy-review" ? ".ent-cc-legacy-review-pagination" : ".ent-cc-modal-footer";

async function measure(dialog: Locator, kind: ModalKind) {
  return dialog.locator(barSelector(kind)).first().evaluate((bar) => {
    const modal = bar.closest<HTMLElement>('[role="dialog"]')!;
    const content = modal.querySelector<HTMLElement>(".modal-content")!;
    const everything = Array.from(content.querySelectorAll<HTMLElement>("*"));
    const clips = [modal, content, ...everything].filter((el) => getComputedStyle(el).overflowY !== "visible");
    const visible = (el: HTMLElement) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";
    const fields = everything.filter((el) => visible(el) && !bar.contains(el) && !el.contains(bar)
      && el.matches("input, textarea, select, button, label, .setting-item-info, .ent-cc-legacy-review-candidate-text, .ent-cc-legacy-review-candidate-path"));
    const scrollers = clips.filter((el) => /^(auto|scroll)$/u.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight);

    function painted(el: Element) {
      let { top, bottom, left, right } = el.getBoundingClientRect();
      for (const clip of clips) {
        if (clip === el || !clip.contains(el)) continue;
        const box = clip.getBoundingClientRect();
        top = Math.max(top, box.top); bottom = Math.min(bottom, box.bottom);
        left = Math.max(left, box.left); right = Math.min(right, box.right);
      }
      return { top, bottom, left, right };
    }
    function overlaps(): string[] {
      const barBox = painted(bar);
      const found: string[] = [];
      for (const field of fields) {
        const box = painted(field);
        const height = Math.min(barBox.bottom, box.bottom) - Math.max(barBox.top, box.top);
        const width = Math.min(barBox.right, box.right) - Math.max(barBox.left, box.left);
        if (width > 1 && height > 1) {
          found.push(`${field.tagName} ${(field.getAttribute("aria-label") || field.textContent || "").trim().slice(0, 40)} (${height.toFixed(1)} px)`);
        }
      }
      return found;
    }

    const contentBox = content.getBoundingClientRect();
    const barRect = bar.getBoundingClientRect();
    for (const scroller of scrollers) scroller.scrollTop = 0;
    const atRest = overlaps();
    return {
      atRest,
      scrollers: scrollers.map((el) => el.className),
      sideways: Math.max(...[modal, content, ...scrollers].map((el) => el.scrollWidth - el.clientWidth)),
      barLeftOut: contentBox.left - barRect.left,
      barRightOut: barRect.right - contentBox.right,
    };
  });
}

for (const device of devices) {
  test.describe(`Note forms and legacy review · ${device.name} ${device.width}×${device.height}`, () => {
    test.use({ hasTouch: device.mobile });
    test.beforeEach(async ({ page }) => openView(page, device));

    for (const { kind, action } of windows) {
      if (kind !== "legacy-review") test(`${kind} footer stays inside the form, with no sideways scroll`, async ({ page }) => {
        const dialog = await openModal(page, kind);
        await expect(dialog.getByRole("button", { name: action, exact: true })).toBeVisible();
        const layout = await measure(dialog, kind);
        expect.soft(layout.sideways, "Scroll width above client width (px)").toBeLessThanOrEqual(0);
        expect.soft(layout.barLeftOut, "Footer past the form, left (px)").toBeLessThanOrEqual(0.5);
        expect.soft(layout.barRightOut, "Footer past the form, right (px)").toBeLessThanOrEqual(0.5);
      });

      if (device.mobile && !phones.includes(device.name) && kind !== "legacy-review") continue;
      if (kind === "note" || kind === "quick-append") continue; // Already clear on main; covered by the test above.
      test(`${kind} fields and text are not behind the ${kind === "legacy-review" ? "pager" : "footer"} at rest`, async ({ page }) => {
        const dialog = await openModal(page, kind);
        await expect(dialog.getByRole("button", { name: action, exact: true })).toBeVisible();
        if (kind === "legacy-review") await expect(dialog.getByText("Legacy/Sample.md", { exact: true })).toBeVisible();
        const layout = await measure(dialog, kind);
        const scroll = JSON.stringify(layout.scrollers);
        test.info().annotations.push({ type: `${kind} vertical scrollers`, description: scroll });
        expect(layout.atRest, `Covered at rest, scrollers ${scroll}`).toEqual([]);
      });
    }
  });
}
