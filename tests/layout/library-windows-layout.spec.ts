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
  { kind: "library-profile-editor", action: "Save profile", last: ".ent-cc-library-profile-summary" },
  { kind: "create-base", action: "Create and switch", last: ".ent-cc-base-scope-warning" },
  { kind: "manage-bases", action: "Close", last: ".ent-cc-base-manager-row" },
  { kind: "manage-libraries", action: "Close", last: ".ent-cc-library-manager-row" },
  { kind: "manage-library-profiles", action: "Close", last: ".ent-cc-library-profile-row" },
  { kind: "library-settings", action: "Close", last: ".ent-cc-library-settings-panel" },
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

async function measureFooter(footer: Locator, lastSelector: string) {
  return footer.evaluate((row, selector) => {
    const modal = row.closest<HTMLElement>('[role="dialog"]')!;
    const content = modal.querySelector<HTMLElement>(".modal-content")!;
    const last = Array.from(content.querySelectorAll<HTMLElement>(selector)).at(-1)!;
    const controls = Array.from(content.querySelectorAll<HTMLElement>(
      "input, textarea, select, button, label, .setting-item-info",
    )).filter((el) => !row.contains(el) && el.getClientRects().length && getComputedStyle(el).visibility === "visible");

    // The final summary, warning or row may scroll separately from the footer.
    const clips = [modal, content, ...Array.from(content.querySelectorAll<HTMLElement>("*"))]
      .filter((el) => getComputedStyle(el).overflowY !== "visible");
    const parents = clips.filter((el) => el !== last && el.contains(last));
    const scroller = parents.slice().reverse().find((el) =>
      /^(auto|scroll)$/u.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight);
    if (scroller) scroller.scrollTop = 0;

    // Intersect each box with its own scroll clips before comparing painted areas.
    function paintedBox(el: Element) {
      let { top, bottom, left, right } = el.getBoundingClientRect();
      for (const clip of clips) {
        if (clip === el || !clip.contains(el)) continue;
        const box = clip.getBoundingClientRect();
        top = Math.max(top, box.top);
        bottom = Math.min(bottom, box.bottom);
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }
      return { top, bottom, left, right };
    }

    const bar = paintedBox(row);
    const overlaps: string[] = [];
    for (const control of controls) {
      const box = paintedBox(control);
      const height = Math.min(bar.bottom, box.bottom) - Math.max(bar.top, box.top);
      const width = Math.min(bar.right, box.right) - Math.max(bar.left, box.left);
      if (width > 1 && height > 1) {
        const name = control.getAttribute("aria-label") || control.textContent.trim().slice(0, 42);
        overlaps.push(`${control.tagName} ${name} (${height.toFixed(1)} px)`);
      }
    }

    if (scroller) scroller.scrollTop = scroller.scrollHeight;
    return {
      overlaps,
      scroll: scroller && {
        element: scroller.className, top: scroller.scrollTop, max: scroller.scrollHeight - scroller.clientHeight,
      },
      lastBottom: Math.max(last.getBoundingClientRect().bottom, ...controls.map((el) => el.getBoundingClientRect().bottom)),
      footerTop: row.getBoundingClientRect().top,
      scrollBottom: Math.min(modal.getBoundingClientRect().bottom, ...parents.map((el) => el.getBoundingClientRect().bottom)),
      overhang: Math.max(...[content, ...parents].map((el) => el.scrollWidth - el.clientWidth)),
    };
  }, lastSelector);
}

for (const device of devices) {
  test.describe(`Library and knowledge-base windows · ${device.name} ${device.width}×${device.height}`, () => {
    test.use({ hasTouch: device.mobile });
    test.beforeEach(async ({ page }) => openView(page, device));

    for (const { kind, action, last } of windows) {
      const phone = ["iPhone", "folded phone", "unfolded phone"].includes(device.name);
      if (device.mobile && !(phone && ["library-profile-editor", "create-base", "manage-bases"].includes(kind))) continue;

      test(`${kind} controls clear the footer at rest and at the end of scrolling`, async ({ page }) => {
        const dialog = await openModal(page, kind);
        const footer = kind === "library-profile-editor" ? dialog.locator(".ent-cc-library-profile-footer")
          : kind === "library-settings" ? dialog.locator(".ent-cc-library-settings-footer")
            : dialog.locator(".modal-content .setting-item").last();
        await expect(footer.getByRole("button", { name: action, exact: true })).toBeVisible();
        await expect(dialog.locator(last).last()).toBeVisible();
        if (kind === "library-profile-editor") {
          await expect(dialog.getByRole("checkbox", { name: "Override template" })).toBeVisible();
        } else if (kind === "create-base") {
          await expect(dialog.getByRole("textbox", { name: "Default new-note folder" })).toBeVisible();
        } else if (kind === "manage-bases") {
          await expect(dialog.locator(".ent-cc-base-manager-row.is-active")).toBeVisible();
          await expect(dialog.locator(last).last().getByRole("button", { name: "Restore" })).toBeVisible();
        }

        const layout = await measureFooter(footer, last);
        const scroll = JSON.stringify(layout.scroll ?? "Content fits without scrolling");
        test.info().annotations.push({ type: `${kind} vertical scroller (px)`, description: scroll });
        expect.soft(layout.overlaps, `Controls behind footer at rest, scroller ${scroll}`).toEqual([]);
        expect.soft(layout.lastBottom, `Content above footer at end, scroller ${scroll}`).toBeLessThanOrEqual(layout.footerTop);
        expect.soft(layout.lastBottom, "Last content within the scroll area").toBeLessThanOrEqual(layout.scrollBottom + 1);
        if (!device.mobile) expect(layout.overhang, "Horizontal overflow on Mac").toBeLessThanOrEqual(1);
      });
    }

    if (device.name === "folded phone" || !device.mobile) {
      test("Delete permanently fits the archived library's last action", async ({ page }) => {
        const dialog = await openModal(page, "manage-libraries");
        const archived = dialog.locator(".ent-cc-library-manager-row.is-archived");
        await expect(archived).toContainText("Archived reading");
        const button = archived.locator(".ent-cc-library-manager-actions > button:last-child:nth-child(odd)");
        await expect(button).toHaveAccessibleName("Delete permanently");
        await expect(button.locator("span:last-child")).toHaveText("Delete permanently");
        await expect(button.locator("span:last-child")).toBeVisible();
        await expect(button.locator("svg")).toBeVisible();
        const fit = await button.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const actions = el.parentElement!;
          const style = getComputedStyle(actions);
          const contentWidth = actions.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          const parts = Array.from(el.querySelectorAll("span:last-child, svg")).map((part) => {
            const rect = part.getBoundingClientRect();
            return {
              name: part.tagName,
              overhang: Math.max(box.left - rect.left, rect.right - box.right, box.top - rect.top, rect.bottom - box.bottom),
            };
          });
          return { parts, scroll: el.scrollWidth, client: el.clientWidth, width: box.width, contentWidth };
        });
        for (const part of fit.parts) expect.soft(part.overhang, part.name).toBeLessThanOrEqual(1);
        expect.soft(fit.scroll).toBeLessThanOrEqual(fit.client);
        if (device.mobile) expect(fit.width, "Spans both columns").toBeGreaterThanOrEqual(0.9 * fit.contentWidth);
      });
    }

    test("Active and archived library profile actions are fully opaque", async ({ page }) => {
      const dialog = await openModal(page, "manage-library-profiles");
      for (const name of ["Reading", "Archived reading"]) {
        const row = dialog.locator(".ent-cc-library-profile-row").filter({ has: page.getByText(name, { exact: true }) });
        const button = row.getByRole("button");
        await expect(button).toHaveText(/^(Configure|Edit)…$/u);
        await expect(button).toBeEnabled();
        const opacity = await button.evaluate((el) => {
          let product = 1;
          for (let node: Element | null = el; node; node = node.parentElement) {
            product *= Number(getComputedStyle(node).opacity);
            if (node.matches('[role="dialog"]')) break;
          }
          return product;
        });
        expect.soft(opacity, name).toBe(1);
      }
    });

    test("Library settings General first line stays inside the 4 px of leading above its glyphs", async ({ page }) => {
      const dialog = await openModal(page, "library-settings");
      await expect(dialog.getByRole("button", { name: "General", pressed: true })).toBeVisible();
      const scroller = dialog.locator(".ent-cc-library-settings-scroll");
      await expect(scroller.locator("p").first()).toBeVisible();
      const offset = await scroller.evaluate((el) => {
        el.scrollTop = 0;
        return el.querySelector("p")!.getBoundingClientRect().top - el.getBoundingClientRect().top;
      });
      // F009 picture check (12 Dec 2026): the box starts 4 px above the scroller, but the first glyph
      // row sits exactly at the scroller edge in both cases, so no letter is cut. Guard: it must not get worse.
      expect(offset, "First paragraph relative to the scroller (px)").toBeGreaterThanOrEqual(-4);
    });
  });
}
