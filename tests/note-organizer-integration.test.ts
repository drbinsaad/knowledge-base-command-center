import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MarkdownView, Notice, TFile, TFolder } from "./support/obsidian-stub.ts";
import EntVaultCommandCenterPlugin, {
  DEVICE_LOCAL_STATE_KEY,
  KBCC_RETURN_NAVIGATION_STATE_KEY,
} from "../src/main";
import {
  createDefaultStore,
  createKnowledgeBaseEntry,
  migrateData,
  portablePlaceholderPath,
  semanticEntryFingerprint,
  nextSemanticHead,
  snapshotPersonal,
} from "../src/model";
import {
  MAX_KBCC_RETURN_ROUTES,
  MAX_KBCC_RETURN_STATE_BYTES,
  parseKbccReturnNavigationState,
  rememberKbccReturnRoute,
  type KbccReturnRoute,
  type KbccReturnViewState,
} from "../src/kbcc-return-navigation";
import {
  NoteOrganizerModal,
  type NoteOrganizerDraft,
  type OrganizerApplyResult,
  type OrganizerBaseOption,
  type OrganizerPreparedPlan,
  type OrganizerVaultNode,
} from "../src/note-organizer-modal";
import type {
  NoteOrganizerSelectedVaultItem,
  NoteOrganizerSelectionSnapshot,
} from "../src/note-organizer-surfaces";
import { asHtmlElement, createFakeDom } from "./support/fake-dom";
import { createOpenedBaseGuard } from "../src/opened-base-guard";

// Standalone private seams: member types are derived from the production class so a rename or
// signature change fails to compile. Omit projects the public surface; intersecting the class
// itself with redeclared privates would collapse to never.
type P = EntVaultCommandCenterPlugin;
type PluginSeam<Seam> = Omit<EntVaultCommandCenterPlugin, keyof Seam> & Seam;

interface OrganizerPluginHarness {
  loadedData: unknown;
  loadPluginData(persistMigration?: boolean): Promise<void>;
  noteOrganizerBaseOptions(notePath?: string, detailedBaseIds?: readonly string[]): OrganizerBaseOption[];
  prepareNoteOrganizer(draft: NoteOrganizerDraft): Promise<OrganizerPreparedPlan>;
  applyPreparedNoteOrganizer(token: unknown): Promise<OrganizerApplyResult>;
  applyNoteOrganizerBatchHistory(direction: "undo" | "redo"): Promise<void>;
  canUndoNoteOrganizerBatch(): boolean;
  canRedoNoteOrganizerBatch(): boolean;
  clearDeviceLocalData(): Promise<void>;
  assertDataWritable(): void;
  commitBaseStoreChange(
    change: () => void | Promise<void>,
    requireUndo?: boolean,
    requiredUndoBatchBaseIds?: readonly string[],
    requiredUndoBatchOperationLabel?: "Note Organizer" | "portfolio import" | "multi-base change",
  ): Promise<void>;
  activateAppWriteBarrier(): void;
  noteOrganizerSelection(selectedItems: readonly NoteOrganizerSelectedVaultItem[]): NoteOrganizerSelectionSnapshot;
  activeNoteOrganizerModal: unknown;
}

function genericBase(name: string, primaryFolder: string) {
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.settings.setupComplete = true;
  data.settings.workspaceName = name;
  data.settings.primaryFolder = primaryFolder;
  data.settings.defaultNoteFolder = primaryFolder;
  data.indexGroupOrder = ["General"];
  return data;
}

function returnViewState(
  selectedPath: string,
  overrides: Partial<KbccReturnViewState> = {},
): KbccReturnViewState {
  return {
    activeTab: "collections",
    selectedPath,
    query: "",
    detailVisible: Boolean(selectedPath),
    browseRowLimit: 600,
    browseStructureLimit: 600,
    listScrollTop: 0,
    detailScrollTop: 0,
    ...overrides,
  };
}

function organizerApp(files: readonly TFile[]) {
  const byPath = new Map(files.map((file) => [file.path, file]));
  return {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [...files],
      getAbstractFileByPath: (path: string) => byPath.get(path) ?? null,
    },
    workspace: { getLeavesOfType: () => [] },
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    // Overridable by tests that record device-local state.
    loadLocalStorage: (_key: string): unknown => null,
    saveLocalStorage: (_key: string, _value: unknown): void => {},
  };
}

async function indexParentOrganizerFixture() {
  const selected = new TFile("Research/Selected note.md");
  const parent = new TFile("Research/Actual parent.md");
  const unrelated = new TFile("Research/Unrelated note.md");
  const files = new Map([selected, parent, unrelated].map((file, index) => {
    Object.assign(file.stat, { mtime: 100 + index, size: 200 + index });
    return [file.path, file] as const;
  }));
  const data = genericBase("Index parent fixture", "Knowledge");
  data.indexGroupOrder = ["General", "Other"];
  data.directIndexPaths = [parent.path, unrelated.path];
  data.indexGroupByPath = { [parent.path]: "General", [unrelated.path]: "Other" };
  data.portableIndex.groups = [
    { id: "group-general", title: "General", order: 0 },
    { id: "group-other", title: "Other", order: 1 },
  ];
  data.portableIndex.subjects = [
    { id: "heading-a", title: "Heading A", groupId: "group-general", parentId: null, order: 0, indexed: true, configuredId: "", recordKind: "topic", libraryId: null },
    { id: "heading-b", title: "Heading B", groupId: "group-general", parentId: "heading-a", order: 1, indexed: true, configuredId: "", recordKind: "topic", libraryId: null },
    { id: "existing-child", title: "Existing child", groupId: "group-general", parentId: "heading-b", order: 2, indexed: true, configuredId: "", recordKind: "topic", libraryId: null },
    { id: "other-heading", title: "Other heading", groupId: "group-other", parentId: null, order: 3, indexed: true, configuredId: "", recordKind: "topic", libraryId: null },
  ];
  const headingAPath = portablePlaceholderPath("heading-a");
  const targetPath = portablePlaceholderPath("heading-b");
  const childPath = portablePlaceholderPath("existing-child");
  // Generic Index membership is explicit for unresolved subjects as well as files.
  data.directIndexPaths.push(headingAPath, targetPath, childPath, portablePlaceholderPath("other-heading"));
  data.curriculumVisual.parentByPath[headingAPath] = parent.path;
  data.curriculumVisual.parentByPath[targetPath] = headingAPath;
  data.curriculumVisual.parentByPath[childPath] = targetPath;
  data.curriculumVisual.orderByContainer[`parent:${parent.path}`] = [headingAPath];
  data.curriculumVisual.orderByContainer[`parent:${targetPath}`] = [childPath];
  const app = organizerApp([...files.values()]);
  app.vault.getMarkdownFiles = () => [...files.values()];
  app.vault.getAbstractFileByPath = (path) => files.get(path) ?? null;
  let vaultMutationCalls = 0;
  const unexpectedVaultMutation = async (): Promise<never> => {
    vaultMutationCalls += 1;
    throw new Error("Index placement must not mutate Markdown files or folders.");
  };
  Object.assign(app.vault, {
    create: unexpectedVaultMutation, createFolder: unexpectedVaultMutation,
    modify: unexpectedVaultMutation, rename: unexpectedVaultMutation, delete: unexpectedVaultMutation,
  });
  Object.assign(app.fileManager, { processFrontMatter: unexpectedVaultMutation });
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = createDefaultStore(data, 1, "vault-index-parent-integration");
  await harness.loadPluginData(false);
  const commits: Array<{ requireUndo: boolean | undefined; bases: readonly string[]; label: string }> = [];
  harness.commitBaseStoreChange = async (change, requireUndo, bases = [], label = "multi-base change") => {
    commits.push({ requireUndo, bases, label });
    await change();
    plugin.invalidateRecordCache();
  };
  const personalState = () => {
    const snapshot = snapshotPersonal(plugin.data, "Integration checkpoint", false, true);
    snapshot.at = 0;
    return snapshot;
  };
  const draftFor = (headingId: string, subheadingId: string | null): NoteOrganizerDraft => ({
    version: 1, source: "command", selectedPaths: [selected.path], overrides: [],
    destinations: [{
      baseId: plugin.getActiveKnowledgeBaseId(),
      primary: { mode: "index", libraryId: null, headingId, subheadingId },
      collections: { mode: "keep", targets: [] },
    }],
  });
  return { plugin, harness, app, files, selected, parent, unrelated, headingAPath, targetPath, childPath, commits, personalState, draftFor, vaultMutationCalls: () => vaultMutationCalls };
}

test("Organizer stages Collection and nested heading creation with membership in one Undo-protected commit", async () => {
  const fixture = await indexParentOrganizerFixture();
  const { plugin, harness, selected, commits, personalState } = fixture;
  const baseId = plugin.getActiveKnowledgeBaseId();
  const before = personalState();
  const draft: NoteOrganizerDraft = {
    version: 1, source: "command", selectedPaths: [selected.path], overrides: [],
    destinations: [{ baseId, primary: { mode: "keep", libraryId: null, headingId: null, subheadingId: null }, collections: { mode: "add", targets: [{ headingId: "new-collection", subheadingId: "new-child" }] } }],
    collectionCreations: [
      { baseId, id: "new-collection", title: "Reading", headingId: null, parentSubheadingId: null },
      { baseId, id: "new-parent", title: "Books", headingId: "new-collection", parentSubheadingId: null },
      { baseId, id: "new-child", title: "This week", headingId: "new-collection", parentSubheadingId: "new-parent" },
    ],
  };
  const abandoned = await harness.prepareNoteOrganizer(draft);
  assert.deepEqual(personalState(), before, "preparing and abandoning a draft writes no collection or membership");
  assert.equal(commits.length, 0);
  assert.deepEqual(abandoned.reviewRows[0].after.collections, ["Reading / Books / This week"]);
  const prepared = await harness.prepareNoteOrganizer(draft);
  await harness.applyPreparedNoteOrganizer(prepared.preparedToken);
  assert.equal(commits.length, 1);
  assert.equal(commits[0].requireUndo, true);
  assert.deepEqual(commits[0].bases, [baseId]);
  assert.equal(plugin.data.directIndexPaths.includes(selected.path), false, "collection-only creation does not enroll the note in Index");
  const current = harness.noteOrganizerBaseOptions(selected.path)[0];
  assert.deepEqual(current.initialCollections, [{ headingId: "new-collection", subheadingId: "new-child" }]);
  assert.equal(current.initialPrimary?.mode, "keep");
  assert.equal(harness.canUndoNoteOrganizerBatch(), true);
  await harness.applyNoteOrganizerBatchHistory("undo");
  assert.deepEqual(personalState(), before, "Undo restores the original layout as well as membership");
  assert.equal(fixture.vaultMutationCalls(), 0);
  await assert.rejects(() => harness.applyPreparedNoteOrganizer(abandoned.preparedToken), /changed|stale/iu, "the abandoned review cannot reapply after a subsequent transaction");
  plugin.onunload();
});

test("Organizer reports an unchanged single-note review as a valid Done state", async () => {
  const { plugin, harness, selected } = await indexParentOrganizerFixture();
  const draft: NoteOrganizerDraft = { version: 1, source: "command", selectedPaths: [selected.path], overrides: [], destinations: [{
    baseId: plugin.getActiveKnowledgeBaseId(), primary: { mode: "keep", libraryId: null, headingId: null, subheadingId: null }, collections: { mode: "keep", targets: [] },
  }] };
  const prepared = await harness.prepareNoteOrganizer(draft);
  assert.equal(prepared.summary.changeCount, 0);
  assert.equal(prepared.summary.unchangedCount, 1);
  assert.deepEqual(prepared.errors, [], "a no-op is not an error that disables the modal Done action");
  plugin.onunload();
});

test("Organizer Index options expose the effective note tree including placeholder-parent breadcrumbs", async () => {
  const { plugin, harness, parent, targetPath, headingAPath } = await indexParentOrganizerFixture();
  const option = harness.noteOrganizerBaseOptions().find((base) => base.current);
  const general = option?.indexHeadings.find((heading) => heading.name === "General");
  const other = option?.indexHeadings.find((heading) => heading.name === "Other");
  assert.ok(general && other);
  assert.ok(general.subheadings.some((target) => target.id === parent.path), "an indexed Markdown note is a selectable visual parent");
  const headingA = general.subheadings.find((target) => target.id === headingAPath);
  const nested = general.subheadings.find((target) => target.id === targetPath);
  assert.ok(headingA && nested, "unresolved portable headings stay valid Index targets without fabricated files");
  assert.match(headingA.name, /Actual parent.*Heading A/u);
  assert.match(nested.name, /Actual parent.*Heading A.*Heading B/u);
  assert.equal(other.subheadings.some((target) => target.id === targetPath), false, "each parent belongs to its exact group");
  assert.equal(new Set(general.subheadings.map((target) => target.id)).size, general.subheadings.length);
  const editingParent = harness.noteOrganizerBaseOptions(parent.path).find((base) => base.current);
  const editingParentTargets = editingParent?.indexHeadings.flatMap((heading) => heading.subheadings) ?? [];
  assert.equal(editingParentTargets.some((target) => target.id === parent.path || target.id === targetPath || target.id === headingAPath), false, "a single note cannot choose itself or its descendants as a parent");
  plugin.onunload();
});

test("one reviewed Index parent placement preserves other descendants and exact Undo and Redo", async () => {
  const fixture = await indexParentOrganizerFixture();
  const { plugin, harness, selected, targetPath, childPath, commits, personalState, draftFor } = fixture;
  const general = harness.noteOrganizerBaseOptions()[0]?.indexHeadings.find((heading) => heading.name === "General");
  assert.ok(general);
  const before = personalState();
  const subjectsBefore = structuredClone(plugin.data.portableIndex.subjects);
  const prepared = await harness.prepareNoteOrganizer(draftFor(general.id, targetPath));
  assert.deepEqual(prepared.errors, []);
  assert.match(prepared.reviewRows[0]?.after.primary ?? "", /Actual parent.*Heading A.*Heading B/u, "the exact parent must be visible before Apply");
  assert.deepEqual(personalState(), before, "preparing a parent placement changes no live data");
  const applied = await harness.applyPreparedNoteOrganizer(prepared.preparedToken);
  assert.equal(applied.changedNotes, 1);
  assert.equal(applied.changedBases, 1);
  assert.equal(plugin.data.curriculumVisual.parentByPath[selected.path], targetPath);
  const selectedOwner = Object.entries(plugin.data.portableIndex.resolvedPathBySubjectId).find(([, path]) => path === selected.path)?.[0];
  assert.ok(selectedOwner);
  assert.equal(plugin.data.portableIndex.subjects.find((subject) => subject.id === selectedOwner)?.parentId, "heading-b");
  assert.deepEqual(plugin.data.portableIndex.subjects.filter((subject) => subject.id !== selectedOwner), subjectsBefore, "unselected parent and descendant identities are unchanged");
  assert.equal(plugin.data.curriculumVisual.orderByContainer[`parent:${targetPath}`]?.includes(childPath), true, "existing children are not detached or dropped");
  assert.deepEqual(commits[0], { requireUndo: true, bases: [plugin.getActiveKnowledgeBaseId()], label: "Note Organizer" });
  const after = personalState();
  await harness.applyNoteOrganizerBatchHistory("undo");
  assert.deepEqual(personalState(), before, "one Undo restores the entire exact pre-placement personal state");
  await harness.applyNoteOrganizerBatchHistory("redo");
  assert.deepEqual(personalState(), after, "one Redo restores the exact reviewed placement");
  assert.equal(commits.length, 3);
  assert.equal(fixture.vaultMutationCalls(), 0, "Apply and its history never change Markdown or folders");
  plugin.onunload();
});

test("Organizer prepare rejects missing and wrong-group Index parent choices without silently using group root", async () => {
  const fixture = await indexParentOrganizerFixture();
  const { plugin, harness, targetPath, commits, personalState, draftFor } = fixture;
  const base = harness.noteOrganizerBaseOptions()[0];
  const general = base?.indexHeadings.find((heading) => heading.name === "General");
  const other = base?.indexHeadings.find((heading) => heading.name === "Other");
  assert.ok(general && other);
  const before = personalState();
  await assert.rejects(() => harness.prepareNoteOrganizer(draftFor(general.id, "kbcc-placeholder:missing-parent")), /parent|subheading|unavailable|no longer/iu);
  await assert.rejects(() => harness.prepareNoteOrganizer(draftFor(other.id, targetPath)), /parent|subheading|unavailable|group/iu);
  assert.deepEqual(personalState(), before);
  assert.equal(commits.length, 0);
  assert.equal(fixture.vaultMutationCalls(), 0);
  plugin.onunload();
});

test("prepared Index placement rejects a replaced target or ancestor both before and inside the commit queue", async () => {
  for (const scenario of [
    { targetKind: "real parent", queued: false },
    { targetKind: "placeholder below real ancestor", queued: false },
    { targetKind: "real parent", queued: true },
    { targetKind: "placeholder below real ancestor", queued: true },
  ] as const) {
    const fixture = await indexParentOrganizerFixture();
    const { plugin, harness, files, parent, targetPath, commits, personalState, draftFor } = fixture;
    const general = harness.noteOrganizerBaseOptions()[0]?.indexHeadings.find((heading) => heading.name === "General");
    assert.ok(general);
    const before = personalState();
    const target = scenario.targetKind === "real parent" ? parent.path : targetPath;
    const prepared = await harness.prepareNoteOrganizer(draftFor(general.id, target));
    const replaceAncestor = () => {
      const replacement = new TFile(parent.path);
      Object.assign(replacement.stat, parent.stat);
      files.set(parent.path, replacement);
    };
    if (scenario.queued) {
      harness.commitBaseStoreChange = async (change, requireUndo, bases = [], label = "multi-base change") => {
        commits.push({ requireUndo, bases, label });
        replaceAncestor();
        await change();
      };
    } else {
      replaceAncestor();
    }
    await assert.rejects(() => harness.applyPreparedNoteOrganizer(prepared.preparedToken), /parent|ancestor|replaced|changed|moved|unavailable/iu, scenario.targetKind);
    assert.equal(commits.length, scenario.queued ? 1 : 0, `${scenario.targetKind}: reject at the applicable queue boundary`);
    assert.equal(harness.canUndoNoteOrganizerBatch(), false, "a stale destination creates no successful history token");
    assert.deepEqual(personalState(), before);
    assert.equal(fixture.vaultMutationCalls(), 0);
    plugin.onunload();
  }
});

test("an explicit blank Index subheading moves only the selected leaf to group root and is not a no-op", async () => {
  const fixture = await indexParentOrganizerFixture();
  const { plugin, harness, selected, targetPath, childPath, personalState, draftFor } = fixture;
  const general = harness.noteOrganizerBaseOptions()[0]?.indexHeadings.find((heading) => heading.name === "General");
  assert.ok(general);
  const nested = await harness.prepareNoteOrganizer(draftFor(general.id, targetPath));
  await harness.applyPreparedNoteOrganizer(nested.preparedToken);
  const beforeRootMove = personalState();
  const root = await harness.prepareNoteOrganizer(draftFor(general.id, null));
  assert.equal(root.summary.changeCount, 1, "a parent-only change must be included in review");
  assert.match(root.reviewRows[0]?.before.primary ?? "", /Heading A.*Heading B/u);
  assert.equal(root.reviewRows[0]?.after.primary, "Index — General / Heading root");
  assert.deepEqual(personalState(), beforeRootMove);
  await harness.applyPreparedNoteOrganizer(root.preparedToken);
  assert.equal(plugin.data.curriculumVisual.parentByPath[selected.path], null);
  const ownerId = Object.entries(plugin.data.portableIndex.resolvedPathBySubjectId).find(([, path]) => path === selected.path)?.[0];
  assert.ok(ownerId);
  assert.equal(plugin.data.portableIndex.subjects.find((subject) => subject.id === ownerId)?.parentId, null);
  assert.equal(plugin.data.curriculumVisual.orderByContainer[`parent:${targetPath}`]?.includes(childPath), true);
  const unchanged = await harness.prepareNoteOrganizer(draftFor(general.id, null));
  assert.equal(unchanged.summary.changeCount, 0, "reselecting the same explicit root remains idempotent");
  await harness.applyNoteOrganizerBatchHistory("undo");
  assert.deepEqual(personalState(), beforeRootMove, "Undo restores the exact previous parent placement");
  assert.equal(fixture.vaultMutationCalls(), 0);
  plugin.onunload();
});

test("a real indexed Markdown parent without a portable owner remains an exact visual destination", async () => {
  const fixture = await indexParentOrganizerFixture();
  const { plugin, harness, selected, parent, headingAPath, personalState, draftFor } = fixture;
  const general = harness.noteOrganizerBaseOptions()[0]?.indexHeadings.find((heading) => heading.name === "General");
  assert.ok(general);
  const before = personalState();
  assert.equal(Object.values(plugin.data.portableIndex.resolvedPathBySubjectId).includes(parent.path), false);
  const prepared = await harness.prepareNoteOrganizer(draftFor(general.id, parent.path));
  assert.match(prepared.reviewRows[0]?.after.primary ?? "", /Index.*General.*Actual parent/u);
  await harness.applyPreparedNoteOrganizer(prepared.preparedToken);
  assert.equal(plugin.data.curriculumVisual.parentByPath[selected.path], parent.path);
  assert.equal(plugin.data.curriculumVisual.parentByPath[headingAPath], parent.path);
  assert.equal(Object.values(plugin.data.portableIndex.resolvedPathBySubjectId).filter((path) => path === parent.path).length, 0, "choosing a parent does not create ownership on an unrelated note");
  await harness.applyNoteOrganizerBatchHistory("undo");
  assert.deepEqual(personalState(), before);
  assert.equal(fixture.vaultMutationCalls(), 0);
  plugin.onunload();
});

test("editing a real Index ancestor invalidates a prepared placeholder placement and requires fresh review", async () => {
  const fixture = await indexParentOrganizerFixture();
  const { plugin, harness, parent, targetPath, commits, personalState, draftFor } = fixture;
  const general = harness.noteOrganizerBaseOptions()[0]?.indexHeadings.find((heading) => heading.name === "General");
  assert.ok(general);
  const before = personalState();
  const prepared = await harness.prepareNoteOrganizer(draftFor(general.id, targetPath));
  const originalMtime = parent.stat.mtime;
  parent.stat.mtime += 1;
  await assert.rejects(() => harness.applyPreparedNoteOrganizer(prepared.preparedToken), /parent|ancestor|changed|refresh/iu);
  assert.equal(commits.length, 0);
  assert.deepEqual(personalState(), before);
  parent.stat.mtime = originalMtime;
  await assert.rejects(() => harness.applyPreparedNoteOrganizer(prepared.preparedToken), /stale|already used/iu, "an invalidated review cannot be resurrected by restoring file stats");
  const refreshed = await harness.prepareNoteOrganizer(draftFor(general.id, targetPath));
  const applied = await harness.applyPreparedNoteOrganizer(refreshed.preparedToken);
  assert.equal(applied.changedNotes, 1);
  assert.equal(fixture.vaultMutationCalls(), 0);
  plugin.onunload();
});

test("fresh Index ancestor projection is checked even when its file identity and stats are unchanged", async () => {
  for (const queued of [false, true]) {
    const fixture = await indexParentOrganizerFixture();
    const { plugin, harness, app, parent, targetPath, commits, personalState, draftFor } = fixture;
    const general = harness.noteOrganizerBaseOptions()[0]?.indexHeadings.find((heading) => heading.name === "General");
    assert.ok(general);
    const before = personalState();
    const prepared = await harness.prepareNoteOrganizer(draftFor(general.id, targetPath));
    const changeParentProjection = () => {
      const cache = app.metadataCache as { getFileCache(file: TFile): { frontmatter: Record<string, unknown> } };
      cache.getFileCache = (file) => ({ frontmatter: file === parent ? { title: "Changed ancestor label" } : {} });
    };
    if (queued) {
      harness.commitBaseStoreChange = async (change, requireUndo, bases = [], label = "multi-base change") => {
        commits.push({ requireUndo, bases, label });
        changeParentProjection();
        await change();
      };
    } else {
      changeParentProjection();
    }
    await assert.rejects(() => harness.applyPreparedNoteOrganizer(prepared.preparedToken), /changed|stale|review|refresh/iu);
    assert.equal(commits.length, queued ? 1 : 0);
    assert.deepEqual(personalState(), before, "changed destination meaning cannot silently alter an immutable review");
    assert.equal(fixture.vaultMutationCalls(), 0);
    plugin.onunload();
  }
});

test("active-note organization opens directly at its exact Index location with only that note selected", async () => {
  const fixture = await indexParentOrganizerFixture();
  const { plugin, harness, app, files, selected, targetPath, personalState, draftFor } = fixture;
  const general = harness.noteOrganizerBaseOptions()[0]?.indexHeadings.find((heading) => heading.name === "General");
  assert.ok(general);
  const prepared = await harness.prepareNoteOrganizer(draftFor(general.id, targetPath));
  await harness.applyPreparedNoteOrganizer(prepared.preparedToken);
  const beforeOpen = personalState();
  let vaultEnumerations = 0;
  app.vault.getMarkdownFiles = () => {
    vaultEnumerations += 1;
    return [...files.values()];
  };
  plugin.openNoteOrganizer([selected.path]);
  const modal = harness.activeNoteOrganizerModal;
  assert.ok(modal instanceof NoteOrganizerModal);
  const dom = createFakeDom();
  const root = dom.document.body.createDiv();
  const title = root.createEl("h2");
  const content = root.createDiv();
  Object.assign(modal, { modalEl: asHtmlElement(root), titleEl: asHtmlElement(title), contentEl: asHtmlElement(content) });
  modal.onOpen(); // The Obsidian Modal stub does not dispatch lifecycle callbacks.
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(title.textContent, "Organize this note");
  assert.equal(root.classList.contains("is-single-note"), true);
  const buttons = content.querySelectorAll("button").map((button) => button.textContent);
  const progress = content.querySelectorAll(".ent-cc-note-organizer-progress-step").map((step) => step.textContent);
  assert.equal(progress.some((step) => step.includes("Choose location")), true);
  assert.equal(progress.some((step) => step.includes("Notes")), false, "the full-vault selection stage is not part of this entry point");
  assert.equal(buttons.includes("Review placement"), true);
  const headingSelect = content.querySelectorAll("select").find((select) => select.getAttribute("aria-label") === "Index heading");
  const parentSelect = content.querySelectorAll("select").find((select) => select.getAttribute("aria-label") === "Under heading or note");
  assert.equal(headingSelect?.value, general.id);
  assert.equal(parentSelect?.value, targetPath, "the current parent is visible without reopening the hierarchy wizard");
  const state = modal as unknown as { selectedPaths: Set<string>; vaultNodes: OrganizerVaultNode[] };
  assert.deepEqual([...state.selectedPaths], [selected.path]);
  const notePaths: string[] = [];
  const collectNotes = (nodes: readonly OrganizerVaultNode[]): void => {
    for (const node of nodes) {
      if (node.kind === "note") notePaths.push(node.path);
      else collectNotes(node.children);
    }
  };
  collectNotes(state.vaultNodes);
  assert.deepEqual(notePaths, [selected.path], "single-note mode takes an exact file snapshot, not the whole-vault selection tree");
  assert.ok(vaultEnumerations <= 1, "opening permits one cold active-base Index projection, not a second full-vault selection scan");
  assert.deepEqual(personalState(), beforeOpen, "opening and prefilling a note never edits its organization");
  assert.equal(fixture.vaultMutationCalls(), 0);
  modal.onClose();
  assert.equal(harness.activeNoteOrganizerModal, null);
  plugin.onunload();
});

for (const placement of ["nested", "unplaced", "duplicate"] as const) {
  test(`single-note Library prefill preserves the ${placement} current location without changing data`, async () => {
    const file = new TFile("Reading/Airway reference.md");
    const data = genericBase("Reading base", "Knowledge");
    const libraryId = "library-reading";
    const ownerId = "subject-airway-reference";
    data.portableIndex.libraries.push({ id: libraryId, name: "Reading", singularName: "Reading note", icon: "book-open", order: 0, sourceKind: null, archivedAt: null });
    data.portableIndex.groups.push({ id: "group-reading", title: "Books", order: 0 });
    data.portableIndex.subjects.push({ id: ownerId, title: "Airway reference", groupId: "group-reading", parentId: null, order: 0, indexed: false, configuredId: "", recordKind: "note", libraryId });
    data.portableIndex.resolvedPathBySubjectId[ownerId] = file.path;
    data.portableIndex.libraryLayouts[libraryId] = [{
      id: "heading-books", title: "Books", collapsed: false, subjects: [],
      subheadings: [{
        id: "section-textbooks", title: "Textbooks", collapsed: false, subjects: [],
        subheadings: [{ id: "section-airway", title: "Airway", collapsed: false, subjects: placement === "unplaced" ? [] : [ownerId], subheadings: [] }],
      }],
    }];
    const plugin = new EntVaultCommandCenterPlugin(organizerApp([file]) as never, {} as never);
    const harness = plugin as unknown as OrganizerPluginHarness;
    harness.loadedData = createDefaultStore(data, 1, `vault-library-prefill-${placement}`);
    await harness.loadPluginData(false);
    // Exercise defensive live-state handling without the load migration deduplicating it first.
    if (placement === "duplicate") plugin.data.portableIndex.libraryLayouts[libraryId].push({ id: "heading-journals", title: "Journals", collapsed: false, subjects: [ownerId], subheadings: [] });
    const before = structuredClone(plugin.data);
    const base = harness.noteOrganizerBaseOptions(file.path).find((option) => option.current);
    assert.ok(base);
    assert.deepEqual(base.initialPrimary, placement === "duplicate"
      ? { mode: "keep", libraryId: null, headingId: null, subheadingId: null }
      : { mode: "library", libraryId, headingId: placement === "nested" ? "heading-books" : null, subheadingId: placement === "nested" ? "section-airway" : null });
    if (placement === "nested") assert.equal(base.libraries.find((library) => library.id === libraryId)?.headings[0]?.subheadings.find((subheading) => subheading.id === "section-airway")?.name, "Books / Textbooks / Airway");

    plugin.openNoteOrganizer([file.path]);
    const modal = harness.activeNoteOrganizerModal;
    assert.ok(modal instanceof NoteOrganizerModal);
    const dom = createFakeDom();
    const root = dom.document.body.createDiv();
    const title = root.createEl("h2");
    const content = root.createDiv();
    Object.assign(modal, { modalEl: asHtmlElement(root), titleEl: asHtmlElement(title), contentEl: asHtmlElement(content) });
    modal.onOpen();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    const selectValue = (label: string) => content.querySelectorAll("select").find((select) => select.getAttribute("aria-label") === label)?.value;
    assert.equal(selectValue("Place in"), placement === "duplicate" ? "keep" : "library");
    if (placement !== "duplicate") {
      assert.equal(selectValue("Library"), libraryId);
      assert.equal(selectValue("Heading"), placement === "nested" ? "heading-books" : "");
      assert.equal(selectValue("Subheading"), placement === "nested" ? "section-airway" : undefined);
    } else {
      assert.equal(selectValue("Library"), undefined, "ambiguous membership is not silently collapsed into one location");
    }
    assert.deepEqual(plugin.data, before, "opening must not normalize, repair, or move existing Library memberships");
    modal.onClose();
    plugin.onunload();
  });
}

test("editor indicator distinguishes organized and neutral notes without relying on color", async () => {
  const file = new TFile("Notes/Airway.md");
  const replacementFile = new TFile("Notes/Immediate replacement.md");
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.directIndexPaths = [file.path];
  const view = new MarkdownView();
  view.file = file;
  const dom = createFakeDom();
  const actions: Array<{ element: HTMLElement; icon: string; label: string; activate: () => void }> = [];
  (view as unknown as { addAction(icon: string, label: string, callback: () => void): HTMLElement }).addAction = (
    icon,
    label,
    callback,
  ) => {
    const element = asHtmlElement(dom.document.body.createEl("button"));
    Object.defineProperty(element, "isConnected", { get: () => element.parentElement !== null });
    actions.push({ element, icon, label, activate: callback });
    return element;
  };
  const app = {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [file, replacementFile],
      getAbstractFileByPath: (path: string) => path === file.path
        ? file
        : path === replacementFile.path ? replacementFile : null,
    },
    workspace: {
      getLeavesOfType: (type: string) => type === "markdown" ? [{ view }] : [],
    },
    metadataCache: { getFileCache: () => ({ frontmatter: { title: "Airway" } }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: () => null,
    saveLocalStorage: () => {},
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    loadedData: unknown;
    syncNoteOrganizerIndicators: P["syncNoteOrganizerIndicators"];
    invalidateRecordCache: P["invalidateRecordCache"];
    openNoteOrganizerMembership: P["openNoteOrganizerMembership"];
    rememberKbccReturnDestination: P["rememberKbccReturnDestination"];
    returnToKbcc: P["returnToKbcc"];
  }>;
  plugin.loadedData = createDefaultStore(data, 1, "vault-note-indicator");
  await (plugin as unknown as { loadPluginData(): Promise<void> }).loadPluginData();
  let opened = "";
  let returned = "";
  plugin.openNoteOrganizer = (paths = []) => { opened = paths[0] ?? ""; };
  plugin.returnToKbcc = async (path) => { returned = path; };

  plugin.syncNoteOrganizerIndicators();
  assert.equal(actions.length, 2, "the membership and Return actions are created together");
  const membership = actions[0];
  const returnAction = actions[1];
  assert.equal(membership?.icon, "circle");
  assert.equal(membership?.element.getAttribute("data-icon"), "circle-check");
  assert.match(membership?.element.getAttribute("aria-label") ?? "", /Organized in/u);
  assert.equal(membership?.element.classList.contains("ent-cc-note-membership-organized-current"), true);
  assert.equal(returnAction?.icon, "library-big");
  assert.equal(returnAction?.element.getAttribute("data-icon"), "library-big");
  assert.match(returnAction?.element.getAttribute("aria-label") ?? "", /Command Center home/u);
  assert.equal(returnAction?.element.getAttribute("data-kbcc-return-kind"), "home");
  membership?.activate();
  assert.equal(opened, file.path);
  returnAction?.activate();
  await Promise.resolve();
  assert.equal(returned, file.path);

  view.file = replacementFile;
  membership?.activate();
  returnAction?.activate();
  await Promise.resolve();
  assert.equal(opened, replacementFile.path, "an immediate file change cannot send the organize action to the prior note");
  assert.equal(returned, replacementFile.path, "an immediate file change cannot send Return to the prior note");
  view.file = file;

  plugin.rememberKbccReturnDestination({
    notePath: file.path,
    baseId: plugin.getActiveKnowledgeBaseId(),
    capturedAt: 1,
    view: returnViewState(file.path),
  });
  plugin.syncNoteOrganizerIndicators();
  assert.equal(returnAction?.element.getAttribute("data-icon"), "history");
  assert.equal(returnAction?.element.getAttribute("data-kbcc-return-kind"), "saved-page");
  assert.match(returnAction?.element.getAttribute("aria-label") ?? "", /this note’s saved/iu);

  plugin.data.directIndexPaths = [];
  plugin.invalidateRecordCache();
  plugin.syncNoteOrganizerIndicators();
  assert.equal(actions.length, 2, "refresh reuses both connected actions without duplicates");
  assert.equal(membership?.element.getAttribute("data-icon"), "circle");
  assert.match(membership?.element.getAttribute("aria-label") ?? "", /not organized/iu);
  assert.equal(membership?.element.classList.contains("ent-cc-note-membership-not-organized"), true);

  returnAction?.element.remove();
  plugin.syncNoteOrganizerIndicators();
  assert.equal(actions.length, 4, "a disconnected half is replaced as one paired lifecycle");
  assert.equal(membership?.element.isConnected, false, "the old membership action is not orphaned");
  assert.equal(actions[2]?.element.isConnected, true);
  assert.equal(actions[3]?.element.isConnected, true);
});

test("editor indicator refreshes coalesce and each visible path is summarized once per sync", async () => {
  const files = [new TFile("Notes/Alpha.md"), new TFile("Notes/Beta.md")];
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.directIndexPaths = files.map((file) => file.path);
  const dom = createFakeDom();
  const views = files.map((file) => {
    const view = new MarkdownView();
    view.file = file;
    (view as unknown as { addAction(icon: string, label: string, callback: () => void): HTMLElement }).addAction = () => {
      const element = asHtmlElement(dom.document.body.createEl("button"));
      Object.defineProperty(element, "isConnected", { get: () => element.parentElement !== null });
      return element;
    };
    return view;
  });
  const byPath = new Map(files.map((file) => [file.path, file]));
  const app = {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [...files],
      getAbstractFileByPath: (path: string) => byPath.get(path) ?? null,
    },
    workspace: {
      getLeavesOfType: (type: string) => type === "markdown" ? views.map((view) => ({ view })) : [],
    },
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: () => null,
    saveLocalStorage: () => {},
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never);
  (plugin as unknown as { loadedData: unknown }).loadedData = createDefaultStore(data, 1, "vault-indicator-cache");
  await (plugin as unknown as { loadPluginData(): Promise<void> }).loadPluginData();
  const originalSummary = plugin.getNoteOrganizerMembershipSummary.bind(plugin);
  const calls = new Map<string, number>();
  plugin.getNoteOrganizerMembershipSummary = (path) => {
    calls.set(path, (calls.get(path) ?? 0) + 1);
    return originalSummary(path);
  };
  const internal = plugin as unknown as {
    syncNoteOrganizerIndicators(): void;
    scheduleNoteOrganizerIndicatorSync(): void;
  };

  internal.syncNoteOrganizerIndicators();
  assert.deepEqual(Object.fromEntries(calls), {
    "Notes/Alpha.md": 1,
    "Notes/Beta.md": 1,
  });
  const alphaFirst = originalSummary(files[0].path);
  originalSummary(files[1].path);
  const alphaAfterBeta = originalSummary(files[0].path);
  assert.equal(alphaAfterBeta, alphaFirst, "multiple visible-note summaries remain in the bounded per-path cache");

  let coalescedSyncs = 0;
  internal.syncNoteOrganizerIndicators = () => { coalescedSyncs += 1; };
  const globalWithWindow = globalThis as unknown as { window?: unknown };
  const hadWindow = Object.hasOwn(globalWithWindow, "window");
  const previousWindow = globalWithWindow.window;
  const timerWindow = {
    setTimeout: (callback: () => void, delay: number) => globalThis.setTimeout(callback, delay) as unknown as number,
    clearTimeout: (id: number) => globalThis.clearTimeout(id),
  };
  globalWithWindow.window = { activeWindow: timerWindow, ...timerWindow };
  try {
    internal.scheduleNoteOrganizerIndicatorSync();
    internal.scheduleNoteOrganizerIndicatorSync();
    internal.scheduleNoteOrganizerIndicatorSync();
    await new Promise((resolve) => globalThis.setTimeout(resolve, 150));
  } finally {
    if (hadWindow) globalWithWindow.window = previousWindow;
    else delete globalWithWindow.window;
  }
  assert.equal(coalescedSyncs, 1, "rapid layout events collapse into one indicator refresh");
});

test("note opening persists an exact return route before same-tab replacement and restart restores it", async () => {
  const file = new TFile("Notes/Restart-safe.md");
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.settings.openNoteBehavior = "same-tab";
  data.activeTab = "collections";
  data.selectedPath = file.path;
  const store = createDefaultStore(data, 1, "vault-return-restart");
  const localValues = new Map<string, unknown>();
  let routeWasDurableBeforeOpen = false;
  const app = {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [file],
      getAbstractFileByPath: (path: string) => path === file.path ? file : null,
    },
    workspace: {
      getLeavesOfType: () => [],
      revealLeaf: async () => {},
      getLeaf: () => ({
        openFile: async () => {
          routeWasDurableBeforeOpen = localValues.has(KBCC_RETURN_NAVIGATION_STATE_KEY);
        },
      }),
    },
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(localValues.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { localValues.set(key, structuredClone(value)); },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    loadedData: unknown;
    loadPluginData: P["loadPluginData"];
  }>;
  plugin.loadedData = store;
  await plugin.loadPluginData();
  const captured = {
    activeTab: "collections" as const,
    selectedPath: file.path,
    query: "type:resource recovery",
    detailVisible: true,
    browseRowLimit: 900,
    browseStructureLimit: 600,
    listScrollTop: 531,
    detailScrollTop: 88,
  };
  const sourceView = { captureReturnViewState: () => captured };

  await plugin.openFile(file, sourceView as never);

  assert.equal(routeWasDurableBeforeOpen, true, "same-tab replacement cannot destroy the route before it reaches local storage");
  const durable = localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY) as {
    vaultId?: string;
    routes?: Array<{ notePath?: string; view?: unknown }>;
  } | undefined;
  assert.equal(durable?.vaultId, store.vaultId);
  assert.equal(durable?.routes?.[0]?.notePath, file.path);
  assert.deepEqual(durable?.routes?.[0]?.view, captured);

  let restored: unknown = null;
  let homeOpens = 0;
  const restarted = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    loadedData: unknown;
    loadPluginData: P["loadPluginData"];
    // The test supplies a minimal fake view, so this member keeps its own narrow contract.
    activateView(): Promise<{
      restoreReturnViewState(state: unknown): Promise<boolean>;
      openHomePage(): Promise<void>;
    }>;
    returnToKbcc: P["returnToKbcc"];
  }>;
  restarted.loadedData = structuredClone(store);
  await restarted.loadPluginData();
  restarted.activateView = async () => ({
    restoreReturnViewState: async (state) => { restored = structuredClone(state); return true; },
    openHomePage: async () => { homeOpens += 1; },
  });

  await restarted.returnToKbcc(file.path);
  assert.deepEqual(restored, captured, "restart restores tab, selection, query, compact detail, and both scroll owners");
  assert.equal(homeOpens, 0);

  restored = null;
  await restarted.returnToKbcc("Notes/Opened elsewhere.md");
  assert.equal(restored, null, "an unrelated note never inherits another note's origin");
  assert.equal(homeOpens, 1, "unrelated notes open a clean KBCC home");

  (plugin as unknown as { rewriteKbccReturnNavigationPaths(oldPath: string, newPath: string): void })
    .rewriteKbccReturnNavigationPaths("Notes", "Archive/Notes");
  const renamed = localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY) as {
    routes?: Array<{ notePath?: string; view?: { selectedPath?: string } }>;
  } | undefined;
  assert.equal(renamed?.routes?.[0]?.notePath, "Archive/Notes/Restart-safe.md");
  assert.equal(renamed?.routes?.[0]?.view?.selectedPath, "Archive/Notes/Restart-safe.md");
});

test("a provisional missing-data vault cannot replace established return history before Sync arrives", async () => {
  const established = rememberKbccReturnRoute(
    null,
    "vault-established",
    {
      notePath: "Notes/Established origin.md",
      baseId: "base-default",
      capturedAt: 1,
      view: returnViewState("Notes/Established origin.md", { query: "established" }),
    },
  );
  const localValues = new Map<string, unknown>([
    [KBCC_RETURN_NAVIGATION_STATE_KEY, structuredClone(established)],
  ]);
  const app = {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [],
      getAbstractFileByPath: () => null,
    },
    workspace: { getLeavesOfType: () => [] },
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(localValues.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { localValues.set(key, structuredClone(value)); },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    loadedData: unknown;
    store: P["store"];
    loadPluginData: P["loadPluginData"];
    rememberKbccReturnDestination: P["rememberKbccReturnDestination"];
  }>;
  plugin.loadedData = null;
  await plugin.loadPluginData();
  assert.match(plugin.store.vaultId, /^vault-fresh-/u);

  plugin.rememberKbccReturnDestination({
    notePath: "Notes/Opened during bootstrap.md",
    baseId: plugin.getActiveKnowledgeBaseId(),
    capturedAt: 2,
    view: returnViewState("", { query: "provisional" }),
  });

  assert.deepEqual(
    localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY),
    established,
    "untrusted bootstrap convenience state cannot erase the established vault's restart routes",
  );
});

test("return capture is best-effort, never intercepts Base files, and never blocks note opening", async () => {
  Notice.messages.length = 0;
  const note = new TFile("Notes/Open despite route failure.md");
  const baseFile = new TFile("Bases/Clinical topics.base");
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.settings.openNoteBehavior = "same-tab";
  const localValues = new Map<string, unknown>();
  let failReturnWrite = false;
  const opened: string[] = [];
  const app = {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [note],
      getAbstractFileByPath: (path: string) => path === note.path ? note : path === baseFile.path ? baseFile : null,
    },
    workspace: {
      getLeavesOfType: () => [],
      revealLeaf: async () => {},
      getLeaf: () => ({ openFile: async (file: TFile) => { opened.push(file.path); } }),
    },
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(localValues.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => {
      if (failReturnWrite && key === KBCC_RETURN_NAVIGATION_STATE_KEY) throw new Error("storage unavailable");
      localValues.set(key, structuredClone(value));
    },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    loadedData: unknown;
    loadPluginData: P["loadPluginData"];
  }>;
  plugin.loadedData = createDefaultStore(data, 1, "vault-return-best-effort");
  await plugin.loadPluginData();
  let captures = 0;
  let query = "";
  const sourceView = {
    captureReturnViewState: () => {
      captures += 1;
      return returnViewState(note.path, { query });
    },
  };

  await plugin.openFile(baseFile, sourceView as never);
  assert.deepEqual(opened, [baseFile.path], "a Base file still opens through the configured leaf behavior");
  assert.equal(captures, 0, "non-Markdown files never attempt to create a Markdown return route");

  failReturnWrite = true;
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    await plugin.openFile(note, sourceView as never);
    query = "x".repeat(10_001);
    await plugin.openFile(note, sourceView as never);
  } finally {
    console.warn = originalWarn;
  }
  assert.deepEqual(opened, [baseFile.path, note.path, note.path]);
  assert.equal(captures, 2);
  assert.match(Notice.messages.at(-1) ?? "", /Command Center return destination/iu);
});

test("delete and Unicode rename maintenance keeps path-bound return history exact", async () => {
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  const localValues = new Map<string, unknown>();
  const app = {
    vault: { configDir: ".obsidian", getMarkdownFiles: () => [], getAbstractFileByPath: () => null },
    workspace: { getLeavesOfType: () => [] },
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(localValues.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { localValues.set(key, structuredClone(value)); },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    loadedData: unknown;
    loadPluginData: P["loadPluginData"];
    rememberKbccReturnDestination: P["rememberKbccReturnDestination"];
    kbccReturnRoute: P["kbccReturnRoute"];
    pruneKbccReturnNavigationPaths: P["pruneKbccReturnNavigationPaths"];
    rewriteKbccReturnNavigationPaths: P["rewriteKbccReturnNavigationPaths"];
  }>;
  plugin.loadedData = createDefaultStore(data, 1, "vault-return-path-maintenance");
  await plugin.loadPluginData();
  const remember = (notePath: string, selectedPath = notePath, capturedAt = Date.now()): void => {
    plugin.rememberKbccReturnDestination({
      notePath,
      baseId: plugin.getActiveKnowledgeBaseId(),
      capturedAt,
      view: returnViewState(selectedPath),
    });
  };
  remember("Notes/Reused.md", "Notes/Reused.md", 1);
  remember("Folder/One.md", "Folder/One.md", 2);
  remember("Folder/Nested/Two.md", "Folder/Nested/Two.md", 3);
  remember("Other/Keep.md", "Folder/Selected detail.md", 4);

  plugin.pruneKbccReturnNavigationPaths("Notes/Reused.md", false);
  assert.equal(plugin.kbccReturnRoute("Notes/Reused.md"), null, "recreating a deleted path cannot inherit its old route");
  plugin.pruneKbccReturnNavigationPaths("Folder", true);
  assert.equal(plugin.kbccReturnRoute("Folder/One.md"), null);
  assert.equal(plugin.kbccReturnRoute("Folder/Nested/Two.md"), null);
  assert.deepEqual(plugin.kbccReturnRoute("Other/Keep.md")?.view, returnViewState("", {
    detailVisible: false,
    detailScrollTop: 0,
  }), "a surviving route drops detail state that pointed inside the deleted folder");

  const decomposed = "Notes/Cafe\u0301.md";
  const renamed = "Archive/\u061c Family 👨‍👩‍👧.md";
  remember(decomposed, decomposed, 5);
  remember("Other/Unrelated.md", "Other/Unrelated.md", 6);
  plugin.rewriteKbccReturnNavigationPaths(decomposed, renamed);
  assert.equal(plugin.kbccReturnRoute(decomposed), null);
  assert.equal(plugin.kbccReturnRoute(renamed)?.view.selectedPath, renamed);
  assert.equal(plugin.kbccReturnRoute("Other/Unrelated.md")?.notePath, "Other/Unrelated.md");

  const persisted = localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY) as { routes?: KbccReturnRoute[] } | undefined;
  assert.equal(persisted?.routes?.some((route) => route.notePath === renamed), true, "format characters survive restart persistence");
});

test("long folder renames keep return history bounded and discard only routes whose grown note path is invalid", async () => {
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  const localValues = new Map<string, unknown>();
  const app = {
    vault: { configDir: ".obsidian", getMarkdownFiles: () => [], getAbstractFileByPath: () => null },
    workspace: { getLeavesOfType: () => [] },
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(localValues.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { localValues.set(key, structuredClone(value)); },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    loadedData: unknown;
    loadPluginData: P["loadPluginData"];
    rememberKbccReturnDestination: P["rememberKbccReturnDestination"];
    rewriteKbccReturnNavigationPaths: P["rewriteKbccReturnNavigationPaths"];
  }>;
  plugin.loadedData = createDefaultStore(data, 1, "vault-return-long-rename");
  await plugin.loadPluginData();
  const largeQuery = "q".repeat(9_000);
  for (let index = 0; index < MAX_KBCC_RETURN_ROUTES - 1; index += 1) {
    const notePath = `Short/Route-${String(index).padStart(2, "0")}.md`;
    plugin.rememberKbccReturnDestination({
      notePath,
      baseId: plugin.getActiveKnowledgeBaseId(),
      capturedAt: index + 1,
      view: returnViewState(notePath, { query: largeQuery }),
    });
  }
  plugin.rememberKbccReturnDestination({
    notePath: "Other/Keep.md",
    baseId: plugin.getActiveKnowledgeBaseId(),
    capturedAt: 1_000,
    view: returnViewState("Other/Keep.md", { query: largeQuery }),
  });

  const before = localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY);
  const beforeBytes = new TextEncoder().encode(JSON.stringify(before)).byteLength;
  assert.ok(beforeBytes > 200_000 && beforeBytes <= MAX_KBCC_RETURN_STATE_BYTES, "the fixture starts near the persisted byte cap");

  const longValidPrefix = `Archive/${"x".repeat(3_000)}`;
  plugin.rewriteKbccReturnNavigationPaths("Short", longValidPrefix);
  const compacted = localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY);
  const compactedBytes = new TextEncoder().encode(JSON.stringify(compacted)).byteLength;
  assert.ok(compactedBytes <= MAX_KBCC_RETURN_STATE_BYTES, "a valid growing rename is compacted before persistence");
  const parsedCompacted = parseKbccReturnNavigationState(structuredClone(compacted));
  assert.equal(parsedCompacted.routes.length, MAX_KBCC_RETURN_ROUTES, "query compaction preserves every valid route when enough");
  assert.ok(parsedCompacted.routes.some((route) => route.notePath === "Other/Keep.md"), "an unrelated newest route survives compaction");
  assert.ok(parsedCompacted.routes.some((route) => route.notePath.startsWith(`${longValidPrefix}/`)), "renamed routes remain usable after restart parsing");
  assert.equal(parsedCompacted.routes.at(-1)?.view.query, "", "older searches compact before whole routes are discarded");

  const invalidGrownPrefix = "y".repeat(4_090);
  plugin.rewriteKbccReturnNavigationPaths(longValidPrefix, invalidGrownPrefix);
  const afterInvalidGrowth = parseKbccReturnNavigationState(structuredClone(
    localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY),
  ));
  assert.deepEqual(
    afterInvalidGrowth.routes.map((route) => route.notePath),
    ["Other/Keep.md"],
    "routes whose renamed note path exceeds the strict bound fail open without poisoning unrelated history",
  );
});

test("deleted bases and archived or deleted Library tabs expose Home, while a race falls back with notice", async () => {
  Notice.messages.length = 0;
  const notePath = "Notes/Stale destination.md";
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.portableIndex.libraries = [{
    id: "resources",
    name: "Resources",
    singularName: "Resource",
    icon: "library",
    order: 0,
    sourceKind: null,
    archivedAt: null,
  }];
  const store = createDefaultStore(data, 1, "vault-return-stale-destination");
  const app = organizerApp([]);
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    loadedData: unknown;
    loadPluginData: P["loadPluginData"];
    store: P["store"];
    rememberKbccReturnDestination: P["rememberKbccReturnDestination"];
    kbccReturnRoute: P["kbccReturnRoute"];
    // The test supplies a minimal fake view, so this member keeps its own narrow contract.
    activateView(): Promise<{ restoreReturnViewState(): Promise<boolean>; openHomePage(): Promise<void> }>;
    returnToKbcc: P["returnToKbcc"];
  }>;
  plugin.loadedData = store;
  await plugin.loadPluginData();
  plugin.rememberKbccReturnDestination({
    notePath,
    baseId: plugin.getActiveKnowledgeBaseId(),
    capturedAt: 1,
    view: returnViewState(notePath, { activeTab: "library:resources" }),
  });
  assert.ok(plugin.kbccReturnRoute(notePath));

  const library = plugin.store.bases[0]?.data.portableIndex.libraries[0];
  assert.ok(library);
  library.archivedAt = 2;
  assert.equal(plugin.kbccReturnRoute(notePath), null, "an archived Library route is advertised as Home");
  library.archivedAt = null;
  plugin.store.bases[0].data.portableIndex.libraries = [];
  assert.equal(plugin.kbccReturnRoute(notePath), null, "a deleted Library route is advertised as Home");
  plugin.store.bases[0].data.portableIndex.libraries = [library];
  plugin.store.bases[0].archivedAt = 3;
  assert.equal(plugin.kbccReturnRoute(notePath), null, "an archived base route is advertised as Home");
  plugin.store.bases.splice(0, 1);
  assert.equal(plugin.kbccReturnRoute(notePath), null, "a deleted base route is advertised as Home");

  plugin.store.bases.push(createKnowledgeBaseEntry(data, "base-default", 4));
  plugin.store.activeBaseId = "base-default";
  let homeOpens = 0;
  plugin.activateView = async () => ({
    restoreReturnViewState: async () => false,
    openHomePage: async () => { homeOpens += 1; },
  });
  await plugin.returnToKbcc(notePath);
  assert.equal(homeOpens, 1);
  assert.match(Notice.messages.at(-1) ?? "", /saved Command Center page.*Home/iu);
});

test("one reviewed integration transaction organizes two bases and batch Undo/Redo stays atomic", async () => {
  const file = new TFile("Vault/Shared airway.md");
  Object.assign(file.stat, { mtime: 1_000, size: 400 });
  const alpha = genericBase("Zulu active", "Alpha Notes");
  alpha.collections = [{ id: "collection-cases", title: "Cases", collapsed: false, subjects: [], subheadings: [] }];
  const beta = genericBase("Alpha inactive", "Beta Notes");
  beta.portableIndex.libraries.push({
    id: "library-reading",
    name: "Reading",
    singularName: "Reading note",
    icon: "book-open",
    order: 0,
    sourceKind: null,
    archivedAt: null,
  });
  beta.portableIndex.libraryLayouts["library-reading"] = [{
    id: "heading-books",
    title: "Books",
    collapsed: false,
    subjects: [],
    subheadings: [],
  }];
  const first = createKnowledgeBaseEntry(alpha, "base-alpha", 100);
  const second = createKnowledgeBaseEntry(beta, "base-beta", 200);
  const store = createDefaultStore(alpha, 1, "vault-note-organizer-integration");
  store.bases = [first, second];
  store.activeBaseId = first.id;

  const app = organizerApp([file]);
  let vaultMutationCalls = 0;
  const unexpectedVaultMutation = async (): Promise<never> => {
    vaultMutationCalls += 1;
    throw new Error("The Note Organizer must not mutate vault files.");
  };
  Object.assign(app.vault, {
    create: unexpectedVaultMutation,
    createFolder: unexpectedVaultMutation,
    modify: unexpectedVaultMutation,
    rename: unexpectedVaultMutation,
    delete: unexpectedVaultMutation,
  });
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = store;
  await harness.loadPluginData(false);
  const requiredBatches: string[][] = [];
  const requiredBatchLabels: string[] = [];
  harness.commitBaseStoreChange = async (change, _requireUndo, requiredBaseIds = [], operationLabel = "multi-base change") => {
    await change();
    requiredBatches.push([...requiredBaseIds].sort());
    requiredBatchLabels.push(operationLabel);
  };

  const options = harness.noteOrganizerBaseOptions();
  const alphaOption = options.find((option) => option.id === first.id);
  const betaOption = options.find((option) => option.id === second.id);
  assert.equal(options[0]?.id, first.id);
  assert.equal(alphaOption?.current, true);
  assert.equal(betaOption?.current, false);
  assert.ok(alphaOption?.indexHeadings[0]);
  assert.ok(alphaOption.collections[0]);
  assert.ok(betaOption?.libraries[0]?.headings[0]);
  const draft: NoteOrganizerDraft = {
    version: 1,
    source: "command",
    selectedPaths: [file.path],
    overrides: [],
    destinations: [{
      baseId: first.id,
      primary: {
        mode: "index",
        libraryId: null,
        headingId: alphaOption.indexHeadings[0].id,
        subheadingId: null,
      },
      collections: {
        mode: "add",
        targets: [{ headingId: alphaOption.collections[0].id, subheadingId: null }],
      },
    }, {
      baseId: second.id,
      primary: {
        mode: "library",
        libraryId: betaOption.libraries[0].id,
        headingId: betaOption.libraries[0].headings[0].id,
        subheadingId: null,
      },
      collections: { mode: "keep", targets: [] },
    }],
  };

  const prepared = await harness.prepareNoteOrganizer(draft);
  assert.equal(prepared.errors.length, 0);
  assert.equal(prepared.summary.baseCount, 2);
  const result = await harness.applyPreparedNoteOrganizer(prepared.preparedToken);
  assert.deepEqual(requiredBatches[0], [first.id, second.id]);
  assert.deepEqual([result.changedNotes, result.changedBases], [1, 2]);
  assert.equal(plugin.getActiveKnowledgeBaseId(), first.id, "cross-base organization never switches the active base");
  let [appliedAlpha, appliedBeta] = plugin.getKnowledgeBases();
  assert.equal(appliedAlpha?.data.directIndexPaths.includes(file.path), true);
  const betaOwner = Object.entries(appliedBeta?.data.portableIndex.resolvedPathBySubjectId ?? {})
    .find(([, path]) => path === file.path)?.[0];
  assert.ok(betaOwner);
  assert.equal(appliedBeta?.data.portableIndex.subjects.find((subject) => subject.id === betaOwner)?.libraryId, "library-reading");

  await harness.applyNoteOrganizerBatchHistory("undo");
  [appliedAlpha, appliedBeta] = plugin.getKnowledgeBases();
  assert.equal(appliedAlpha?.data.directIndexPaths.includes(file.path), false);
  assert.equal(Object.values(appliedBeta?.data.portableIndex.resolvedPathBySubjectId ?? {}).includes(file.path), false);
  assert.deepEqual(requiredBatches[1], [first.id, second.id]);

  await harness.applyNoteOrganizerBatchHistory("redo");
  [appliedAlpha, appliedBeta] = plugin.getKnowledgeBases();
  assert.equal(appliedAlpha?.data.directIndexPaths.includes(file.path), true);
  assert.equal(Object.values(appliedBeta?.data.portableIndex.resolvedPathBySubjectId ?? {}).includes(file.path), true);
  assert.deepEqual(requiredBatches[2], [first.id, second.id]);
  assert.deepEqual(requiredBatchLabels, ["Note Organizer", "Note Organizer", "Note Organizer"]);
  assert.equal(vaultMutationCalls, 0, "Apply, multi-base Undo, and Redo change only KBCC plugin data");

  assert.equal(harness.canUndoNoteOrganizerBatch(), true);
  (plugin.getKnowledgeBases()[1] as { semanticRevision: number }).semanticRevision += 1;
  await assert.rejects(
    () => harness.applyNoteOrganizerBatchHistory("undo"),
    /session-wide Note Organizer Undo is no longer available.*each affected knowledge base's own durable Undo/iu,
  );
  assert.equal(harness.canUndoNoteOrganizerBatch(), false, "a stale projection invalidates the permanently failing session token");
  assert.equal(harness.canRedoNoteOrganizerBatch(), false);

  plugin.openNoteOrganizer();
  assert.ok(harness.activeNoteOrganizerModal);
  await harness.clearDeviceLocalData();
  assert.equal(harness.activeNoteOrganizerModal, null, "privacy reset dismisses a review that can no longer persist local Undo");
  assert.equal(harness.canUndoNoteOrganizerBatch(), false, "privacy reset discards the in-memory whole-batch Undo token");
  assert.equal(harness.canRedoNoteOrganizerBatch(), false);
});

test("real Organizer commit persists once, finalizes its bounded batch journal, survives restart, and consumes its token", async () => {
  const file = new TFile("Notes/Persisted airway.md");
  Object.assign(file.stat, { mtime: 2_000, size: 512 });
  const alpha = genericBase("Persistent active", "Alpha Notes");
  const beta = genericBase("Persistent inactive", "Beta Notes");
  const first = createKnowledgeBaseEntry(alpha, "base-persist-alpha", 100);
  const second = createKnowledgeBaseEntry(beta, "base-persist-beta", 200);
  const store = createDefaultStore(alpha, 1, "vault-note-organizer-real-commit");
  store.bases = [first, second];
  store.activeBaseId = first.id;

  const app = organizerApp([file]);
  const localValues = new Map<string, unknown>();
  const backupWrites: Array<{ path: string; value: unknown }> = [];
  const adapterFiles = new Map<string, string>();
  Object.assign(app, {
    loadLocalStorage: (key: string) => structuredClone(localValues.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { localValues.set(key, structuredClone(value)); },
  });
  Object.assign(app.vault, {
    adapter: {
      exists: async (path: string) => adapterFiles.has(path),
      read: async (path: string) => {
        const text = adapterFiles.get(path);
        if (text === undefined) throw new Error("missing");
        return text;
      },
      write: async (path: string, content: string) => {
        adapterFiles.set(path, content);
        backupWrites.push({ path, value: JSON.parse(content) as unknown });
      },
    },
  });
  const manifest = { dir: ".obsidian/plugins/knowledge-base-command-center" } as never;
  const plugin = new EntVaultCommandCenterPlugin(app as never, manifest);
  const harness = plugin as unknown as OrganizerPluginHarness;
  const primarySaves: unknown[] = [];
  plugin.saveData = async (value: unknown) => {
    primarySaves.push(structuredClone(value));
    // Like the host, the saved value really lands in data.json (T37 reads it back).
    adapterFiles.set(`${(manifest as { dir: string }).dir}/data.json`, JSON.stringify(value, undefined, 2));
  };
  harness.loadedData = store;
  await harness.loadPluginData(false);

  const options = harness.noteOrganizerBaseOptions();
  const destinations = [first, second].map((entry) => {
    const option = options.find((candidate) => candidate.id === entry.id);
    const heading = option?.indexHeadings.find((candidate) => candidate.name === "General");
    assert.ok(heading);
    return {
      baseId: entry.id,
      primary: { mode: "index" as const, libraryId: null, headingId: heading.id, subheadingId: null },
      collections: { mode: "keep" as const, targets: [] },
    };
  });
  const prepared = await harness.prepareNoteOrganizer({
    version: 1,
    source: "command",
    selectedPaths: [file.path],
    overrides: [],
    destinations,
  });
  assert.deepEqual(prepared.errors, []);
  const preparedToken = prepared.preparedToken;

  await harness.applyPreparedNoteOrganizer(preparedToken);

  assert.equal(primarySaves.length, 1, "Organizer Apply reaches the real synced saveData boundary exactly once");
  assert.equal(backupWrites.length, 2, "the committed backup is refreshed before and after the one primary write");
  assert.ok(backupWrites.every((write) => write.path.endsWith("/data.json.bak")));
  const persistedStore = primarySaves[0] as ReturnType<typeof createDefaultStore>;
  for (const baseId of [first.id, second.id]) {
    const persisted = persistedStore.bases.find((entry) => entry.id === baseId);
    assert.equal(persisted?.data.directIndexPaths.includes(file.path), true, "persistSyncedStore writes every reviewed base");
  }
  const finalizedLocal = localValues.get(DEVICE_LOCAL_STATE_KEY) as {
    pendingRequiredUndoBatchCommit?: unknown;
    bases?: Array<{ baseId: string; view: { undoStack: Array<{ label?: string }> } }>;
  } | undefined;
  assert.ok(finalizedLocal);
  assert.equal(finalizedLocal.pendingRequiredUndoBatchCommit, undefined, "the durable pre-commit marker is removed after causal finalization");
  assert.ok(JSON.stringify(finalizedLocal).length < 4 * 1024 * 1024, "the finalized device-local journal remains bounded");
  for (const baseId of [first.id, second.id]) {
    const localBase = finalizedLocal.bases?.find((entry) => entry.baseId === baseId);
    assert.match(localBase?.view.undoStack.at(-1)?.label ?? "", /Organize 1 note across 2 knowledge bases/u);
  }

  const writesAfterFirstApply = {
    primary: primarySaves.length,
    backup: backupWrites.length,
    local: JSON.stringify([...localValues]),
  };
  await assert.rejects(
    () => harness.applyPreparedNoteOrganizer(preparedToken),
    /prepared organizer review is stale or was already used/iu,
  );
  assert.equal(primarySaves.length, writesAfterFirstApply.primary, "reusing a consumed token never reaches saveData");
  assert.equal(backupWrites.length, writesAfterFirstApply.backup, "reusing a consumed token never refreshes the adapter backup");
  assert.equal(JSON.stringify([...localValues]), writesAfterFirstApply.local, "reusing a consumed token never rewrites local history");

  plugin.onunload();
  const restarted = new EntVaultCommandCenterPlugin(app as never, manifest);
  const restartedHarness = restarted as unknown as OrganizerPluginHarness;
  restartedHarness.loadedData = persistedStore;
  await restartedHarness.loadPluginData(false);
  for (const baseId of [first.id, second.id]) {
    const restartedBase = restarted.getKnowledgeBases().find((entry) => entry.id === baseId);
    assert.match(
      restartedBase?.data.undoStack.at(-1)?.label ?? "",
      /Organize 1 note across 2 knowledge bases/u,
      "each affected base retains restart-durable Undo",
    );
  }
  restarted.onunload();
});

test("prepared integration rejects a replaced file before any multi-base commit", async () => {
  const file = new TFile("Vault/Guarded.md");
  Object.assign(file.stat, { mtime: 10, size: 20 });
  const data = genericBase("Guarded", "Guarded Notes");
  const store = createDefaultStore(data, 1, "vault-note-organizer-stale-file");
  const app = organizerApp([file]);
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = store;
  await harness.loadPluginData(false);
  const option = harness.noteOrganizerBaseOptions()[0];
  assert.ok(option?.indexHeadings[0]);
  const prepared = await harness.prepareNoteOrganizer({
    version: 1,
    source: "command",
    selectedPaths: [file.path],
    overrides: [],
    destinations: [{
      baseId: store.activeBaseId,
      primary: { mode: "index", libraryId: null, headingId: option.indexHeadings[0].id, subheadingId: null },
      collections: { mode: "keep", targets: [] },
    }],
  });
  const replacement = new TFile(file.path);
  Object.assign(replacement.stat, { mtime: 10, size: 20 });
  (app.vault as { getAbstractFileByPath(path: string): TFile | null }).getAbstractFileByPath = () => replacement;
  let commits = 0;
  harness.commitBaseStoreChange = async (change) => { commits += 1; await change(); };
  await assert.rejects(() => harness.applyPreparedNoteOrganizer(prepared.preparedToken), /moved, disappeared, or was replaced/iu);
  assert.equal(commits, 0);
  assert.equal(plugin.getActiveKnowledgeBase().data.directIndexPaths.includes(file.path), false);
});

test("Organizer required-Undo failures consistently identify the Organizer operation", async () => {
  Notice.messages.length = 0;
  const file = new TFile("Notes/Journal.md");
  Object.assign(file.stat, { mtime: 70, size: 80 });
  const data = genericBase("Journal", "Notes");
  const store = createDefaultStore(data, 1, "vault-note-organizer-journal-label");
  const app = organizerApp([file]);
  const localValues = new Map<string, unknown>();
  let deviceStateWrites = 0;
  app.loadLocalStorage = (key: string) => localValues.get(key) ?? null;
  app.saveLocalStorage = (key: string, value: unknown) => {
    if (key === DEVICE_LOCAL_STATE_KEY) {
      deviceStateWrites += 1;
      if (deviceStateWrites > 1) throw new Error("simulated Organizer journal finalization failure");
    }
    localValues.set(key, structuredClone(value));
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = store;
  await harness.loadPluginData(false);
  const option = harness.noteOrganizerBaseOptions()[0];
  assert.ok(option?.indexHeadings[0]);
  const prepared = await harness.prepareNoteOrganizer({
    version: 1,
    source: "command",
    selectedPaths: [file.path],
    overrides: [],
    destinations: [{
      baseId: store.activeBaseId,
      primary: { mode: "index", libraryId: null, headingId: option.indexHeadings[0].id, subheadingId: null },
      collections: { mode: "keep", targets: [] },
    }],
  });

  const originalConsoleError = console.error;
  console.error = () => {};
  let result: OrganizerApplyResult;
  try {
    result = await harness.applyPreparedNoteOrganizer(prepared.preparedToken);
  } finally {
    console.error = originalConsoleError;
  }

  const finalizationNotice = Notice.messages.find((message) => /finalization failed/iu.test(message)) ?? "";
  assert.match(finalizationNotice, /Note Organizer change was saved/iu);
  assert.doesNotMatch(finalizationNotice, /portfolio/iu);
  assert.throws(() => harness.assertDataWritable(), /Note Organizer Undo finalization is pending/iu);
  const recovery = plugin.getSyncRecoveryCenterSnapshot();
  assert.ok(recovery.readOnlyReason, "the recovery snapshot explains the read-only state");
  assert.match(recovery.readOnlyReason, /committed Note Organizer change.*undo finalization/iu);
  assert.doesNotMatch(recovery.readOnlyReason, /portfolio/iu);
  assert.ok(result.message, "the apply result carries a message");
  assert.match(result.message, /device-local Undo finalization is pending.*Restart Obsidian/iu);
  assert.match(result.message, /Session batch Undo is unavailable/iu);
  assert.doesNotMatch(result.message, /Use the note organizer Undo command/iu);
  assert.equal(harness.canUndoNoteOrganizerBatch(), false);
  assert.equal(harness.canRedoNoteOrganizerBatch(), false);
});

test("a cold inactive protected ENT base offers and resolves the canonical source group", async () => {
  const file = new TFile("03 Clinical Topics/Pediatric/Cold topic.md");
  Object.assign(file.stat, { mtime: 25, size: 40 });
  const active = genericBase("Active generic", "Generic Notes");
  const clinical = migrateData(null);
  Object.assign(clinical.settings, {
    setupComplete: true,
    workspaceMode: "ent-clinical",
    workspaceName: "Cold ENT",
    indexLabel: "Curriculum",
    primaryFolder: "03 Clinical Topics",
    defaultNoteFolder: "03 Clinical Topics",
    idProperty: "curriculum_id",
    groupProperty: "domain",
    parentProperty: "parent_topic",
    allowClinicalVisualGroupMoves: false,
  });
  clinical.indexGroupOrder = [];
  clinical.indexGroupByPath = {};
  const activeEntry = createKnowledgeBaseEntry(active, "base-active-generic", 100);
  const clinicalEntry = createKnowledgeBaseEntry(clinical, "base-cold-ent", 200);
  const store = createDefaultStore(active, 1, "vault-note-organizer-cold-ent");
  store.bases = [activeEntry, clinicalEntry];
  store.activeBaseId = activeEntry.id;
  const app = organizerApp([file]);
  app.metadataCache.getFileCache = () => ({
    frontmatter: { curriculum_id: "ENT-PED-001", domain: "Pediatric" },
  });
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = store;
  await harness.loadPluginData(false);

  const clinicalOption = harness.noteOrganizerBaseOptions().find((option) => option.id === clinicalEntry.id);
  const canonical = clinicalOption?.indexHeadings.find((heading) => heading.sourceDerived);
  assert.ok(canonical);
  assert.equal(canonical.name, "Canonical source group (per note)");
  const prepared = await harness.prepareNoteOrganizer({
    version: 1,
    source: "command",
    selectedPaths: [file.path],
    overrides: [],
    destinations: [{
      baseId: clinicalEntry.id,
      primary: { mode: "index", libraryId: null, headingId: canonical.id, subheadingId: null },
      collections: { mode: "keep", targets: [] },
    }],
  });
  assert.deepEqual(prepared.errors, []);
  assert.equal(prepared.reviewRows.length, 1);
  assert.match(prepared.reviewRows[0]?.after.primary ?? "", /Pediatric/u);
  assert.equal(plugin.getActiveKnowledgeBaseId(), activeEntry.id);
});

test("review discloses when a linked-folder Index note is strengthened into durable direct membership", async () => {
  const file = new TFile("Notes/Linked.md");
  Object.assign(file.stat, { mtime: 50, size: 60 });
  const data = genericBase("Linked source", "Notes");
  data.indexFolderSources = [{ id: "source-notes", path: "Notes", origin: "user" }];
  data.indexGroupByPath[file.path] = "General";
  data.collections = [{ id: "collection-linked", title: "Linked", collapsed: false, subjects: [], subheadings: [] }];
  const store = createDefaultStore(data, 1, "vault-note-organizer-linked-review");
  const plugin = new EntVaultCommandCenterPlugin(organizerApp([file]) as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = store;
  await harness.loadPluginData(false);
  const option = harness.noteOrganizerBaseOptions()[0];
  const general = option?.indexHeadings.find((heading) => heading.name === "General");
  assert.ok(general);
  const prepared = await harness.prepareNoteOrganizer({
    version: 1,
    source: "command",
    selectedPaths: [file.path],
    overrides: [],
    destinations: [{
      baseId: store.activeBaseId,
      primary: { mode: "index", libraryId: null, headingId: general.id, subheadingId: null },
      collections: { mode: "keep", targets: [] },
    }],
  });
  assert.equal(prepared.reviewRows[0]?.outcome, "change");
  assert.equal(prepared.reviewRows[0]?.before.primary, prepared.reviewRows[0]?.after.primary);
  assert.match(
    prepared.reviewRows[0]?.warnings?.join(" ") ?? "",
    /durable direct Index membership.*portable identity/iu,
  );

  const collection = option?.collections[0];
  assert.ok(collection);
  const collectionOnly = await harness.prepareNoteOrganizer({
    version: 1,
    source: "command",
    selectedPaths: [file.path],
    overrides: [],
    destinations: [{
      baseId: store.activeBaseId,
      primary: { mode: "keep", libraryId: null, headingId: null, subheadingId: null },
      collections: { mode: "add", targets: [{ headingId: collection.id, subheadingId: null }] },
    }],
  });
  assert.equal(collectionOnly.reviewRows[0]?.outcome, "change");
  assert.doesNotMatch(collectionOnly.reviewRows[0]?.warnings?.join(" ") ?? "", /direct Index membership/iu);
});

test("a file-only organizer selection does not enumerate a huge vault", () => {
  const file = new TFile("Selected/Only.md");
  const app = organizerApp([file]);
  let enumerations = 0;
  app.vault.getMarkdownFiles = () => {
    enumerations += 1;
    throw new Error("A file-only selection must not enumerate the vault.");
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  const snapshot = harness.noteOrganizerSelection([{ path: file.path, kind: "file" }]);
  assert.deepEqual(snapshot.paths, [file.path]);
  assert.equal(snapshot.complete, true);
  assert.equal(enumerations, 0);
});

test("official single, multi, and folder context menus pass one-time Markdown snapshots", () => {
  const first = new TFile("Folder/A.md");
  const second = new TFile("Folder/B.md");
  const image = new TFile("Folder/image.png");
  const restricted = new TFile(".obsidian/Private.md");
  const folder = new TFolder("Folder", [first, second, image]);
  const callbacks = new Map<string, (...args: never[]) => void>();
  const app = organizerApp([first, second, restricted]);
  // The vault resolves the selected folder, as Obsidian does; the deferred
  // menu action verifies each selected entry's frozen path and identity.
  const resolveFile = app.vault.getAbstractFileByPath;
  Object.assign(app.vault, {
    getAbstractFileByPath: (path: string): TFile | TFolder | null => (path === folder.path ? folder : resolveFile(path)),
  });
  Object.assign(app.workspace, {
    on: (event: string, callback: (...args: never[]) => void) => {
      callbacks.set(event, callback);
      return {};
    },
  });
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as unknown as PluginSeam<{
    registerNoteOrganizerContextMenus: P["registerNoteOrganizerContextMenus"];
  }>;
  const opened: Array<{ paths: readonly string[]; source: string }> = [];
  plugin.openNoteOrganizer = (paths = [], source = "command") => { opened.push({ paths, source }); };
  plugin.registerNoteOrganizerContextMenus();

  const menuSurface = (): {
    menu: unknown;
    actions: Array<{ title: string; click: () => void }>;
  } => {
    const actions: Array<{ title: string; click: () => void }> = [];
    const menu = {
      addSeparator: () => {},
      addItem: (build: (item: unknown) => void) => {
        const action = { title: "", click: () => {} };
        const item = {
          setTitle: (title: string) => { action.title = title; return item; },
          setIcon: () => item,
          setDisabled: () => item,
          onClick: (click: () => void) => { action.click = click; return item; },
        };
        build(item);
        actions.push(action);
      },
    };
    return { menu, actions };
  };
  const invoke = (event: "file-menu" | "files-menu", files: TFile | TFolder | Array<TFile | TFolder>): void => {
    const { menu, actions } = menuSurface();
    callbacks.get(event)?.(menu as never, files as never);
    const organize = actions.find((action) => /Organize/iu.test(action.title));
    assert.ok(organize);
    organize.click();
  };

  invoke("file-menu", folder);
  assert.deepEqual(opened[0], { paths: [first.path, second.path], source: "file-menu" });
  invoke("files-menu", [second, first]);
  assert.deepEqual(opened[1], { paths: [first.path, second.path], source: "files-menu" });
  invoke("file-menu", first);
  assert.deepEqual(opened[2], { paths: [first.path], source: "file-menu" });

  const editor = menuSurface();
  callbacks.get("editor-menu")?.(editor.menu as never, {} as never, { file: second } as never);
  const editorOrganize = editor.actions.find((action) => /Organize/iu.test(action.title));
  assert.ok(editorOrganize);
  editorOrganize.click();
  assert.deepEqual(opened[3], { paths: [second.path], source: "file-menu" });

  const restrictedMenu = menuSurface();
  callbacks.get("file-menu")?.(restrictedMenu.menu as never, restricted as never);
  assert.equal(restrictedMenu.actions.length, 0);
  const imageMenu = menuSurface();
  callbacks.get("file-menu")?.(imageMenu.menu as never, image as never);
  assert.equal(imageMenu.actions.length, 0);
});

test("a changed context-menu snapshot never opens a silent partial selection", async () => {
  Notice.messages.length = 0;
  const first = new TFile("Folder/A.md");
  const second = new TFile("Folder/B.md");
  const available = new Map([[first.path, first], [second.path, second]]);
  const app = organizerApp([first, second]);
  app.vault.getAbstractFileByPath = (path: string) => available.get(path) ?? null;
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = createDefaultStore(genericBase("Context", "Folder"), 1, "vault-note-organizer-context");
  await harness.loadPluginData(false);

  plugin.openNoteOrganizer([first.path, second.path], "files-menu");
  const exactModal = harness.activeNoteOrganizerModal as {
    contentEl: HTMLElement;
    dismissImmediately(): void;
    onClose(): void;
  } | null;
  assert.ok(exactModal, "the unchanged exact snapshot opens normally");
  exactModal.dismissImmediately();
  exactModal.contentEl = asHtmlElement(createFakeDom().document.body.createDiv());
  exactModal.onClose(); // The shared Obsidian Modal stub does not dispatch lifecycle callbacks.
  assert.equal(harness.activeNoteOrganizerModal, null);

  available.delete(second.path);
  plugin.openNoteOrganizer([first.path, second.path], "files-menu");
  assert.equal(harness.activeNoteOrganizerModal, null, "a missing snapshot member cannot shrink into a partial review");
  assert.match(Notice.messages.at(-1) ?? "", /selected notes changed, moved, or became unavailable/iu);
});

test("a restricted membership entry point reports the protected-area reason instead of a stale-selection error", async () => {
  Notice.messages.length = 0;
  const restricted = new TFile(".obsidian/Private.md");
  const plugin = new EntVaultCommandCenterPlugin(organizerApp([restricted]) as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = createDefaultStore(genericBase("Restricted", "Notes"), 1, "vault-note-organizer-restricted");
  await harness.loadPluginData(false);

  plugin.openNoteOrganizer([restricted.path], "command");

  assert.equal(harness.activeNoteOrganizerModal, null);
  assert.match(Notice.messages.at(-1) ?? "", /protected source or Obsidian configuration area.*cannot be organized.*Nothing was opened/iu);
  assert.doesNotMatch(Notice.messages.at(-1) ?? "", /changed, moved, or became unavailable/iu);
});

test("a no-op external reload keeps the same Organizer draft open", async () => {
  Notice.messages.length = 0;
  const file = new TFile("Notes/Reload.md");
  const store = createDefaultStore(genericBase("Reload", "Notes"), 1, "vault-note-organizer-external-reload");
  const plugin = new EntVaultCommandCenterPlugin(organizerApp([file]) as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness;
  harness.loadedData = store;
  await harness.loadPluginData(false);
  plugin.openNoteOrganizer([file.path]);
  assert.ok(harness.activeNoteOrganizerModal);
  const modal = harness.activeNoteOrganizerModal;
  const surfaceVersion = plugin.getBaseSurfaceVersion();
  const externalGeneration = plugin.getExternalChangeGeneration();

  harness.loadedData = structuredClone(store);
  await plugin.onExternalSettingsChange();

  assert.equal(harness.activeNoteOrganizerModal, modal);
  assert.equal(plugin.getBaseSurfaceVersion(), surfaceVersion);
  assert.ok(plugin.getExternalChangeGeneration() > externalGeneration, "write fencing still observes every notification");
  assert.equal(Notice.messages.some((message) => /organizer was closed/iu.test(message)), false);
});

test("a prepared Organizer review survives a settled no-op reload but not a semantic update", async () => {
  for (const changed of [false, true]) {
    const file = new TFile("Notes/Draft.md");
    Object.assign(file.stat, { mtime: 10, size: 20 });
    const store = createDefaultStore(genericBase("Draft", "Notes"), 1, `vault-draft-${String(changed)}`);
    const plugin = new EntVaultCommandCenterPlugin(organizerApp([file]) as never, {} as never);
    const harness = plugin as unknown as OrganizerPluginHarness;
    harness.loadedData = store;
    await harness.loadPluginData(false);
    const option = harness.noteOrganizerBaseOptions()[0];
    const prepared = await harness.prepareNoteOrganizer({
      version: 1, source: "command", selectedPaths: [file.path], overrides: [],
      destinations: [{
        baseId: store.activeBaseId,
        primary: { mode: "index", libraryId: null, headingId: option.indexHeadings[0].id, subheadingId: null },
        collections: { mode: "keep", targets: [] },
      }],
    });
    const incoming = structuredClone(store);
    if (changed) {
      const entry = incoming.bases[0];
      const parentHead = entry.semanticHead;
      entry.data.settings.workspaceName = "Remote update";
      entry.semanticRevision += 1;
      entry.semanticHash = semanticEntryFingerprint(entry);
      entry.semanticHead = nextSemanticHead(parentHead, entry.semanticHash);
      entry.semanticLineage = [parentHead, ...entry.semanticLineage];
    }
    harness.loadedData = incoming;
    await plugin.onExternalSettingsChange();
    assert.equal(plugin.isDataReadOnly(), false);
    let commits = 0;
    harness.commitBaseStoreChange = async (change) => { commits += 1; await change(); };
    if (changed) {
      await assert.rejects(() => harness.applyPreparedNoteOrganizer(prepared.preparedToken));
      assert.equal(commits, 0);
    } else {
      await harness.applyPreparedNoteOrganizer(prepared.preparedToken);
      assert.equal(commits, 1);
      assert.ok(plugin.data.directIndexPaths.includes(file.path));
    }
  }
});

test("a pending external reload fences Apply without consuming an otherwise valid Organizer token", async () => {
  const file = new TFile("Notes/Pending.md");
  Object.assign(file.stat, { mtime: 10, size: 20 });
  const store = createDefaultStore(genericBase("Pending", "Notes"), 1, "vault-draft-pending");
  const plugin = new EntVaultCommandCenterPlugin(organizerApp([file]) as never, {} as never);
  const harness = plugin as unknown as OrganizerPluginHarness & { loadData(): Promise<unknown> };
  harness.loadedData = store;
  await harness.loadPluginData(false);
  const option = harness.noteOrganizerBaseOptions()[0];
  const prepared = await harness.prepareNoteOrganizer({
    version: 1, source: "command", selectedPaths: [file.path], overrides: [],
    destinations: [{
      baseId: store.activeBaseId,
      primary: { mode: "index", libraryId: null, headingId: option.indexHeadings[0].id, subheadingId: null },
      collections: { mode: "keep", targets: [] },
    }],
  });
  let resolveRead: (value: unknown) => void = () => undefined;
  let resolveRefresh: () => void = () => undefined;
  let announceRefresh: () => void = () => undefined;
  const refreshing = new Promise<void>((resolve) => { announceRefresh = resolve; });
  const refreshed = new Promise<void>((resolve) => { resolveRefresh = resolve; });
  const guard = createOpenedBaseGuard(plugin, { message: "Changed." });
  plugin.refreshViews = async () => { announceRefresh(); await refreshed; };
  harness.loadData = () => new Promise((resolve) => { resolveRead = resolve; });
  const reload = plugin.onExternalSettingsChange();
  assert.equal(plugin.isExternalReloadInProgress(), true);
  await assert.rejects(() => harness.applyPreparedNoteOrganizer(prepared.preparedToken), /synced|Sync/iu);
  resolveRead(structuredClone(store));
  await refreshing;
  assert.equal(plugin.isExternalReloadInProgress(), true, "presentation await is still part of the UI fence");
  assert.equal(guard.owns(), false);
  await assert.rejects(() => harness.applyPreparedNoteOrganizer(prepared.preparedToken), /synced|Sync/iu);
  resolveRefresh();
  await reload;
  assert.equal(guard.owns(), true);
  harness.commitBaseStoreChange = async (change) => { await change(); };
  await harness.applyPreparedNoteOrganizer(prepared.preparedToken);
  assert.ok(plugin.data.directIndexPaths.includes(file.path));
});

test("safe text drops open exact vault notes and operating-system files fail closed", () => {
  Notice.messages.length = 0;
  const file = new TFile("Vault/Drop.md");
  const plugin = new EntVaultCommandCenterPlugin(organizerApp([file]) as never, {} as never);
  const opened: Array<{ paths: readonly string[]; source: string }> = [];
  plugin.openNoteOrganizer = (paths = [], source = "command") => { opened.push({ paths, source }); };
  plugin.openNoteOrganizerDrop({
    types: ["text/plain"],
    files: { length: 0 },
    getData: () => file.path,
  } as unknown as DataTransfer);
  assert.deepEqual(opened[0], { paths: [file.path], source: "drop" });

  plugin.openNoteOrganizerDrop({
    types: ["Files", "text/plain"],
    files: { length: 1 },
    getData: () => file.path,
  } as unknown as DataTransfer);
  assert.equal(opened.length, 1);
  assert.match(Notice.messages.at(-1) ?? "", /Operating-system files cannot be imported/iu);

  plugin.openNoteOrganizerDrop({
    types: ["text/plain"],
    files: { length: 0 },
    getData: () => `${file.path}\n../Other vault.md`,
  } as unknown as DataTransfer);
  assert.equal(opened.length, 1, "a mixed safe/unsafe payload must not silently organize only a subset");
  assert.match(Notice.messages.at(-1) ?? "", /did not contain safe existing Markdown note paths/iu);

  plugin.openNoteOrganizerDrop({
    types: ["text/plain"],
    files: { length: 0 },
    getData: () => `obsidian://open?vault=Other&file=${encodeURIComponent(file.path)}`,
  } as unknown as DataTransfer);
  assert.equal(opened.length, 1, "a link qualified for another vault must fail closed");
});

test("the App-wide organizer claim blocks replacement instances and unload releases it", () => {
  Notice.messages.length = 0;
  const app = organizerApp([]);
  const first = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const second = new EntVaultCommandCenterPlugin(app as never, {} as never);
  const firstHarness = first as unknown as OrganizerPluginHarness;
  const secondHarness = second as unknown as OrganizerPluginHarness;
  firstHarness.activateAppWriteBarrier();
  secondHarness.activateAppWriteBarrier();
  first.openNoteOrganizer();
  assert.ok(firstHarness.activeNoteOrganizerModal);
  second.openNoteOrganizer();
  assert.equal(secondHarness.activeNoteOrganizerModal, null);
  assert.match(Notice.messages.at(-1) ?? "", /another Obsidian window/iu);

  const firstModal = firstHarness.activeNoteOrganizerModal as { dismissImmediately(): void };
  firstModal.dismissImmediately = () => { throw new Error("simulated modal close failure"); };
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    first.onunload();
  } finally {
    console.warn = originalWarn;
  }
  assert.equal(firstHarness.activeNoteOrganizerModal, null, "a close failure cannot leak the App-wide claim");
  second.openNoteOrganizer();
  assert.ok(secondHarness.activeNoteOrganizerModal);
  second.onunload();
});

test("membership indicator styles distinguish success, neutral, and broken states accessibly", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.ent-cc-note-membership-organized-current[^{}]*\{[^}]*color:\s*var\(--color-green\)/u);
  assert.match(css, /\.ent-cc-note-membership-not-organized\s*\{[^}]*color:\s*var\(--text-muted\)/u);
  assert.match(css, /\.ent-cc-note-membership-broken\s*\{[^}]*color:\s*var\(--text-error\)/u);
  assert.match(css, /data-kbcc-count[\s\S]*?font-size:\s*0\.5625rem/u);
  assert.match(css, /@media \(max-width: 760px\), \(any-pointer: coarse\)\s*\{\s*\.ent-cc-note-membership-indicator,\s*\.ent-cc-return-to-kbcc\s*\{\s*min-width:\s*44px;\s*min-height:\s*44px;/u);
  assert.doesNotMatch(css, /\.ent-cc-note-organizer-actions[\s\S]{0,220}flex-direction:\s*column-reverse/u);
});
