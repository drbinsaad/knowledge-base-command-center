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
  await page.goto(`about:blank#mobile=${mobile}&count=8&scenario=paths`);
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

// holdSave keeps the save pending, so the busy state stays on screen (as in the T49 spec).
async function openModal(page: Page, kind: Parameters<BrowserHarness["openModal"]>[0], holdSave = false) {
  await page.evaluate(([name, hold]) => (window as unknown as Host).kbccBrowserHarness.openModal(name, hold), [kind, holdSave] as const);
  const dialog = page.locator(".modal[role=dialog]").last();
  await expect(dialog).toBeVisible();
  return dialog;
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as unknown as Host).kbccBrowserHarness?.close());
});

const mixed = [
  "Knowledge Base/مجلد تجريبي/ملاحظة تجريبية ١.md",
  "المعرفة/Sample Folder/Sample note.md",
  "Knowledge Base/Sample Folder/ملاحظة تجريبية.md",
];

async function expectPath(candidates: Locator, path: string) {
  // Picker metadata and attachment descriptions also have prose outside the path.
  const label = candidates.filter({ hasText: path });
  await expect(label).toHaveCount(1);
  await expect(label).toBeVisible();
  const actual = await label.evaluate((el) => {
    const pieces = Array.from(el.querySelectorAll("*")).filter((child) =>
      child.tagName === "BDI" || (child.childElementCount === 0 && getComputedStyle(child).unicodeBidi === "isolate"));
    return { text: el.textContent, segments: pieces.map((item) => item.textContent) };
  });
  expect.soft(actual.text).toContain(path);
  expect.soft(actual.segments, path).toEqual(path.split("/"));
}

async function expectEnglish(el: Locator, text: string) {
  await expect(el).toHaveText(text);
  await expect(el).toHaveCSS("direction", "ltr");
}

for (const [width, height] of devices) {
  test.describe(`T47 · ${width}×${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width !== 1440 });
    test("inspector isolates folders and filename in Note details", async ({ page }) => {
      await openView(page, width, "rtl");
      await page.locator(".ent-cc-curriculum-row .ent-cc-subject-title").filter({ hasText: /^ملاحظة تجريبية ١$/u }).click();
      const details = page.locator(".ent-cc-inspector .ent-cc-note-details");
      await details.locator("summary").click();
      await expectPath(details.locator(".is-path .ent-cc-inspector-value"), mixed[0]);
    });

    for (const [kind, selector] of [
      ["membership-explanation", ".ent-cc-manager-diagnostic p"],
      ["note-membership", ".ent-cc-note-membership-path"],
      ["topic-editor", ".ent-cc-path-preview-value"],
      ["index-manager", ".ent-cc-manager-note-text .ent-cc-picker-meta"],
      ["index-manager-available", ".ent-cc-manager-note-text .ent-cc-picker-meta"],
      ["index-manager-hidden", ".ent-cc-manager-note-text .ent-cc-picker-meta"],
      ["attachment-import", ".setting-item-description"],
      ["created-note-recovery", ".ent-cc-created-note-path"],
      ["quick-append", ".ent-cc-catalog-context > span"],
      ["record-picker", ".ent-cc-picker-meta"],
      ["vault-file-picker", ".ent-cc-picker-meta"],
    ] as const) {
      test(`${kind} isolates the mixed path in RTL`, async ({ page }) => {
        await openView(page, width, "rtl");
        const dialog = await openModal(page, kind);
        await expectPath(dialog.locator(selector), mixed[0]);
      });
    }

    for (const state of ["initial", "busy", "error", "long"] as const) {
      test(`Create note · ${state} preview and editable folder in RTL`, async ({ page }) => {
        await openView(page, width, "rtl");
        const dialog = await openModal(page, "note", state === "busy");
        const title = dialog.getByLabel("note title", { exact: true });
        const folder = dialog.getByLabel("Destination folder", { exact: true });
        await dialog.locator(".ent-cc-note-advanced summary").click();
        await expect(folder).toHaveValue("Knowledge Base/مجلد تجريبي");
        let path = mixed[0];
        if (state === "long") {
          const long = "دليل المبتدئين (نسخة تجريبية) ".repeat(5).slice(0, 90).trim();
          await title.fill(long);
          path = `Knowledge Base/مجلد تجريبي/${long}.md`;
        }
        if (state === "error") {
          await title.fill("");
          path = "Knowledge Base/مجلد تجريبي/Untitled note.md";
        }
        if (state === "busy" || state === "error") {
          await dialog.getByRole("button", { name: "Create note", exact: true }).click();
          if (state === "error") await expect(dialog.locator(".ent-cc-form-error")).toHaveText("Enter a title.");
          else await expect(dialog).toHaveAttribute("aria-busy", "true");
        }
        expect.soft(await folder.getAttribute("dir")).toMatch(/^(?:ltr|auto)$/u);
        await expect(folder).toHaveCSS("direction", "ltr");
        await expectPath(dialog.locator(".ent-cc-path-preview-value"), path);
        if (state === "busy") await page.evaluate(() => (window as unknown as Host).kbccBrowserHarness.settleSave(false));
      });
    }

    test("bulk organizer isolates each mixed path in the tree and the selection", async ({ page }) => {
      await openView(page, width, "rtl");
      const dialog = await openModal(page, "organizer");
      for (const path of mixed) {
        await expectPath(dialog.locator(".ent-cc-note-organizer-tree-path"), path);
        await expectPath(dialog.locator(".ent-cc-note-organizer-selected-item > span"), path);
      }
    });

    test("the empty delete confirmation takes its Arabic placeholder direction", async ({ page }) => {
      await openView(page, width, "rtl");
      const dialog = await openModal(page, "manage-bases");
      await dialog.getByRole("button", { name: "Delete permanently", exact: true }).click();
      const name = "دليل المبتدئين (نسخة تجريبية)";
      const field = page.locator(".ent-cc-destructive-base-modal").getByPlaceholder(name);
      await expect(field).toHaveValue("");
      await expect.soft(field).toHaveCSS("direction", "rtl");
      await field.fill(name);
      await expect(field).toHaveCSS("direction", "rtl");
    });

    test("the single-note heading takes the selected Arabic label's direction", async ({ page }) => {
      await openView(page, width, "rtl");
      const dialog = await openModal(page, "quick-organizer");
      const select = dialog.locator('select[aria-label="Index heading"]');
      await expect(select.locator("option:checked")).toHaveText("عنوان رئيسي تجريبي");
      await expect(select).toHaveCSS("direction", "rtl");
    });

    test("English-only titles and paths retain their text and direction", async ({ page }) => {
      await openView(page, width);
      const title = "Sample note 1";
      const path = "Knowledge Base/Sample Folder/Sample note 1.md";
      const rowTitle = page.locator(".ent-cc-curriculum-row .ent-cc-subject-title").filter({ hasText: title });
      await expectEnglish(rowTitle, title);
      const note = await openModal(page, "note");
      await expectEnglish(note.locator(".modal-title"), "Create note");
      await expectEnglish(note.locator(".ent-cc-path-preview-value"), path);
      const membership = await openModal(page, "note-membership");
      await expectEnglish(membership.locator(".ent-cc-note-membership-path"), path);
      const organizer = await openModal(page, "quick-organizer");
      await expectEnglish(organizer.locator(".ent-cc-note-organizer-section-heading h3").first(), title);
      await expectEnglish(organizer.locator(".ent-cc-note-organizer-section-heading p").first(), path);
      await expect(organizer.locator('select[aria-label="Index heading"]')).toHaveCSS("direction", "ltr");
    });
  });
}
