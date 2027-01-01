import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_TRANSFER_TEXT_LENGTH,
  createDefaultStore,
  enforceStoredTextBounds,
  migrateData,
  migrateStore,
  parseDeviceLocalPluginState,
  createDeviceLocalPluginState,
  curriculumContainerKey,
  type PluginData,
} from "../src/model.ts";

// T60. The loader refuses any stored text over the limit, and then opens every
// knowledge base read-only. So no name or search typed in KBCC may be saved
// longer than the loader accepts. Synthetic data only.
const long = "x".repeat(MAX_TRANSFER_TEXT_LENGTH + 1);
const heading = (title: string, child: string) => ({
  id: "heading", title, collapsed: false, subjects: [],
  subheadings: [{ id: "sub", title: "Sub", collapsed: false, subjects: [], subheadings: [
    { id: "deep", title: child, collapsed: false, subjects: [] },
  ] }],
});
const fields: Array<[string, (data: PluginData) => void]> = [
  ["collection title", (data) => { data.collections = [heading(long, "Deep")]; }],
  ["nested collection title", (data) => { data.collections = [heading("Top", long)]; }],
  ["Library heading title", (data) => {
    data.portableIndex.libraries = [{ id: "reading", name: "Reading", singularName: "Note", icon: "book-open", order: 0, sourceKind: null, archivedAt: null }];
    data.portableIndex.libraryLayouts = { reading: [heading(long, long)] };
  }],
  ["saved-view name", (data) => { data.savedViews = [{ id: "view", name: long, tab: "curriculum", query: "a" }]; }],
  ["saved-view search", (data) => { data.savedViews = [{ id: "view", name: "View", tab: "curriculum", query: long }]; }],
  ["Index group of a note", (data) => { data.indexGroupByPath = { "Notes/A.md": long }; }],
  ["display name of a note", (data) => { data.displayNameByPath = { "Notes/A.md": long }; }],
  ["portable group and subject titles", (data) => {
    data.portableIndex.groups = [{ id: "group", title: long, order: 0 }];
    data.portableIndex.subjects = [{ id: "subject", title: long, groupId: "group", parentId: null, order: 0, indexed: true, configuredId: "", recordKind: "topic" }];
  }],
  ["group name with a manual note order", (data) => {
    data.indexGroupByPath = { "Notes/A.md": long };
    data.curriculumVisual.orderByContainer = { [curriculumContainerKey(long, null)]: ["Notes/A.md"] };
  }],
];

for (const [name, fill] of fields) {
  test(`T60: an over-long ${name} is shortened before saving, so the next start can read it`, () => {
    const data = migrateData(null);
    fill(data);
    enforceStoredTextBounds(data);
    const saved: unknown = JSON.parse(JSON.stringify(createDefaultStore(data, 1, "vault-t60")));
    assert.doesNotThrow(() => migrateStore(saved));
  });
}

test("T60: text at the limit is kept exactly", () => {
  const data = migrateData(null);
  const exact = "y".repeat(MAX_TRANSFER_TEXT_LENGTH);
  data.collections = [heading(exact, exact)];
  data.savedViews = [{ id: "view", name: exact, tab: "curriculum", query: exact }];
  const before = structuredClone(data);
  enforceStoredTextBounds(data);
  assert.deepEqual(data, before);
});

test("T60: a group name near the limit keeps its manual note order after a restart", () => {
  for (const name of ["Z".repeat(9_996), "Z".repeat(MAX_TRANSFER_TEXT_LENGTH), long, "\u0130".repeat(6_000)]) {
    const data = migrateData(null);
    data.indexGroupByPath = { "Notes/A.md": name, "Notes/B.md": name };
    data.curriculumVisual.orderByContainer = { [curriculumContainerKey(name, null)]: ["Notes/B.md", "Notes/A.md"] };
    enforceStoredTextBounds(data);
    const loaded = migrateStore(JSON.parse(JSON.stringify(createDefaultStore(data, 1, "vault-t60")))).bases[0]!.data;
    const saved = loaded.indexGroupByPath["Notes/A.md"]!;
    assert.deepEqual(loaded.curriculumVisual.orderByContainer[curriculumContainerKey(saved, null)], ["Notes/B.md", "Notes/A.md"]);
  }
});

test("T60: a collapsed long group name does not erase this device's Undo history", () => {
  const data = migrateData(null);
  data.collapsed.curriculumDomains = ["g".repeat(5_000), long];
  enforceStoredTextBounds(data);
  const state = createDeviceLocalPluginState(createDefaultStore(data, 1, "vault-t60"));
  assert.doesNotThrow(() => parseDeviceLocalPluginState(JSON.parse(JSON.stringify(state))));
});

test("T59: this device's Undo history survives a selected or collapsed note with joined emoji or Arabic marks", () => {
  for (const path of ["Team \u{1F469}\u200D\u{1F52C}.md", "\u0645\u06CC\u200C\u062E.md", "A\u200F.md"]) {
    const data = migrateData(null);
    data.selectedPath = path;
    data.collapsed.curriculumNodes = [path];
    const state = createDeviceLocalPluginState(createDefaultStore(data, 1, "vault-t59"));
    const parsed = parseDeviceLocalPluginState(JSON.parse(JSON.stringify(state)));
    assert.equal(parsed.bases[0]!.view.selectedPath, path);
    assert.deepEqual(parsed.bases[0]!.view.collapsed.curriculumNodes, [path]);
  }
});

test("T59: real control characters in this device's state are still refused", () => {
  const data = migrateData(null);
  data.selectedPath = "A\u0007.md";
  const state = createDeviceLocalPluginState(createDefaultStore(data, 1, "vault-t59"));
  assert.throws(() => parseDeviceLocalPluginState(JSON.parse(JSON.stringify(state))), /malformed/u);
});
