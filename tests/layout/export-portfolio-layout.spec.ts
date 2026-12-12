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
type ModalKind = "export" | "portfolio";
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
  await page.goto(`about:blank#mobile=${mobile}&count=8&scenario=export-portfolio`);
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

async function measureFooter(footer: Locator) {
  return footer.evaluate((row) => {
    const modal = row.closest<HTMLElement>('[role="dialog"]')!;
    const content = modal.querySelector<HTMLElement>(".ent-cc-portability-center")!;
    const preview = content.querySelector<HTMLElement>(".ent-cc-portability-summary")!;
    const blocks = Array.from(content.querySelectorAll<HTMLElement>(
      "p, label, .setting-item-info, summary, strong, h3, h4, button",
    )).filter((el) => !row.contains(el) && el.getClientRects().length && getComputedStyle(el).visibility === "visible");

    // Only an ancestor of the final preview can scroll it clear of the actions.
    const clips = [content, ...Array.from(content.querySelectorAll<HTMLElement>("*"))]
      .filter((el) => getComputedStyle(el).overflowY !== "visible");
    const parents = clips.filter((el) => el.contains(preview) && el !== preview);
    const scroller = parents.slice().reverse().find((el) =>
      /^(auto|scroll)$/u.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight);
    if (scroller) scroller.scrollTop = 0;

    // Text clipped by a separate scroll area does not paint behind the footer.
    const bar = row.getBoundingClientRect();
    const overlaps: string[] = [];
    for (const block of blocks) {
      const box = block.getBoundingClientRect();
      const bounds = clips.filter((el) => el !== block && el.contains(block)).map((el) => el.getBoundingClientRect());
      const top = Math.max(bar.top, box.top, ...bounds.map((clip) => clip.top));
      const bottom = Math.min(bar.bottom, box.bottom, ...bounds.map((clip) => clip.bottom));
      const width = Math.min(bar.right, box.right) - Math.max(bar.left, box.left);
      if (width > 1 && bottom - top > 1) {
        overlaps.push(`${block.textContent.trim().slice(0, 42)} (${(bottom - top).toFixed(1)} px)`);
      }
    }

    if (scroller) scroller.scrollTop = scroller.scrollHeight;
    return {
      overlaps,
      scroll: scroller && {
        element: scroller.className, top: scroller.scrollTop, max: scroller.scrollHeight - scroller.clientHeight,
      },
      lastBottom: Math.max(preview.getBoundingClientRect().bottom, ...blocks.map((el) => el.getBoundingClientRect().bottom)),
      footerTop: row.getBoundingClientRect().top,
      scrollBottom: Math.min(modal.getBoundingClientRect().bottom, ...parents.map((el) => el.getBoundingClientRect().bottom)),
    };
  });
}

for (const device of devices) {
  test.describe(`Export and Portfolio · ${device.name} ${device.width}×${device.height}`, () => {
    test.use({ hasTouch: device.mobile });
    test.beforeEach(async ({ page }) => openView(page, device));

    if (device.name === "folded phone") {
      test("Export preview stacks its text without horizontal scrolling", async ({ page }) => {
        const dialog = await openModal(page, "export");
        const content = dialog.locator(".ent-cc-portability-center");
        const preview = content.locator(".ent-cc-portability-summary");
        await expect(preview.locator("strong")).toHaveText("Export preview");
        await expect(preview.locator("strong")).toBeVisible();
        await expect(preview.locator("p")).toHaveCount(3);
        for (const [name, box] of [["Export window", content], ["Export preview", preview]] as const) {
          const size = await box.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
          expect.soft(size.scroll, name).toBeLessThanOrEqual(size.client);
        }
        const headingBottom = await preview.locator("strong").evaluate((el) => el.getBoundingClientRect().bottom);
        const tops = await preview.locator("p").evaluateAll((items) => items.map((el) => el.getBoundingClientRect().top));
        for (const top of tops) expect.soft(top, "Paragraph below Export preview").toBeGreaterThanOrEqual(headingBottom - 1);
      });
    }

    if (["iPhone", "folded phone", "unfolded phone", "landscape iPad"].includes(device.name)) {
      test("Export text clears the footer at rest and at the end of scrolling", async ({ page }) => {
        const dialog = await openModal(page, "export");
        await expect(dialog.locator(".ent-cc-portability-library-note")).toBeVisible();
        await expect(dialog.locator(".ent-cc-portability-summary strong")).toHaveText("Export preview");
        const footer = dialog.locator(".setting-item").last();
        await expect(footer.getByRole("button", { name: "Cancel", exact: true })).toBeVisible();
        await expect(footer.getByRole("button", { name: "Export selected sections", exact: true })).toBeVisible();

        const layout = await measureFooter(footer);
        const scroll = JSON.stringify(layout.scroll ?? "Content fits without scrolling");
        test.info().annotations.push({ type: "Export vertical scroller (px)", description: scroll });
        expect.soft(layout.overlaps, `Text behind footer at rest, scroller ${scroll}`).toEqual([]);
        expect.soft(layout.lastBottom, `Content above footer at end, scroller ${scroll}`).toBeLessThanOrEqual(layout.footerTop);
        expect(layout.lastBottom, "Last content within the scroll area").toBeLessThanOrEqual(layout.scrollBottom + 1);
      });
    }

    for (const kind of ["export", "portfolio"] as const) {
      test(`${kind} tabs meet touch sizes or retain Mac height in both modes`, async ({ page }) => {
        const dialog = await openModal(page, kind);
        const names = kind === "export" ? ["Export", "Import"] : ["Export portfolio", "Import portfolio"];
        const tabs = dialog.locator(".ent-cc-manager-tab");
        for (const [index, name] of names.entries()) {
          if (index === 1) await dialog.getByRole("tab", { name, exact: true }).click();
          await expect(dialog.getByRole("tab", { name, exact: true, selected: true })).toBeVisible();
          await expect(dialog.getByRole("tabpanel", { name, exact: true })).toBeVisible();
          await expect(tabs).toHaveText(names);
          const sizes = await tabs.evaluateAll((buttons) => buttons.map((button) => {
            const { width, height } = button.getBoundingClientRect();
            return { name: button.textContent, width, height };
          }));
          // Both tabs measured 38 px high on Mac in both modes and both engines.
          const wrongSize = sizes.filter(({ width, height }) => device.mobile ? width < 44 || height < 44 : height !== 38);
          expect.soft(wrongSize, `Tab sizes with ${name} selected`).toEqual([]);
        }
      });
    }
  });
}
