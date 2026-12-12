import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Locator, type Page } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let rendererBundle: string;
let productStyles: string;
let hostStyles: string;
const failures = new WeakMap<Page, string[]>();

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
  expect(rendererBundle, "Synthetic host must bundle the production view").toContain("EntVaultCommandCenterView");
  productStyles = styles;
  hostStyles = host;
});

interface Scenario {
  name: string;
  width: number;
  height: number;
  mobile: boolean;
  rtl?: boolean;
  largeText?: boolean;
}

const scenarios: Scenario[] = [
  { name: "landscape phone", width: 844, height: 390, mobile: true },
  { name: "landscape phone", width: 667, height: 375, mobile: true },
  { name: "RTL desktop", width: 1440, height: 900, mobile: false, rtl: true },
  { name: "RTL phone", width: 390, height: 844, mobile: true, rtl: true },
  { name: "large text desktop", width: 1100, height: 700, mobile: false, largeText: true },
  { name: "large text phone", width: 390, height: 844, mobile: true, largeText: true },
  { name: "large text + landscape phone", width: 844, height: 390, mobile: true, largeText: true },
  { name: "large text + RTL phone", width: 390, height: 844, mobile: true, largeText: true, rtl: true },
];

type HarnessWindow = typeof window & {
  kbccBrowserHarness: { ready: boolean; openModal(kind: "whats-new"): void; close(): Promise<void> };
};

async function openView(page: Page, { width, height, mobile, rtl, largeText }: Scenario): Promise<void> {
  const errors: string[] = [];
  failures.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
  });
  await page.setViewportSize({ width, height });
  await page.goto(`about:blank#mobile=${mobile}&count=8`);
  const classes = ["theme-light", mobile && "is-mobile", rtl && "mod-rtl", largeText && "kbcc-browser-large-text"].filter(Boolean).join(" ");
  await page.setContent(`<!doctype html><html lang="${rtl ? "ar" : "en"}" dir="${rtl ? "rtl" : "ltr"}">
    <head><meta charset="utf-8"><title>KBCC synthetic vault</title></head>
    <body class="${classes}"><main id="kbcc-view" class="view-content"></main></body></html>`);
  await page.addStyleTag({ content: hostStyles });
  await page.addStyleTag({ content: productStyles });
  await page.addScriptTag({ content: rendererBundle });
  await expect.poll(() => page.evaluate(() => (window as HarnessWindow).kbccBrowserHarness?.ready),
    { message: "Synthetic vault must finish opening" }).toBe(true);
  await expect(page.locator(".ent-cc-shell"), "Production view must be visible").toBeVisible();
  await page.evaluate(() => (window as HarnessWindow).kbccBrowserHarness.openModal("whats-new"));
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as HarnessWindow).kbccBrowserHarness?.close());
  expect(failures.get(page) ?? [], "Production renderer must emit no page errors, console errors or warnings").toEqual([]);
});

async function measureGeometry(dialog: Locator) {
  return dialog.evaluate((modal) => {
    function find(selector: string) {
      const element = modal.querySelector<HTMLElement>(selector);
      if (!element) throw new Error(`Missing announcement element: ${selector}`);
      return element;
    }
    function box(element: Element | Range) {
      const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    }
    const content = find(".modal-content");
    const title = find(".modal-title");
    const text = document.createRange();
    text.selectNodeContents(title);
    const body = find(".ent-cc-whats-new-body");
    const list = find(".ent-cc-whats-new-body ul");
    const actions = find(".ent-cc-whats-new-actions");
    const link = find(".ent-cc-whats-new-release-link");
    const button = find(".ent-cc-whats-new-actions button");
    const scrollOwners = [modal, ...Array.from(modal.querySelectorAll("*"))]
      .filter((element) => element.scrollHeight > element.clientHeight && ["auto", "scroll"].includes(getComputedStyle(element).overflowY))
      .map((element) => element === body ? "highlights" : element.getAttribute("class") || element.tagName);
    const frame = () => ({
      dialog: box(modal), body: box(body), actions: box(actions), link: box(link), button: box(button),
      pageScroll: window.scrollY, dialogScroll: modal.scrollTop, contentScroll: content.scrollTop,
    });
    const initial = frame();
    const left = initial.body.left + body.clientLeft;
    const top = initial.body.top + body.clientTop;
    const visibleBody = { left, top, right: left + body.clientWidth, bottom: top + body.clientHeight };

    // Move only the highlights. scrollIntoView could also scroll a clipped parent.
    const highlights = Array.from(list.querySelectorAll("li"), (item) => {
      body.scrollTop += Math.floor(box(item).top - visibleBody.top);
      return { ...box(item), scrollTop: body.scrollTop };
    });
    return {
      viewport: { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight },
      initial, afterScroll: frame(), visibleBody, highlights, scrollOwners,
      direction: getComputedStyle(modal).direction,
      list: box(list), listDirection: getComputedStyle(list).direction,
      paddingStart: parseFloat(getComputedStyle(list).paddingInlineStart),
      title: box(title), titleText: box(text), titleOverflowY: getComputedStyle(title).overflowY,
      bodyOverflowY: getComputedStyle(body).overflowY, bodyScrollRange: body.scrollHeight - body.clientHeight,
      overflowX: {
        title: title.scrollWidth - title.clientWidth, dialog: modal.scrollWidth - modal.clientWidth,
        highlights: body.scrollWidth - body.clientWidth, page: document.documentElement.scrollWidth - window.innerWidth,
      },
      overflowY: {
        title: title.scrollHeight - title.clientHeight, dialog: modal.scrollHeight - modal.clientHeight,
        content: content.scrollHeight - content.clientHeight, page: document.documentElement.scrollHeight - window.innerHeight,
      },
    };
  });
}

type Bounds = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

function expectInside(label: string, inner: Bounds, outer: Bounds) {
  expect(inner.left, `${label} must fit at the left edge`).toBeGreaterThanOrEqual(outer.left - 1);
  expect(inner.right, `${label} must fit at the right edge`).toBeLessThanOrEqual(outer.right + 1);
  expect(inner.top, `${label} must fit at the top`).toBeGreaterThanOrEqual(outer.top - 1);
  expect(inner.bottom, `${label} must fit at the bottom`).toBeLessThanOrEqual(outer.bottom + 1);
}

for (const scenario of scenarios) {
  test(`What's new 0.28.0: ${scenario.name} ${scenario.width}x${scenario.height}`, async ({ page }, testInfo) => {
    await openView(page, scenario);
    const title = "What’s new in Knowledge Base Command Center 0.28.0";
    const dialog = page.getByRole("dialog", { name: title, exact: true });
    const region = dialog.getByRole("region", { name: "Version 0.28.0 highlights", exact: true });
    const items = region.getByRole("listitem");
    const link = dialog.getByRole("link", { name: "Read the complete 0.28.0 release notes on GitHub (opens in your browser)", exact: true });
    const button = dialog.getByRole("button", { name: "Continue", exact: true });
    await expect(dialog, "The 0.28.0 announcement must open").toBeVisible();
    const geometry = await measureGeometry(dialog);
    await testInfo.attach("whats-new-geometry", { body: JSON.stringify(geometry, null, 2), contentType: "application/json" });
    const { initial, afterScroll, viewport, visibleBody, highlights } = geometry;
    await expect(dialog.getByRole("heading", { name: title, exact: true }), "Announcement title must be visible").toBeVisible();
    expectInside("Heading in dialog", geometry.title, initial.dialog);
    expectInside("Heading text in dialog", geometry.titleText, initial.dialog);
    expect(geometry.titleText.height, "Heading must render text").toBeGreaterThan(0);
    if (["hidden", "clip"].includes(geometry.titleOverflowY)) {
      expectInside("Heading text in clipped heading", geometry.titleText, geometry.title);
    }

    for (const [name, overflow] of Object.entries(geometry.overflowX)) {
      expect(overflow, `${name} must have no sideways overflow`).toBeLessThanOrEqual(1);
    }
    for (const [name, overflow] of Object.entries(geometry.overflowY)) {
      expect(overflow, `${name} must fit vertically without clipping or scrolling`).toBeLessThanOrEqual(1);
    }
    // A tall window can fit all four highlights with no active scrollbar.
    expect(geometry.bodyOverflowY, "Highlights must allow vertical scrolling").toMatch(/^(auto|scroll)$/u);
    expect(geometry.scrollOwners, "Only overflowing highlights may scroll").toEqual(geometry.bodyScrollRange > 0 ? ["highlights"] : []);
    expect(highlights, "The announcement must have four highlights").toHaveLength(4);
    await expect(items, "All four highlights must be exposed in the named region").toHaveCount(4);
    await expect(items.last(), "Last highlight must be fully in view after scrolling the region").toBeInViewport({ ratio: 1 });
    if (scenario.rtl) {
      expect(geometry.direction, "Dialog must inherit RTL direction").toBe("rtl");
      expect(geometry.listDirection, "Highlight markers must use RTL direction").toBe("rtl");
      expect(geometry.paddingStart, "List must reserve space for markers on the right").toBeGreaterThan(0);
    }
    for (const [index, item] of highlights.entries()) {
      const label = `Highlight ${index + 1}`;
      expect(item.height, `${label} must be rendered`).toBeGreaterThan(0);
      expectInside(`${label} in the visible highlights region`, item, visibleBody);
      expectInside(`${label} in the viewport`, item, viewport);
      if (scenario.rtl) {
        expect(item.right, `${label} must leave marker space on the right`).toBeLessThanOrEqual(geometry.list.right - geometry.paddingStart + 1);
      }
    }

    for (const [stage, frame] of Object.entries({ initial, afterScroll })) {
      expectInside(`${stage} dialog in viewport`, frame.dialog, viewport);
      expect(frame.pageScroll, `${stage} page must stay at the top`).toBe(0);
      expect(frame.dialogScroll, `${stage} dialog must stay at the top`).toBe(0);
      expect(frame.contentScroll, `${stage} modal content must stay at the top`).toBe(0);
      expect(frame.actions.top, `${stage} action row must follow the highlights`).toBeGreaterThanOrEqual(frame.body.bottom - 1);
      const { link, button } = frame;
      const separate = link.right <= button.left || button.right <= link.left || link.bottom <= button.top || button.bottom <= link.top;
      expect(separate, `${stage} release link and Continue must not overlap`).toBe(true);
      for (const [name, action] of Object.entries({ link, button })) {
        const label = `${stage} ${name}`;
        expectInside(`${label} in viewport`, action, viewport);
        expectInside(`${label} in dialog`, action, frame.dialog);
        expect(action.top, `${label} must clear the highlights`).toBeGreaterThanOrEqual(frame.body.bottom - 1);
        expect(action.height, `${label} must be at least 44px high`).toBeGreaterThanOrEqual(44);
        if (scenario.mobile) expect(action.width, `${label} must be at least 44px wide on mobile`).toBeGreaterThanOrEqual(44);
      }
    }

    await expect(link, "Release link must remain fully in view after scrolling").toBeInViewport({ ratio: 0.98 });
    await expect(button, "Continue must remain fully in view after scrolling").toBeInViewport({ ratio: 0.98 });
    await link.focus();
    await expect(link, "Release link must accept focus").toBeFocused();
    await page.keyboard.press(testInfo.project.name === "webkit" ? "Alt+Tab" : "Tab");
    await expect(button, "Tab from the release link must focus Continue").toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog, "Enter on Continue must close the announcement").toBeHidden();
  });
}
