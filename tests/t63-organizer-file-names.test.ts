import assert from "node:assert/strict";
import test from "node:test";
import { cleanLibraryNoteProfiles, createDefaultStore, DEFAULT_SETTINGS, migrateData, migrateStore } from "../src/model.ts";
import { applyNoteOrganizerPlan, createNoteOrganizerPlan, type NoteOrganizerFileFact } from "../src/note-organizer.ts";

// T63. One file name with an invisible but ordinary character, such as a joined
// emoji or an Arabic mark, stopped the whole selection. Synthetic data only.
const names = ["Team \u{1F469}\u200D\u{1F52C}", "\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645", "\u0645\u0644\u0627\u062D\u0638\u0629\u200F", "Plain"];

function setup(paths: string[]): { store: ReturnType<typeof createDefaultStore>; facts: NoteOrganizerFileFact[] } {
  const data = migrateData(null);
  data.settings = { ...structuredClone(DEFAULT_SETTINGS), setupComplete: true };
  data.collections = [{ id: "reading", title: "Reading", collapsed: false, subjects: [], subheadings: [] }];
  const store = createDefaultStore(data, 1, "vault-t63");
  return { store, facts: paths.map((path) => ({
    path, baseId: store.bases[0].id, title: path.replace(/^.*\/|\.md$/gu, ""), mtime: 1, size: 1, exists: true, markdown: true, eligible: true,
    sourceKind: "note", sourceRole: "vault-note", configuredId: "", indexEligible: false, suggestedIndexGroup: "Ungrouped",
  })) };
}

test("T63: notes with emoji or Arabic marks in their names are organized and survive a restart", () => {
  const paths = names.map((name) => `Notes ${name}/${name}.md`);
  const { store, facts } = setup(paths);
  const plan = createNoteOrganizerPlan(store, facts, paths.map((path) => ({
    baseId: store.bases[0].id, path, collections: { mode: "add" as const, targets: [{ headingId: "reading" }] },
  })), { now: 10 });
  const applied = applyNoteOrganizerPlan(store, plan, facts, 0);
  const loaded = migrateStore(JSON.parse(JSON.stringify(applied)));
  assert.deepEqual([...loaded.bases[0].data.collections[0].subjects].sort(), paths.map((path) => path.normalize("NFC")).sort());
});

test("T63: a refused file is named in the message", () => {
  const { store, facts } = setup(["Notes/Fine.md", "Notes/Bad\u0007name.md"]);
  assert.throws(
    () => createNoteOrganizerPlan(store, facts, [{ baseId: store.bases[0].id, path: "Notes/Fine.md", collections: { mode: "add", targets: [{ headingId: "reading" }] } }], { now: 10 }),
    /Notes\/Bad\uFFFDname\.md.*leave it out/u,
  );
});

test("T63: hidden marks that reorder a name are still refused, by name, because export refuses them", () => {
  const { store, facts } = setup(["Notes/Call \u2068Ali\u2069.md"]);
  assert.throws(() => createNoteOrganizerPlan(store, facts, [], { now: 10 }), /Notes\/Call \uFFFDAli\uFFFD\.md/u);
});

test("T63: a default folder with a Persian or Arabic mark is kept", () => {
  const folder = "\u0645\u06CC\u200C\u062E";
  assert.equal(cleanLibraryNoteProfiles({ reading: { folder } }).reading?.folder, folder);
  assert.equal(cleanLibraryNoteProfiles({ reading: { folder: "Bad\u0007name" } }).reading, undefined);
});
