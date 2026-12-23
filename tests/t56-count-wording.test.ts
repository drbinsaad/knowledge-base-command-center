import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { Setting } from "obsidian";
import { EntHierarchyBasesView } from "../src/bases-view.ts";
import { IndexManagerModal } from "../src/index-manager.ts";
import { buildLegacyIndexReviewPlan, withLegacyIndexReviewSelection } from "../src/legacy-index-review.ts";
import { LegacyIndexReviewModal } from "../src/legacy-index-review-modal.ts";
import { ManageLibrariesModal } from "../src/library-modal.ts";
import { CollectionPickerModal, ConfirmModal, TextPromptModal } from "../src/modals.ts";
import {
  assertPersonalBackupMatchesVault,
  createLegacyPrimaryFolderSource,
  createPersonalBackup,
  MAX_TRANSFER_LIST_ITEMS,
  migrateData,
  parsePersonalBackup,
  parseQuery,
  type VaultRecord,
} from "../src/model.ts";
import { NoteOrganizerModal } from "../src/note-organizer-modal.ts";
import type { NoteOrganizerHost, OrganizerBaseOption } from "../src/note-organizer-modal.ts";
import { createPortableExport } from "../src/portability.ts";
import { ExportImportCenterModal } from "../src/portability-modal.ts";
import { PortfolioTransferModal } from "../src/portfolio-modal.ts";
import { RecoveryCopyModal } from "../src/recovery-copy-modal.ts";
import { EntVaultCommandCenterView } from "../src/view.ts";
import { asHtmlElement, createFakeDom, FakeDocument, FakeWindow, type FakeElement } from "./support/fake-dom.ts";
import { createTestFolder, Notice, Platform, setTestParent, TFile } from "./support/obsidian-stub.ts";

const body = (): FakeElement => createFakeDom().document.body;
const texts = (root: FakeElement, selector: string): string[] => root.querySelectorAll(selector).map((item) => item.textContent);
const text = (root: FakeElement, selector: string): string => root.querySelector(selector)?.textContent ?? "";
const settle = async (): Promise<void> => {
  for (let turn = 0; turn < 20; turn += 1) await Promise.resolve();
};
/** Drives a private method of the real class with only the members that method reads. */
const call = (prototype: object, name: string, self: unknown, ...args: unknown[]): unknown =>
  (prototype as unknown as Record<string, (...values: unknown[]) => unknown>)[name].apply(self, args);
/** Reads private members of a real instance, for example the text a captured modal was opened with. */
const peek = <T>(instance: unknown): T => instance as T;

/** Gives the empty stub Setting a chainable surface and records every description and button. */
function stubSettings(t: TestContext): { descs: string[] } {
  const descs: string[] = [];
  const control: object = new Proxy({}, {
    get: (_target, key) => key === "buttonEl" || key === "toggleEl"
      ? { dataset: {}, setAttribute: () => undefined, addClass: () => undefined }
      : () => control,
  });
  const element = { setAttribute: () => undefined, querySelector: () => null, addClass: () => undefined };
  const added: Record<string, unknown> = {
    setName() { return this; },
    setHeading() { return this; },
    setDesc(value: string) { descs.push(value); return this; },
    controlEl: element,
    nameEl: element,
    settingEl: element,
  };
  for (const name of ["addButton", "addToggle", "addDropdown"]) {
    added[name] = function add(this: unknown, configure: (value: unknown) => void) { configure(control); return this; };
  }
  Object.assign(Setting.prototype, added);
  t.after(() => { for (const key of Object.keys(added)) Reflect.deleteProperty(Setting.prototype, key); });
  return { descs };
}

// ---- Organize notes ----

const BASE: OrganizerBaseOption = {
  id: "base",
  name: "Sample base",
  current: true,
  libraries: [],
  indexHeadings: [{ id: "heading", name: "Heading", subheadings: [] }],
  indexName: "Index",
  collections: [],
};

async function organizer(selected: number, options: {
  singleNote?: boolean;
  base?: OrganizerBaseOption;
  errors?: number;
  summary?: Partial<{ noteCount: number; baseCount: number; changeCount: number }>;
  applied?: { changedNotes: number; changedBases: number; changeCount: number };
} = {}) {
  const nodes = Array.from({ length: Math.max(1, selected) }, (_, i) => ({ kind: "note" as const, name: `Sample ${i}`, path: `Sample ${i}.md` }));
  const host: NoteOrganizerHost = {
    app: {} as never,
    getVaultSnapshot: () => nodes,
    getBases: () => [options.base ?? BASE],
    prepare: async () => ({
      preparedToken: {},
      warnings: [],
      errors: Array.from({ length: options.errors ?? 0 }, (_, i) => `Sample error ${i}`),
      summary: { noteCount: 2, baseCount: 2, changeCount: 2, unchangedCount: 0, skippedCount: 0, ...options.summary },
      reviewRows: [],
    }),
    applyPrepared: async () => options.applied ?? assert.fail("Unexpected apply"),
  };
  const modal = new NoteOrganizerModal(host, {
    source: "files-menu", preselectedPaths: nodes.slice(0, selected).map((node) => node.path), singleNote: options.singleNote,
  });
  const root = body().createDiv();
  const content = root.createDiv();
  Object.assign(modal, { modalEl: asHtmlElement(root), titleEl: asHtmlElement(root.createEl("h2")), contentEl: asHtmlElement(content) });
  modal.close = () => undefined;
  modal.onOpen();
  await settle();
  const click = async (label: string): Promise<void> => {
    const found = content.querySelectorAll("button").find((item) => item.textContent === label);
    assert.ok(found, `missing button: ${label}`);
    found.click();
    await settle();
  };
  return { content, click, live: () => peek<{ liveMessage: string }>(modal).liveMessage };
}

async function review(options: Parameters<typeof organizer>[1] = {}) {
  const surface = await organizer(1, options);
  if (!options?.singleNote) await surface.click("Choose destinations");
  await surface.click(options?.singleNote ? "Review placement" : "Prepare review");
  return surface;
}

for (const [selected, expected] of [
  [30, ""],
  [31, "1 more selected note is retained without rendering it here."],
  [32, "2 more selected notes are retained without rendering them here."],
] as const) {
  test(`T56 organize tray with ${selected} selected notes`, async () => {
    const { content } = await organizer(selected);
    assert.equal(text(content, ".ent-cc-note-organizer-omitted"), expected);
  });
}

for (const [count, expected] of [
  [1, "1 selected note inherits"],
  [2, "2 selected notes inherit"],
] as const) {
  test(`T56 organize destinations intro for ${count}`, async () => {
    const surface = await organizer(count);
    await surface.click("Choose destinations");
    assert.equal(text(surface.content, ".ent-cc-note-organizer-section-heading p"),
      `${expected} the shared destinations unless you choose Skip or Custom below.`);
  });
}

for (const [count, expected] of [[0, "0 matching locations."], [1, "1 matching location."], [2, "2 matching locations."]] as const) {
  test(`T56 organize heading search with ${count} matches`, async () => {
    const subheadings = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, name: i < count ? `Wanted ${i}` : `Other ${i}` }));
    const base: OrganizerBaseOption = {
      ...BASE,
      indexHeadings: [{ id: "heading", name: "Heading", subheadings }],
      initialPrimary: { mode: "index", libraryId: null, headingId: "heading", subheadingId: null },
    };
    const { content } = await organizer(1, { singleNote: true, base });
    const search = content.querySelectorAll("input").find((input) => input.getAttribute("aria-label") === "Find a heading or note");
    assert.ok(search);
    search.value = "wanted";
    search.dispatch("input");
    assert.ok(content.querySelectorAll("*").some((item) => item.textContent === expected), content.textContent);
  });
}

for (const [count, expected] of [
  [0, "0 notes · 0 knowledge bases · 0 organization changes"],
  [1, "1 note · 1 knowledge base · 1 organization change"],
  [2, "2 notes · 2 knowledge bases · 2 organization changes"],
] as const) {
  test(`T56 organize review summary and spoken message for ${count}`, async () => {
    const surface = await review({ summary: { noteCount: count, baseCount: count, changeCount: count } });
    assert.equal(text(surface.content, ".ent-cc-note-organizer-review-summary strong"), expected);
    assert.equal(surface.live(), `Review prepared with ${expected.split(" · ")[2]}.`);
  });
}

for (const [errors, expected] of [[1, "1 blocking error"], [2, "2 blocking errors"]] as const) {
  test(`T56 organize spoken message with ${errors} blocking errors`, async () => {
    const surface = await review({ errors });
    assert.equal(surface.live(), `Review prepared with ${expected}.`);
  });
}

for (const [count, expected] of [
  [0, "0 notes organized across 0 knowledge bases."],
  [1, "1 note organized across 1 knowledge base."],
  [2, "2 notes organized across 2 knowledge bases."],
] as const) {
  test(`T56 organize spare saved message for ${count}`, async () => {
    const surface = await review({ applied: { changedNotes: count, changedBases: count, changeCount: count } });
    await surface.click("Apply organization");
    assert.equal(surface.live(), expected);
  });
}

for (const [name, options, button, expected] of [
  ["several notes", {}, "Apply organization", "Check the changes below. Nothing is saved until you choose Apply organization."],
  ["no changes", { summary: { changeCount: 0 } }, "Done — no changes needed", "Check the changes below."],
  ["one note", { singleNote: true }, "Save organization", "Check the location below, then save. Other notes stay unchanged, and you can Undo this organization change."],
] as const) {
  test(`T56 organize review sentence for ${name}`, async () => {
    const { content } = await review(options);
    assert.ok(content.querySelectorAll("button").some((item) => item.textContent === button));
    assert.equal(text(content, ".ent-cc-note-organizer-section-heading p"), expected);
  });
}

// ---- Kept copy, portfolio, libraries, Index manager ----

for (const count of [0, 1, 2]) {
  const s = count === 1 ? "" : "s";

  test(`T56 kept copy summary for ${count}`, () => {
    const counts = {
      collections: count, pinned: count, savedViews: count, indexedNotes: count, linkedFolders: count,
      libraries: count, namedSnapshots: count, undoSteps: count, redoSteps: count,
    };
    const summary = call(RecoveryCopyModal.prototype, "baseSummary", {}, { preset: "generic", archived: false, counts }) as string;
    assert.deepEqual(summary.split(" · ").slice(2), [
      `${count} collection${s}`, `${count} pinned`, `${count} saved view${s}`, `${count} indexed note${s}`,
      `${count} linked folder${s}`, `${count} ${count === 1 ? "library" : "libraries"}`, `${count} named snapshot${s}`,
      `${count} Undo and ${count} Redo step${s} (not restored)`,
    ]);
  });

  test(`T56 portfolio file and source descriptions for ${count}`, (t) => {
    const { descs } = stubSettings(t);
    const root = body();
    call(PortfolioTransferModal.prototype, "renderImport", {
      renderParent: () => root,
      sourceLabel: "sample.json",
      busy: null,
      enabledSources: new Set(),
      plugin: { getVaultId: () => "vault", getKnowledgeBases: () => [] },
      bundle: {
        sourceVaultId: "vault",
        manifest: {
          baseCount: count,
          entries: [{ sourceBaseId: "a", sourceBaseName: "A", sourceWorkspaceMode: "generic", subjects: count, packageBytes: 20 }],
        },
      },
    });
    assert.equal(descs[0], `sample.json · ${count} source base${s}`);
    assert.equal(descs[1], `Generic · ${count} subject${s} · 20 bytes`);
  });

  test(`T56 archive library question for ${count} records`, (t) => {
    const messages: string[] = [];
    t.mock.method(ConfirmModal.prototype, "open", function (this: ConfirmModal) { messages.push(peek<{ message: string }>(this).message); });
    const library = { id: "lib", name: "Readings", singularName: "Reading", icon: "book-open", order: 0, sourceKind: null, archivedAt: null };
    let archive = (): void => assert.fail("No Archive action");
    call(ManageLibrariesModal.prototype, "renderLibrary", {
      app: {},
      plugin: { librarySubjectCount: () => count, data: { settings: { indexLabel: "Index" } } },
      actionButton: (_parent: unknown, _icon: string, label: string, action: () => void) => { if (label === "Archive") archive = action; },
      settingsButton: () => undefined,
      isCurrent: () => true,
    }, asHtmlElement(body()), library, false, 0, [library], [library]);
    archive();
    assert.match(messages[0] ?? "", new RegExp(`its ${count} record${s} and exact heading structure remain fully restorable\\.`, "u"));
  });

  test(`T56 Index group member count for ${count}`, () => {
    const root = body();
    const self = Object.assign(Object.create(IndexManagerModal.prototype), {
      contentEl: asHtmlElement(root),
      plugin: {
        canVisuallyMoveAcrossGroups: () => true,
        isDataReadOnly: () => false,
        getIndexRecords: () => Array.from({ length: count }, () => ({ domain: "Group" })),
        data: { settings: { groupLabel: "Heading", itemSingular: "topic", itemPlural: "topics" } },
      },
    });
    call(IndexManagerModal.prototype, "renderGroups", self, ["Group"]);
    assert.equal(text(root, ".ent-cc-manager-group .ent-cc-picker-meta"), `${count} indexed topic${s}`);
  });
}

for (const count of [1, 2]) {
  const s = count === 1 ? "" : "s";
  const paths = Array.from({ length: count }, (_, i) => `Sample ${i}.md`);

  test(`T56 Undo step names for ${count} selected notes`, async (t) => {
    const labels: string[] = [];
    const confirmed: Array<Promise<void>> = [];
    t.mock.method(ConfirmModal.prototype, "open", function (this: ConfirmModal) {
      confirmed.push(Promise.resolve(peek<{ onConfirm: () => void | Promise<void> }>(this).onConfirm()));
    });
    const self = {
      selected: new Set(paths),
      guardOpenedBase: () => true,
      render: () => undefined,
      run: (action: () => Promise<void>) => { void action(); },
      plugin: {
        canVisuallyMoveAcrossGroups: () => false,
        removeRecordsFromIndex: async (_paths: string[], label: string) => { labels.push(label); },
        restoreRecordsToIndex: async (_paths: string[], label: string) => { labels.push(label); },
      },
    };
    call(IndexManagerModal.prototype, "chooseGroupForSelection", self, "restore");
    await settle();
    self.selected = new Set(paths);
    call(IndexManagerModal.prototype, "removeSelectedFromIndex", self);
    await Promise.all(confirmed);
    assert.deepEqual(labels, [`Restore ${count} note${s} to this knowledge base`, `Remove ${count} note${s} from this knowledge base`]);
  });

  test(`T56 portfolio download notice for ${count} bases`, async (t) => {
    const document = createFakeDom().document;
    Object.assign(document.defaultView as object, { URL: { createObjectURL: () => "blob:sample", revokeObjectURL: () => undefined } });
    const previous = Object.getOwnPropertyDescriptor(globalThis, "createEl");
    Object.defineProperty(globalThis, "createEl", { configurable: true, value: () => ({ click: () => undefined }) });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, "createEl", previous);
      else Reflect.deleteProperty(globalThis, "createEl");
    });
    Notice.messages.length = 0;
    const baseIds = paths.map((_, i) => `base-${i}`);
    const { createPortfolioExport } = await import("../src/portfolio.ts");
    const { createKnowledgeBaseEntry } = await import("../src/model.ts");
    const selection = { workspace: true, index: false, libraryIds: [], collections: false, study: false, savedViews: false, recovery: false };
    await call(PortfolioTransferModal.prototype, "exportPortfolio", {
      selectedBaseIds: new Set(baseIds),
      exportSelectionForBase: () => selection,
      exportComponents: { libraries: false },
      contentEl: document.body,
      closeNow: () => undefined,
      plugin: {
        createPortfolioExport: async () => createPortfolioExport(baseIds.map((id) => ({
          entry: createKnowledgeBaseEntry(migrateData(null), id, 100), records: [], selection,
        })), "2026-01-01T00:00:00.000Z", "vault"),
      },
    });
    assert.deepEqual(Notice.messages, [`Exported ${count} independent portable package${s}. Note bodies and attachments were not included.`]);
  });
}

// ---- Export and import center ----

for (const count of [1, 2]) {
  const s = count === 1 ? "" : "s";
  for (const mobile of [true, false]) {
    test(`T56 export ${mobile ? "saved" : "started"} notice for ${count} sections`, async (t) => {
      const document = createFakeDom().document;
      Object.assign(document.defaultView as object, { URL: { createObjectURL: () => "blob:sample", revokeObjectURL: () => undefined } });
      const previous = Object.getOwnPropertyDescriptor(globalThis, "createEl");
      Object.defineProperty(globalThis, "createEl", { configurable: true, value: () => ({ click: () => undefined }) });
      Platform.isMobile = mobile;
      t.after(() => {
        Platform.isMobile = false;
        if (previous) Object.defineProperty(globalThis, "createEl", previous);
        else Reflect.deleteProperty(globalThis, "createEl");
      });
      Notice.messages.length = 0;
      await call(ExportImportCenterModal.prototype, "exportSelected", {
        exportSelection: {
          workspace: true, index: false, libraryIds: [], collections: false, study: count === 2, savedViews: false, recovery: false,
        },
        plugin: {
          data: migrateData(null), isDataReadOnly: () => false, writePortableJson: async () => ({ path: "Sample.json" }),
          invalidateRecordCache: () => undefined, savePluginData: async () => undefined,
        },
        contentEl: document.body,
        guardOpenedBase: () => true,
        currentRecords: () => [],
        currentVaultId: () => "vault",
        currentBaseId: () => "base",
        closeNow: () => undefined,
      });
      assert.match(Notice.messages[0] ?? "", mobile
        ? new RegExp(`^Saved ${count} selected section${s} inside the vault at Sample\\.json\\.`, "u")
        : new RegExp(`^Export started: ${count} selected section${s} ${count === 1 ? "was" : "were"} sent to your downloads\\.`, "u"));
    });
  }
}

for (const count of [0, 1, 2]) {
  const s = count === 1 ? "" : "s";

  test(`T56 export summary names a Library with ${count} subjects`, () => {
    const data = migrateData(null);
    data.portableIndex.groups = [{ id: "group", title: "Sample", order: 0 }];
    data.portableIndex.libraries = [{ id: "lib", name: "Medications", singularName: "Medication", icon: "pill", order: 0, sourceKind: null, archivedAt: null }];
    data.portableIndex.subjects = Array.from({ length: count }, (_, order) => ({
      id: `subject-${order}`, title: `Sample ${order}`, groupId: "group", parentId: null, order,
      indexed: false, configuredId: "", recordKind: "note" as const, libraryId: "lib",
    }));
    const selection = { workspace: false, index: false, libraryIds: ["lib"], collections: false, study: false, savedViews: false, recovery: false };
    const value = createPortableExport(data, [], selection, "2026-01-01T00:00:00.000Z");
    const root = body();
    call(ExportImportCenterModal.prototype, "renderSummary", { renderParent: () => root }, value, selection, "Export preview");
    assert.equal(text(root, ".ent-cc-portability-summary p").split(" · ")[0], `${count} Medication${s}`);
  });

  test(`T56 import preview for ${count}`, () => {
    const root = body();
    call(ExportImportCenterModal.prototype, "renderImportOutcomePreview", { renderParent: () => root }, {
      result: { addedSubjects: count, matchedSubjects: count },
      importedAwaitingNotes: count,
      after: { total: count, index: 0, libraries: 0, unplaced: 0 },
      postImportCandidates: count,
    });
    const [first, second] = texts(root, ".ent-cc-portability-summary p");
    assert.equal(first, `${count} new subject${s} · ${count} existing identity match${count === 1 ? "" : "es"} · ${count} selected subject${s} awaiting a note`);
    assert.equal(second, `Whole base after import: ${count} placeholder${s} (0 in Index, 0 in Libraries, 0 unplaced). `
      + (count === 1 ? "1 has an exact local title or ID candidate for manual review." : `${count} have exact local title or ID candidates for manual review.`));
  });

  test(`T56 completed import for ${count}`, (t) => {
    stubSettings(t);
    const root = body();
    call(ExportImportCenterModal.prototype, "renderCompletedImport", { renderParent: () => root }, {
      subjectCatalogImported: true, addedSubjects: count, matchedSubjects: count, unresolvedSubjects: count,
      totalPlaceholders: count, exactCandidatePlaceholders: count,
    });
    assert.equal(texts(root, ".ent-cc-portability-summary p")[0],
      `${count} new subject${s} · ${count} existing identity match${count === 1 ? "" : "es"} · ${count} imported subject${s} awaiting a note.`);
    assert.equal(texts(root, ".ent-cc-portability-summary p")[1],
      `This knowledge base now has ${count} unresolved placeholder${s}; `
      + (count === 1 ? "1 has an exact local title or ID candidate" : `${count} have exact local title or ID candidates`)
      + " for deliberate review. Markdown notes were not changed.");
  });

  test(`T56 placeholder queue description for ${count}`, () => {
    const queues = call(EntVaultCommandCenterView.prototype, "smartQueues", {
      recordByPath: new Map(),
      records: [],
      unresolvedPlaceholderQueue: () => ({ total: count, withCandidates: count, ordered: [] }),
      plugin: { isClinicalMode: () => false, data: migrateData(null) },
    }) as Array<{ description: string }>;
    assert.equal(queues[0]?.description, `${count} unresolved subject${s}; `
      + (count === 1 ? "1 has an exact local title or ID candidate" : `${count} have exact local title or ID candidates`)
      + ". Choose each subject to create or link deliberately; the plugin never links automatically.");
  });
}

function legacyRecovery(paths: string[]) {
  const source = migrateData(null);
  source.directIndexPaths = paths;
  const modern = createPersonalBackup(source, "2026-01-01T00:00:00.000Z", "vault-source", "base-source", "Source");
  const legacy = { ...modern, version: 5, manualIndexPaths: modern.directIndexPaths } as Record<string, unknown>;
  for (const key of ["sourceVaultId", "directIndexPaths", "indexFolderSources", "indexFolderSourcesIncluded"]) delete legacy[key];
  return parsePersonalBackup(legacy);
}

for (const count of [1, 2]) {
  const s = count === 1 ? "" : "s";
  const paths = Array.from({ length: count }, (_, i) => `Sample ${i}.md`);

  test(`T56 older recovery refusal with ${count} referenced paths`, () => {
    assert.throws(() => assertPersonalBackupMatchesVault(legacyRecovery(paths), "vault", () => false, "base", "Base", "generic", true),
      new RegExp(`matches 0 of ${count} unique referenced path${s} in the current vault\\. At least 1 \\(50%\\)`, "u"));
  });

  test(`T56 older recovery warning with ${count} referenced paths`, (t) => {
    stubSettings(t);
    const root = body();
    const self = Object.assign(Object.create(ExportImportCenterModal.prototype), {
      renderParent: () => root,
      renderImportSource: () => undefined,
      renderComponentToggles: () => undefined,
      renderSummary: () => undefined,
      currentVaultId: () => "vault",
      currentBaseId: () => "base",
      recoveryPathExists: () => true,
      plugin: { data: migrateData(null), isDataReadOnly: () => false },
      importSelection: { workspace: false, index: false, libraryIds: [], collections: false, study: false, savedViews: false, recovery: true },
      importValue: { components: { recovery: legacyRecovery(paths) } },
    });
    call(ExportImportCenterModal.prototype, "renderImport", self);
    assert.match(root.textContent, new RegExp(`found ${count} of ${count} unique referenced path${s} in this vault`, "u"));
  });
}

// ---- Main view ----

function viewRecord(path: string): VaultRecord {
  return { path, title: path, aliases: [], relatedTopics: [], sourceCount: 0 } as unknown as VaultRecord;
}

for (const count of [0, 1, 2]) {
  test(`T56 promotion preview for ${count} memberships and backlinks`, () => {
    const lines = call(EntVaultCommandCenterView.prototype, "promotionPreviewDetails", {
      plugin: {
        getCanonicalTopics: () => [],
        countMemberships: () => count,
        getBacklinkPaths: () => Array.from({ length: count }, (_, i) => `${i}.md`),
      },
    }, viewRecord("Sample.md"), { title: "Sample", domain: "Sample", curriculumId: "", parentPath: "" }) as string[];
    assert.equal(lines.at(-1), count === 1
      ? "Preserve 1 collection membership; 1 backlink source detected"
      : `Preserve ${count} collection membership(s); ${count} backlink source(s) detected`);
  });

  test(`T56 queue count for ${count}`, () => {
    const root = body();
    call(EntVaultCommandCenterView.prototype, "updateCount", {
      countEl: asHtmlElement(root),
      hasGlobalSearch: () => false,
      plugin: { data: { activeTab: "queues", settings: { indexLabel: "Index" } }, getLibraries: () => [] },
      parsedQuery: parseQuery(""),
      smartQueues: () => [{ records: Array.from({ length: count }, (_, i) => viewRecord(`${i}.md`)) }],
    }, count);
    assert.equal(texts(root, "span")[0], `${count} queue ${count === 1 ? "entry" : "entries"} · ${count} unique`);
  });

  test(`T56 search results in another base for ${count}`, () => {
    const root = body();
    call(EntVaultCommandCenterView.prototype, "renderGlobalSearchResultSet", {}, asHtmlElement(root), {
      counts: [{ total: count, source: { baseId: "other", baseName: "Other" } }], groups: [], total: 0, rendered: 0,
    }, false);
    assert.equal(text(root, ".ent-cc-search-other-base"), count === 0 ? ""
      : `Other: ${count} matching ${count === 1 ? "entry" : "entries"} beyond this page. Switch to this base and choose This base to narrow the search.`);
  });
}

for (const count of [1, 2]) {
  const s = count === 1 ? "" : "s";

  test(`T56 Show ${count} more sections`, () => {
    const root = body();
    call(EntVaultCommandCenterView.prototype, "renderBrowseLimit", {
      browseRowsRendered: 300, browseStructuresRendered: 300, browseRowsOmitted: 0, browseStructuresOmitted: count,
    }, asHtmlElement(root));
    assert.equal(text(root, "button"), `Show ${count} more section${s}`);
  });

  for (const hasCollection of [false, true]) {
    test(`T56 adding ${count} search matches ${hasCollection ? "to a collection" : "as a new collection"}`, async (t) => {
      const shown: string[] = [];
      const chosen: Array<Promise<void>> = [];
      t.mock.method(TextPromptModal.prototype, "open", function (this: TextPromptModal) {
        shown.push(peek<{ options: { submitLabel: string } }>(this).options.submitLabel);
      });
      t.mock.method(CollectionPickerModal.prototype, "open", function (this: CollectionPickerModal) {
        const picker = peek<{ targetLabel: string; targets: unknown[]; onChoose: (target: unknown) => void | Promise<void> }>(this);
        shown.push(picker.targetLabel);
        chosen.push(Promise.resolve(picker.onChoose(picker.targets[0])));
      });
      const undo: string[] = [];
      Notice.messages.length = 0;
      call(EntVaultCommandCenterView.prototype, "addMatchingRecordsToCollection", {
        app: {},
        createOpenedBaseGuard: () => () => true,
        hasGlobalSearch: () => true,
        matchingRecordsForCurrentView: () => Array.from({ length: count }, (_, i) => viewRecord(`${i}.md`)),
        addMembership: () => true,
        plugin: {
          data: {
            settings: { workspaceName: "Sample" },
            collections: hasCollection ? [{ id: "c", title: "C", subjects: [], subheadings: [], collapsed: false }] : [],
          },
          mutate: async (label: string, change: () => void) => { undo.push(label); change(); },
        },
      });
      await Promise.all(chosen);
      if (!hasCollection) {
        assert.deepEqual(shown, [`Create with ${count} current-base record${s}`]);
        return;
      }
      assert.deepEqual(shown, [`collection in Sample (${count} current-base match${count === 1 ? "" : "es"})`]);
      assert.deepEqual(undo, [`Add ${count} matching record${s} from Sample to collection`]);
      assert.deepEqual(Notice.messages, [`Added ${count} matching record${s} from Sample. Source notes stayed in place.`]);
    });
  }
}

// ---- Obsidian Bases view ----

for (const [count, preparing, showing] of [
  [0, "No entries to show.", "No entries to show."],
  [1, "Preparing 1 entry…", "Showing 1–1 of 1 entry."],
  [2, "Preparing 2 entries…", "Showing 1–2 of 2 entries."],
] as const) {
  test(`T56 Bases view status and spoken group count for ${count}`, () => {
    const pending: Array<() => void> = [];
    const window = new FakeWindow();
    window.setTimeout = (callback: TimerHandler): number => pending.push(callback as () => void);
    const container = new FakeDocument(window).body.createDiv();
    const entries = Array.from({ length: count }, (_, i) => {
      const file = new TFile(`Notes/Sample ${i}.md`);
      setTestParent(file, createTestFolder("Notes"));
      return { file, getValue: () => null };
    });
    const view = new EntHierarchyBasesView({} as never, asHtmlElement(container));
    Object.assign(view, {
      app: {},
      config: { get: (key: string) => key === "showCounts" ? true : undefined, getAsPropertyId: () => null },
      data: { data: entries, groupedData: count ? [{ entries, hasKey: () => false }] : [] },
    });
    view.onDataUpdated();
    assert.equal(text(container, ".ent-cc-base-status"), preparing);
    while (pending.length) pending.shift()?.();
    assert.equal(text(container, ".ent-cc-base-status"), showing);
    assert.equal(container.querySelector(".ent-cc-base-count")?.getAttribute("aria-label") ?? "",
      count ? `${count} ${count === 1 ? "entry" : "entries"}` : "");
  });
}

// ---- Unlinking a Legacy folder ----

for (const capacity of [0, 1, 2]) {
  const s = capacity === 1 ? "" : "s";

  test(`T56 Legacy review capacity notice for ${capacity}`, () => {
    const candidates = Array.from({ length: capacity + 1 }, (_, i) => ({ path: `${i}.md`, title: `${i}`, domain: "Sample", kind: "topic" }));
    const root = body();
    const plan = {
      version: 1, source: { id: "s", path: "Notes", origin: "legacy-primary-folder" }, sourceFolderAvailable: true,
      candidates, preserveCapacity: capacity, stateFingerprint: "1111111111111111", fingerprint: "2222222222222222",
    } as never;
    const modal = new LegacyIndexReviewModal({
      app: {}, data: {}, getActiveKnowledgeBaseId: () => "base", getDataEpoch: () => 1, getExternalChangeGeneration: () => 1,
      isDataReadOnly: () => false, getLegacyIndexReviewPlans: () => [plan],
    } as never, plan, () => undefined, () => undefined);
    Object.assign(modal, { modalEl: root, titleEl: root.createDiv(), contentEl: root.createDiv() });
    modal.onOpen();
    assert.match(text(root, ".ent-cc-legacy-review-capacity"), new RegExp(`at most ${capacity} more direct member${s}\\. `, "u"));
  });

  test(`T56 Legacy review capacity error for ${capacity}`, () => {
    const data = migrateData(null);
    const source = createLegacyPrimaryFolderSource("Notes");
    assert.ok(source);
    data.indexFolderSources = [source];
    data.directIndexPaths = Array.from({ length: MAX_TRANSFER_LIST_ITEMS - capacity }, (_, i) => `Other/${i}.md`);
    const paths = Array.from({ length: capacity + 1 }, (_, i) => `Notes/${i}.md`);
    const records = paths.map((path): VaultRecord => ({ ...viewRecord(path), kind: "topic", role: "canonical", domain: "Sample" }));
    const plan = buildLegacyIndexReviewPlan({
      data, records, existingMarkdownPaths: new Set(paths), sourceFolderAvailable: true, sourceId: source.id,
    });
    assert.throws(() => withLegacyIndexReviewSelection(plan, paths),
      new RegExp(`at most ${capacity} more direct Index member${s}\\.`, "u"));
  });
}
