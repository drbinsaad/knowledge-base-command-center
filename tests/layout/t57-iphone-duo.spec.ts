import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Locator, type Page } from "@playwright/test";

// Screen sizes of the iPhone Duo in CSS pixels, from Xcode 27.3's device
// profile. Browser emulation only: no Obsidian app, hinge or native keyboard.
const closed = { width: 466, height: 678 };
const closedSideways = { width: 678, height: 466 };
const open = { width: 951, height: 669 };
const openTall = { width: 669, height: 951 };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
type Size = { width: number; height: number };
type ModalKind = "index-manager" | "index-manager-available" | "note-membership" | "organizer" | "quick-organizer" | "note" | "portfolio" | "library-profile-editor" | "library-settings";
type HarnessWindow = Window & { kbccBrowserHarness: { ready: boolean; openModal(kind: ModalKind): void; close(): Promise<void> } };
let bundle: string;
let styles: string[];

test.use({ hasTouch: true });

test.beforeAll(async () => {
  const built = await build({
    entryPoints: [path.join(root, "tests/browser/view-harness.ts")],
    bundle: true, write: false, format: "iife", platform: "browser", target: "es2022",
    alias: { obsidian: path.join(root, "tests/browser/obsidian-browser.ts") },
  });
  bundle = built.outputFiles[0].text;
  styles = await Promise.all(["tests/browser/host.css", "styles.css"].map((name) => readFile(path.join(root, name), "utf8")));
});

async function openView(page: Page, size: Size, dir = "ltr", options = "count=80"): Promise<void> {
  await page.setViewportSize(size);
  await page.goto(`about:blank#mobile=true&${options}`);
  await page.setContent(`<!doctype html><html lang="en" dir="${dir}"><body class="theme-light is-mobile${dir === "rtl" ? " mod-rtl" : ""}"><main id="kbcc-view" class="view-content"></main></body></html>`);
  for (const content of styles) await page.addStyleTag({ content });
  await page.addScriptTag({ content: bundle });
  await expect.poll(() => page.evaluate(() => (window as unknown as HarnessWindow).kbccBrowserHarness?.ready)).toBe(true);
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as unknown as HarnessWindow).kbccBrowserHarness?.close());
});

async function setSplit(page: Page, on = true): Promise<void> {
  const details = page.locator(".ent-cc-workspace-options > summary");
  await details.tap();
  const toggle = page.getByRole("button", { name: "Split view on wide screens", exact: true });
  // Already on by default where the whole screen is an open folding phone (T65).
  if (await toggle.getAttribute("aria-pressed") !== String(on)) await toggle.tap();
  await expect(toggle).toHaveAttribute("aria-pressed", String(on));
  await details.tap();
}

async function box(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const value = await locator.boundingBox();
  if (!value) throw new Error("Element has no box");
  return value;
}

for (const dir of ["ltr", "rtl"]) {
  test(`T57: split view works on the open Duo and survives closing and opening it (${dir})`, async ({ page }) => {
    await openView(page, open, dir);
    const view = page.locator("#kbcc-view");
    await setSplit(page);
    await expect(view).toHaveAttribute("data-pane-layout", "wide");
    await page.getByRole("button", { name: /^Research note 000,/u }).tap();

    const inspector = page.locator(".ent-cc-inspector");
    await expect(inspector).toHaveAttribute("role", "complementary");
    const list = await box(page.locator(".ent-cc-tree-panel"));
    const detail = await box(inspector);
    expect(list.width).toBeGreaterThanOrEqual(520);
    expect(detail.width).toBeGreaterThanOrEqual(320);
    const [left, right] = dir === "rtl" ? [detail, list] : [list, detail];
    expect(left.x + left.width).toBeLessThanOrEqual(right.x + 1);
    expect(right.x + right.width).toBeLessThanOrEqual(open.width + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);

    // Each side scrolls by itself: the details stay in place while the list moves.
    const tree = page.locator(".ent-cc-tree-body");
    await tree.evaluate((node) => {
      let scroller: HTMLElement | null = node as HTMLElement;
      while (scroller && scroller.scrollHeight <= scroller.clientHeight + 1) scroller = scroller.parentElement;
      if (!scroller) throw new Error("The list does not scroll");
      scroller.scrollTop = 300;
    });
    await expect(inspector.locator(".ent-cc-inspector-header")).toBeInViewport();

    for (const size of [closed, openTall, closedSideways]) {
      await page.setViewportSize(size);
      await expect(inspector).toHaveAttribute("role", "dialog");
      await expect(page.getByRole("button", { name: "Back to main page", exact: true })).toBeInViewport();
    }
    await page.setViewportSize(open);
    await expect(inspector).toHaveAttribute("role", "complementary");
  });
}

test("T57: the narrowest split still has two panes that scroll by themselves", async ({ page }) => {
  await openView(page, { width: 901, height: 669 });
  await setSplit(page);
  await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", "wide");
  await page.getByRole("button", { name: /^Research note 000,/u }).tap();
  await expect(page.locator(".ent-cc-inspector .ent-cc-inspector-header")).toBeInViewport();
  const sizes = await page.locator(".ent-cc-workspace").evaluate((node) => ({ inner: node.scrollHeight, outer: node.clientHeight, wide: node.scrollWidth - node.clientWidth }));
  expect(sizes.inner).toBeLessThanOrEqual(sizes.outer + 1);
  expect(sizes.wide).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 900, height: 669 });
  await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", "compact");
});

for (const size of [{ width: 874, height: 402 }, { width: 896, height: 414 }, { width: 900, height: 669 }, { width: 956, height: 440 }]) {
  test(`T57: note details can be read with split view on at ${size.width} by ${size.height}`, async ({ page }) => {
    await openView(page, size);
    await setSplit(page);
    await page.getByRole("button", { name: /^Research note 000,/u }).tap();
    await expect(page.locator(".ent-cc-inspector .ent-cc-inspector-header")).toBeInViewport();
  });
}

test("T65: an open Duo starts with split view, and turning it off is remembered", async ({ page }) => {
  await openView(page, closed);
  const view = page.locator("#kbcc-view");
  await expect(view).toHaveAttribute("data-pane-layout", "narrow");
  await page.setViewportSize(open);
  await expect(view).toHaveAttribute("data-pane-layout", "wide");
  const details = page.locator(".ent-cc-workspace-options > summary");
  const toggle = page.getByRole("button", { name: "Split view on wide screens", exact: true });
  await details.tap();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.tap();
  await expect(view).toHaveAttribute("data-pane-layout", "compact");
  await page.setViewportSize(closed);
  await page.setViewportSize(open);
  await expect(view).toHaveAttribute("data-pane-layout", "compact");
});

for (const size of [{ width: 1024, height: 768 }, { width: 1133, height: 744 }, { width: 1180, height: 820 }, { width: 956, height: 440 }, { width: 1024, height: 600 }]) {
  test(`T65: one column stays the default on other devices (${size.width} by ${size.height})`, async ({ page }) => {
    await openView(page, size);
    await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", "compact");
  });
}

const firstCard = (page: Page): Promise<string> => page.evaluate(() => {
  const bar = document.querySelector(".ent-cc-mobile-toolbar")?.getBoundingClientRect().bottom ?? 0;
  const top = Math.max(bar, document.querySelector(".ent-cc-workspace")!.getBoundingClientRect().top);
  const card = Array.from(document.querySelectorAll<HTMLElement>(".ent-cc-library-card")).find((item) => item.getBoundingClientRect().top >= top - 1);
  return card?.dataset.recordPath ?? "";
});

test("T66: a long card gallery keeps your place when the Duo opens, closes and turns", async ({ page }) => {
  await openView(page, closed, "ltr", "count=80&scenario=library-gallery&galleryCount=90");
  const card = page.locator('[data-record-path="Reading/Book 40.md"]');
  await card.evaluate((node) => node.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(200);
  const before = await firstCard(page);
  expect(before).not.toBe("");
  for (const size of [open, closed, closedSideways, openTall, closed]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(250);
    await expect(page.locator(`[data-record-path="${before}"]`)).toBeInViewport({ ratio: 0.5 });
  }
  expect(await firstCard(page)).toBe(before);
});

test("T67: keyboard focus stays on the same row when the layout changes", async ({ page }) => {
  await openView(page, closed);
  const row = page.getByRole("button", { name: /^Research note 012,/u });
  await row.focus();
  for (const size of [open, closed]) {
    await page.setViewportSize(size);
    await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", size === open ? "wide" : "narrow");
    await expect(row).toBeFocused();
  }
});

test("T69: the count line reads in the right order in a right-to-left layout", async ({ page }) => {
  for (const size of [closed, open]) {
    await openView(page, size, "rtl");
    const order = await page.locator(".ent-cc-topic-count").evaluate((node) => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const marks: number[] = [];
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        for (const match of (text.textContent ?? "").matchAll(/\S+/gu)) {
          range.setStart(text, match.index);
          range.setEnd(text, match.index + match[0].length);
          const place = range.getBoundingClientRect();
          marks.push(Math.round(place.top) * 10_000 + Math.round(place.left));
        }
      }
      return { marks, sorted: [...marks].sort((a, b) => a - b) };
    });
    expect(order.marks.length).toBeGreaterThan(3);
    expect(order.marks).toEqual(order.sorted);
    await page.evaluate(() => (window as unknown as HarnessWindow).kbccBrowserHarness.close());
  }
});

/** The element that scrolls the results, and its position. */
const resultsScroll = (page: Page, to?: number): Promise<number> => page.locator(".ent-cc-tree-body").evaluate(async (node, top) => {
  let scroller: HTMLElement | null = node as HTMLElement;
  while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /auto|scroll/u.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
  if (!scroller) throw new Error("The results do not scroll");
  if (top !== undefined) scroller.scrollTop = top;
  for (let frame = 0; frame < 3; frame += 1) await new Promise(requestAnimationFrame);
  return scroller.scrollTop;
}, to);

for (const split of [false, true]) {
  test(`T61: folding keeps the place in the search results, typed text and focus (split ${split ? "on" : "off"})`, async ({ page }) => {
    await openView(page, closed);
    // The default is on once the Duo is open, so "off" has to be chosen there.
    await page.setViewportSize(open);
    await setSplit(page, split);
    await page.setViewportSize(closed);
    await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", "narrow");
    const search = page.getByRole("searchbox").first();
    await search.tap();
    await search.fill("note");
    await expect(page.getByRole("button", { name: /^Research note 000,/u })).toBeVisible();
    await page.waitForTimeout(400);
    expect(await resultsScroll(page, 900)).toBe(900);
    for (const size of [open, closed, closedSideways, openTall, open]) {
      await page.setViewportSize(size);
      await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", size.width < 680 ? "narrow" : split ? "wide" : "compact");
      await page.waitForTimeout(400);
      expect(await resultsScroll(page)).toBe(900);
      await expect(search).toBeFocused();
      await expect(search).toHaveValue("note");
    }
  });
}

for (const size of [closed, closedSideways]) {
  test(`T61: folding keeps the place in the note details with split view on (to ${size.width} wide)`, async ({ page }) => {
    await openView(page, open);
    await setSplit(page);
    await page.getByRole("button", { name: /^Research note 000,/u }).tap();
    expect(await page.locator(".ent-cc-inspector").evaluate((node) => { node.scrollTop = 60; return node.scrollTop; })).toBe(60);
    await page.setViewportSize(size);
    await expect(page.locator(".ent-cc-inspector")).toHaveAttribute("role", "dialog");
    // Text wraps again at the new width, so the same line may sit a few pixels off.
    await expect.poll(() => page.locator(".ent-cc-inspector-body").evaluate((node) => Math.abs(node.scrollTop - 60))).toBeLessThanOrEqual(10);
  });
}

test("T61: tapping into the search box still brings the results to the top", async ({ page }) => {
  await openView(page, closed);
  // Safari puts a newly opened list at its top one frame later.
  await page.waitForTimeout(200);
  expect(await resultsScroll(page, 900)).toBe(900);
  await page.getByRole("searchbox").first().evaluate((node) => (node as HTMLElement).focus({ preventScroll: true }));
  await expect.poll(() => resultsScroll(page)).toBe(0);
});

async function openModal(page: Page, kind: ModalKind): Promise<Locator> {
  await page.evaluate((value) => (window as unknown as HarnessWindow).kbccBrowserHarness.openModal(value), kind);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Keyboard heights are estimates: the remaining heights are 360 and 340. */
const shortScreens: Array<[string, Size]> = [
  ["closed, sideways", closedSideways],
  ["closed, keyboard up", { width: 466, height: 360 }],
  ["open, keyboard up", { width: 951, height: 340 }],
];

for (const [name, size] of shortScreens) {
  test(`T58: note organization list can be read on the Duo ${name}`, async ({ page }) => {
    await openView(page, size);
    const dialog = await openModal(page, "note-membership");
    const list = dialog.getByRole("list", { name: "Knowledge-base memberships", exact: true });
    const row = list.getByRole("listitem").first();
    await row.scrollIntoViewIfNeeded();
    await expect(row).toBeInViewport({ ratio: 0.95 });
    for (const button of ["Close", "Organize…"]) {
      const action = dialog.locator(".ent-cc-note-membership-actions").getByRole("button", { name: button, exact: true });
      await action.scrollIntoViewIfNeeded();
      await expect(action).toBeInViewport({ ratio: 0.95 });
    }
  });

  test(`T58: Index Manager footer stays clear of the note list on the Duo ${name}`, async ({ page }) => {
    await openView(page, size);
    const dialog = await openModal(page, "index-manager");
    const row = dialog.locator(".ent-cc-manager-note").first();
    await row.scrollIntoViewIfNeeded();
    await expect(row).toBeInViewport({ ratio: 0.95 });
    const overlaps = await dialog.evaluate((node) => {
      const footer = node.querySelector(".ent-cc-manager-footer")!.getBoundingClientRect();
      const selector = ".ent-cc-manager-list, .ent-cc-manager-toolbar, .ent-cc-manager-bulk-actions";
      return Array.from(node.querySelectorAll(selector)).map((part) => part.getBoundingClientRect())
        .filter((part) => part.height > 0 && part.bottom > footer.top + 1 && part.top < footer.bottom - 1).length;
    });
    expect(overlaps).toBe(0);
    const close = dialog.locator(".ent-cc-manager-footer").getByRole("button", { name: "Close", exact: true });
    await close.scrollIntoViewIfNeeded();
    await expect(close).toBeInViewport({ ratio: 0.95 });
  });
}

for (const kind of ["organizer", "quick-organizer"] as const) {
  for (const [name, size] of shortScreens) {
    test(`T58: ${kind} shows its search box and choices together on the Duo ${name}`, async ({ page }) => {
      await openView(page, size);
      const dialog = await openModal(page, kind);
      const search = dialog.getByRole("searchbox").first();
      await expect(search).toBeVisible();
      await search.evaluate((node) => node.scrollIntoView({ block: "start" }));
      await expect(search).toBeInViewport({ ratio: 0.95 });
      // Room left under the search box, inside everything that clips it.
      const room = await search.evaluate((node) => {
        let bottom = innerHeight;
        for (let parent = node.parentElement; parent; parent = parent.parentElement) {
          if (getComputedStyle(parent).overflowY !== "visible") bottom = Math.min(bottom, parent.getBoundingClientRect().bottom);
        }
        // The buttons stay pinned to the bottom, above the keyboard.
        bottom = Math.min(bottom, document.querySelector(".ent-cc-note-organizer-footer")!.getBoundingClientRect().top);
        return bottom - node.getBoundingClientRect().bottom;
      });
      expect(room).toBeGreaterThanOrEqual(60);
      const last = dialog.locator(".ent-cc-note-organizer-footer button").last();
      await expect(last).toBeInViewport({ ratio: 0.95 });
    });
  }
}

for (const kind of ["note", "portfolio", "library-profile-editor", "library-settings", "organizer", "quick-organizer"] as const) {
  test(`T68: the field in use stays visible after turning the closed Duo (${kind})`, async ({ page }) => {
    await openView(page, closed);
    const dialog = await openModal(page, kind);
    const fields = dialog.locator("input:visible:enabled, textarea:visible:enabled, select:visible:enabled");
    if (kind === "library-settings") await dialog.getByRole("button", { name: "Display", exact: true }).tap();
    await expect(fields.first()).toBeVisible();
    // Some windows focus their first field shortly after they open.
    await page.waitForTimeout(150);
    await fields.last().evaluate((node) => node.setAttribute("data-field-in-use", ""));
    const field = dialog.locator("[data-field-in-use]");
    await field.focus();
    await field.scrollIntoViewIfNeeded();
    await expect(field).toBeInViewport({ ratio: 0.9 });
    for (const size of [closedSideways, closed, { width: 466, height: 360 }]) {
      await page.setViewportSize(size);
      await expect(field).toBeFocused();
      await expect(field).toBeInViewport({ ratio: 0.9 });
    }
  });
}

for (const [name, size] of shortScreens) {
  test(`T58: the organizer buttons never cover the control in use on the Duo ${name}`, async ({ page }) => {
    await openView(page, size);
    const dialog = await openModal(page, "organizer");
    await dialog.getByRole("searchbox").first().focus();
    let reached = 0;
    for (let step = 0; step < 14; step += 1) {
      await page.keyboard.press("Tab");
      const hidden = await page.evaluate(() => {
        const control = document.activeElement;
        const footer = document.querySelector(".ent-cc-note-organizer-footer")!;
        if (!control?.closest(".ent-cc-note-organizer-panel")) return null;
        return control.getBoundingClientRect().bottom > footer.getBoundingClientRect().top + 1;
      });
      if (hidden === null) continue;
      reached += 1;
      expect(hidden).toBe(false);
    }
    expect(reached).toBeGreaterThan(3);
  });
}

test("T58: the Index Manager keeps Close in view on the closed, upright Duo", async ({ page }) => {
  await openView(page, closed);
  const dialog = await openModal(page, "index-manager");
  await expect(dialog.locator(".ent-cc-manager-footer").getByRole("button", { name: "Close", exact: true })).toBeInViewport({ ratio: 0.95 });
});
