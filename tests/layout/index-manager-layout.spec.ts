import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Locator, type Page } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const noteCount = 8;
const devices = [
  { name: "iPhone", width: 390, height: 844, mobile: true },
  { name: "folded phone", width: 344, height: 882, mobile: true },
  { name: "unfolded phone", width: 690, height: 829, mobile: true },
  { name: "iPad", width: 820, height: 1180, mobile: true },
  { name: "landscape iPad", width: 1180, height: 820, mobile: true },
  { name: "Mac", width: 1440, height: 900, mobile: false },
];
type ModalKind = "index-manager" | "index-manager-sources";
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
  await page.goto(`about:blank#mobile=${mobile}&count=${noteCount}`);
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
  return dialog;
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as unknown as HarnessWindow).kbccBrowserHarness?.close());
});

async function measureSources(dialog: Locator) {
  return dialog.evaluate((modal) => {
    const panel = modal.querySelector<HTMLElement>(".ent-cc-manager-panel:not([hidden])")!;
    const tabs = modal.querySelector<HTMLElement>(".ent-cc-manager-tabs")!;
    const footer = modal.querySelector<HTMLElement>(".ent-cc-manager-footer")!;
    const last = Array.from(panel.querySelectorAll("p")).at(-1)!;
    const blocks = Array.from(panel.querySelectorAll<HTMLElement>(
      ".ent-cc-manager-diagnostic, strong, p, button, h3, .ent-cc-manager-note, .ent-cc-manager-note-title, .ent-cc-picker-meta",
    ));
    // Only an ancestor of the storage paragraph can scroll it clear of Close.
    // The totals list can scroll separately, even when the rest of the page cannot.
    const scrollers = Array.from(modal.querySelectorAll<HTMLElement>("*")).filter((el) =>
      /^(auto|scroll)$/u.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight);
    const scroller = [...scrollers].reverse().find((el) => el.contains(last));
    const overlaps = new Set<string>();
    function checkBlocks() {
      const boxes = [tabs, ...blocks].map((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect();
        // A clipped row does not paint over the next section or the tabs.
        const clips = scrollers.filter((parent) => parent !== el && parent.contains(el)).map((parent) => parent.getBoundingClientRect());
        return {
          el, left, right,
          top: Math.max(top, ...clips.map((clip) => clip.top)),
          bottom: Math.min(bottom, ...clips.map((clip) => clip.bottom)),
          label: el === tabs ? "tab strip" : el.textContent.trim().slice(0, 36),
        };
      }).filter(({ el, left, right, top, bottom }) => right > left && bottom > top && getComputedStyle(el).visibility === "visible");
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (width > 1 && height > 1) overlaps.add(`${a.label} / ${b.label} (${width.toFixed(1)} × ${height.toFixed(1)} px)`);
        }
      }
    }
    checkBlocks();
    if (scroller && scroller.clientHeight) {
      // Cover intermediate rows too. The browser clamps the last step to the end.
      for (let y = scroller.clientHeight; y < scroller.scrollHeight; y += scroller.clientHeight) {
        scroller.scrollTop = y;
        checkBlocks();
      }
    }
    return {
      overlaps: [...overlaps],
      scroll: scrollers.map((el) => ({
        element: el.className, scrollsStorage: el === scroller, top: el.scrollTop, max: el.scrollHeight - el.clientHeight,
      })),
      lastBottom: last.getBoundingClientRect().bottom,
      footerTop: footer.getBoundingClientRect().top,
      scrollBottom: scroller?.getBoundingClientRect().bottom ?? modal.getBoundingClientRect().bottom,
    };
  });
}

for (const device of devices) {
  test.describe(`Index Manager · ${device.name} ${device.width}×${device.height}`, () => {
    test.use({ hasTouch: device.mobile });
    test.beforeEach(async ({ page }) => openView(page, device));

    if (device.width <= 390) {
      test("Why included keeps text clear of other rows, the tabs and Close", async ({ page }) => {
        const dialog = await openModal(page, "index-manager-sources");
        if (device.name === "iPhone") {
          const insets = await dialog.evaluate((el) => ["top", "bottom"].map((edge) =>
            parseFloat(getComputedStyle(el).getPropertyValue(`--safe-area-inset-${edge}`))));
          expect(insets).toEqual([47, 34]);
        }
        await expect(dialog.getByRole("tab", { name: /^Why included/u, selected: true })).toBeVisible();
        const panel = dialog.getByRole("tabpanel");
        await expect(panel.getByText("Index membership is explicit")).toBeVisible();
        await expect(panel.getByText(/^A note appears only through direct membership/u)).toBeVisible();
        await expect(panel.locator(".ent-cc-manager-sources .ent-cc-manager-note-title")).toHaveText([
          "Direct memberships", "Imported placeholders", "Hidden overrides",
        ]);
        await expect(panel.locator(".ent-cc-manager-source strong")).toHaveText(["Research", "مجلد تجريبي"]);
        await expect(panel.locator(".ent-cc-manager-source p")).toHaveText([
          /^Inherited during upgrade .*folder available\.$/u, /^Linked deliberately .*folder available\.$/u,
        ]);
        await expect(panel.getByRole("button", { name: "Review inherited link…" })).toBeVisible();
        await expect(panel.getByText(/^Grouping root:/u)).toBeVisible();
        await expect(panel.locator("p").last()).toContainText("These paths choose where notes are stored");
        await expect(panel.locator("p").last()).toBeVisible();
        await expect(dialog.locator(".ent-cc-manager-footer").getByRole("button", { name: "Close" })).toBeVisible();

        const layout = await measureSources(dialog);
        const scroll = JSON.stringify(layout.scroll);
        test.info().annotations.push({ type: "Vertical scrollers (px)", description: scroll });
        expect.soft(layout.overlaps, `Intersecting blocks, scrollers ${scroll}`).toEqual([]);
        expect.soft(layout.lastBottom, `Storage must end above Close, scrollers ${scroll}`).toBeLessThanOrEqual(layout.footerTop);
        expect(layout.lastBottom, "Storage must be visible at the end of the scroll").toBeLessThanOrEqual(layout.scrollBottom + 1);
      });
    }

    test("Indexed tabs and Open buttons meet touch sizes or retain Mac dimensions", async ({ page }) => {
      const dialog = await openModal(page, "index-manager");
      await expect(dialog.getByRole("tab", { name: /^Indexed/u, selected: true })).toBeVisible();
      const tabs = dialog.locator(".ent-cc-manager-tab");
      const open = dialog.locator('.ent-cc-manager-list .ent-cc-icon-button[aria-label^="Open "]');
      await expect(tabs).toHaveCount(6);
      await expect(open).toHaveCount(noteCount);
      const sizes = await tabs.or(open).evaluateAll((buttons) => buttons.map((button) => {
        const { width, height } = button.getBoundingClientRect();
        return { tab: button.matches(".ent-cc-manager-tab"), name: button.getAttribute("aria-label") ?? button.textContent, width, height };
      }));
      // Main on Mac has 38 px tabs and 32 × 32 px Open buttons.
      const wrongSize = sizes.filter(({ tab, width, height }) => device.mobile
        ? width < 44 || height < 44
        : tab ? height !== 38 : width !== 32 || height !== 32);
      expect(wrongSize).toEqual([]);
    });
  });
}
