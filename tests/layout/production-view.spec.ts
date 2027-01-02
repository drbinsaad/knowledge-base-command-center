import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";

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
  expect(rendererBundle).toContain("EntVaultCommandCenterView");
  productStyles = styles;
  hostStyles = host;
});

async function openView(page: Page, options: { mobile?: boolean; dark?: boolean; count?: number; phoneChrome?: boolean; width?: number; height?: number; largeText?: boolean; scenario?: "related-overflow" | "attachments" | "placeholder-link" | "quick-arabic" } = {}): Promise<void> {
  const errors: string[] = [];
  failures.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" || message.type() === "warning") errors.push(message.text()); });
  await page.setViewportSize({ width: options.width ?? (options.mobile ? 390 : 1440), height: options.height ?? (options.mobile ? 844 : 960) });
  const scenario = options.scenario ?? (options.phoneChrome ? "mobile-space" : "");
  await page.goto(`about:blank#mobile=${Boolean(options.mobile)}&count=${options.count ?? 650}&scenario=${scenario}`);
  const content = '<main id="kbcc-view" class="view-content"></main>';
  const host = options.phoneChrome ? `<div class="kbcc-browser-phone-frame"><header class="kbcc-browser-app-chrome" aria-label="Synthetic top app chrome">Obsidian host space · synthetic fixture</header>${content}<footer class="kbcc-browser-app-chrome" aria-label="Synthetic bottom app toolbar">App toolbar · outside the plugin</footer></div>` : content;
  await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>KBCC production renderer · synthetic vault</title></head><body class="${options.dark ? "theme-dark" : "theme-light"}${options.mobile ? " is-mobile" : ""}${options.largeText ? " kbcc-browser-large-text" : ""}">${host}</body></html>`);
  await page.addStyleTag({ content: hostStyles });
  await page.addStyleTag({ content: productStyles });
  await page.addScriptTag({ content: rendererBundle });
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { kbccBrowserHarness?: { ready: boolean } }).kbccBrowserHarness?.ready))).toBe(true);
  await expect(page).toHaveTitle("KBCC production renderer · synthetic vault");
  await expect(page.locator(".ent-cc-base-switcher-name")).toHaveText(options.phoneChrome ? "My knowledge base" : "Research workspace");
  await expect(page.locator(".ent-cc-shell")).toBeVisible();
  await expect(page.locator("vite-error-overlay, #webpack-dev-server-client-overlay, nextjs-portal")).toHaveCount(0);
  await page.evaluate(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))));
}

async function refresh(page: Page, replaceData = false): Promise<void> {
  await page.evaluate((replace) => (window as unknown as { kbccBrowserHarness: { refresh(replaceData: boolean): Promise<void> } }).kbccBrowserHarness.refresh(replace), replaceData);
}

async function openModal(page: Page, kind: "note" | "setup" | "export" | "sync" | "organizer" | "quick-organizer" | "whats-new"): Promise<void> {
  await page.evaluate((value) => (window as unknown as { kbccBrowserHarness: { openModal(kind: string): void } }).kbccBrowserHarness.openModal(value), kind);
  await expect(page.getByRole("dialog")).toBeVisible();
}

async function captureEvidence(page: Page, name: string): Promise<void> {
  const directory = process.env.KBCC_BROWSER_SCREENSHOT_DIR;
  if (!directory) return;
  if (!path.isAbsolute(directory) || directory.startsWith(`${root}${path.sep}`)) throw new Error("Browser screenshot evidence must use an absolute directory outside the repository.");
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: path.join(directory, `${test.info().project.name}-${name}.png`), fullPage: false });
}

async function clickRenderedCenter(page: Page, target: Locator, touch = false): Promise<void> {
  const rect = await target.boundingBox();
  if (!rect) throw new Error("Pointer target has no visible bounds");
  expect(await target.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2));
  }), "Rendered pointer target must be unobscured").toBe(true);
  // Locator actions can recenter sticky controls using their normal-flow box;
  // preserve the real user's scroll position and use the verified screen point.
  if (touch) await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
  else await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
}

async function openSettings(page: Page, options: { readOnly?: boolean; reviewUnavailable?: boolean; noLibraries?: boolean; holdSave?: boolean } = {}): Promise<void> {
  await page.evaluate((value) => (window as unknown as { kbccBrowserHarness: { openSettings(options: typeof value): void } }).kbccBrowserHarness.openSettings(value), options);
  await expect(page.getByRole("main", { name: "Settings test host" })).toBeVisible();
}

function settingsRow(page: Page, name: string) {
  return page.locator(".setting-item").filter({ has: page.locator(".setting-item-name").getByText(name, { exact: true }) });
}

async function settingsSnapshot(page: Page): Promise<{ reviews: string[]; unlinked: string[]; kept: string[]; saves: number }> {
  return page.evaluate(() => (window as unknown as { kbccBrowserHarness: { settingsSnapshot(): { reviews: string[]; unlinked: string[]; kept: string[]; saves: number } } }).kbccBrowserHarness.settingsSnapshot());
}

interface QuickOrganizerSnapshot {
  prepared: number;
  applied: number;
  unchanged: boolean;
  parent: string | null;
  group: string;
  undoCount: number;
  activeBase: string;
  parents: Record<string, string | null>;
  collections: string[];
  collectionNames: string[];
  secondBase: string;
}

async function quickOrganizerSnapshot(page: Page): Promise<QuickOrganizerSnapshot> {
  return page.evaluate(() => (window as unknown as { kbccBrowserHarness: { quickOrganizerSnapshot(): QuickOrganizerSnapshot } }).kbccBrowserHarness.quickOrganizerSnapshot());
}

for (const size of [
  { width: 1440, height: 900 }, { width: 1280, height: 650 },
  { width: 900, height: 650 }, { width: 390, height: 740 },
  { width: 1100, height: 600, largeText: true, dark: true },
]) {
  test(`compact desktop workspace ${size.width}x${size.height}: space, fixed controls and accessible disclosures`, async ({ page }) => {
    await openView(page, { ...size, count: 80 });
    const details = page.locator(".ent-cc-workspace-options");
    const detailsSummary = details.locator(":scope > summary");
    const filters = page.locator(".ent-cc-mobile-filters");
    const filtersSummary = filters.locator(":scope > summary");
    const workspace = page.locator(".ent-cc-workspace");
    const list = size.width >= 1050 ? page.locator(".ent-cc-tree-panel") : workspace;
    const search = page.getByRole("searchbox");
    await expect(detailsSummary).toHaveText("Details");
    await expect(details).not.toHaveAttribute("open");
    await expect(filters).not.toHaveAttribute("open");
    await expect(page.getByRole("heading", { name: "Research workspace", exact: true })).toBeHidden();
    await expect(page.getByRole("combobox", { name: "Search scope" })).toBeHidden();
    for (const target of [page.locator(".ent-cc-base-switcher"), page.locator(".ent-cc-main-add"), detailsSummary,
      page.locator(".ent-cc-note-organizer-launch"), page.getByRole("button", { name: "Arrange", exact: true }),
      page.getByRole("button", { name: "Undo last organization change", exact: true }), search, filtersSummary]) {
      await expect(target).toBeInViewport();
      const box = await target.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
    }
    const workspaceBefore = await workspace.boundingBox();
    expect(workspaceBefore!.height, "Compact chrome should leave most vertical space to notes").toBeGreaterThanOrEqual(size.height * 0.55);
    const searchBefore = await search.boundingBox();
    await list.evaluate((element) => { element.scrollTop = 300; });
    expect(await list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect((await search.boundingBox())!.y).toBeCloseTo(searchBefore!.y, 0);
    await detailsSummary.focus();
    await page.keyboard.press("Enter");
    await expect(details).toHaveAttribute("open", "");
    await expect(page.getByRole("heading", { name: "Research workspace", exact: true })).toBeVisible();
    expect((await workspace.boundingBox())!.height, "Expanded Details must not squeeze the list").toBeCloseTo(workspaceBefore!.height, 0);
    await captureEvidence(page, `desktop-compact-${size.width}-details`);
    await detailsSummary.click();
    await filtersSummary.focus();
    await page.keyboard.press("Space");
    await expect(filters).toHaveAttribute("open", "");
    await page.getByRole("combobox", { name: "Search scope" }).selectOption("current");
    await page.getByRole("combobox", { name: "Note availability" }).selectOption("linked");
    await page.getByRole("checkbox", { name: "Show linked notes first" }).check();
    await expect(filtersSummary).toHaveText("Filters (3)");
    await expect(filtersSummary).toHaveAccessibleName("Filters: This base, Linked notes, Linked notes first");
    // Safari does not move keyboard focus on every pointer checkbox action.
    // Exercise Escape from an explicitly keyboard-focused filter control.
    await page.getByRole("checkbox", { name: "Show linked notes first" }).focus();
    await page.keyboard.press("Escape");
    await expect(filters).not.toHaveAttribute("open");
    await expect(filtersSummary).toBeFocused();
    await search.fill("Research note 003");
    await expect(page.locator(".ent-cc-subject-title")).toHaveCount(1);
    await expect(page.getByRole("button", { name: /^Research note 003,/u })).toBeVisible();
    await expect(search).toBeFocused();
    await refresh(page);
    await expect(search).toHaveValue("Research note 003");
    await expect(search).toBeFocused();
    await expect(filtersSummary).toHaveText("Filters (3)");
    await search.fill("No matching synthetic note");
    await expect(page.locator(".ent-cc-subject-title")).toHaveCount(0);
    const heights = await workspace.evaluate(async (element) => {
      const values: number[] = [];
      for (let index = 0; index < 6; index += 1) {
        element.scrollTop = index % 2 ? 0 : 100;
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        values.push(element.getBoundingClientRect().height);
      }
      return values;
    });
    expect(Math.max(...heights) - Math.min(...heights), "Short results must not oscillate the header height").toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await captureEvidence(page, `desktop-compact-${size.width}-search`);
  });
}

for (const device of [
  { name: "desktop1440", width: 1440, height: 960, mobile: false },
  { name: "phone320", width: 320, height: 740, mobile: true },
  { name: "ipad1180", width: 1180, height: 820, mobile: true },
]) {
  test.describe(`note attachment links ${device.name}`, () => {
    test.use({ hasTouch: device.mobile });
    test("local files are paged, readable and openable without fetching previews", async ({ page }) => {
      const requests: string[] = [];
      page.on("request", (request) => { if (/^https?:/u.test(request.url())) requests.push(request.url()); });
      await openView(page, { ...device, scenario: "attachments" });
      // Actual Obsidian buttons may center their contents and impose a fixed
      // height/single line. Attachment links must retain readable list rows.
      await page.addStyleTag({ content: "button { justify-content: center; white-space: nowrap; height: 32px; }" });
      await page.getByRole("button", { name: /^Attachment overview,/u }).click();
      const inspector = page.locator(".ent-cc-inspector");
      const section = inspector.locator(".ent-cc-note-attachments");
      const rows = section.locator(".ent-cc-attachment-row");
      await expect(section.getByRole("heading", { name: "Attachments (28)", exact: true })).toBeVisible();
      await expect(rows).toHaveCount(20);
      await expect(inspector.locator(".ent-cc-note-details")).not.toHaveAttribute("open");
      const pdf = section.getByRole("button", { name: "Open attachment: Review.pdf", exact: true });
      await pdf.scrollIntoViewIfNeeded();
      await clickRenderedCenter(page, pdf, device.mobile);
      await expect.poll(() => page.evaluate(() => (window as unknown as { kbccBrowserHarness: { relatedSnapshot(): { openedPaths: string[] } } }).kbccBrowserHarness.relatedSnapshot().openedPaths)).toEqual(["Attachments/Review.pdf"]);
      await pdf.focus();
      await page.keyboard.press("Enter");
      await expect.poll(() => page.evaluate(() => (window as unknown as { kbccBrowserHarness: { relatedSnapshot(): { openedPaths: string[] } } }).kbccBrowserHarness.relatedSnapshot().openedPaths)).toEqual(["Attachments/Review.pdf", "Attachments/Review.pdf"]);
      const more = section.getByRole("button", { name: "Show more attachments (8 remaining)", exact: true });
      await more.scrollIntoViewIfNeeded();
      await clickRenderedCenter(page, more, device.mobile);
      await expect(rows).toHaveCount(28);
      await expect(more).toBeHidden();
      for (const name of ["Diagram.png", "Minutes.docx", "Results.xlsx", "Slides.pptx", "Recording.mp3", "Walkthrough.mp4", "Archive.zip", "Bundle.custom", "README", "Cover.jpg"]) {
        await expect(section.getByRole("button", { name: `Open attachment: ${name}`, exact: true })).toHaveCount(1);
      }
      await expect(section.getByRole("button", { name: "Open attachment: shared.pdf", exact: true })).toHaveCount(0);
      const first = section.getByRole("button", { name: "Open attachment: shared.pdf, path Attachments/One/shared.pdf", exact: true });
      const second = section.getByRole("button", { name: "Open attachment: shared.pdf, path Attachments/Two/shared.pdf", exact: true });
      await expect(first).toHaveCount(1);
      await expect(second).toHaveCount(1);
      await expect(first).toContainText("Attachments/One/shared.pdf");
      await expect(second).toContainText("Attachments/Two/shared.pdf");
      await expect(section.locator(".is-missing")).toHaveText("Not-synced.pdfLinked reference not found; it may be a note or file");
      await expect(section.locator(".is-missing button")).toHaveCount(0);
      await expect(section.locator("img, iframe, audio, video, object, embed")).toHaveCount(0);
      await expect(section).not.toContainText("remote.pdf");
      await expect(section).not.toContainText("Plain note");
      const geometry = await rows.evaluateAll((elements) => elements.map((element) => {
        const bounds = element.getBoundingClientRect();
        const name = element.querySelector(".ent-cc-attachment-name")!;
        const range = document.createRange();
        range.selectNodeContents(name);
        return { width: element.clientWidth, scrollWidth: element.scrollWidth, height: bounds.height,
          justifyContent: getComputedStyle(element).justifyContent,
          textContained: Array.from(range.getClientRects()).every((rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1) };
      }));
      for (const row of geometry) {
        expect(row.scrollWidth, JSON.stringify(row)).toBeLessThanOrEqual(row.width + 1);
        expect(row.textContained, JSON.stringify(row)).toBe(true);
        expect(row.height).toBeGreaterThanOrEqual(44);
        // Chrome 159 reports the same placement as "flow-start".
        expect(["flex-start", "flow-start"]).toContain(row.justifyContent);
      }
      await section.getByRole("button", { name: /^Open attachment: SyntheticUnbroken/u }).scrollIntoViewIfNeeded();
      await captureEvidence(page, `attachment-links-${device.name}`);
      expect(requests).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    });
  });
}

test("attachment metadata refresh distinguishes waiting, missing, empty and deleted files", async ({ page }) => {
  await openView(page, { scenario: "attachments" });
  const note = page.getByRole("button", { name: /^Attachment overview,/u });
  await note.click();
  const section = page.locator(".ent-cc-note-attachments");
  await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { setAttachmentCacheReady(value: boolean): void } }).kbccBrowserHarness.setAttachmentCacheReady(false));
  await refresh(page);
  await expect(section).toContainText("Waiting for Obsidian to read this note’s links.");
  await page.evaluate(() => {
    const host = (window as unknown as { kbccBrowserHarness: { setAttachmentCacheReady(value: boolean): void; syncMissingAttachment(): void } }).kbccBrowserHarness;
    host.setAttachmentCacheReady(true); host.syncMissingAttachment();
  });
  await refresh(page);
  await section.locator(".ent-cc-attachments-more").click();
  await expect(section.getByRole("button", { name: "Open attachment: Not-synced.pdf", exact: true })).toHaveCount(1);
  const pdf = section.getByRole("button", { name: "Open attachment: Review.pdf", exact: true });
  await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { removeAttachment(path: string): void } }).kbccBrowserHarness.removeAttachment("Attachments/Review.pdf"));
  await pdf.click();
  expect(await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { relatedSnapshot(): { openedPaths: string[] } } }).kbccBrowserHarness.relatedSnapshot().openedPaths)).toEqual([]);
  await refresh(page);
  await expect(section.locator(".is-missing")).toContainText("Review.pdf");
  await page.getByRole("button", { name: /^Plain note,/u }).click();
  await expect(section).toContainText("No linked files in this note yet.");
});

const focusedAttachmentPath = (page: Page): Promise<string | null> => page.evaluate(() => document.activeElement?.getAttribute("data-ent-cc-attachment-path") ?? null);

for (const direction of ["ltr", "rtl"] as const) test(`WF07 I1 I2 I3 ${direction} revealed attachments and focus survive a harmless refresh, are not stolen, and reset for another note`, async ({ page }) => {
  await openView(page, { scenario: "attachments" });
  await page.locator("#kbcc-view").evaluate((element, value) => element.setAttribute("dir", value), direction);
  await page.getByRole("button", { name: /^Attachment overview,/u }).click();
  const section = page.locator(".ent-cc-note-attachments");
  const rows = section.locator(".ent-cc-attachment-row");
  await expect(rows).toHaveCount(20);
  await section.locator(".ent-cc-attachments-more").click();
  await expect(rows).toHaveCount(28);
  const target = rows.nth(24);
  const path = await target.getAttribute("data-ent-cc-attachment-path");
  expect(path).toBeTruthy();
  await target.focus();
  await refresh(page);
  await expect(rows).toHaveCount(28);
  expect(await focusedAttachmentPath(page)).toBe(path);
  await page.evaluate(() => {
    const outside = document.body.createEl("input");
    outside.id = "wf07-outside";
    outside.focus();
  });
  await refresh(page);
  await expect(page.locator("#wf07-outside")).toBeFocused();
  await expect(rows).toHaveCount(28);
  await page.getByRole("button", { name: /^Plain note,/u }).click();
  await page.getByRole("button", { name: /^Attachment overview,/u }).click();
  await expect(rows).toHaveCount(20);
});

test("WF07 I4 a narrow desktop pane is not a modal dialog and lets Tab leave the inspector", async ({ page }) => {
  await openView(page, { scenario: "attachments", width: 600, height: 900 });
  await page.getByRole("button", { name: /^Attachment overview,/u }).click();
  const inspector = page.locator(".ent-cc-inspector");
  await expect(inspector).toHaveAttribute("role", "complementary");
  await expect(inspector).not.toHaveAttribute("aria-modal", /.*/u);
  await page.evaluate(() => {
    const outside = document.body.createEl("input");
    outside.id = "wf07-i4-after";
    const items = Array.from(document.querySelectorAll<HTMLElement>(".ent-cc-inspector button, .ent-cc-inspector summary")).filter((element) => element.offsetParent !== null);
    items[items.length - 1].focus();
  });
  await page.keyboard.press("Tab");
  await expect(page.locator("#wf07-i4-after")).toBeFocused();
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest(".ent-cc-inspector")))).toBe(false);
});

for (const device of [
  { name: "phone390", width: 390, height: 844 },
  { name: "narrow tablet 768", width: 768, height: 1024 },
  { name: "wide tablet 1180", width: 1180, height: 820 },
]) test.describe(`WF07 I4 ${device.name}`, () => {
  test.use({ hasTouch: true });
  test("an actual mobile compact inspector keeps its dialog trap and Escape", async ({ page }) => {
    await openView(page, { scenario: "attachments", mobile: true, width: device.width, height: device.height });
    await page.getByRole("button", { name: /^Attachment overview,/u }).click();
    const inspector = page.locator(".ent-cc-inspector");
    await expect(inspector).toHaveAttribute("role", "dialog");
    await expect(inspector).toHaveAttribute("aria-modal", "true");
    await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll<HTMLElement>(".ent-cc-inspector button, .ent-cc-inspector summary")).filter((element) => element.offsetParent !== null);
      items[items.length - 1].focus();
    });
    await page.keyboard.press("Tab");
    await expect(page.locator(".ent-cc-inspector-close")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(inspector).toHaveCount(0);
  });
});

test("WF07 I5 Expand and Next-list controls change their names without contradictory pressed state", async ({ page }) => {
  await openView(page, { scenario: "attachments" });
  await page.getByRole("button", { name: /^Attachment overview,/u }).click();
  const expand = page.getByRole("button", { name: "Expand note details", exact: true });
  await expect(expand).not.toHaveAttribute("aria-pressed", /.*/u);
  await expand.click();
  const back = page.getByRole("button", { name: "Back to split view", exact: true });
  await expect(back).toBeFocused();
  await expect(back).not.toHaveAttribute("aria-pressed", /.*/u);
  await back.click();
  await expect(page.getByRole("button", { name: "Expand note details", exact: true })).toBeFocused();
  const add = page.getByRole("button", { name: "Add to Next list", exact: true });
  await expect(add).not.toHaveAttribute("aria-pressed", /.*/u);
  // The synthetic host does not persist Next-list state; the click-and-rerender half is a runtime test (view-state WF07 I5).
});

for (const direction of ["ltr", "rtl"] as const) test(`WF07 I6 ${direction} a deleted attachment gives persistent live feedback that survives refresh, is replaced, and can be dismissed`, async ({ page }) => {
  await openView(page, { scenario: "attachments" });
  await page.locator("#kbcc-view").evaluate((element, value) => element.setAttribute("dir", value), direction);
  await page.getByRole("button", { name: /^Attachment overview,/u }).click();
  const feedback = page.locator(".ent-cc-view-feedback");
  await expect(feedback).toBeHidden();
  await expect(page.locator('.ent-cc-view-feedback [role="status"]')).toHaveCount(1);
  await expect(page.locator('.ent-cc-view-feedback [role="alert"]')).toHaveCount(1);
  const pdf = page.locator(".ent-cc-note-attachments").getByRole("button", { name: "Open attachment: Review.pdf", exact: true });
  await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { removeAttachment(path: string): void } }).kbccBrowserHarness.removeAttachment("Attachments/Review.pdf"));
  await pdf.click();
  await expect(feedback).toBeVisible();
  await expect(feedback).toContainText("Linked reference not found; it may be a note or file: Review.pdf");
  await expect(feedback).not.toContainText(/syncing|this device/u);
  await refresh(page);
  await expect(feedback).toContainText("Review.pdf");
  await page.locator(".ent-cc-note-attachments").getByRole("button", { name: "Open attachment: Diagram.png", exact: true }).click();
  await expect(feedback).toContainText("Opened Diagram.png.");
  await expect(feedback).not.toContainText("Linked reference not found");
  const dismiss = feedback.getByRole("button", { name: "Dismiss message", exact: true });
  await dismiss.focus();
  await page.keyboard.press("Enter");
  await expect(feedback).toBeHidden();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
});

interface PlaceholderLinkCalls { placed: Array<{ path: string; group: string }>; linked: Array<{ subjectId: string; path: string; merge: boolean }> }
const linkCalls = (page: Page): Promise<PlaceholderLinkCalls> => page.evaluate(() => (window as unknown as { kbccBrowserHarness: { placeholderLinkSnapshot(): PlaceholderLinkCalls } }).kbccBrowserHarness.placeholderLinkSnapshot());
async function startAddExisting(page: Page, note: string): Promise<void> {
  await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { startAddExisting(): void } }).kbccBrowserHarness.startAddExisting());
  await page.getByRole("option", { name: new RegExp(note, "u") }).click();
}

test.describe("WF10 placeholder choice", () => {
  test("P1 a matching note offers an explicit choice and linking happens only when chosen", async ({ page }) => {
    await openView(page, { scenario: "placeholder-link", count: 8 });
    await startAddExisting(page, "Laryngomalacia");
    await expect(page.getByRole("dialog")).toContainText("matches an imported subject");
    const link = page.getByRole("option", { name: /Link to “Laryngomalacia”.*Airway.*title match/u });
    await expect(link).toHaveCount(1);
    await expect(page.getByRole("option", { name: /separately, without linking/u })).toHaveCount(1);
    expect(await linkCalls(page)).toEqual({ placed: [], linked: [] });
    await link.click();
    // WF11 F04: the effects are reviewed before any write; Cancel leaves no link.
    const review = page.getByRole("dialog", { name: "Link note to imported subject?", exact: true });
    await expect(review).toContainText("Direct Index membership");
    await expect(review).toContainText("The Markdown note is not changed");
    expect(await linkCalls(page)).toEqual({ placed: [], linked: [] });
    await review.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect((await linkCalls(page)).linked).toEqual([]);
    await startAddExisting(page, "Laryngomalacia");
    await page.getByRole("option", { name: /Link to “Laryngomalacia”/u }).click();
    await page.getByRole("dialog", { name: "Link note to imported subject?", exact: true }).getByRole("button", { name: "Link note", exact: true }).click();
    await expect.poll(async () => (await linkCalls(page)).linked).toEqual([{ subjectId: "subject-larynx", path: "Inbox/Laryngomalacia.md", merge: false }]);
    expect((await linkCalls(page)).placed).toEqual([]);
  });

  test("P3 add separately keeps the group picker, cancel writes nothing, and no match skips the choice", async ({ page }) => {
    await openView(page, { scenario: "placeholder-link", count: 8 });
    await startAddExisting(page, "Laryngomalacia");
    await page.getByRole("option", { name: /separately, without linking/u }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Place “Laryngomalacia”");
    await dialog.getByRole("button", { name: /^Add to /u }).click();
    await expect.poll(async () => (await linkCalls(page)).placed).toEqual([{ path: "Inbox/Laryngomalacia.md", group: "Airway" }]);
    expect((await linkCalls(page)).linked).toEqual([]);

    await startAddExisting(page, "Laryngomalacia");
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await linkCalls(page)).toEqual({ placed: [{ path: "Inbox/Laryngomalacia.md", group: "Airway" }], linked: [] });

    await startAddExisting(page, "Standalone");
    await expect(page.getByRole("dialog")).toContainText("Place “Standalone”");
    await expect(page.getByRole("dialog")).not.toContainText("matches an imported subject");
  });
});

test.describe("WF07 R4 phone", () => {
  test.use({ hasTouch: true });
  test("feedback about a very long attachment name wraps inside a 390px phone with Dismiss reachable", async ({ page }) => {
    await openView(page, { scenario: "attachments", mobile: true, width: 390, height: 844 });
    await page.getByRole("button", { name: /^Attachment overview,/u }).click();
    const section = page.locator(".ent-cc-note-attachments");
    await section.locator(".ent-cc-attachments-more").click();
    await section.getByRole("button", { name: /^Open attachment: SyntheticUnbroken/u }).click();
    const feedback = page.locator(".ent-cc-view-feedback");
    await expect(feedback).toContainText("Opened SyntheticUnbroken");
    const geometry = await feedback.evaluate((region) => ({ client: region.clientWidth, scroll: region.scrollWidth, viewport: innerWidth,
      dismissRight: region.querySelector("button")!.getBoundingClientRect().right }));
    expect(geometry.scroll).toBeLessThanOrEqual(geometry.client);
    expect(geometry.dismissRight).toBeLessThanOrEqual(geometry.viewport);
    await expect(feedback.getByRole("button", { name: "Dismiss message", exact: true })).toBeVisible();
  });
});

async function workspaceLayoutSnapshot(page: Page): Promise<{ localValues: Record<string, { version: number; inspectorWidth: number; tabletSplit: boolean }>; organizationUnchanged: boolean }> {
  return page.evaluate(() => (window as unknown as { kbccBrowserHarness: { workspaceLayoutSnapshot(): { localValues: Record<string, { version: number; inspectorWidth: number; tabletSplit: boolean }>; organizationUnchanged: boolean } } }).kbccBrowserHarness.workspaceLayoutSnapshot());
}

test("desktop pane resize supports pointer, keyboard, cancellation and device-local restart", async ({ page }) => {
  await openView(page, { count: 80 });
  await page.getByRole("button", { name: /^Research note 000,/u }).click();
  const separator = page.getByRole("separator", { name: "Resize note details", exact: true });
  const inspector = page.locator(".ent-cc-inspector");
  const tree = page.locator(".ent-cc-tree-panel");
  await expect(separator).toHaveAttribute("aria-orientation", "vertical");
  await expect(separator).toHaveAttribute("aria-valuenow", "380");
  await tree.evaluate((element) => { element.scrollTop = 200; });
  const initialScroll = await tree.evaluate((element) => element.scrollTop);
  await page.evaluate(() => { (window as unknown as { originalTree: Element | null }).originalTree = document.querySelector(".ent-cc-tree-panel"); });
  await separator.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(separator).toHaveAttribute("aria-valuenow", "396");
  await expect(separator).toBeFocused();
  expect((await inspector.boundingBox())!.width).toBeCloseTo(396, 0);
  await page.keyboard.press("ArrowRight");
  await expect(separator).toHaveAttribute("aria-valuenow", "380");
  await page.keyboard.press("End");
  expect((await tree.boundingBox())!.width).toBeGreaterThanOrEqual(520);
  expect(Number(await separator.getAttribute("aria-valuenow"))).toBe(Number(await separator.getAttribute("aria-valuemax")));
  await page.keyboard.press("Home");
  await expect(separator).toHaveAttribute("aria-valuenow", "320");
  await page.getByRole("button", { name: "Panel width options", exact: true }).click();
  await page.getByRole("menuitem", { name: "Reset panel width", exact: true }).click();
  await expect(separator).toHaveAttribute("aria-valuenow", "380");
  const beforeDrag = await workspaceLayoutSnapshot(page);
  const rect = (await separator.boundingBox())!;
  const x = rect.x + rect.width / 2;
  const y = rect.y + Math.min(80, rect.height / 2);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 100, y, { steps: 5 });
  await expect(separator).toHaveAttribute("aria-valuenow", "480");
  expect((await workspaceLayoutSnapshot(page)).localValues, "Dragging must not repeatedly persist device preferences").toEqual(beforeDrag.localValues);
  await page.mouse.up();
  expect((await workspaceLayoutSnapshot(page)).localValues["ent-vault-command-center.workspace-layout.v1"].inspectorWidth).toBe(480);
  expect(await tree.evaluate((element) => element.scrollTop)).toBeCloseTo(initialScroll, 0);
  expect(await page.evaluate(() => (window as unknown as { originalTree: Element | null }).originalTree === document.querySelector(".ent-cc-tree-panel")), "Resizing must not rebuild the index").toBe(true);
  const cancelRect = (await separator.boundingBox())!;
  await page.mouse.move(cancelRect.x + cancelRect.width / 2, y); await page.mouse.down();
  await page.mouse.move(cancelRect.x - 80, y);
  await page.keyboard.press("Escape"); await page.mouse.up();
  await expect(separator).toHaveAttribute("aria-valuenow", "480");
  await expect(page.locator(".ent-cc-workspace")).not.toHaveClass(/is-resizing-inspector/u);
  expect((await workspaceLayoutSnapshot(page)).organizationUnchanged).toBe(true);
  await captureEvidence(page, "desktop-resized-details");
  await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { reopenView(): Promise<void> } }).kbccBrowserHarness.reopenView());
  await page.getByRole("button", { name: /^Research note 000,/u }).click();
  await expect(separator).toHaveAttribute("aria-valuenow", "480");
  expect((await inspector.boundingBox())!.width).toBeCloseTo(480, 0);
  await page.setViewportSize({ width: 1100, height: 960 });
  expect((await tree.boundingBox())!.width).toBeGreaterThanOrEqual(520);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 1440, height: 960 });
  await expect(separator).toHaveAttribute("aria-valuenow", "480");
});

test("desktop note details expand, restore and hide without losing index position", async ({ page }) => {
  await openView(page, { count: 80 });
  const selected = page.getByRole("button", { name: /^Research note 010,/u });
  await selected.click();
  const tree = page.locator(".ent-cc-tree-panel");
  const inspector = page.locator(".ent-cc-inspector");
  const workspace = page.locator(".ent-cc-workspace");
  const separator = page.getByRole("separator", { name: "Resize note details", exact: true });
  const before = await tree.evaluate((element) => element.scrollTop);
  const oldWidth = (await inspector.boundingBox())!.width;
  await page.getByRole("button", { name: "Expand note details", exact: true }).click();
  await expect(tree).toBeHidden(); await expect(separator).toBeHidden();
  await expect(inspector).toHaveAttribute("role", "complementary");
  expect((await inspector.boundingBox())!.width).toBeCloseTo((await workspace.boundingBox())!.width, 0);
  const restore = page.getByRole("button", { name: "Back to split view", exact: true });
  await expect(restore).toBeFocused();
  await captureEvidence(page, "desktop-expanded-details");
  await page.keyboard.press("Escape");
  await expect(tree).toBeVisible(); await expect(separator).toBeVisible();
  expect((await inspector.boundingBox())!.width).toBeCloseTo(oldWidth, 0);
  expect(await tree.evaluate((element) => element.scrollTop)).toBeCloseTo(before, 0);
  await page.getByRole("button", { name: "Hide note details", exact: true }).click();
  await expect(inspector).toBeHidden(); await expect(separator).toBeHidden();
  await expect(selected).toBeFocused();
  expect((await tree.boundingBox())!.width).toBeCloseTo((await workspace.boundingBox())!.width, 0);
  // The established row shortcut is Space for details; Enter opens the note.
  await page.keyboard.press("Space");
  await expect(inspector).toBeVisible(); await expect(separator).toBeVisible();
  expect((await inspector.boundingBox())!.width).toBeCloseTo(oldWidth, 0);
  expect((await workspaceLayoutSnapshot(page)).organizationUnchanged).toBe(true);
});

test("RTL pane resizing and explicit width options respect their visual direction", async ({ page }) => {
  await openView(page, { count: 8 });
  await page.locator("#kbcc-view").evaluate((element) => element.setAttribute("dir", "rtl"));
  await page.getByRole("button", { name: /^Research note 000,/u }).click();
  const separator = page.getByRole("separator", { name: "Resize note details", exact: true });
  const inspector = page.locator(".ent-cc-inspector");
  const tree = page.locator(".ent-cc-tree-panel");
  expect((await inspector.boundingBox())!.x).toBeLessThan((await tree.boundingBox())!.x);
  await separator.focus(); await page.keyboard.press("ArrowRight");
  await expect(separator).toHaveAttribute("aria-valuenow", "396");
  await page.keyboard.press("ArrowLeft");
  await expect(separator).toHaveAttribute("aria-valuenow", "380");
  await page.getByRole("button", { name: "Panel width options", exact: true }).click();
  await page.getByRole("menuitem", { name: "Wider note details", exact: true }).click();
  const wider = Number(await separator.getAttribute("aria-valuenow"));
  expect(wider).toBeGreaterThan(380);
  await page.getByRole("button", { name: "Panel width options", exact: true }).click();
  await page.getByRole("menuitem", { name: "Narrower note details", exact: true }).click();
  expect(Number(await separator.getAttribute("aria-valuenow"))).toBeLessThan(wider);
  const rect = (await separator.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + 60); await page.mouse.down();
  await page.mouse.move(rect.x + rect.width / 2 + 80, rect.y + 60); await page.mouse.up();
  await expect(separator).toHaveAttribute("aria-valuenow", "460");
  expect((await inspector.boundingBox())!.width).toBeCloseTo(460, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  expect((await workspaceLayoutSnapshot(page)).organizationUnchanged).toBe(true);
  await captureEvidence(page, "desktop-resize-rtl");
});

test.describe("tablet split opt-in", () => {
  test.use({ hasTouch: true });
  test("wide tablet defaults to full-width and restores an explicit split preference after rotation", async ({ page }) => {
    await openView(page, { mobile: true, width: 1180, height: 820, count: 80 });
    await expect(page.getByRole("separator", { name: "Resize note details", exact: true })).toHaveCount(0);
    await page.locator(".ent-cc-workspace-options > summary").tap();
    const toggle = page.getByRole("button", { name: "Split view on wide screens", exact: true });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.tap();
    await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", "wide");
    await page.locator(".ent-cc-workspace-options > summary").tap();
    await page.getByRole("button", { name: /^Research note 000,/u }).tap();
    const separator = page.getByRole("separator", { name: "Resize note details", exact: true });
    await expect(separator).toBeVisible();
    await expect(page.locator(".ent-cc-inspector")).toHaveAttribute("role", "complementary");
    await separator.focus(); await page.keyboard.press("ArrowLeft");
    await expect(separator).toHaveAttribute("aria-valuenow", "396");
    await page.setViewportSize({ width: 820, height: 1180 });
    await expect(separator).toHaveCount(0);
    await expect(page.locator(".ent-cc-inspector")).toHaveAttribute("role", "dialog");
    await expect(page.getByRole("button", { name: "Back to main page", exact: true })).toBeInViewport();
    await page.setViewportSize({ width: 1180, height: 820 });
    await expect(separator).toBeVisible();
    await expect(separator).toHaveAttribute("aria-valuenow", "396");
    const local = (await workspaceLayoutSnapshot(page)).localValues["ent-vault-command-center.workspace-layout.v1"];
    expect(local.tabletSplit).toBe(true);
    expect(local.inspectorWidth).toBe(396);
    expect((await workspaceLayoutSnapshot(page)).organizationUnchanged).toBe(true);
    await captureEvidence(page, "tablet-explicit-split");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(separator).toHaveCount(0);
    await expect(page.locator(".ent-cc-inspector")).toHaveAttribute("role", "dialog");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });

  test("resize grip opts out of host swipe without disabling normal content swipes", async ({ page }) => {
    await openView(page, { mobile: true, width: 1180, height: 820, count: 8 });
    await page.locator(".ent-cc-workspace-options > summary").tap();
    await page.getByRole("button", { name: "Split view on wide screens", exact: true }).tap();
    await page.locator(".ent-cc-workspace-options > summary").tap();
    await page.getByRole("button", { name: /^Research note 000,/u }).tap();
    const separator = page.getByRole("separator", { name: "Resize note details", exact: true });
    await expect(separator).toBeVisible();
    // Obsidian's mobile host independently observes bubbling touchstart and
    // skips ancestors with data-ignore-swipe. Pointer prevention does not
    // suppress that recognizer. This models the contract, not native iOS.
    await page.evaluate(() => {
      const touches: Array<{ ignored: boolean; trusted: boolean }> = [];
      Object.assign(window, { resizeHostTouches: touches });
      document.body.addEventListener("touchstart", (event) => {
        let ignored = false;
        for (let node = event.target as Node | null; node; node = node.parentNode) {
          if (node.nodeType === Node.ELEMENT_NODE && (node as HTMLElement).dataset?.ignoreSwipe) { ignored = true; break; }
        }
        touches.push({ ignored, trusted: event.isTrusted });
      }, { passive: false });
    });
    await separator.tap();
    const touches = () => page.evaluate(() => (window as unknown as { resizeHostTouches: Array<{ ignored: boolean; trusted: boolean }> }).resizeHostTouches);
    await expect.poll(touches).toEqual([{ ignored: true, trusted: true }]);
    await page.getByRole("button", { name: /^Research note 000,/u }).tap();
    await expect.poll(touches).toEqual([{ ignored: true, trusted: true }, { ignored: false, trusted: true }]);
    await separator.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(separator).toHaveAttribute("aria-valuenow", "396");
    expect((await workspaceLayoutSnapshot(page)).organizationUnchanged).toBe(true);
  });

  test("split view keeps 44 px touch targets (browser emulation, not iPad hardware)", async ({ page }) => {
    await openView(page, { mobile: true, width: 1180, height: 820, count: 8, scenario: "related-overflow" });
    await page.locator(".ent-cc-workspace-options > summary").tap();
    await page.getByRole("button", { name: "Split view on wide screens", exact: true }).tap();
    await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", "wide");
    await page.getByRole("button", { name: /^Relationship overview,/u }).tap();
    await expect(page.locator(".ent-cc-view")).toHaveClass(/is-mobile-split/u);
    const targets: Array<{ name: string; selector: string; axes: Array<"width" | "height"> }> = [
      { name: "row more", selector: ".ent-cc-row-more", axes: ["width", "height"] },
      { name: "disclosure", selector: ".ent-cc-disclosure", axes: ["width", "height"] },
      { name: "subject row", selector: ".ent-cc-subject-row", axes: ["height"] },
      { name: "subject title", selector: ".ent-cc-subject-title", axes: ["height"] },
      { name: "header buttons", selector: ".ent-cc-header-actions .ent-cc-button", axes: ["height"] },
      { name: "undo", selector: ".ent-cc-history-action", axes: ["width", "height"] },
      { name: "inspector buttons", selector: ".ent-cc-inspector-actions .ent-cc-button, .ent-cc-inspector-actions .ent-cc-icon-button", axes: ["height"] },
      { name: "pin", selector: ".ent-cc-inspector-actions .ent-cc-icon-button", axes: ["width", "height"] },
      { name: "related records", selector: ".ent-cc-related-record", axes: ["height"] },
    ];
    const small: string[] = [];
    for (const target of targets) {
      const sizes = await page.locator(target.selector).evaluateAll((nodes) => nodes
        .map((node) => node.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0)
        .map((r) => ({ width: r.width, height: r.height })));
      if (sizes.length === 0) { small.push(`${target.name}: not found`); continue; }
      for (const axis of target.axes) {
        const min = Math.min(...sizes.map((s) => s[axis]));
        if (min < 44) small.push(`${target.name} ${axis} ${min}`);
      }
    }
    expect(small).toEqual([]);
    // The separator stays 24 px wide; a pseudo-element must extend the real hit area to 44 px.
    const separator = page.locator(".ent-cc-workspace-separator");
    const box = (await separator.boundingBox())!;
    const owner = (x: number) => page.evaluate(([px, py]) => {
      const hit = document.elementFromPoint(px, py);
      return Boolean(hit?.closest(".ent-cc-workspace-separator"));
    }, [x, box.y + box.height / 2]);
    const centre = box.x + box.width / 2;
    expect(await owner(centre - 20)).toBe(true);
    expect(await owner(centre + 20)).toBe(true);
    expect(await owner(centre - 24)).toBe(false);
    expect(await owner(centre + 24)).toBe(false);
    const before = Number(await separator.getAttribute("aria-valuenow"));
    const y = box.y + 60;
    await page.mouse.move(centre - 20, y); await page.mouse.down();
    await page.mouse.move(centre - 60, y); await page.mouse.up();
    expect(Number(await separator.getAttribute("aria-valuenow"))).not.toBe(before);
  });
});

test("fine-pointer desktop keeps compact control sizes", async ({ page }) => {
  await openView(page, { mobile: false, width: 1440, height: 960, count: 80 });
  await page.getByRole("button", { name: /^Research note 000,/u }).click();
  const size = (selector: string) => page.locator(selector).first().evaluate((node) => {
    const r = node.getBoundingClientRect(); return { width: Math.round(r.width), height: Math.round(r.height) };
  });
  await expect(page.locator(".ent-cc-view")).not.toHaveClass(/is-mobile-split/u);
  expect((await size(".ent-cc-workspace-separator")).width).toBe(24);
  expect((await size(".ent-cc-header-actions .ent-cc-button")).height).toBe(32);
  expect((await size(".ent-cc-inspector-actions .ent-cc-icon-button")).height).toBe(32);
  const more = await size(".ent-cc-row-more");
  expect(more.width).toBeLessThan(44);
  expect(more.height).toBeLessThan(44);
});

test.describe("single-note quick Organizer iPhone390 with status bar", () => {
  test.use({ hasTouch: true });

  async function openPhoneOrganizer(page: Page, scenario?: "quick-arabic") {
    await openView(page, { mobile: true, width: 390, height: 844, count: 8, scenario });
    await openModal(page, "quick-organizer");
    const dialog = page.getByRole("dialog", { name: "Organize this note", exact: true });
    await expect(dialog.locator(".ent-cc-note-organizer-section-heading h3")).toBeVisible();
    return dialog;
  }

  test("the 44-point close target clears the status bar", async ({ page }) => {
    const dialog = await openPhoneOrganizer(page);
    const inset = await dialog.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--safe-area-inset-top")));
    expect(inset).toBe(47);
    expect(await dialog.boundingBox()).toMatchObject({ x: 0, y: 0, width: 390 });
    const close = dialog.locator(".modal-close-button");
    await expect(close).toBeInViewport({ ratio: 1 });
    const box = (await close.boundingBox())!;
    expect.soft(box.y).toBeGreaterThanOrEqual(inset);
    expect.soft(box.width).toBeGreaterThanOrEqual(44);
    expect.soft(box.height).toBeGreaterThanOrEqual(44);
  });

  test("one frame surrounds the phone content without nested destination frames", async ({ page }, testInfo) => {
    const dialog = await openPhoneOrganizer(page);
    const edges = await dialog.evaluate((modal) => {
      const measure = (name: string, element: Element) => {
        const css = getComputedStyle(element);
        const border = parseFloat(css.borderLeftWidth) + parseFloat(css.borderRightWidth);
        const padding = parseFloat(css.paddingLeft) + parseFloat(css.paddingRight);
        const background = css.backgroundColor;
        return { name, border, padding, background, framed: border > 0 || padding > 0 || background !== "rgba(0, 0, 0, 0)" };
      };
      return {
        shell: [
          measure("window", modal),
          measure("content area", modal.querySelector(".modal-content")!),
          measure("scrolling panel", modal.querySelector(".ent-cc-note-organizer-panel")!),
        ],
        // Follow the collection search inward too: these wrappers can each consume width.
        form: [
          measure("destination section", modal.querySelector(".ent-cc-note-organizer-destination-section")!),
          measure("destination card", modal.querySelector(".ent-cc-note-organizer-destination-card")!),
          measure("collections fieldset", modal.querySelector(".ent-cc-note-organizer-collection-list")!.closest("fieldset")!),
        ],
      };
    });
    await testInfo.attach("phone-frames", { body: JSON.stringify(edges), contentType: "application/json" });
    expect.soft(edges.shell.filter((edge) => edge.framed)).toHaveLength(1);
    expect.soft(edges.form.filter((edge) => edge.framed).length, JSON.stringify(edges.form)).toBeLessThanOrEqual(1);
  });

  test("both searches, their lists and the final control scroll clear of the footer", async ({ page }, testInfo) => {
    const dialog = await openPhoneOrganizer(page);
    const panel = dialog.locator(".ent-cc-note-organizer-panel");
    const footer = dialog.locator(".ent-cc-note-organizer-footer");
    const checkVisible = async (label: string, controls: Locator[]) => {
      const bounds = (await panel.boundingBox())!;
      const buttons = (await footer.boundingBox())!;
      const boxes = await Promise.all(controls.map((control) => control.boundingBox()));
      await testInfo.attach(label, { body: JSON.stringify({ bounds, buttons, boxes }), contentType: "application/json" });
      expect.soft(bounds.y + bounds.height).toBeLessThanOrEqual(buttons.y);
      for (const [i, control] of controls.entries()) {
        await expect.soft(control, label).toBeInViewport({ ratio: 1 });
        const box = boxes[i]!;
        expect.soft(box.y, label).toBeGreaterThanOrEqual(bounds.y);
        expect.soft(box.y + box.height, label).toBeLessThanOrEqual(buttons.y);
      }
    };
    const collections = dialog.getByRole("searchbox", { name: "Find a collection or subheading" });
    await collections.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkVisible("collections", [collections, dialog.locator(".ent-cc-note-organizer-collection-list"),
      dialog.locator(".ent-cc-note-organizer-collection-choice").last()]);
    await dialog.getByRole("combobox", { name: "Index heading" }).selectOption("Research");
    const headings = dialog.getByRole("searchbox", { name: "Find a heading or note" });
    await headings.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkVisible("headings", [headings, dialog.getByRole("combobox", { name: "Under heading or note" })]);
    await panel.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await checkVisible("end", [dialog.locator(".ent-cc-note-organizer-collection-choice").last(),
      dialog.getByRole("button", { name: "More options: other knowledge bases" })]);
  });

  test("Review placement uses the accent and Cancel does not", async ({ page }, testInfo) => {
    const dialog = await openPhoneOrganizer(page);
    const review = dialog.getByRole("button", { name: "Review placement", exact: true });
    const cancel = dialog.getByRole("button", { name: "Cancel", exact: true });
    const background = (el: Element) => getComputedStyle(el).backgroundColor;
    const colors = {
      accent: await dialog.locator(".ent-cc-note-organizer-progress-step.is-active .ent-cc-note-organizer-progress-number").evaluate(background),
      review: await review.evaluate(background), cancel: await cancel.evaluate(background),
      disabled: await review.isDisabled(), opacity: await review.evaluate((el) => getComputedStyle(el).opacity),
    };
    await testInfo.attach("footer-colors", { body: JSON.stringify(colors), contentType: "application/json" });
    expect.soft(colors.disabled).toBe(false);
    expect.soft(colors.review).toBe(colors.accent);
    expect.soft(colors.review).not.toBe(colors.cancel);
  });

  for (const arabic of [true, false]) {
    test(arabic ? "Arabic starts on the right and each mixed path part is isolated" : "English title and path still start on the left", async ({ page }, testInfo) => {
      const dialog = await openPhoneOrganizer(page, arabic ? "quick-arabic" : undefined);
      const title = arabic ? "ملاحظة تجريبية" : "Selected research note";
      const intro = dialog.locator(".ent-cc-note-organizer-section-heading");
      await expect(intro.locator("h3")).toHaveText(title);
      await expect(intro.locator("p")).toHaveText(`Research/${title}.md`);
      const layout = await intro.evaluate((section) => {
        const textBounds = (element: Element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const text = range.getBoundingClientRect();
          const box = element.getBoundingClientRect();
          return { direction: getComputedStyle(element).direction, left: text.left - box.left, right: box.right - text.right };
        };
        const path = section.querySelector("p")!;
        const parts = Array.from(path.children).filter((part) => getComputedStyle(part).unicodeBidi === "isolate");
        return { title: textBounds(section.querySelector("h3")!), path: textBounds(path),
          parts: parts.map((part) => ({ text: part.textContent, direction: getComputedStyle(part).direction })) };
      });
      await testInfo.attach("note-direction", { body: JSON.stringify(layout), contentType: "application/json" });
      expect.soft(layout.title.direction).toBe(arabic ? "rtl" : "ltr");
      expect.soft(Math.abs(arabic ? layout.title.right : layout.title.left)).toBeLessThanOrEqual(1);
      if (arabic) {
        expect.soft(layout.parts).toEqual([{ text: "Research", direction: "ltr" }, { text: `${title}.md`, direction: "rtl" }]);
      } else {
        expect(layout.path.direction).toBe("ltr");
        expect(Math.abs(layout.path.left)).toBeLessThanOrEqual(1);
      }
    });
  }
});

for (const device of [
    { name: "iPhone390", width: 390, height: 844, mobile: true },
    { name: "iPad1180", width: 1180, height: 820, mobile: true },
    { name: "desktop1440", width: 1440, height: 960, mobile: false },
]) {
  test.describe(`single-note quick Organizer ${device.name}`, () => {
    test.use({ hasTouch: device.mobile });
    test("exact two-step placement, searchable parent, Back and real engine save", async ({ page }) => {
      await openView(page, { ...device, count: 8 });
      await openModal(page, "quick-organizer");
      const dialog = page.getByRole("dialog", { name: "Organize this note", exact: true });
      const original = await quickOrganizerSnapshot(page);
      await expect(dialog.locator(".ent-cc-note-organizer-progress-step")).toHaveCount(2);
      await expect(dialog.locator(".ent-cc-note-organizer-progress-step").first()).toContainText("Choose location");
      await expect(dialog.getByRole("heading", { name: "Selected research note", exact: true })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Choose destinations", exact: true })).toHaveCount(0);
      await expect(dialog.getByRole("button", { name: "Add knowledge base", exact: true })).toHaveCount(0);
      await expect(dialog.getByRole("combobox", { name: "Action", exact: true })).toHaveCount(0);
      await expect(dialog.locator(".ent-cc-note-organizer-card-header")).toHaveCSS("display", "none");
      expect(await dialog.locator("[hidden]").evaluateAll((elements) => elements.every((element) => element.getBoundingClientRect().height === 0))).toBe(true);
      const base = dialog.getByRole("combobox", { name: "Knowledge base", exact: true });
      const mode = dialog.getByRole("combobox", { name: "Place in", exact: true });
      const heading = dialog.getByRole("combobox", { name: "Index heading", exact: true });
      const parent = dialog.getByRole("combobox", { name: "Under heading or note", exact: true });
      await expect(mode).toHaveValue("index");
      await expect(heading).toHaveValue("General");
      await expect(parent).toHaveValue("");
      expect((await dialog.boundingBox())?.width).toBeLessThanOrEqual(720);
      await captureEvidence(page, `quick-location-${device.name}`);

      // A real asynchronous base reload must return focus to the live select.
      await base.focus();
      await base.selectOption("quick-second-base");
      await expect(base).toBeFocused();
      await base.selectOption(original.activeBase);
      await expect(base).toBeFocused();
      await heading.focus();
      await heading.selectOption("Research");
      await expect(heading).toBeFocused();
      const search = dialog.getByRole("searchbox", { name: "Find a heading or note", exact: true });
      await expect(parent.locator("option")).toHaveCount(18);
      await search.fill("Methods");
      await expect(search).toBeFocused();
      await expect(parent.locator("option")).toHaveCount(2);
      await page.keyboard.press("Tab");
      await expect(parent).toBeFocused();
      await parent.selectOption("Research/Methods.md");
      await expect(parent).toBeFocused();
      await expect(parent.locator("option:checked")).toHaveText("Evidence / Study design / Methods");
      await search.fill("unmatched filter");
      await expect(parent).toHaveValue("Research/Methods.md");
      await expect(dialog.getByRole("status")).toContainText(["0 matching locations. Your current selection is kept."]);
      await search.fill("Methods");
      for (const control of [mode, heading, search, parent, dialog.getByRole("button", { name: "Review placement", exact: true })]) {
        const rect = await control.boundingBox();
        expect(rect?.height, "Organizer control remains a 44px target").toBeGreaterThanOrEqual(44);
        expect(rect?.width).toBeGreaterThanOrEqual(44);
      }
      await parent.scrollIntoViewIfNeeded();
      await captureEvidence(page, `quick-parent-${device.name}`);
      if (device.mobile) {
        // This is a reduced browser viewport, not a physical iOS keyboard.
        // Verify the editor remains operable when keyboard-sized space is lost.
        await search.focus();
        await page.setViewportSize({ width: device.width, height: device.height - 300 });
        await expect(search).toBeFocused();
        await parent.scrollIntoViewIfNeeded();
        expect(await parent.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const panel = element.closest(".ent-cc-note-organizer-panel")!.getBoundingClientRect();
          return rect.top >= panel.top - 1 && rect.bottom <= panel.bottom + 1;
        }), "Parent control remains reachable in a reduced viewport").toBe(true);
        const footerBounds = await dialog.locator(".ent-cc-note-organizer-footer").boundingBox();
        expect((footerBounds?.y ?? 0) + (footerBounds?.height ?? 0)).toBeLessThanOrEqual(device.height - 300);
        await page.setViewportSize({ width: device.width, height: device.height });
        await expect(parent).toHaveValue("Research/Methods.md");
      }
      expect((await quickOrganizerSnapshot(page)).unchanged).toBe(true);
      const review = dialog.getByRole("button", { name: "Review placement", exact: true });
      await review.scrollIntoViewIfNeeded();
      await clickRenderedCenter(page, review, device.mobile);
      await expect(dialog.getByRole("heading", { name: "Review exact organization changes", exact: true })).toBeFocused();
      await expect(dialog.locator(".ent-cc-note-organizer-review-row")).toHaveCount(1);
      await expect(dialog.getByText("Primary: Index — General / Heading root", { exact: true })).toBeVisible();
      await expect(dialog.getByText("Primary: Index — Research / Evidence / Study design / Methods", { exact: true })).toBeVisible();
      await expect(dialog.getByText("0 files moved · 0 files renamed · 0 Markdown files rewritten · 0 folder links changed", { exact: true })).toBeVisible();
      expect((await quickOrganizerSnapshot(page)).unchanged).toBe(true);
      const afterLocation = dialog.getByText("Primary: Index — Research / Evidence / Study design / Methods", { exact: true });
      await afterLocation.scrollIntoViewIfNeeded();
      expect(await afterLocation.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const panel = element.closest(".ent-cc-note-organizer-panel")!.getBoundingClientRect();
        return rect.top >= panel.top - 1 && rect.bottom <= panel.bottom + 1;
      }), "Exact destination can be read above the pinned footer before Save").toBe(true);
      await captureEvidence(page, `quick-review-${device.name}`);
      await dialog.getByRole("button", { name: "Back to destinations", exact: true }).click();
      await expect(parent).toHaveValue("Research/Methods.md");
      await expect(search).toHaveValue("Methods");
      await expect(dialog.getByRole("heading", { name: "Selected research note", exact: true })).toBeFocused();
      await review.click();
      const save = dialog.getByRole("button", { name: "Save organization", exact: true });
      await expect(save).toBeEnabled();
      await save.scrollIntoViewIfNeeded();
      await clickRenderedCenter(page, save, device.mobile);
      await expect(dialog).toHaveCount(0);
      const saved = await quickOrganizerSnapshot(page);
      expect(saved).toMatchObject({ prepared: 2, applied: 1, unchanged: false, parent: "Research/Methods.md", group: "Research", undoCount: 1, activeBase: original.activeBase });
      expect(saved.parents).toEqual(original.parents);
      expect(saved.secondBase).toBe(original.secondBase);
      expect(saved.collections).toEqual([]);

      // Reopening seeds the exact saved parent, and a no-op closes without
      // applying another candidate or adding another Undo snapshot.
      await openModal(page, "quick-organizer");
      await expect(heading).toHaveValue("Research");
      await expect(parent).toHaveValue("Research/Methods.md");
      await review.click();
      const done = dialog.getByRole("button", { name: "Done — no changes needed", exact: true });
      await expect(done).toBeEnabled();
      await done.click();
      await expect(dialog).toHaveCount(0);
      expect(await quickOrganizerSnapshot(page)).toMatchObject({ prepared: 3, applied: 1, undoCount: 1 });
    });

    test("visible Collection membership and advanced other bases remain reachable and exact", async ({ page }) => {
      await openView(page, { ...device, count: 8 });
      await openModal(page, "quick-organizer");
      const dialog = page.getByRole("dialog", { name: "Organize this note", exact: true });
      const original = await quickOrganizerSnapshot(page);
      const membership = dialog.getByRole("checkbox", { name: "Reading this week", exact: true });
      await expect(membership).toBeVisible();
      await expect(membership).not.toBeChecked();
      const advanced = dialog.getByRole("button", { name: "More options: other knowledge bases", exact: true });
      await expect(advanced).toHaveAttribute("aria-expanded", "false");
      await advanced.focus();
      await page.keyboard.press("Enter");
      const hideAdvanced = dialog.getByRole("button", { name: "Hide advanced options", exact: true });
      await expect(hideAdvanced).toHaveAttribute("aria-expanded", "true");
      await expect(hideAdvanced).toBeFocused();
      await dialog.getByRole("button", { name: "Add knowledge base", exact: true }).click();
      await expect(dialog.getByRole("combobox", { name: "Knowledge base", exact: true })).toHaveCount(2);
      await dialog.getByRole("combobox", { name: "Knowledge base", exact: true }).nth(1).selectOption("quick-second-base");
      await dialog.getByRole("button", { name: "Remove this knowledge base destination", exact: true }).nth(1).click();
      await expect(dialog.getByRole("combobox", { name: "Knowledge base", exact: true })).toHaveCount(1);
      await membership.check();
      await expect(membership).toBeChecked();
      await expect(membership).toBeFocused();
      await hideAdvanced.click();
      // A non-default Collection draft must remain visible, never silently
      // disappear when the optional controls are collapsed.
      await expect(membership).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Add knowledge base", exact: true })).toHaveCount(0);
      expect((await quickOrganizerSnapshot(page)).unchanged).toBe(true);
      const review = dialog.getByRole("button", { name: "Review placement", exact: true });
      await review.scrollIntoViewIfNeeded();
      await captureEvidence(page, `quick-advanced-${device.name}`);
      await clickRenderedCenter(page, review, device.mobile);
      await expect(dialog.locator(".ent-cc-note-organizer-review-row")).toHaveCount(1);
      await expect(dialog.getByText("Collections: Reading this week", { exact: true })).toBeVisible();
      const save = dialog.getByRole("button", { name: "Save organization", exact: true });
      await save.scrollIntoViewIfNeeded();
      await clickRenderedCenter(page, save, device.mobile);
      await expect(dialog).toHaveCount(0);
      const saved = await quickOrganizerSnapshot(page);
      expect(saved).toMatchObject({ prepared: 1, applied: 1, parent: null, group: "General", undoCount: 1, collections: ["Reading this week"] });
      expect(saved.parents).toEqual(original.parents);
      expect(saved.secondBase).toBe(original.secondBase);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    });

    test("inline collection drafts survive Review and Back, but Cancel creates nothing", async ({ page }) => {
      await openView(page, { ...device, count: 8 });
      await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { clearQuickCollections(): void } }).kbccBrowserHarness.clearQuickCollections());
      await openModal(page, "quick-organizer");
      const dialog = page.getByRole("dialog", { name: "Organize this note", exact: true });
      await expect(dialog.getByText("No collections yet. Create one below.", { exact: true })).toBeVisible();
      await dialog.getByRole("textbox", { name: "New collection or subheading name", exact: true }).fill("Canceled shelf");
      await dialog.getByRole("button", { name: "Create and select", exact: true }).click();
      await expect(dialog.getByRole("checkbox", { name: "Canceled shelf", exact: true })).toBeChecked();
      expect(await quickOrganizerSnapshot(page)).toMatchObject({ unchanged: true, collectionNames: [], applied: 0 });
      await dialog.getByRole("button", { name: "Review placement", exact: true }).click();
      await expect(dialog.getByText("Collections: Canceled shelf", { exact: true })).toBeVisible();
      expect((await quickOrganizerSnapshot(page)).collectionNames).toEqual([]);
      await dialog.getByRole("button", { name: "Back to destinations", exact: true }).click();
      await expect(dialog.getByRole("checkbox", { name: "Canceled shelf", exact: true })).toBeChecked();
      await captureEvidence(page, `collection-draft-cancel-${device.name}`);
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog.getByRole("button", { name: "Discard and close", exact: true })).toBeVisible();
      expect((await quickOrganizerSnapshot(page)).collectionNames).toEqual([]);
      await dialog.getByRole("button", { name: "Discard and close", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      expect(await quickOrganizerSnapshot(page)).toMatchObject({ unchanged: true, collectionNames: [], applied: 0, undoCount: 0 });
      await openModal(page, "quick-organizer");
      await expect(dialog.getByRole("checkbox", { name: "Canceled shelf", exact: true })).toHaveCount(0);
      await expect(dialog.getByText("No collections yet. Create one below.", { exact: true })).toBeVisible();
    });

    test("inline collection and subheading save together, reopen checked, and remove membership explicitly", async ({ page }) => {
      await openView(page, { ...device, count: 8 });
      await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { clearQuickCollections(): void } }).kbccBrowserHarness.clearQuickCollections());
      await openModal(page, "quick-organizer");
      const dialog = page.getByRole("dialog", { name: "Organize this note", exact: true });
      const original = await quickOrganizerSnapshot(page);
      const name = dialog.getByRole("textbox", { name: "New collection or subheading name", exact: true });
      const create = dialog.getByRole("button", { name: "Create and select", exact: true });
      const createUnder = dialog.getByRole("combobox", { name: "Create under", exact: true });
      await name.fill("Evidence shelf");
      await create.click();
      await createUnder.selectOption({ label: "Evidence shelf" });
      await name.fill("Read next");
      await create.click();
      const rootMembership = dialog.getByRole("checkbox", { name: "Evidence shelf", exact: true });
      const nestedMembership = dialog.getByRole("checkbox", { name: "Evidence shelf / Read next", exact: true });
      await expect(nestedMembership).toBeChecked();
      await rootMembership.uncheck();
      const search = dialog.getByRole("searchbox", { name: "Find a collection or subheading", exact: true });
      await search.fill("Read next");
      await expect(nestedMembership).toBeChecked();
      await expect(rootMembership).toHaveCount(0);
      await search.fill("");
      await expect(rootMembership).not.toBeChecked();
      await expect(dialog.getByRole("combobox", { name: "Place in", exact: true })).toHaveValue("keep");
      for (const control of [name, createUnder, create, search, nestedMembership.locator("..")]) {
        const rect = await control.boundingBox();
        expect(rect?.height, "Collection controls preserve 44px touch targets").toBeGreaterThanOrEqual(44);
        expect(rect?.width).toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await nestedMembership.scrollIntoViewIfNeeded();
      await captureEvidence(page, `collection-inline-${device.name}`);
      await dialog.getByRole("button", { name: "Review placement", exact: true }).click();
      const afterMembership = dialog.getByText("Collections: Evidence shelf / Read next", { exact: true });
      await expect(afterMembership).toBeVisible();
      await afterMembership.scrollIntoViewIfNeeded();
      expect(await afterMembership.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const panel = element.closest(".ent-cc-note-organizer-panel")!.getBoundingClientRect();
        return rect.top >= panel.top - 1 && rect.bottom <= panel.bottom + 1;
      }), "Exact Collection destination is readable above the pinned Save footer").toBe(true);
      expect(await quickOrganizerSnapshot(page)).toMatchObject({ unchanged: true, collectionNames: [], applied: 0 });
      await captureEvidence(page, `collection-review-${device.name}`);
      await dialog.getByRole("button", { name: "Save organization", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      const saved = await quickOrganizerSnapshot(page);
      expect(saved).toMatchObject({ applied: 1, undoCount: 1, collections: ["Evidence shelf / Read next"], collectionNames: ["Evidence shelf", "Evidence shelf / Read next"], parent: original.parent, group: original.group });
      expect(saved.parents).toEqual(original.parents);
      expect(saved.secondBase).toEqual(original.secondBase);
      await openModal(page, "quick-organizer");
      await expect(nestedMembership).toBeChecked();
      await expect(rootMembership).not.toBeChecked();
      await expect(nestedMembership.locator("..")).toContainText("Currently added");
      await nestedMembership.uncheck();
      await dialog.getByRole("button", { name: "Review placement", exact: true }).click();
      await expect(dialog.getByText("Collections: None", { exact: true })).toBeVisible();
      await dialog.getByRole("button", { name: "Save organization", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      expect(await quickOrganizerSnapshot(page)).toMatchObject({ applied: 2, undoCount: 2, collections: [], collectionNames: saved.collectionNames, parent: original.parent, group: original.group });
    });

    // In-memory browser host: this proves UI operability only. Real commit, Undo,
    // Redo and restart persistence are in tests/collections-journey-reload.test.ts.
    test("WF13 in-memory host: long labels and empty Collection state stay operable through both cancel points and save", async ({ page }) => {
      const longTitle = "Long Collection title that wraps across many phone lines without hiding its controls ".repeat(1).trim();
      const longChild = "Long subheading title that must also wrap and stay selectable on a narrow phone";
      await openView(page, { ...device, count: 8 });
      await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { clearQuickCollections(): void } }).kbccBrowserHarness.clearQuickCollections());
      await openModal(page, "quick-organizer");
      const dialog = page.getByRole("dialog", { name: "Organize this note", exact: true });
      await expect(dialog.getByText("No collections yet. Create one below.", { exact: true })).toBeVisible();
      const name = dialog.getByRole("textbox", { name: "New collection or subheading name", exact: true });
      const create = dialog.getByRole("button", { name: "Create and select", exact: true });
      const createUnder = dialog.getByRole("combobox", { name: "Create under", exact: true });
      const review = dialog.getByRole("button", { name: "Review placement", exact: true });
      await name.fill(longTitle);
      await create.click();
      await createUnder.selectOption({ label: longTitle });
      await name.fill(longChild);
      await create.click();
      const nested = dialog.getByRole("checkbox", { name: `${longTitle} / ${longChild}`, exact: true });
      await expect(nested).toBeChecked();
      await nested.scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "long labels cause no page overflow").toBeLessThanOrEqual(1);

      // Cancel before review: nothing exists after discarding.
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await dialog.getByRole("button", { name: "Discard and close", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      expect(await quickOrganizerSnapshot(page)).toMatchObject({ unchanged: true, collectionNames: [], applied: 0, undoCount: 0 });

      // Cancel after preview.
      await openModal(page, "quick-organizer");
      await expect(dialog.getByText("No collections yet. Create one below.", { exact: true })).toBeVisible();
      await name.fill(longTitle);
      await create.click();
      await review.scrollIntoViewIfNeeded();
      await review.click();
      await expect(dialog.getByText(`Collections: ${longTitle}`, { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await dialog.getByRole("button", { name: "Discard and close", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      expect(await quickOrganizerSnapshot(page)).toMatchObject({ unchanged: true, collectionNames: [], applied: 0, undoCount: 0 });

      // Save the long path, then reopen and see it checked.
      await openModal(page, "quick-organizer");
      await name.fill(longTitle);
      await create.click();
      await review.scrollIntoViewIfNeeded();
      await review.click();
      await dialog.getByRole("button", { name: "Save organization", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      expect(await quickOrganizerSnapshot(page)).toMatchObject({ applied: 1, undoCount: 1, collections: [longTitle], collectionNames: [longTitle] });
      await openModal(page, "quick-organizer");
      await expect(dialog.getByRole("checkbox", { name: longTitle, exact: true })).toBeChecked();
    });
  });
}

async function mobileBrowseGeometry(page: Page) {
  return page.evaluate(() => {
    const leaf = document.getElementById("kbcc-view");
    const workspace = leaf?.querySelector<HTMLElement>(".ent-cc-workspace");
    const tree = workspace?.querySelector<HTMLElement>(".ent-cc-tree-panel");
    if (!leaf || !workspace || !tree) throw new Error("Missing mobile browse surface");
    const leafRect = leaf.getBoundingClientRect();
    const workspaceRect = workspace.getBoundingClientRect();
    const treeRect = tree.getBoundingClientRect();
    const toolbar = workspace.querySelector<HTMLElement>(".ent-cc-mobile-toolbar");
    const toolbarBottom = toolbar && getComputedStyle(toolbar).position === "sticky" ? toolbar.getBoundingClientRect().bottom : 0;
    const top = Math.max(leafRect.top, workspaceRect.top, treeRect.top, toolbarBottom, 0);
    const bottom = Math.min(leafRect.bottom, workspaceRect.bottom, treeRect.bottom, window.visualViewport?.height ?? window.innerHeight);
    const rows = Array.from(workspace.querySelectorAll<HTMLElement>(".ent-cc-subject-row")).map((row) => {
      const rect = row.getBoundingClientRect();
      return { title: row.querySelector(".ent-cc-subject-title")?.textContent ?? "", top: rect.top, bottom: rect.bottom, height: rect.height };
    });
    return {
      leafHeight: leafRect.height, usableHeight: Math.max(0, bottom - top),
      fullyVisibleRows: rows.filter((row) => row.top >= top - 1 && row.bottom <= bottom + 1 && row.height >= 44),
      rowCount: rows.length, documentOverflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
}

test("mobile browse disclosures preserve accessible state, filters, focus and list scroll on refresh", async ({ page }) => {
  await openView(page, { mobile: true, phoneChrome: true });
  const details = page.locator(".ent-cc-workspace-options");
  const detailsToggle = details.locator(":scope > summary");
  const filters = page.locator(".ent-cc-mobile-filters");
  const filtersToggle = filters.locator(":scope > summary");
  await expect(detailsToggle).toHaveText("Details");
  await expect(filtersToggle).toHaveAccessibleName("Filters");
  for (const toggle of [detailsToggle, filtersToggle]) expect((await toggle.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await expect(details).not.toHaveAttribute("open");
  await expect(filters).not.toHaveAttribute("open");
  await expect(page.getByRole("heading", { name: "My knowledge base", exact: true })).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Search scope" })).toBeHidden();
  await detailsToggle.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await expect(page.locator(".ent-cc-health-summary")).toBeVisible();
  await refresh(page, true);
  await expect(details).toHaveAttribute("open", "");
  await expect(detailsToggle).toBeFocused();
  await page.keyboard.press("Enter");
  await filtersToggle.focus();
  await page.keyboard.press("Enter");
  await expect(filters).toHaveAttribute("open", "");
  const scope = page.getByRole("combobox", { name: "Search scope" });
  const availability = page.getByRole("combobox", { name: "Note availability" });
  const linkedFirst = page.getByRole("checkbox", { name: "Show linked notes first" });
  await scope.selectOption("library");
  await availability.selectOption("linked");
  await linkedFirst.check();
  await linkedFirst.focus();
  await refresh(page, true);
  await expect(filters).toHaveAttribute("open", "");
  await expect(linkedFirst).toBeFocused();
  await expect(scope).toHaveValue("library");
  await expect(availability).toHaveValue("linked");
  await expect(linkedFirst).toBeChecked();
  await expect(filtersToggle).toHaveText("Filters (3)");
  await expect(filtersToggle).toHaveAccessibleName("Filters: This Library, Linked notes, Linked notes first");
  await filtersToggle.click();
  await expect(filters).not.toHaveAttribute("open");
  await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
  const before = await page.locator(".ent-cc-workspace").evaluate((owner) => owner.scrollTop);
  expect(before).toBeGreaterThan(200);
  await refresh(page, true);
  await page.evaluate(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))));
  await expect.poll(() => page.locator(".ent-cc-workspace").evaluate((owner) => owner.scrollTop)).toBeCloseTo(before, 0);
  await expect.poll(async () => (await mobileBrowseGeometry(page)).fullyVisibleRows.map((row) => row.title)).toContain("Reference 17");
  await filtersToggle.click();
  await expect(scope).toHaveValue("library");
  await expect(availability).toHaveValue("linked");
  await expect(linkedFirst).toBeChecked();
  await captureEvidence(page, "browse-filters-restored");
});

test("mobile browse keyboard viewport keeps focused search reachable while later results scroll", async ({ page }, testInfo) => {
  await openView(page, { mobile: true, phoneChrome: true });
  const input = page.locator('.ent-cc-search-box input[type="search"]');
  const clear = page.getByRole("button", { name: "Clear search", exact: true });
  await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
  await input.fill("Reference");
  await expect(page.locator(".ent-cc-search-base-group .ent-cc-subject-row")).toHaveCount(17);
  // Model visualViewport shrink without pretending Chromium/WebKit automation
  // opens an actual iPhone software keyboard. Native app checks remain separate.
  await page.evaluate(() => {
    if (!window.visualViewport) throw new Error("Browser has no visual viewport");
    Object.defineProperty(window.visualViewport, "height", { configurable: true, value: 440 });
    window.visualViewport.dispatchEvent(new Event("resize"));
  });
  await expect(page.locator(".ent-cc-shell")).toHaveClass(/is-virtual-keyboard-open/u);
  await expect(page.locator(".ent-cc-tabs-row")).toBeHidden();
  await expect(page.getByRole("button", { name: "Library settings", exact: true })).toBeHidden();
  await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
  const geometry = await page.evaluate(() => {
    const selectors = ['.ent-cc-search-box input[type="search"]', ".ent-cc-search-clear", ".ent-cc-workspace", ".ent-cc-tree-panel"];
    return selectors.map((selector) => {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) throw new Error(`Missing ${selector}`);
      const rect = element.getBoundingClientRect();
      return { selector, top: rect.top, bottom: rect.bottom, height: rect.height, overflowY: getComputedStyle(element).overflowY, scrollTop: element.scrollTop };
    });
  });
  await testInfo.attach("keyboard-viewport-geometry", { body: JSON.stringify(geometry, null, 2), contentType: "application/json" });
  for (const control of geometry.slice(0, 2)) {
    expect(control.top, JSON.stringify(geometry)).toBeGreaterThanOrEqual(108);
    expect(control.bottom, JSON.stringify(geometry)).toBeLessThanOrEqual(441);
    expect(control.height).toBeGreaterThanOrEqual(44);
  }
  expect(geometry[2].scrollTop).toBeGreaterThan(200);
  expect(geometry[3].overflowY).toBe("visible");
  expect((await mobileBrowseGeometry(page)).fullyVisibleRows.map((row) => row.title)).toContain("Reference 17");
  await expect(input).toBeFocused();
  await expect(clear).toBeVisible();
  await captureEvidence(page, "browse-keyboard-scrolled");
  await page.evaluate(() => {
    const events: unknown[] = [];
    (window as unknown as { kbccSearchEvents: unknown[] }).kbccSearchEvents = events;
    for (const type of ["mousedown", "mouseup", "click", "focus", "blur"]) document.addEventListener(type, (event) => {
      const target = event.target as HTMLElement;
      const rect = document.querySelector(".ent-cc-search-clear")?.getBoundingClientRect();
      events.push({ type, target: target.className || target.tagName, active: document.activeElement?.tagName, shell: document.querySelector(".ent-cc-shell")?.className, clearTop: rect?.top, clearBottom: rect?.bottom });
    }, true);
  });
  await clear.click();
  await testInfo.attach("search-clear-pointer-events", { body: JSON.stringify(await page.evaluate(() => (window as unknown as { kbccSearchEvents: unknown[] }).kbccSearchEvents), null, 2), contentType: "application/json" });
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await page.evaluate(() => {
    if (!window.visualViewport) throw new Error("Browser has no visual viewport");
    Reflect.deleteProperty(window.visualViewport, "height");
    window.visualViewport.dispatchEvent(new Event("resize"));
  });
  await input.blur();
  await expect(page.locator(".ent-cc-shell")).not.toHaveClass(/is-search-focused|is-virtual-keyboard-open/u);
  await expect.poll(async () => (await mobileBrowseGeometry(page)).fullyVisibleRows.length).toBeGreaterThanOrEqual(5);
});

test("mobile browse inspector Back restores the scrolled list and selected row focus", async ({ page }) => {
  await openView(page, { mobile: true, phoneChrome: true, dark: true });
  await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
  const before = await page.locator(".ent-cc-workspace").evaluate((owner) => owner.scrollTop);
  const selected = page.getByRole("button", { name: /^Reference 17,/u });
  await selected.click();
  const back = page.getByRole("button", { name: "Back to main page", exact: true });
  await expect(back).toBeFocused();
  await expect(page.getByRole("button", { name: "Open note", exact: true })).toBeVisible();
  await refresh(page, true);
  await back.click();
  await page.evaluate(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))));
  await expect(selected).toBeFocused();
  await expect.poll(() => page.locator(".ent-cc-workspace").evaluate((owner) => owner.scrollTop)).toBeCloseTo(before, 0);
  expect((await mobileBrowseGeometry(page)).fullyVisibleRows.map((row) => row.title)).toContain("Reference 17");
  await captureEvidence(page, "browse-inspector-return-dark");
});

for (const device of [
  { name: "phone320", width: 320, height: 740, mobile: true },
  { name: "phone390-large-text", width: 390, height: 844, mobile: true, largeText: true, dark: true },
  { name: "tablet-portrait820", width: 820, height: 1180, mobile: true },
  { name: "tablet-landscape1180", width: 1180, height: 820, mobile: true },
  { name: "tablet-split600", width: 600, height: 820, mobile: true },
  { name: "desktop-side-panel1440", width: 1440, height: 960, mobile: false },
]) {
  test.describe(`related-note overflow ${device.name}`, () => {
    test.use({ hasTouch: device.mobile });
    test("long titles and IDs remain readable, vertically scrollable and actionable", async ({ page }) => {
      await openView(page, { ...device, count: 8, scenario: "related-overflow" });
      // Native host themes may impose single-line, fixed-height buttons. The
      // production relationship rows must override these generic defaults.
      await page.addStyleTag({ content: "button { white-space: nowrap; height: 32px; flex-shrink: 0; }" });
      const selected = page.getByRole("button", { name: /^Relationship overview,/u });
      await selected.click();
      const inspector = page.locator(".ent-cc-inspector");
      const body = inspector.locator(".ent-cc-inspector-body");
      const header = inspector.locator(".ent-cc-inspector-header");
      const rows = inspector.locator(".ent-cc-related-record");
      await expect(inspector).toHaveAttribute("role", device.mobile ? "dialog" : "complementary");
      await expect(rows).toHaveCount(8);
      // Entry restoration owns the initial scroll until its queued focus move
      // finishes. Start user scrolling from the actual ready navigation state.
      if (device.mobile) await expect(page.getByRole("button", { name: "Back to main page", exact: true })).toBeFocused();
      if (!device.mobile) expect((await inspector.boundingBox())!.width).toBeLessThan(500);
      const initialHeader = await header.boundingBox();
      const geometry = await inspector.evaluate((element) => {
        const bodyElement = element.querySelector<HTMLElement>(".ent-cc-inspector-body")!;
        const bodyRect = bodyElement.getBoundingClientRect();
        const rowGeometry = Array.from(element.querySelectorAll<HTMLButtonElement>(".ent-cc-related-record"), (row) => {
          const bounds = row.getBoundingClientRect();
          const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
          const textRects: Array<{ left: number; right: number; top: number; bottom: number }> = [];
          while (walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(walker.currentNode);
            for (const rect of range.getClientRects()) if (rect.width > 0 && rect.height > 0) textRects.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
          }
          return {
            text: row.textContent, width: row.clientWidth, scrollWidth: row.scrollWidth, height: bounds.height,
            contained: bounds.left >= bodyRect.left - 1 && bounds.right <= bodyRect.right + 1,
            textContained: textRects.every((rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1),
            lineCount: new Set(textRects.map((rect) => Math.round(rect.top))).size,
          };
        });
        return { bodyWidth: bodyElement.clientWidth, bodyScrollWidth: bodyElement.scrollWidth, rows: rowGeometry };
      });
      expect(geometry.bodyScrollWidth, JSON.stringify(geometry)).toBeLessThanOrEqual(geometry.bodyWidth + 1);
      for (const row of geometry.rows) {
        expect(row.scrollWidth, JSON.stringify(row)).toBeLessThanOrEqual(row.width + 1);
        expect(row.contained, JSON.stringify(row)).toBe(true);
        // Do not accept overflow:hidden as a fix: every rendered text line,
        // including unbroken IDs and RTL text, must fit inside the actual row.
        expect(row.textContained, JSON.stringify(row)).toBe(true);
        if (device.mobile) expect(row.height).toBeGreaterThanOrEqual(44);
      }
      expect(geometry.rows[2].lineCount).toBeGreaterThan(1);
      expect(geometry.rows[2].height).toBeGreaterThan(geometry.rows[0].height);
      const owner = device.mobile ? body : inspector;
      await owner.evaluate((element) => { element.scrollTop = element.scrollHeight; element.scrollLeft = 100; });
      expect(await owner.evaluate((element) => element.scrollLeft)).toBe(0);
      const scroll = await owner.evaluate((element) => ({ top: element.scrollTop, maximum: element.scrollHeight - element.clientHeight }));
      expect(scroll.top).toBeCloseTo(scroll.maximum, 0);
      if (device.width <= 600 || !device.mobile) expect(scroll.top).toBeGreaterThan(0);
      if (device.mobile) {
        const scrolledHeader = await header.boundingBox();
        expect(scrolledHeader!.y).toBeCloseTo(initialHeader!.y, 0);
        expect(scrolledHeader!.height).toBeCloseTo(initialHeader!.height, 0);
      }
      await captureEvidence(page, `related-overflow-${device.name}`);

      // External backlinks open the intended file through the real button
      // handler; record selection remains inside the inspector for linked notes.
      const external = rows.filter({ hasText: "Short backlink" });
      await external.scrollIntoViewIfNeeded();
      if (device.mobile) await external.tap();
      else await external.click();
      await expect.poll(() => page.evaluate(() => (window as unknown as { kbccBrowserHarness: { relatedSnapshot(): { openedPaths: string[] } } }).kbccBrowserHarness.relatedSnapshot().openedPaths)).toEqual(["External/Short backlink.md"]);
      await external.focus();
      await page.keyboard.press("Enter");
      await expect.poll(() => page.evaluate(() => (window as unknown as { kbccBrowserHarness: { relatedSnapshot(): { openedPaths: string[] } } }).kbccBrowserHarness.relatedSnapshot().openedPaths)).toEqual(["External/Short backlink.md", "External/Short backlink.md"]);
      const linked = rows.filter({ hasText: "Short linked note" });
      await linked.scrollIntoViewIfNeeded();
      if (device.mobile) await linked.tap();
      else await linked.click();
      await expect(body.locator("h3")).toHaveText("Short linked note");
      const returnLink = inspector.locator(".ent-cc-related-record").filter({ hasText: "Relationship overview" });
      await returnLink.focus();
      await page.keyboard.press("Enter");
      await expect(body.locator("h3")).toHaveText("Relationship overview");
      const unbroken = inspector.locator(".ent-cc-related-record").filter({ hasText: "SyntheticUnbrokenLinkedTitle" });
      await unbroken.focus();
      await page.keyboard.press("Enter");
      await expect(body.locator("h3")).toContainText("SyntheticUnbrokenLinkedTitle");
      expect(await body.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const title = element.querySelector("h3")!;
        const range = document.createRange();
        range.selectNodeContents(title);
        const titleBounds = title.getBoundingClientRect();
        return element.scrollWidth <= element.clientWidth + 1
          && Array.from(range.getClientRects()).every((rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 && rect.top >= titleBounds.top - 1 && rect.bottom <= titleBounds.bottom + 1);
      }), "Following an unbroken title must not reintroduce clipping or horizontal scrolling").toBe(true);
      await inspector.locator(".ent-cc-related-record").filter({ hasText: "Relationship overview" }).focus();
      await page.keyboard.press("Enter");
      await expect(body.locator("h3")).toHaveText("Relationship overview");
      if (device.mobile) {
        await page.getByRole("button", { name: "Back to main page", exact: true }).tap();
        await expect(inspector).toBeHidden();
        await expect(selected).toBeFocused();
      }
      expect(failures.get(page)).toEqual([]);
    });
  });
}

async function expectExactKeyboardResultActivation(page: Page, testInfo: TestInfo, touch: boolean): Promise<void> {
  await openView(page, { mobile: true, phoneChrome: true });
  const input = page.locator('.ent-cc-search-box input[type="search"]');
  await input.fill("Reference");
  await expect(page.locator(".ent-cc-search-base-group .ent-cc-subject-row")).toHaveCount(17);
  await page.evaluate(() => {
    if (!window.visualViewport) throw new Error("Browser has no visual viewport");
    Object.defineProperty(window.visualViewport, "height", { configurable: true, value: 440 });
    window.visualViewport.dispatchEvent(new Event("resize"));
  });
  await expect(page.locator(".ent-cc-shell")).toHaveClass(/is-virtual-keyboard-open/u);
  await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
  await expect(input).toBeFocused();
  const intended = page.getByRole("button", { name: /^Reference 17,/u });
  const bounds = await intended.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.y).toBeGreaterThanOrEqual(160);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(440);
  if (touch) await intended.tap();
  else await intended.click();
  const selectedPath = await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { snapshot(): { selectedPath: string } } }).kbccBrowserHarness.snapshot().selectedPath);
  await testInfo.attach("keyboard-result-pointer", { body: JSON.stringify({ pointer: touch ? "touch" : "mouse", intended: "Resources/Reference 17.md", selectedPath, bounds }, null, 2), contentType: "application/json" });
  expect(selectedPath).toBe("Resources/Reference 17.md");
  await expect(page.getByRole("button", { name: "Back to main page", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reference 17", exact: true })).toBeVisible();
  await captureEvidence(page, `browse-keyboard-exact-result-${touch ? "touch" : "mouse"}`);
  const back = page.getByRole("button", { name: "Back to main page", exact: true });
  const backBounds = await back.boundingBox();
  expect(backBounds!.y + backBounds!.height).toBeLessThanOrEqual(440);
  if (touch) await back.tap();
  else await back.click();
  await expect(intended).toBeFocused();
  const returnFocus = await intended.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const toolbar = document.querySelector(".ent-cc-mobile-toolbar")?.getBoundingClientRect();
    const leaf = document.getElementById("kbcc-view")!.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, toolbarBottom: toolbar?.bottom ?? leaf.top, leafBottom: leaf.bottom, hit: element.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)) };
  });
  expect(returnFocus.top, JSON.stringify(returnFocus)).toBeGreaterThanOrEqual(returnFocus.toolbarBottom);
  expect(returnFocus.bottom).toBeLessThanOrEqual(returnFocus.leafBottom);
  expect(returnFocus.hit).toBe(true);
  await page.keyboard.press(testInfo.project.name === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByRole("button", { name: "Actions for Reference 17", exact: true })).toBeFocused();
  await page.keyboard.press(testInfo.project.name === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
  await expect(intended).toBeFocused();
  for (let index = 16; index >= 5; index -= 1) {
    const name = `Reference ${String(index).padStart(2, "0")}`;
    await page.keyboard.press(testInfo.project.name === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
    await expect(page.getByRole("button", { name: `Actions for ${name}`, exact: true })).toBeFocused();
    await page.keyboard.press(testInfo.project.name === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
    const previousTitle = page.getByRole("button", { name: new RegExp(`^${name},`, "u") });
    await expect(previousTitle).toBeFocused();
    const previousBounds = await previousTitle.boundingBox();
    const toolbarBottom = await page.locator(".ent-cc-mobile-toolbar").evaluate((element) => element.getBoundingClientRect().bottom);
    expect(previousBounds!.y, "Reverse keyboard navigation must not focus a note behind the sticky toolbar").toBeGreaterThanOrEqual(toolbarBottom);
  }
  if (touch) await input.tap();
  else await input.click();
  await expect(input).toBeFocused();
  await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
  const clear = page.getByRole("button", { name: "Clear search", exact: true });
  await page.evaluate(() => {
    const events: unknown[] = [];
    (window as unknown as { kbccClearTouchEvents: unknown[] }).kbccClearTouchEvents = events;
    for (const type of ["pointerdown", "pointerup", "touchstart", "touchend", "click", "blur", "focus"]) document.addEventListener(type, (event) => {
      const target = event.target as Element;
      events.push({ type, target: target.closest("button")?.getAttribute("aria-label") ?? target.tagName, prevented: event.defaultPrevented, active: document.activeElement?.tagName });
    }, true);
  });
  await clickRenderedCenter(page, clear, touch);
  await testInfo.attach("clear-after-back-pointer-events", { body: JSON.stringify(await page.evaluate(() => (window as unknown as { kbccClearTouchEvents: unknown[] }).kbccClearTouchEvents), null, 2), contentType: "application/json" });
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await captureEvidence(page, `browse-keyboard-clear-after-back-${touch ? "touch" : "mouse"}`);
}

test("mobile browse pointer-clicking a scrolled keyboard search result opens the exact intended note", async ({ page }, testInfo) => {
  await expectExactKeyboardResultActivation(page, testInfo, false);
});

test.describe("mobile touch pointer", () => {
  test.use({ hasTouch: true });
  test("mobile browse touching a scrolled keyboard search result opens the exact intended note", async ({ page }, testInfo) => {
    await expectExactKeyboardResultActivation(page, testInfo, true);
  });
});

for (const width of [390, 900]) {
  test(`nonmobile ${width}px panes keep compact desktop controls and scroll hierarchy`, async ({ page }) => {
    await openView(page, { width, height: 844, count: 8 });
    await expect(page.locator(".ent-cc-shell")).not.toHaveClass(/is-mobile-browse/u);
    const more = page.locator(".ent-cc-workspace-options > summary");
    await expect(more).toHaveText("Details");
    const undo = page.getByRole("button", { name: "Undo last organization change", exact: true });
    await expect(undo).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Search scope" })).toBeHidden();
    await expect(page.locator(".ent-cc-mobile-filters > summary")).toBeVisible();
    await expect(page.locator(".ent-cc-workspace .ent-cc-header")).toHaveCount(0);
    await more.click();
    await expect(undo).toBeVisible();
    await expect(page.getByRole("button", { name: "Redo last organization change", exact: true })).toBeVisible();
    await captureEvidence(page, `browse-desktop-${width}-undo`);
  });
}

const phoneBrowseScenarios = [
  { width: 390, height: 844, largeText: false },
  { width: 402, height: 874, largeText: false },
  { width: 320, height: 740, largeText: false },
  { width: 390, height: 844, largeText: true },
] as const;

test("mobile sticky Filters stays bounded after a short viewport and larger text change", async ({ page }, testInfo) => {
  await openView(page, { mobile: true, phoneChrome: true });
  await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
  const filters = page.locator(".ent-cc-mobile-filters");
  await filters.locator(":scope > summary").click();
  await expect(filters).toHaveAttribute("open", "");
  await page.setViewportSize({ width: 390, height: 520 });
  await page.evaluate(() => document.body.classList.add("kbcc-browser-large-text"));
  const panel = page.locator(".ent-cc-mobile-filter-panel");
  await expect.poll(() => panel.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(20);
  const saved = filters.getByRole("button", { name: "Saved", exact: true });
  await saved.scrollIntoViewIfNeeded();
  await saved.focus();
  await expect(saved).toBeFocused();
  const geometry = await panel.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const leaf = document.getElementById("kbcc-view")!.getBoundingClientRect();
    const toolbar = document.querySelector(".ent-cc-mobile-toolbar")!.getBoundingClientRect();
    const saved = element.querySelector(".ent-cc-saved-button")!.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, scrollTop: element.scrollTop, leafBottom: leaf.bottom, toolbarBottom: toolbar.bottom, savedTop: saved.top, savedBottom: saved.bottom };
  });
  await testInfo.attach("mobile-sticky-short-expanded", { body: JSON.stringify(geometry, null, 2), contentType: "application/json" });
  expect(geometry.scrollTop).toBeGreaterThan(0);
  expect(geometry.top).toBeGreaterThanOrEqual(geometry.toolbarBottom - 1);
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.leafBottom);
  expect(geometry.savedTop).toBeGreaterThanOrEqual(geometry.top - 1);
  expect(geometry.savedBottom).toBeLessThanOrEqual(geometry.bottom + 1);
  await captureEvidence(page, "sticky-short-expanded-large-text");
  await filters.locator(":scope > summary").click();
  await expect(filters).not.toHaveAttribute("open");
  await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
  expect((await mobileBrowseGeometry(page)).fullyVisibleRows.map((row) => row.title)).toContain("Reference 17");
});

for (const scenario of phoneBrowseScenarios) {
  test(`mobile sticky controls ${scenario.width}x${scenario.height}${scenario.largeText ? " enlarged text" : ""}: tabs and search remain reachable at the last row`, async ({ page }, testInfo) => {
    await openView(page, { mobile: true, phoneChrome: true, ...scenario });
    await page.locator(".ent-cc-workspace").evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
    const geometry = await page.evaluate(() => {
      const leaf = document.getElementById("kbcc-view")!;
      const rect = leaf.getBoundingClientRect();
      const bounds = (selector: string) => {
        const element = leaf.querySelector<HTMLElement>(selector);
        if (!element) throw new Error(`Missing ${selector}`);
        const box = element.getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return { top: box.top, bottom: box.bottom, height: box.height, hit: Boolean(hit && element.contains(hit)) };
      };
      return {
        leafTop: rect.top, leafBottom: rect.bottom,
        tabs: bounds('.ent-cc-tab[aria-selected="true"]'),
        search: bounds('.ent-cc-search-box input[type="search"]'),
        filters: bounds(".ent-cc-mobile-filters > summary"),
        base: bounds(".ent-cc-base-switcher"),
        details: bounds(".ent-cc-workspace-options > summary"),
        add: bounds(".ent-cc-main-add"),
        counts: bounds(".ent-cc-topic-count"),
      };
    });
    await testInfo.attach("mobile-sticky-last-row", { body: JSON.stringify(geometry, null, 2), contentType: "application/json" });
    await captureEvidence(page, `sticky-last-row-${scenario.width}${scenario.largeText ? "-large-text" : ""}`);
    for (const control of [geometry.tabs, geometry.search, geometry.filters]) {
      expect(control.top, JSON.stringify(geometry)).toBeGreaterThanOrEqual(geometry.leafTop - 1);
      expect(control.bottom).toBeLessThanOrEqual(geometry.leafBottom);
      expect(control.height).toBeGreaterThanOrEqual(44);
      expect(control.hit, "Control center must receive input, not sit under another layer").toBe(true);
    }
    expect(Math.max(geometry.search.bottom, geometry.filters.bottom) - geometry.tabs.top, "Only compact tabs and search should remain pinned").toBeLessThanOrEqual(144);
    for (const extra of [geometry.base, geometry.add, geometry.details, geometry.counts]) expect(extra.bottom).toBeLessThanOrEqual(geometry.leafTop + 1);
    expect((await mobileBrowseGeometry(page)).fullyVisibleRows.map((row) => row.title)).toContain("Reference 17");
    const workspace = page.locator(".ent-cc-workspace");
    const beforeFiltersScroll = await workspace.evaluate((owner) => owner.scrollTop);
    const filters = page.locator(".ent-cc-mobile-filters");
    const summary = filters.locator(":scope > summary");
    await clickRenderedCenter(page, summary);
    await expect(filters).toHaveAttribute("open", "");
    await page.evaluate(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))));
    expect(await workspace.evaluate((owner) => owner.scrollTop), "Opening Filters at a deep scroll must not move the underlying list").toBeCloseTo(beforeFiltersScroll, 0);
    const expanded = await filters.evaluate((element) => {
      const panel = element.querySelector<HTMLElement>(".ent-cc-mobile-filter-panel");
      if (!panel) throw new Error("Expanded Filters needs its own bounded overflow surface");
      const rect = panel.getBoundingClientRect();
      const toolbar = element.closest(".ent-cc-mobile-toolbar")!.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height, clientHeight: panel.clientHeight, scrollHeight: panel.scrollHeight, overflowY: getComputedStyle(panel).overflowY, toolbarHeight: toolbar.height };
    });
    await testInfo.attach("mobile-sticky-expanded-filters", { body: JSON.stringify(expanded, null, 2), contentType: "application/json" });
    expect(expanded.toolbarHeight, "Expanded controls must not enlarge the pinned toolbar").toBeLessThanOrEqual(144);
    expect(expanded.overflowY).toMatch(/^(auto|scroll)$/u);
    expect(expanded.height).toBeLessThanOrEqual(geometry.leafBottom - expanded.top);
    expect(expanded.top).toBeGreaterThanOrEqual(geometry.leafTop);
    expect(expanded.bottom).toBeLessThanOrEqual(geometry.leafBottom);
    const saved = filters.getByRole("button", { name: "Saved", exact: true });
    await saved.scrollIntoViewIfNeeded();
    await saved.focus();
    await expect(saved).toBeFocused();
    const savedBounds = await saved.boundingBox();
    expect(savedBounds!.y).toBeGreaterThanOrEqual(expanded.top - 1);
    expect(savedBounds!.y + savedBounds!.height).toBeLessThanOrEqual(expanded.bottom + 1);
    expect(await workspace.evaluate((owner) => owner.scrollTop), "Reaching the final filter action must scroll the panel, not the notes").toBeCloseTo(beforeFiltersScroll, 0);
    await captureEvidence(page, `sticky-expanded-filters-${scenario.width}${scenario.largeText ? "-large-text" : ""}`);
    await page.keyboard.press("Escape");
    await expect(filters).not.toHaveAttribute("open");
    await expect(summary).toBeFocused();
    expect(await workspace.evaluate((owner) => owner.scrollTop), "Escape must return focus without moving the note position").toBeCloseTo(beforeFiltersScroll, 0);
    await clickRenderedCenter(page, summary);
    await expect(filters).toHaveAttribute("open", "");
    await clickRenderedCenter(page, summary);
    await expect(filters).not.toHaveAttribute("open");
    expect(await workspace.evaluate((owner) => owner.scrollTop), "Closing Filters must preserve the note position").toBeCloseTo(beforeFiltersScroll, 0);
  });
}

for (const scenario of phoneBrowseScenarios) {
  test(`mobile browse space ${scenario.width}x${scenario.height}${scenario.largeText ? " enlarged text" : ""}: five rows fit before search focus`, async ({ page }, testInfo) => {
    await openView(page, { mobile: true, phoneChrome: true, ...scenario });
    await expect(page.locator(".ent-cc-shell")).not.toHaveClass(/is-search-focused/u);
    await expect(page.locator('.ent-cc-search-box input[type="search"]')).not.toBeFocused();
    await expect(page.getByRole("tab", { name: /Resources/u })).toHaveAttribute("aria-selected", "true");
    const before = await mobileBrowseGeometry(page);
    await testInfo.attach("mobile-browse-first-viewport", { body: JSON.stringify(before, null, 2), contentType: "application/json" });
    await captureEvidence(page, `browse-space-${scenario.width}${scenario.largeText ? "-large-text" : ""}`);
    expect(before.rowCount).toBe(17);
    expect(before.usableHeight, JSON.stringify(before)).toBeGreaterThanOrEqual(240);
    expect(before.fullyVisibleRows.length, JSON.stringify(before)).toBeGreaterThanOrEqual(5);
    expect(before.documentOverflow).toBeLessThanOrEqual(1);
    // Exercise the production workspace scroll owner, not the clipped shell.
    await page.evaluate(() => {
      const owner = document.querySelector<HTMLElement>(".ent-cc-workspace");
      if (!owner) throw new Error("Missing browse scroll owner");
      owner.scrollTop = owner.scrollHeight;
    });
    await expect.poll(async () => (await mobileBrowseGeometry(page)).fullyVisibleRows.map((row) => row.title)).toContain("Reference 17");
    expect((await mobileBrowseGeometry(page)).fullyVisibleRows.map((row) => row.title)).not.toEqual(before.fullyVisibleRows.map((row) => row.title));
  });
}

for (const scenario of [
  { name: "small phone", width: 320, height: 844, mobile: true },
  { name: "phone", width: 390, height: 844, mobile: true },
  { name: "native narrow desktop", width: 900, height: 960, mobile: false },
  { name: "native wide desktop panel", width: 1200, height: 960, mobile: false },
  { name: "wide desktop", width: 1440, height: 960, mobile: false },
]) {
  test(`Settings active-base spacing stays content-sized on ${scenario.name}`, async ({ page }, testInfo) => {
    await openView(page, { mobile: scenario.mobile, count: 8 });
    await page.setViewportSize({ width: scenario.width, height: scenario.height });
    await openSettings(page);
    if (scenario.width === 1200) {
      await page.getByRole("main", { name: "Settings test host" }).evaluate((element) => element.classList.add("kbcc-browser-native-settings-width"));
    }
    const row = settingsRow(page, "Active knowledge base");
    const select = row.getByRole("combobox", { name: "Active knowledge base", exact: true });
    const longName = "Long knowledge base name — Research evidence and reference notes for the whole project";
    // Supply only the native option's text fixture, not alternate product DOM or
    // CSS. The production Settings renderer owns the select, row and controls.
    await select.evaluate((element, text) => {
      if (!(element instanceof HTMLSelectElement)) throw new Error("The Active knowledge base combobox must be a native select.");
      element.selectedOptions[0].textContent = text;
    }, longName);
    await expect(select.locator("option:checked")).toHaveText(longName);
    await row.scrollIntoViewIfNeeded();
    const manage = row.getByRole("button", { name: "Manage…", exact: true });
    await manage.focus();
    await expect(manage).toBeFocused();
    const geometry = await row.evaluate((element) => {
      const control = element.querySelector<HTMLElement>(".setting-item-control");
      const info = element.querySelector<HTMLElement>(".setting-item-info");
      const select = element.querySelector<HTMLSelectElement>("select");
      const button = element.querySelector<HTMLButtonElement>("button");
      if (!control || !info || !select || !button) throw new Error("Incomplete active-base Settings row");
      const bounds = (target: Element) => {
        const rect = target.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height };
      };
      return {
        row: bounds(element), control: bounds(control), info: bounds(info), select: bounds(select), button: bounds(button),
        rowDirection: getComputedStyle(element).flexDirection,
        controlDisplay: getComputedStyle(control).display,
        controlFlexBasis: getComputedStyle(control).flexBasis,
        viewportWidth: window.innerWidth,
        documentOverflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    await testInfo.attach("active-base-spacing-geometry", { body: JSON.stringify(geometry, null, 2), contentType: "application/json" });
    await captureEvidence(page, `settings-spacing-${scenario.width}`);
    // Allow one or two natural 44px controls, a gap, and generous theme slack;
    // a horizontal flex basis must never become 320px of vertical empty space.
    expect(geometry.control.height, JSON.stringify(geometry)).toBeLessThanOrEqual(128);
    expect(geometry.select.height, "Native selector must not stretch to fill unused vertical space").toBeLessThanOrEqual(64);
    expect(geometry.button.height, "Manage must not stretch to fill unused vertical space").toBeLessThanOrEqual(64);
    if (scenario.width <= 1024) {
      expect(geometry.select.height, "Native select remains a full-height compact control in WebKit").toBeGreaterThanOrEqual(44);
      expect(geometry.button.height, "Manage remains a full-height compact control").toBeGreaterThanOrEqual(44);
    }
    expect(geometry.row.height).toBeLessThanOrEqual(geometry.info.height + 176);
    for (const child of [geometry.select, geometry.button]) {
      expect(child.left).toBeGreaterThanOrEqual(geometry.row.left - 1);
      expect(child.right).toBeLessThanOrEqual(geometry.row.right + 1);
      expect(child.top).toBeGreaterThanOrEqual(geometry.row.top - 1);
      expect(child.bottom).toBeLessThanOrEqual(geometry.row.bottom + 1);
    }
    expect(geometry.row.left).toBeGreaterThanOrEqual(0);
    expect(geometry.row.right).toBeLessThanOrEqual(geometry.viewportWidth);
    expect(geometry.documentOverflow).toBeLessThanOrEqual(1);
    await page.keyboard.press(testInfo.project.name === "webkit" ? "Alt+Tab" : "Tab");
    await expect(settingsRow(page, "Manage libraries").getByRole("button", { name: "Manage…", exact: true })).toBeFocused();
  });
}

for (const mobile of [false, true]) {
  const viewport = mobile ? "mobile" : "desktop";
  test(`production 0.28.2 update announcement ${viewport}: readable news and reachable actions`, async ({ page }, testInfo) => {
    await openView(page, { mobile, count: 8 });
    await openModal(page, "whats-new");
    const dialog = page.getByRole("dialog", { name: "What’s new in Knowledge Base Command Center 0.28.2", exact: true });
    await expect(dialog).toHaveAccessibleDescription("Safer saving when a Sync update arrives at the same moment.");
    const body = dialog.getByRole("region", { name: "Version 0.28.2 highlights", exact: true });
    await expect(body.getByRole("listitem")).toHaveCount(4);
    await expect(body).toContainText("is no longer undone");
    await expect(body).toContainText("does not save over it");
    await expect(body).toContainText("private conflict backup");
    await expect(body).toContainText("newer KBCC version");
    const link = dialog.getByRole("link", { name: "Read the complete 0.28.2 release notes on GitHub (opens in your browser)", exact: true });
    const continueButton = dialog.getByRole("button", { name: "Continue", exact: true });
    await expect(link).toHaveText("Read complete release notes");
    await expect(link).toHaveAttribute("href", "https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.28.2");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    for (const action of [link, continueButton]) {
      await expect(action).toBeInViewport();
      expect(await action.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    }
    expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    await captureEvidence(page, `whats-new-0.28.2-${viewport}`);
    await body.getByRole("listitem").last().scrollIntoViewIfNeeded();
    await expect(body.getByRole("listitem").last()).toBeInViewport({ ratio: 1 });
    await expect(continueButton).toBeInViewport();
    await captureEvidence(page, `whats-new-0.28.2-${viewport}-last-highlight`);
    await link.focus();
    await page.keyboard.press(testInfo.project.name === "webkit" ? "Alt+Tab" : "Tab");
    await expect(continueButton).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    // The exact immutable URL is inspected only; the unpublished release link
    // is never followed and this synthetic test makes no network request.
  });
  for (const reviewUnavailable of [false, true]) {
    test(`Settings ${viewport} retains visible action labels with ${reviewUnavailable ? "unavailable" : "available"} legacy review`, async ({ page }) => {
      await openView(page, { mobile, count: 8 });
      await openSettings(page, { reviewUnavailable });
      await captureEvidence(page, `settings-${viewport}-${reviewUnavailable ? "unavailable" : "available"}`);
      const expected = [
        ["Active knowledge base", ["Manage…"]],
        ["Manage libraries", ["Manage…"]],
        ["Library creation profiles", ["Configure…"]],
        ["Linked index folders", ["Link folder…"]],
        ["Legacy", reviewUnavailable ? ["Review…", "Keep linked"] : ["Review…", "Review…"]],
        ["Linked research", ["Unlink"]],
      ] as const;
      for (const [name, labels] of expected) {
        const buttons = settingsRow(page, name).getByRole("button");
        expect(await buttons.allTextContents(), `${name} must retain readable button text, not just an SVG or tooltip`).toEqual(labels);
        for (let index = 0; index < labels.length; index += 1) {
          await expect(buttons.nth(index)).toHaveAccessibleName(labels[index]);
          await expect(buttons.nth(index)).toBeEnabled();
        }
      }
      await settingsRow(page, "Linked research").scrollIntoViewIfNeeded();
      await captureEvidence(page, `settings-${viewport}-${reviewUnavailable ? "unavailable" : "available"}-membership`);
      await openSettings(page, { reviewUnavailable, readOnly: true });
      for (const [name, labels] of expected) {
        const buttons = settingsRow(page, name).getByRole("button");
        expect(await buttons.allTextContents()).toEqual(labels);
        for (let index = 0; index < labels.length; index += 1) await expect(buttons.nth(index)).toBeDisabled();
      }
      await openSettings(page, { reviewUnavailable, noLibraries: true });
      await expect(settingsRow(page, "Library creation profiles").getByRole("button", { name: "Configure…", exact: true })).toBeDisabled();
      await expect(settingsRow(page, "Linked research").getByRole("button", { name: "Unlink", exact: true })).toBeEnabled();
    });
  }

  test(`Settings ${viewport} keyboard actions preserve unlink confirmation and stale-state guards`, async ({ page }, testInfo) => {
    await openView(page, { mobile, count: 8 });
    await openSettings(page, { reviewUnavailable: true });
    const unlink = settingsRow(page, "Linked research").getByRole("button", { name: "Unlink", exact: true });
    const linkFolder = settingsRow(page, "Linked index folders").getByRole("button", { name: "Link folder…", exact: true });
    await linkFolder.focus();
    // macOS WebKit uses Option+Tab to include every native control.
    await page.keyboard.press(testInfo.project.name === "webkit" ? "Alt+Tab" : "Tab");
    await expect(settingsRow(page, "Legacy").getByRole("button", { name: "Review…", exact: true })).toBeFocused();
    await unlink.focus();
    await page.keyboard.press("Enter");
    const confirmation = page.getByRole("dialog", { name: "Unlink folder from this Index?", exact: true });
    await expect(confirmation).toBeVisible();
    await expect(confirmation).toContainText("No Markdown file will be changed.");
    expect((await settingsSnapshot(page)).unlinked).toEqual([]);
    await confirmation.getByRole("button", { name: "Cancel", exact: true }).click();
    expect((await settingsSnapshot(page)).unlinked).toEqual([]);
    await unlink.click();
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { invalidateSettings(): void } }).kbccBrowserHarness.invalidateSettings());
    await confirmation.getByRole("button", { name: "Unlink folder", exact: true }).click();
    expect((await settingsSnapshot(page)).unlinked).toEqual([]);
    await expect(confirmation).toBeHidden();
    await unlink.click();
    await expect(confirmation).toBeHidden();
    await openSettings(page, { reviewUnavailable: true });
    await unlink.click();
    await confirmation.getByRole("button", { name: "Unlink folder", exact: true }).click();
    expect((await settingsSnapshot(page)).unlinked).toEqual(["explicit-source"]);
    await settingsRow(page, "Legacy").getByRole("button", { name: "Keep linked", exact: true }).click();
    await page.getByRole("dialog", { name: "Keep this folder linked to the Index?", exact: true }).getByRole("button", { name: "Keep linked", exact: true }).click();
    expect((await settingsSnapshot(page)).kept).toEqual(["legacy-source"]);
    await openSettings(page);
    await settingsRow(page, "Legacy").getByRole("button", { name: "Review…", exact: true }).first().click();
    await expect.poll(async () => (await settingsSnapshot(page)).reviews).toEqual(["legacy-source"]);
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { invalidateSettings(): void } }).kbccBrowserHarness.invalidateSettings());
    await settingsRow(page, "Legacy").getByRole("button", { name: "Review…", exact: true }).last().click();
    expect((await settingsSnapshot(page)).reviews).toEqual(["legacy-source"]);
  });

  test(`Settings ${viewport} waits for pending saves before opening legacy review and rejects replaced data`, async ({ page }) => {
    await openView(page, { mobile, count: 8 });
    for (const replaceData of [false, true]) {
      await openSettings(page, { holdSave: true });
      await settingsRow(page, "Header description").getByRole("textbox").fill("Pending synthetic settings change");
      await settingsRow(page, "Legacy").getByRole("button", { name: "Review…", exact: true }).first().click();
      await expect.poll(async () => (await settingsSnapshot(page)).saves).toBe(1);
      expect((await settingsSnapshot(page)).reviews).toEqual([]);
      if (replaceData) await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { invalidateSettings(): void } }).kbccBrowserHarness.invalidateSettings());
      await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { releaseSettingsSave(): void } }).kbccBrowserHarness.releaseSettingsSave());
      if (replaceData) {
        // Let the real Settings save/review promise continuations settle.
        await page.evaluate(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve())));
        expect((await settingsSnapshot(page)).reviews).toEqual([]);
      } else {
        await expect.poll(async () => (await settingsSnapshot(page)).reviews).toEqual(["legacy-source"]);
      }
    }
  });
}

test.describe("iPad compact browsing", () => {
  test.use({ hasTouch: true });

  for (const size of [
    { width: 1366, height: 1024 },
    { width: 1180, height: 820 },
    { width: 1024, height: 1366 },
    { width: 600, height: 820 },
  ]) {
    test(`iPad ${size.width}x${size.height}: full-width notes and sticky controls stay usable`, async ({ page }, testInfo) => {
      await openView(page, { mobile: true, count: 80, ...size });
      const leaf = page.locator("#kbcc-view");
      await expect(leaf).toHaveAttribute("data-pane-layout", size.width < 680 ? "narrow" : "compact");
      await expect(page.locator(".ent-cc-shell")).toHaveClass(/is-mobile-browse/u);
      const details = page.locator(".ent-cc-workspace-options");
      await expect(details).not.toHaveAttribute("open");
      await expect(details.locator(":scope > summary")).toHaveText("Details");
      await expect(page.getByRole("heading", { name: "Research workspace", exact: true })).toBeHidden();
      await expect(page.locator(".ent-cc-inspector")).toHaveCount(0);
      const firstViewport = await mobileBrowseGeometry(page);
      await testInfo.attach("ipad-first-viewport", { body: JSON.stringify(firstViewport, null, 2), contentType: "application/json" });
      expect(firstViewport.fullyVisibleRows.length).toBeGreaterThanOrEqual(8);
      expect(firstViewport.usableHeight).toBeGreaterThan(size.height / 2);
      expect(firstViewport.documentOverflow).toBeLessThanOrEqual(1);
      await captureEvidence(page, `ipad-first-${size.width}x${size.height}`);

      const workspace = page.locator(".ent-cc-workspace");
      await workspace.evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
      const before = await workspace.evaluate((owner) => owner.scrollTop);
      expect(before).toBeGreaterThan(500);
      const geometry = await workspace.evaluate((owner) => {
        const leaf = owner.closest(".ent-cc-view")!.getBoundingClientRect();
        const tree = owner.querySelector<HTMLElement>(".ent-cc-tree-panel")!;
        const toolbar = owner.querySelector(".ent-cc-mobile-toolbar")!.getBoundingClientRect();
        const controls = ['.ent-cc-tab[aria-selected="true"]', '.ent-cc-search-box input[type="search"]', ".ent-cc-mobile-filters > summary"].map((selector) => {
          const element = owner.querySelector(selector)!;
          const rect = element.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, height: rect.height, hit: element.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)) };
        });
        return { leafTop: leaf.top, leafBottom: leaf.bottom, leafWidth: leaf.width, treeWidth: tree.getBoundingClientRect().width, overflowY: getComputedStyle(owner).overflowY, treeOverflowY: getComputedStyle(tree).overflowY, toolbarTop: toolbar.top, toolbarHeight: toolbar.height, headerBottom: owner.querySelector(".ent-cc-header")!.getBoundingClientRect().bottom, controls };
      });
      await testInfo.attach("ipad-sticky-geometry", { body: JSON.stringify(geometry, null, 2), contentType: "application/json" });
      expect(geometry.treeWidth).toBeGreaterThanOrEqual(geometry.leafWidth - 1);
      expect(geometry.overflowY).toBe("auto");
      expect(geometry.treeOverflowY).toBe("visible");
      expect(geometry.toolbarTop).toBeCloseTo(geometry.leafTop, 0);
      expect(geometry.toolbarHeight).toBeLessThanOrEqual(144);
      expect(geometry.headerBottom).toBeLessThanOrEqual(geometry.leafTop);
      for (const control of geometry.controls) {
        expect(control.top).toBeGreaterThanOrEqual(geometry.leafTop);
        expect(control.bottom).toBeLessThanOrEqual(geometry.leafBottom);
        expect(control.height).toBeGreaterThanOrEqual(44);
        expect(control.hit).toBe(true);
      }
      await captureEvidence(page, `ipad-sticky-${size.width}x${size.height}`);
      const filters = page.locator(".ent-cc-mobile-filters");
      const summary = filters.locator(":scope > summary");
      await clickRenderedCenter(page, summary, true);
      await expect(filters).toHaveAttribute("open", "");
      expect(await workspace.evaluate((owner) => owner.scrollTop)).toBeCloseTo(before, 0);
      const panel = filters.locator(".ent-cc-mobile-filter-panel");
      const panelBounds = await panel.boundingBox();
      expect(panelBounds!.height).toBeGreaterThan(44);
      expect(panelBounds!.height).toBeLessThanOrEqual(Math.min(322, size.height / 2));
      expect(panelBounds!.y).toBeGreaterThanOrEqual(geometry.toolbarTop + geometry.toolbarHeight - 1);
      expect(panelBounds!.y + panelBounds!.height).toBeLessThanOrEqual(geometry.leafBottom);
      await expect(panel).toHaveCSS("overflow-y", "auto");
      const saved = filters.getByRole("button", { name: "Saved", exact: true });
      await saved.scrollIntoViewIfNeeded();
      await saved.focus();
      await expect(saved).toBeInViewport();
      expect(await workspace.evaluate((owner) => owner.scrollTop)).toBeCloseTo(before, 0);
      await captureEvidence(page, `ipad-filters-${size.width}x${size.height}`);
      await page.keyboard.press("Escape");
      await expect(filters).not.toHaveAttribute("open");
      await expect(summary).toBeFocused();
      expect(await workspace.evaluate((owner) => owner.scrollTop)).toBeCloseTo(before, 0);

      const selected = page.getByRole("button", { name: /^Research note 079,/u });
      await clickRenderedCenter(page, selected, true);
      await expect(page.getByRole("heading", { name: "Research note 079", exact: true })).toBeVisible();
      await expect(page.locator(".ent-cc-workspace")).toHaveCount(0);
      const inspector = page.locator(".ent-cc-inspector");
      await expect(inspector).toHaveAttribute("role", "dialog");
      expect((await inspector.boundingBox())!.width).toBeGreaterThanOrEqual(geometry.leafWidth - 1);
      const selectedPath = await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { snapshot(): { selectedPath: string } } }).kbccBrowserHarness.snapshot().selectedPath);
      expect(selectedPath).toBe("Research/Research note 079.md");
      await captureEvidence(page, `ipad-detail-${size.width}x${size.height}`);
      const back = page.getByRole("button", { name: "Back to main page", exact: true });
      await expect(back).toBeFocused();
      await refresh(page, true);
      await clickRenderedCenter(page, back, true);
      await expect(selected).toBeFocused();
      await expect.poll(() => workspace.evaluate((owner) => owner.scrollTop)).toBeCloseTo(before, 0);
      await expect(selected).toBeInViewport();
      await captureEvidence(page, `ipad-back-${size.width}x${size.height}`);
    });
  }

  test("iPad rotation and split view preserve active filters, query, scroll and inspector Back", async ({ page }) => {
    await openView(page, { mobile: true, count: 80, width: 1024, height: 1366 });
    const filters = page.locator(".ent-cc-mobile-filters");
    const summary = filters.locator(":scope > summary");
    await clickRenderedCenter(page, summary, true);
    await page.getByRole("combobox", { name: "Search scope" }).selectOption("current");
    await page.getByRole("combobox", { name: "Note availability" }).selectOption("linked");
    const linkedFirst = page.getByRole("checkbox", { name: "Show linked notes first" });
    await linkedFirst.check();
    await linkedFirst.focus();
    const workspace = page.locator(".ent-cc-workspace");
    await workspace.evaluate((owner) => { owner.scrollTop = 600; });
    for (const size of [{ width: 1366, height: 1024 }, { width: 600, height: 820 }, { width: 1024, height: 1366 }]) {
      await page.setViewportSize(size);
      await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", size.width < 680 ? "narrow" : "compact");
      await expect(linkedFirst).toBeFocused();
      await expect(linkedFirst).toBeChecked();
      await expect(summary).toHaveText("Filters (3)");
      await expect(filters).toHaveAttribute("open", "");
      await expect(page.getByRole("combobox", { name: "Search scope" })).toHaveValue("current");
      await expect(page.getByRole("combobox", { name: "Note availability" })).toHaveValue("linked");
      await expect.poll(() => workspace.evaluate((owner) => owner.scrollTop)).toBeCloseTo(600, 0);
    }
    await page.keyboard.press("Escape");
    const input = page.locator('.ent-cc-search-box input[type="search"]');
    await expect(page.locator(".ent-cc-search-pending")).toHaveCount(0);
    const previousTree = await page.locator(".ent-cc-tree-body").elementHandle();
    if (!previousTree) throw new Error("Missing pre-query results tree");
    await input.fill("Research note");
    // Filters already render these same 80 rows before typing. Their count
    // cannot prove the debounced query finished; await its actual tree rebuild
    // and completed results before choosing a new scroll position.
    await expect.poll(() => previousTree.evaluate((element) => element.isConnected)).toBe(false);
    await previousTree.dispose();
    await expect(page.locator(".ent-cc-search-pending")).toHaveCount(0);
    // The fixture also has a Library note whose searchable context can match;
    // require every intended Research row without assuming it is excluded.
    await expect(page.getByRole("button", { name: /^Research note \d{3},/u })).toHaveCount(80);
    await input.blur();
    await expect(page.locator(".ent-cc-shell")).not.toHaveClass(/is-search-focused/u);
    // Query navigation also resets scrolling on the following animation frame.
    await page.evaluate(() => new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))));
    await workspace.evaluate((owner) => { owner.scrollTop = owner.scrollHeight; });
    const before = await workspace.evaluate((owner) => owner.scrollTop);
    const selected = page.getByRole("button", { name: /^Research note 079,/u });
    await expect(selected).toBeInViewport({ ratio: 1 });
    await clickRenderedCenter(page, selected, true);
    for (const size of [{ width: 1366, height: 1024 }, { width: 600, height: 820 }, { width: 1024, height: 1366 }]) {
      await page.setViewportSize(size);
      await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", size.width < 680 ? "narrow" : "compact");
      await expect(page.locator(".ent-cc-inspector")).toHaveAttribute("role", "dialog");
      await expect(page.locator(".ent-cc-workspace")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Back to main page", exact: true })).toBeInViewport();
    }
    await clickRenderedCenter(page, page.getByRole("button", { name: "Back to main page", exact: true }), true);
    await expect(selected).toBeFocused();
    await expect(input).toHaveValue("Research note");
    await expect(summary).toHaveText("Filters (3)");
    await expect.poll(() => workspace.evaluate((owner) => owner.scrollTop)).toBeCloseTo(before, 0);
    await captureEvidence(page, "ipad-rotation-back");
  });
});

test("1440px desktop keeps the side inspector with compact Details and Filters", async ({ page }) => {
  await openView(page, { width: 1440, height: 960, count: 80 });
  await expect(page.locator("#kbcc-view")).toHaveAttribute("data-pane-layout", "wide");
  await expect(page.locator(".ent-cc-shell")).not.toHaveClass(/is-mobile-browse/u);
  await expect(page.locator(".ent-cc-mobile-toolbar")).toHaveCount(0);
  await expect(page.locator(".ent-cc-workspace-options > summary")).toHaveText("Details");
  await expect(page.getByRole("heading", { name: "Research workspace", exact: true })).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Search scope" })).toBeHidden();
  await page.getByRole("button", { name: /^Research note 000,/u }).click();
  await expect(page.locator(".ent-cc-inspector")).toHaveAttribute("role", "complementary");
  await expect(page.locator(".ent-cc-workspace")).toHaveCSS("display", "grid");
  expect((await page.locator(".ent-cc-inspector").boundingBox())!.width).toBeLessThan(500);
  await captureEvidence(page, "desktop-compact-header-side-inspector");
});

const baseMetadataSelectors = [".ent-cc-health-summary", ".ent-cc-subject-id"];
const detailMetadataSelectors = [".ent-cc-inspector-field .ent-cc-inspector-label", ".ent-cc-inspector-section h4"];

async function expectReadableMetadata(page: Page, selectors: string[] = baseMetadataSelectors): Promise<void> {
  for (const selector of selectors) {
    // Detail-panel selectors match some hidden copies; measure the first rendered one.
    const target = page.locator(selector).locator("visible=true").first();
    const details = page.locator(".ent-cc-workspace-options");
    const revealSummary = selector === ".ent-cc-health-summary" && !(await target.isVisible());
    if (revealSummary) await details.locator(":scope > summary").click();
    await expect(target).toBeVisible();
    const contrast = await target.evaluate((element) => {
      // Resolve computed colors through the native canvas color parser. Composite
      // solid ancestor backgrounds instead of assuming the body's background.
      const canvas = document.body.createEl("canvas");
      canvas.remove();
      canvas.width = 1; canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Canvas is unavailable for color contrast check");
      context.fillStyle = "white"; context.fillRect(0, 0, 1, 1);
      const ancestors: Element[] = [];
      for (let current: Element | null = element; current; current = current.parentElement) ancestors.unshift(current);
      for (const ancestor of ancestors) {
        const style = getComputedStyle(ancestor);
        if (style.backgroundImage !== "none" || Number(style.opacity) !== 1) throw new Error("Contrast helper requires solid backgrounds without group opacity");
        context.fillStyle = style.backgroundColor;
        context.fillRect(0, 0, 1, 1);
      }
      const background = context.getImageData(0, 0, 1, 1).data;
      context.fillStyle = getComputedStyle(element).color;
      context.fillRect(0, 0, 1, 1);
      const foreground = context.getImageData(0, 0, 1, 1).data;
      const luminance = (channels: Uint8ClampedArray): number => {
        const values = Array.from(channels).slice(0, 3).map((channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
      };
      const light = luminance(foreground); const dark = luminance(background);
      return (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);
    });
    expect(contrast, `${selector} contrast in the synthetic host theme`).toBeGreaterThanOrEqual(4.5);
    if (revealSummary) await details.locator(":scope > summary").click();
  }
}

test("related-note meta in the detail panel is readable (4.5:1)", async ({ page }) => {
  await openView(page, { mobile: false, count: 8, scenario: "related-overflow" });
  await page.getByRole("button", { name: /^Relationship overview,/u }).click();
  await expect(page.locator(".ent-cc-related-meta").first()).toBeVisible();
  await expectReadableMetadata(page, [".ent-cc-related-meta"]);
});

test.afterEach(async ({ page }) => {
  expect(failures.get(page) ?? [], "production renderer must not emit runtime or console errors").toEqual([]);
  await page.evaluate(() => (window as unknown as { kbccBrowserHarness?: { close(): Promise<void> } }).kbccBrowserHarness?.close());
});

test("production tabs keep keyboard focus on the selected tab", async ({ page }) => {
  await openView(page, { count: 8 });
  const tabs = page.getByRole("tablist", { name: "Command center sections" });
  await tabs.getByRole("tab").first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.getByRole("tab").nth(1)).toBeFocused();
  await page.keyboard.press("End");
  await expect(tabs.getByRole("tab", { name: /Reading/u })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(tabs.getByRole("tab").first()).toBeFocused();
});

test("workspace options expose a keyboard-operable density choice that survives refresh", async ({ page }) => {
  await openView(page, { count: 8 });
  const options = page.locator(".ent-cc-workspace-options");
  const summary = options.locator("summary");
  await expect(options).not.toHaveAttribute("open");
  await expect(page.getByRole("button", { name: "Use compact view density" })).toBeHidden();
  const row = page.locator(".ent-cc-subject-row").first();
  const comfortableHeight = await row.evaluate((element) => element.getBoundingClientRect().height);
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(options).toHaveAttribute("open");
  await page.getByRole("button", { name: "Use compact view density" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".ent-cc-view")).toHaveClass(/is-density-compact/u);
  const density = page.getByRole("button", { name: "Use comfortable view density" });
  await expect(density).toBeFocused();
  // WF-07: the control's name carries the action; a pressed state would contradict it.
  await expect(density).not.toHaveAttribute("aria-pressed", /.*/u);
  expect(await row.evaluate((element) => element.getBoundingClientRect().height)).toBeLessThan(comfortableHeight);
  await refresh(page);
  await expect(density).toBeFocused();
  await expect(page.locator(".ent-cc-view")).toHaveClass(/is-density-compact/u);
  await page.keyboard.press("Enter");
  await expect(page.locator(".ent-cc-view")).not.toHaveClass(/is-density-compact/u);
});

test("Show more, selection and focus survive same-route refresh on a real DOM", async ({ page }) => {
  await openView(page);
  const rows = page.locator(".ent-cc-tree-body .ent-cc-subject-title");
  await expect(rows).toHaveCount(300);
  const more = page.locator(".ent-cc-browse-limit button");
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(rows).toHaveCount(600);
  await expect(page.locator(".ent-cc-browse-limit button")).toBeFocused();
  await refresh(page);
  await expect(rows).toHaveCount(600);
  await expect(page.locator(".ent-cc-browse-limit button")).toBeFocused();
  const chosen = page.getByRole("button", { name: /^Research note 420,/u });
  await chosen.focus();
  await page.keyboard.press("Space");
  await refresh(page);
  await expect(chosen).toBeFocused();
  await expect(rows).toHaveCount(600);
  await expect(chosen.locator("..")).toHaveClass(/is-selected/u);
});

test("focused search survives both ordinary refresh and a data-epoch refresh", async ({ page }) => {
  await openView(page, { count: 8 });
  const input = page.locator('.ent-cc-search-box input[type="search"]');
  await input.fill("Search");
  await expect(page.getByRole("button", { name: /^Search project,/u })).toBeVisible();
  await refresh(page);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("Search");
  await refresh(page, true);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("Search");
});

test("the final browse page leaves focus on a live newly revealed row", async ({ page }) => {
  await openView(page, { count: 310 });
  await page.locator(".ent-cc-browse-limit button").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".ent-cc-tree-body .ent-cc-subject-title")).toHaveCount(311);
  await expect(page.locator(".ent-cc-browse-limit button")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Research note 300,/u })).toBeFocused();
});

test("mobile detail refresh restores its live action and respects focus outside the view", async ({ page }) => {
  await openView(page, { mobile: true, count: 8 });
  await page.getByRole("button", { name: /^Research note 000,/u }).click();
  const action = page.locator(".ent-cc-inspector-actions button").first();
  await action.focus();
  await refresh(page);
  await expect(action).toBeFocused();
  await page.evaluate(() => {
    const outside = document.body.createEl("input");
    outside.id = "synthetic-other-surface";
    document.body.appendChild(outside);
    outside.focus();
  });
  await refresh(page);
  await expect(page.locator("#synthetic-other-surface")).toBeFocused();
});

test("scope and note-availability controls filter the real rendered search results", async ({ page }) => {
  await openView(page, { count: 8 });
  const input = page.locator('.ent-cc-search-box input[type="search"]');
  await input.fill("Search");
  await expect(page.getByRole("button", { name: /^Search project,/u })).toBeVisible();
  await page.locator(".ent-cc-mobile-filters > summary").click();
  await page.getByRole("combobox", { name: "Search scope" }).selectOption("current");
  await expect(page.getByRole("button", { name: /^Search project,/u })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Search draft,/u })).toBeVisible();
  await page.getByRole("combobox", { name: "Note availability" }).selectOption("linked");
  await expect(page.getByRole("button", { name: /^Search draft,/u })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Search reference,/u })).toBeVisible();
  await page.getByRole("combobox", { name: "Note availability" }).selectOption("placeholders");
  await expect(page.locator(".ent-cc-tree-body .ent-cc-subject-title")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Search draft,/u })).toBeVisible();
  await page.getByRole("combobox", { name: "Note availability" }).selectOption("all");
  await page.getByRole("checkbox", { name: "Show linked notes first" }).check();
  await expect(page.locator(".ent-cc-tree-body .ent-cc-subject-title").first()).not.toHaveText("Search draft");
  await page.getByRole("tab", { name: /Reading/u }).click();
  await page.getByRole("combobox", { name: "Search scope" }).selectOption("library");
  await input.fill("Search");
  await expect(page.locator(".ent-cc-tree-body .ent-cc-subject-title")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Search reference,/u })).toBeVisible();
});

for (const mobile of [false, true]) {
  const device = mobile ? "mobile" : "desktop";
  test(`production completed import ${device}: visible labels and keyboard actions remain intact`, async ({ page, browserName }) => {
    await openView(page, { mobile, count: 8 });
    const openCompletedImport = async (): Promise<void> => {
      await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { openCompletedImport(): void } }).kbccBrowserHarness.openCompletedImport());
      await expect(page.getByRole("dialog").getByText("Import complete", { exact: true })).toBeVisible();
    };
    const actionSnapshot = () => page.evaluate(() => (window as unknown as {
      kbccBrowserHarness: { snapshot(): { completedImportActions: { undo: number; placeholderQueue: number; closed: boolean[] } } };
    }).kbccBrowserHarness.snapshot().completedImportActions);
    await openCompletedImport();
    const panel = page.getByRole("dialog").locator(".ent-cc-portability-panel");
    const undo = panel.getByRole("button", { name: "Undo import", exact: true });
    const queue = panel.getByRole("button", { name: "Open placeholder queue", exact: true });
    const close = panel.getByRole("button", { name: "Close", exact: true });
    for (const label of ["Undo import", "Open placeholder queue", "Close"]) {
      const button = panel.getByRole("button", { name: label, exact: true });
      await expect(button).toBeVisible();
      await expect(button).toHaveText(label);
      await expect(button).toHaveAccessibleName(label);
      await expect(button).toBeEnabled();
    }
    await undo.focus();
    await expect(undo).toBeFocused();
    // The macOS WebKit host uses Option-Tab to traverse native buttons.
    const nextControl = browserName === "webkit" ? "Alt+Tab" : "Tab";
    const previousControl = browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab";
    await page.keyboard.press(nextControl);
    await expect(queue).toBeFocused();
    await page.keyboard.press(nextControl);
    await expect(close).toBeFocused();
    await captureEvidence(page, `completed-import-${device}`);
    await page.keyboard.press(previousControl);
    await expect(queue).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await actionSnapshot()).toEqual({ undo: 0, placeholderQueue: 1, closed: [false] });

    await openCompletedImport();
    await undo.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await actionSnapshot()).toEqual({ undo: 1, placeholderQueue: 1, closed: [false, true] });

    await openCompletedImport();
    await close.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await actionSnapshot()).toEqual({ undo: 1, placeholderQueue: 1, closed: [false, true, false] });
  });

  test(`production empty Collection ${device}: create opens the named destination directly`, async ({ page }) => {
    await openView(page, { mobile, count: 8 });
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { showEmptyCollection(): Promise<void> } }).kbccBrowserHarness.showEmptyCollection());
    const empty = page.locator(".ent-cc-empty-collection");
    const collectionActions = page.locator(".ent-cc-collection-actions");
    await expect(collectionActions.getByRole("button", { name: "New collection", exact: true })).toBeVisible();
    await expect(collectionActions.getByRole("button", { name: "Add notes", exact: true })).toBeVisible();
    await collectionActions.getByRole("button", { name: "New collection", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "New collection", exact: true })).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.locator(".ent-cc-topic-count")).toContainText("1 collection · 0 entries · 0 linked notes · 0 placeholders");
    await expect(empty.getByRole("button", { name: "Add existing note", exact: true })).toBeVisible();
    await expect(empty.getByRole("button", { name: "Create note", exact: true })).toBeVisible();
    if (mobile) {
      for (const label of ["Add existing note", "Create note"]) {
        const target = await empty.getByRole("button", { name: label, exact: true }).boundingBox();
        expect(target?.height, `${label} must keep a 44px mobile target`).toBeGreaterThanOrEqual(44);
      }
    }
    await captureEvidence(page, `empty-collection-${device}`);
    await empty.getByRole("button", { name: "Create note", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Create note", exact: true })).toBeVisible();
    await expect(dialog.getByText("This note will be added to Reading this week. The collection destination is fixed for this action.", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("checkbox", { name: "Add to a collection after creation", exact: true })).toHaveCount(0);
    await dialog.getByRole("button", { name: mobile ? "Close" : "Cancel", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Collapse Reading this week", exact: true }).click();
    await expect(empty).toHaveCount(0);
    await page.getByRole("button", { name: "Actions for Reading this week", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: "Add notes here", exact: true })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Search this collection", exact: true })).toBeVisible();
    await page.getByRole("menuitem", { name: "Create note here", exact: true }).click();
    await expect(page.getByRole("dialog").getByText("This note will be added to Reading this week. The collection destination is fixed for this action.", { exact: true })).toBeVisible();
  });

  test(`production note and setup dialogs ${device}: common fields precede optional details`, async ({ page }) => {
    await openView(page, { mobile, count: 8 });
    await openModal(page, "note");
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Create note", exact: true })).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "note title", exact: true })).toBeVisible();
    await expect(dialog.locator(".ent-cc-note-advanced")).not.toHaveAttribute("open");
    await expect(dialog.getByRole("textbox", { name: "Destination folder", exact: true })).toBeHidden();
    await dialog.getByRole("textbox", { name: "note title", exact: true }).fill("A new research note");
    await expect(dialog.locator(".ent-cc-path-preview-value")).toHaveText("Research/A new research note.md");
    await captureEvidence(page, `create-note-${device}`);
    await dialog.locator(".ent-cc-note-advanced summary").click();
    await expect(dialog.getByRole("textbox", { name: "Destination folder", exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: mobile ? "Close" : "Cancel", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await openModal(page, "setup");
    await expect(dialog.getByRole("textbox", { name: "Name this knowledge base", exact: true })).toBeVisible();
    await expect(dialog.locator(".ent-cc-setup-advanced")).not.toHaveAttribute("open");
    await expect(dialog.getByRole("textbox", { name: "Header description", exact: true })).toBeHidden();
    await captureEvidence(page, `setup-${device}`);
    await dialog.locator(".ent-cc-setup-advanced summary").click();
    await expect(dialog.getByRole("textbox", { name: "Header description", exact: true })).toBeVisible();
  });

  test(`production export and recovery dialogs ${device}: presets retain private-backup confirmation`, async ({ page }) => {
    await openView(page, { mobile, count: 8 });
    await openModal(page, "export");
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator(".ent-cc-export-custom")).not.toHaveAttribute("open");
    await expect(dialog.getByRole("button", { name: "Transfer structure", exact: true })).toBeVisible();
    await captureEvidence(page, `export-${device}`);
    await dialog.getByRole("button", { name: "Back up organization for this vault", exact: true }).click();
    await expect(dialog.getByText("Exact vault paths will be included", { exact: true })).toBeVisible();
    const submit = dialog.getByRole("button", { name: "Export selected sections", exact: true });
    await expect(submit).toBeDisabled();
    await dialog.getByRole("checkbox", { name: "Confirm private recovery export", exact: true }).check();
    await expect(submit).toBeEnabled();
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await openModal(page, "sync");
    await expect(dialog.getByText("Local changes saved", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Back up organization…", exact: true })).toBeVisible();
    await expect(dialog.locator(".ent-cc-sync-recovery-diagnostics")).not.toHaveAttribute("open");
    await expect(dialog.getByText("1234abcd…", { exact: true })).toBeHidden();
    await captureEvidence(page, `recovery-${device}`);
    await dialog.locator(".ent-cc-sync-recovery-diagnostics summary").click();
    await expect(dialog.getByText("1234abcd…", { exact: true })).toBeVisible();
  });

  test(`production Organizer ${device}: external refresh preserves the draft and expires review`, async ({ page }) => {
    await openView(page, { mobile, count: 8 });
    await openModal(page, "organizer");
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Choose destinations", exact: true })).toBeEnabled();
    await dialog.getByRole("button", { name: "Choose destinations", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "Prepare review", exact: true })).toBeEnabled();
    await dialog.getByRole("button", { name: "Prepare review", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "Apply organization", exact: true })).toBeEnabled();
    await captureEvidence(page, `organizer-review-${device}`);
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness: { refreshOrganizer(): Promise<void> } }).kbccBrowserHarness.refreshOrganizer());
    await expect(dialog.getByRole("button", { name: "Apply organization", exact: true })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Refresh review", exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Refresh review", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "Apply organization", exact: true })).toBeEnabled();
    await expect(dialog.locator(".ent-cc-note-organizer-review-row")).toHaveCount(2);
  });

  for (const dark of [false, true]) {
    test(`production Generic view ${mobile ? "mobile" : "desktop"} ${dark ? "dark" : "light"}: usable first viewport`, async ({ page }) => {
      await openView(page, { mobile, dark, count: 8 });
      await expect(page.getByRole("button", { name: /^Research note 000,/u })).toBeVisible();
      await expect(page.locator(".ent-cc-topic-count")).toContainText("9 entries · 8 linked notes · 1 placeholder");
      await expect(page.getByRole("tab", { name: /My Collections/u }).getByText("4 members", { exact: true })).toBeVisible();
      const geometry = await page.evaluate(() => ({ width: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      expect(geometry.content).toBeLessThanOrEqual(geometry.width + 1);
      if (mobile) {
        await page.locator(".ent-cc-mobile-filters > summary").click();
        for (const label of ["Search scope", "Note availability"]) {
          const target = await page.getByRole("combobox", { name: label }).boundingBox();
          expect(target?.height, `${label} must keep a 44px mobile target`).toBeGreaterThanOrEqual(44);
        }
        await page.locator(".ent-cc-mobile-filters > summary").click();
      }
      const input = page.locator('.ent-cc-search-box input[type="search"]');
      await input.fill("Research note 003");
      // This note is already visible in the initial Index. Wait for the actual
      // debounced search result before clearing, not merely its existing row.
      await expect(page.locator(".ent-cc-topic-count")).toContainText("1 result · All available bases");
      await expect(page.locator(".ent-cc-tree-body .ent-cc-subject-title")).toHaveCount(1);
      await expect(page.locator(".ent-cc-search-pending, .ent-cc-search-base-group.is-stale")).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Research note 003,/u })).toBeVisible();
      await expect(input).toBeFocused();
      await input.fill("");
      await input.blur();
      // Clearing schedules another tree replacement. Measure contrast only on
      // the restored browse DOM, never a detached pre-debounce element handle.
      await expect(page.locator(".ent-cc-topic-count")).toContainText("9 entries · 8 linked notes · 1 placeholder");
      await expect(page.locator(".ent-cc-tree-body .ent-cc-subject-title")).toHaveCount(9);
      await expect(page.locator(".ent-cc-search-pending, .ent-cc-search-base-group.is-stale")).toHaveCount(0);
      if (!mobile) {
        await page.locator(".ent-cc-tree-body .ent-cc-subject-title").first().click();
        // Field labels live in the collapsed "Note details" disclosure.
        const noteDetails = page.locator(".ent-cc-note-details").first();
        if (await noteDetails.getAttribute("open") === null) await noteDetails.locator(":scope > summary").click();
        await expectReadableMetadata(page, [...baseMetadataSelectors, ...detailMetadataSelectors]);
      }
      await captureEvidence(page, `generic-${mobile ? "mobile" : "desktop"}-${dark ? "dark" : "light"}`);
    });
  }
}

type AttachmentHarness = {
  openAttachmentImport(options?: { insertFails?: boolean; pending?: boolean }): void;
  settleAttachment(): void;
  loseAttachmentEditor(): void;
  attachmentImportSnapshot(): { submissions: number; copies: string[] };
};

for (const insertFails of [false, true]) {
  test(`pending mobile attachment dismissal preserves ${insertFails ? "recovery" : "successful completion"}`, async ({ page }) => {
    await openView(page, { mobile: true, count: 8 });
    await page.evaluate((fails) => (window as unknown as { kbccBrowserHarness: AttachmentHarness }).kbccBrowserHarness.openAttachmentImport({ insertFails: fails, pending: true }), insertFails);
    const dialog = page.getByRole("dialog", { name: "Attach files to note", exact: true });
    await dialog.locator("input[type=file]").setInputFiles({ name: "sample.pdf", mimeType: "application/pdf", buffer: Buffer.from("synthetic") });
    await dialog.getByRole("button", { name: "Attach file", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "Cancel", exact: true })).toBeDisabled();
    await dialog.locator(".modal-close-button").click();
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Show in note", { exact: true }).focus();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await page.setViewportSize({ width: 890, height: 626 });
    await expect(dialog).toBeVisible();
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness: AttachmentHarness }).kbccBrowserHarness.settleAttachment());
    if (insertFails) {
      await expect(dialog.getByRole("alert")).toContainText("Files/sample.pdf");
      await expect(dialog.getByRole("button", { name: "Attach file", exact: true })).toBeDisabled();
      await dialog.getByRole("button", { name: "Close", exact: true }).last().click();
    }
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => (window as unknown as { kbccBrowserHarness: AttachmentHarness }).kbccBrowserHarness.attachmentImportSnapshot())).toEqual({ submissions: 1, copies: ["Files/sample.pdf"] });
  });
}

for (const [label, width, height, mobile] of [["phone 390", 390, 844, true], ["tablet 820", 820, 1180, true]] as const) {
  test(`WF-03 real attachment modal ${label}: stale editor, corrected End retry and terminal copied-path recovery`, async ({ page }) => {
    await openView(page, { mobile, width, height, count: 8 });
    const harness = (): Promise<{ submissions: number; copies: string[] }> =>
      page.evaluate(() => (window as unknown as { kbccBrowserHarness: AttachmentHarness }).kbccBrowserHarness.attachmentImportSnapshot());
    const open = (insertFails: boolean): Promise<void> =>
      page.evaluate((fails) => (window as unknown as { kbccBrowserHarness: AttachmentHarness }).kbccBrowserHarness.openAttachmentImport({ insertFails: fails }), insertFails);
    const longName = `${"a".repeat(216)}.pdf`;
    const noOverflow = async (targets: Locator[]): Promise<void> => {
      for (const target of targets) {
        expect(await target.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
      }
    };

    // 1. Stale editor: Cursor was offered, the editor is lost, Attach shows an inline alert and keeps the draft.
    await open(false);
    const dialog = page.getByRole("dialog", { name: "Attach files to note", exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Insert link", { exact: true }).locator("option")).toHaveText([
      "At the current cursor", "At the configured marker", "Under the configured heading", "At the end of the note",
    ]);
    await expect(dialog.getByLabel("Show in note", { exact: true })).toBeVisible();
    await dialog.locator("input[type=file]").setInputFiles([
      { name: "one.pdf", mimeType: "application/pdf", buffer: Buffer.from("one") },
      { name: "two.pdf", mimeType: "application/pdf", buffer: Buffer.from("two") },
    ]);
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness: AttachmentHarness }).kbccBrowserHarness.loseAttachmentEditor());
    await dialog.getByRole("button", { name: "Attach 2 files", exact: true }).click();
    const alert = dialog.getByRole("alert");
    await expect(alert).toContainText("Open this note in the Markdown editor");
    await expect(dialog.locator(".ent-cc-attachment-selection li")).toHaveCount(2);
    expect((await harness()).copies).toEqual([]);
    await noOverflow([dialog]);

    // 2. Corrected End retry copies each file exactly once and closes.
    await dialog.getByLabel("Insert link", { exact: true }).selectOption("end");
    await expect(alert).toHaveText("");
    await dialog.getByRole("button", { name: "Attach 2 files", exact: true }).click();
    await expect(dialog).toBeHidden();
    expect(await harness()).toEqual({ submissions: 2, copies: ["Files/one.pdf", "Files/two.pdf"] });

    // 3. Copied-but-not-linked: terminal summary with a 220-character unbroken basename.
    await open(true);
    const terminal = page.getByRole("dialog", { name: "Attach files to note", exact: true });
    await terminal.getByLabel("Insert link", { exact: true }).selectOption("end");
    await terminal.locator("input[type=file]").setInputFiles({ name: longName, mimeType: "application/pdf", buffer: Buffer.from("x") });
    const attach = terminal.getByRole("button", { name: "Attach file", exact: true });
    await attach.click();
    const summary = terminal.getByRole("alert");
    await expect(summary).toContainText("Files copied; links were not inserted");
    await expect(summary.locator("li")).toHaveText([`Files/${longName}`]);
    await expect(attach).toBeDisabled();
    await attach.click({ force: true });
    expect(await harness()).toEqual({ submissions: 1, copies: [`Files/${longName}`] });
    await noOverflow([terminal, summary, summary.locator("li").first()]);
    await captureEvidence(page, `attachment-terminal-${width}`);
    await terminal.getByRole("button", { name: "Close", exact: true }).last().click();
    await expect(terminal).toBeHidden();
  });
}

interface SetupJourneySnapshot {
  commits: Array<{ inbox: string; reviewed: { previousFolder: string; nextFolder: string; affectedCount: number } | null }>;
  inbox: string;
  workspaceName: string;
  setupComplete: boolean;
  undoCount: number;
}
type SetupJourneyHarness = { openSetupWizard(): void; undoSetup(): Promise<void>; setupSnapshot(): SetupJourneySnapshot };
const setupJourney = (page: Page): Promise<SetupJourneySnapshot> => page.evaluate(() => (window as unknown as { kbccBrowserHarness: SetupJourneyHarness }).kbccBrowserHarness.setupSnapshot());

// UI-only: the production wizard and view route run for real, but the harness
// stubs the commit. The persistence claim (one required-Undo transaction, exact
// Undo/Redo) is proven by tests/setup-workflow.test.ts over the real plugin, not here.
test.describe("WF01 setup Inbox review (UI-only; stubbed commit)", () => {
  test("open setup, change the Inbox, review, Cancel keeps the draft, confirm once, then Undo", async ({ page }) => {
    await openView(page, { count: 8 });
    const before = await setupJourney(page);
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness: SetupJourneyHarness }).kbccBrowserHarness.openSetupWizard());
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Already using this knowledge base on another device? Let Sync finish before setting it up here.");
    await dialog.getByRole("textbox", { name: "Name this knowledge base", exact: true }).fill("Unsaved draft name");
    await dialog.locator(".ent-cc-setup-advanced summary").click();
    await dialog.getByRole("textbox", { name: "Inbox folder", exact: true }).fill("Triage Inbox");
    await dialog.getByRole("button", { name: "Finish setup", exact: true }).click();

    // Review: old, new and the Inbox-only count; nothing is written yet.
    await expect(dialog).toContainText(`Current Inbox folder: ${before.inbox}`);
    await expect(dialog).toContainText("New Inbox folder: Triage Inbox");
    await expect(dialog).toContainText("2 Inbox-only notes");
    expect((await setupJourney(page)).commits).toEqual([]);

    // Cancel in the review returns to the editable wizard with the draft intact.
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Name this knowledge base", exact: true })).toHaveValue("Unsaved draft name");
    await expect(dialog.getByRole("textbox", { name: "Inbox folder", exact: true })).toHaveValue("Triage Inbox");
    expect(await setupJourney(page)).toEqual(before);

    // Review again and confirm: exactly one commit carrying the reviewed effects.
    await dialog.getByRole("button", { name: "Finish setup", exact: true }).click();
    await dialog.getByRole("button", { name: "Apply Inbox change and finish setup", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const after = await setupJourney(page);
    expect(after.commits).toEqual([{ inbox: "Triage Inbox", reviewed: { previousFolder: before.inbox, nextFolder: "Triage Inbox", affectedCount: 2 } }]);
    expect(after).toMatchObject({ inbox: "Triage Inbox", workspaceName: "Unsaved draft name", setupComplete: true, undoCount: before.undoCount + 1 });

    // Undo restores the earlier settings exactly.
    await page.evaluate(() => (window as unknown as { kbccBrowserHarness: SetupJourneyHarness }).kbccBrowserHarness.undoSetup());
    expect(await setupJourney(page)).toMatchObject({ inbox: before.inbox, workspaceName: before.workspaceName, setupComplete: before.setupComplete, undoCount: before.undoCount });
    expect(failures.get(page) ?? []).toEqual([]);
  });
});
