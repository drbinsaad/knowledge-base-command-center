import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_TRANSFER_TEXT_LENGTH,
  createDefaultStore,
  enforceStoredTextBounds,
  migrateData,
  migrateStore,
  snapshotPersonal,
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
  ["named snapshot", (data) => { data.layoutSnapshots = [snapshotPersonal(data, long)]; }],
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
