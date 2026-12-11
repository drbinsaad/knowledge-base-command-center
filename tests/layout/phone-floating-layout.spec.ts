import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Locator, type Page } from "@playwright/test";

// Synthetic Obsidian host emulation only, not a physical iPhone/iPad result.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let rendererBundle: string;
let productStyles: string;
let hostStyles: string;
const failures = new WeakMap<Page, string[]>();

// Obsidian 1.15.1 app.css: view padding, phone top spacing, floating navbar
// variables and tablet navbar suppression. Safe areas/header are fixed test inputs.
const phoneHostStyles = `
  .is-mobile {
    --safe-area-inset-top: 59px;
    --safe-area-inset-bottom: 34px;
    --view-header-height: 44px;
    --size-4-3: 12px;
    --size-4-8: 32px;
    --touch-size-l: 52px;
    --navbar-height: 80px;
    --navbar-bottom-offset: max(var(--safe-area-inset-bottom), 12px);
    --view-top-spacing: 0px;
    --view-bottom-spacing: 0px;
  }
  .is-mobile.is-floating-nav { --navbar-height: var(--touch-size-l); }
  .is-phone { --view-top-spacing: 0px; }
  .is-phone.is-floating-nav {
    --view-top-spacing: calc(var(--safe-area-inset-top) + var(--view-header-height) + 8px);
    --view-bottom-spacing: calc(var(--safe-area-inset-bottom) - var(--keyboard-height, 0px) + var(--navbar-height));
  }
  .is-tablet { --view-bottom-spacing: 0px; }
  .workspace-leaf-content .view-content {
    padding: var(--size-4-3) var(--size-4-3) var(--size-4-8);
    padding-bottom: max(var(--safe-area-inset-bottom), var(--size-4-8));
    overflow: auto;
  }
  .is-phone .mod-root .workspace-leaf-content .view-content {
    margin-top: var(--view-top-spacing);
  }
  .mobile-navbar {
    position: fixed;
    inset-inline: 12px;
    bottom: var(--navbar-bottom-offset);
    height: var(--navbar-height);
    z-index: 10;
    background: var(--background-secondary);
  }
  body.is-tablet .mobile-navbar { display: none; }
  /* Minimal host sizing: the content ends at the viewport bottom, with the
     floating navbar over it. No fixture rule changes KBCC's internal layout. */
  .workspace-split.mod-root { height: 100%; }
  .workspace-leaf-content { height: 100%; display: flex; flex-direction: column; }
  #kbcc-view.view-content { flex: 1; min-height: 0; height: auto; overflow: auto; }
`;

test.use({ hasTouch: true });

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
  rendererBundle = bundle.outputFiles[0]?.text ?? "";
  expect(rendererBundle).toContain("EntVaultCommandCenterView");
  productStyles = styles;
  hostStyles = host;
});

async function openView(page: Page, options: { width?: number; tablet?: boolean; rtl?: boolean } = {}): Promise<void> {
  const errors: string[] = [];
  failures.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
  });
  await page.setViewportSize({ width: options.width ?? (options.tablet ? 820 : 390), height: options.tablet ? 1180 : 844 });
  // The default scenario supplies the "Search draft" placeholder leaf, a group
  // disclosure, and enough synthetic Research rows to exercise real scrolling.
  await page.goto("about:blank#mobile=true&count=40");
  await page.setContent(`<!doctype html><html lang="${options.rtl ? "ar" : "en"}" dir="${options.rtl ? "rtl" : "ltr"}">
    <head><meta charset="utf-8"><title>Floating layout · synthetic vault</title></head>
    <body class="theme-light kbcc-host-parity is-mobile ${options.tablet ? "is-tablet" : "is-phone is-floating-nav"} ${options.rtl ? "mod-rtl" : ""}">
      <div class="workspace-split mod-root">
        <div class="workspace-leaf-content" data-type="ent-vault-command-center-view">
          <div id="kbcc-view" class="view-content"></div>
        </div>
      </div>
      <div class="mobile-navbar" aria-hidden="true"></div>
    </body></html>`);
  await page.addStyleTag({ content: hostStyles });
  await page.addStyleTag({ content: phoneHostStyles });
  await page.addStyleTag({ content: productStyles });
  await page.addScriptTag({ content: rendererBundle });
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { kbccBrowserHarness?: { ready: boolean } }).kbccBrowserHarness?.ready))).toBe(true);
  await expect(page.locator(".ent-cc-shell")).toBeVisible();
  await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", options.tablet ? "compact" : "narrow");
  await page.evaluate(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))));
}

test.afterEach(async ({ page }) => {
  try {
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness?: { close(): Promise<void> } }).kbccBrowserHarness?.close());
  } finally {
    expect(failures.get(page) ?? [], "production renderer must not emit runtime or console errors").toEqual([]);
  }
});

const placeholderRow = (page: Page): Locator => page.locator(".ent-cc-curriculum-row.ent-cc-placeholder-row")
  .filter({ has: page.getByRole("button", { name: /^Search draft,/u }) });
const bottomPadding = (locator: Locator): Promise<number> => locator.evaluate((node) => parseFloat(getComputedStyle(node).paddingBottom));

for (const rtl of [false, true]) {
  test(`phone shell and workspace use the full view width (${rtl ? "RTL" : "LTR"})`, async ({ page }) => {
    await openView(page, { rtl });
    const view = await page.locator("#kbcc-view").boundingBox();
    expect(view).not.toBeNull();
    for (const selector of [".ent-cc-shell", ".ent-cc-workspace"]) {
      const box = await page.locator(selector).boundingBox();
      expect(box).not.toBeNull();
      expect.soft(Math.abs(box!.x - view!.x), `${selector} left edge`).toBeLessThanOrEqual(1);
      expect.soft(Math.abs(box!.x + box!.width - view!.x - view!.width), `${selector} right edge`).toBeLessThanOrEqual(1);
    }
  });
}

test("phone placeholder leaf title has at least 250px of room", async ({ page }) => {
  await openView(page);
  const row = placeholderRow(page);
  await expect(row).toHaveCount(1);
  await expect(row.locator("button.ent-cc-disclosure")).toHaveCount(0);
  const title = await row.locator(".ent-cc-subject-title").boundingBox();
  expect(title).not.toBeNull();
  expect(title!.width).toBeGreaterThanOrEqual(250);
});

test("phone list bottom space pays for the floating navbar only once", async ({ page }) => {
  await openView(page);
  const navbar = await page.locator(".mobile-navbar").boundingBox();
  expect(navbar).not.toBeNull();
  const offset = await page.locator(".mobile-navbar").evaluate((node) => parseFloat(getComputedStyle(node).bottom));
  const blank = await bottomPadding(page.locator("#kbcc-view")) + await bottomPadding(page.locator(".ent-cc-workspace"));
  expect(blank).toBeLessThanOrEqual(navbar!.height + offset + 16);
});

test("tablet list does not reserve space for its hidden navbar", async ({ page }) => {
  await openView(page, { tablet: true });
  await expect(page.locator(".mobile-navbar")).toBeHidden();
  expect(await bottomPadding(page.locator(".ent-cc-workspace"))).toBeLessThanOrEqual(16 + 34);
});

test("tablet inspector route does not reserve space for its hidden navbar", async ({ page }) => {
  await openView(page, { tablet: true });
  await expect(page.locator(".mobile-navbar")).toBeHidden();
  await page.getByRole("button", { name: /^Research note 000,/u }).tap();
  await expect(page.locator(".ent-cc-shell")).toHaveClass(/is-inspector-route/u);
  await expect(page.locator(".ent-cc-inspector-body")).toBeVisible();
  expect(await bottomPadding(page.locator(".ent-cc-inspector-body"))).toBeLessThanOrEqual(16 + 18 + 34);
});

test("stays: the last row is above the floating navbar at the end of the list", async ({ page }) => {
  await openView(page);
  const workspace = page.locator(".ent-cc-workspace");
  await workspace.evaluate((node) => { node.scrollTop = node.scrollHeight; });
  await expect.poll(() => workspace.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
  await expect.poll(() => workspace.evaluate((node) => Math.abs(node.scrollHeight - node.clientHeight - node.scrollTop))).toBeLessThanOrEqual(1);
  const last = await page.locator(".ent-cc-curriculum-row").last().boundingBox();
  const navbar = await page.locator(".mobile-navbar").boundingBox();
  expect(last).not.toBeNull();
  expect(navbar).not.toBeNull();
  expect(last!.y + last!.height).toBeLessThanOrEqual(navbar!.y);
  expect(last!.y).toBeGreaterThanOrEqual((await workspace.boundingBox())!.y);
});

test("stays: row menus and disclosures are at least 44 by 44", async ({ page }) => {
  await openView(page);
  for (const selector of [".ent-cc-row-more", "button.ent-cc-disclosure"]) {
    const sizes = await page.locator(selector).evaluateAll((nodes) => nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return { width: box.width, height: box.height };
    }));
    expect(sizes.length, `${selector} must be exercised`).toBeGreaterThan(0);
    for (const size of sizes) {
      expect(size.width).toBeGreaterThanOrEqual(44);
      expect(size.height).toBeGreaterThanOrEqual(44);
    }
  }
});

test("stays: the No note badge stays visible and labelled on the phone", async ({ page }) => {
  await openView(page);
  const row = placeholderRow(page);
  await expect(row).toHaveCount(1);
  // On main the dashed row border is overridden by the generic row border, so
  // the badge is the only visible No note mark on a phone: it must stay shown.
  const badge = row.locator(".ent-cc-placeholder-badge");
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText("No note");
  await expect(badge).toHaveAttribute("aria-label", /^No note\./u);
  const box = await badge.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThan(20);
});

for (const width of [320, 390, 430]) {
  test(`stays: no horizontal overflow at ${width}px`, async ({ page }) => {
    await openView(page, { width });
    for (const selector of ["html", "body", "#kbcc-view", ".ent-cc-shell", ".ent-cc-workspace", ".ent-cc-curriculum-row"]) {
      const overflow = await page.locator(selector).evaluateAll((nodes) => nodes.map((node) => node.scrollWidth - node.clientWidth));
      expect(overflow.length).toBeGreaterThan(0);
      expect(Math.max(...overflow), `${selector} horizontal overflow`).toBeLessThanOrEqual(1);
    }
  });
}
