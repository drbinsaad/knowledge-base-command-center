import assert from "node:assert/strict";
import test from "node:test";
import type { SettingDefinitionItem } from "obsidian";
import { LegacyIndexReviewModal } from "../src/legacy-index-review-modal.ts";
import { AddActionModal } from "../src/modals.ts";
import { migrateData, type VaultRecord } from "../src/model.ts";
import { NoteOrganizerModal } from "../src/note-organizer-modal.ts";
import { summarizeNoteOrganizerMembership } from "../src/note-organizer-surfaces.ts";
import { createPortableExport } from "../src/portability.ts";
import { ExportImportCenterModal } from "../src/portability-modal.ts";
import { buildTaxonomyHealthFindings, type TaxonomyHealthFinding } from "../src/taxonomy-health.ts";
import { TaxonomyHealthModal } from "../src/taxonomy-health-modal.ts";
import { EntVaultCommandCenterView } from "../src/view.ts";
import { asHtmlElement, createFakeDom } from "./support/fake-dom.ts";
import { harness } from "./support/settings-text-harness.ts";

function collections(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `collection-${i}`, title: `Collection ${i}`, subjects: [] as string[], subheadings: [], collapsed: false,
  }));
}

function settingsText(count = 0) {
  const { tab, data } = harness();
  data.collections = collections(count);
  const text = new Map<string, string>();
  function visit(items: SettingDefinitionItem[]) {
    for (const item of items) {
      if ("type" in item && item.type === "group") {
        if (item.heading) text.set(item.heading, "");
        visit(item.items ?? []);
      } else if ("name" in item) text.set(item.name, typeof item.desc === "string" ? item.desc : "");
    }
  }
  visit(tab.getSettingDefinitions());
  return text;
}

function taxonomySummary(count: number) {
  const findings: TaxonomyHealthFinding[] = Array.from({ length: count }, (_, i) => ({
    id: `sample-${i}`, kind: "orphan-parent", severity: "warning", title: "Sample warning", detail: "Sample", scope: "Index hierarchy",
    repair: { kind: "clear-visual-parent", path: `Sample ${i}.md`, expectedParentPath: "Missing.md", label: "Clear parent", preview: "Sample repair" },
  }));
  const modal = new TaxonomyHealthModal({
    app: {}, getActiveKnowledgeBaseId: () => "base", getDataEpoch: () => 1,
    isDataReadOnly: () => false, getTaxonomyHealthFindings: () => findings,
  } as never);
  const root = createFakeDom().document.body;
  Object.assign(modal, { modalEl: root, titleEl: root.createEl("h2"), contentEl: root.createDiv() });
  modal.onOpen();
  return root.querySelectorAll(".ent-cc-taxonomy-summary span").map((item) => item.textContent);
}

async function organizer(preselected: number) {
  const nodes = [0, 1, 2].map((i) => ({ kind: "note" as const, name: `Sample ${i}`, path: `Sample ${i}.md` }));
  const modal = new NoteOrganizerModal({
    app: {} as never, getVaultSnapshot: () => nodes, getBases: () => [],
    prepare: async () => assert.fail("Unexpected preview"), applyPrepared: async () => assert.fail("Unexpected apply"),
  }, { preselectedPaths: nodes.slice(0, preselected).map((item) => item.path) });
  const root = createFakeDom().document.body;
  Object.assign(modal, { modalEl: root, titleEl: root.createEl("h2"), contentEl: root.createDiv() });
  modal.onOpen();
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(root.querySelectorAll(".ent-cc-note-organizer-tree-checkbox").length, nodes.length);
  return root;
}

for (const count of [0, 1, 2]) {
  const suffix = count === 1 ? "" : "s";

  test(`T46 Export preview · ${count} groups and collections`, () => {
    const data = migrateData(null);
    data.collections = collections(count);
    data.portableIndex.groups = Array.from({ length: count }, (_, order) => ({ id: `g${order}`, title: `Group ${order}`, order }));
    data.indexGroupOrder = data.portableIndex.groups.map((group) => group.title);
    const selection = { workspace: false, index: true, libraryIds: [], collections: true, study: false, savedViews: false, recovery: false };
    const value = createPortableExport(data, [], selection, "2026-01-01T00:00:00.000Z");
    const root = createFakeDom().document.body;
    ExportImportCenterModal.prototype["renderSummary"].call({ renderParent: () => root }, value, selection, "Export preview");
    const parts = root.querySelector(".ent-cc-portability-summary p")?.textContent.split(" · ");
    assert.deepEqual(parts?.filter((part) => / (group|collection)s?$/u.test(part)), [`${count} group${suffix}`, `${count} collection${suffix}`]);
  });

  test(`T46 Settings · ${count} collections`, () => {
    const parts = settingsText(count).get("Active knowledge base")?.split(" · ");
    assert.equal(parts?.[1], `${count} collection${suffix}`);
  });

  test(`T46 Index · showing 300 records across ${count} sections`, () => {
    const root = createFakeDom().document.body;
    EntVaultCommandCenterView.prototype["renderBrowseLimit"].call({
      browseRowsRendered: 300, browseStructuresRendered: count, browseRowsOmitted: 2, browseStructuresOmitted: 0,
    }, asHtmlElement(root));
    assert.equal(root.querySelector(".ent-cc-browse-limit span")?.textContent.split(". ")[0],
      `Showing 300 records across ${count} section${suffix}`);
  });

  test(`T46 Taxonomy health · ${count} findings, warnings and repairs`, () => {
    assert.deepEqual(taxonomySummary(count), [
      `${count} finding${suffix}`, `${count} warning${suffix}`, `${count} previewable repair${suffix}`,
    ]);
  });

  for (const collectionOnly of [false, true]) {
    test(`T46 membership · ${count} bases with ${collectionOnly ? "collections only" : "direct membership"}`, () => {
      const path = "Sample.md";
      const bases = Array.from({ length: Math.max(1, count) }, (_, index) => {
        const data = migrateData(null);
        if (count && collectionOnly) data.collections = [{ ...collections(1)[0], subjects: [path] }];
        else if (count) data.directIndexPaths = [path];
        return { baseId: `base-${index}`, name: `Sample ${index}`, data };
      });
      const summary = summarizeNoteOrganizerMembership(path, bases, "base-0");
      assert.equal(summary.totalBaseCount, count);
      assert.equal(summary.currentBaseCollectionOnly, count > 0 && collectionOnly);
      const tooltip = summary.indicator.tooltip;
      if (!count) assert.match(tooltip, /^This note is not organized in any knowledge base\./u);
      else if (count === 1) assert.ok(tooltip.endsWith("Organized in 1 knowledge base."), tooltip);
      else assert.match(tooltip, /(?:Organized in 2 knowledge bases|2 knowledge bases organize this note in total)\.$/u);
    });
  }

  const expected = `${count} Markdown note${suffix} selected.`;
  test(`T46 organizer · ${count} preselected`, async () => {
    const root = await organizer(count);
    assert.equal(root.querySelector(".ent-cc-note-organizer-live")?.textContent, expected);
  });

  test(`T46 organizer · ${count} after a tree change`, async () => {
    const root = await organizer(count ? count - 1 : 1);
    const checkbox = root.querySelectorAll(".ent-cc-note-organizer-tree-checkbox")[count ? count - 1 : 0];
    Object.assign(checkbox, { checked: count > 0 });
    checkbox.dispatch("change");
    assert.equal(root.querySelector(".ent-cc-note-organizer-live")?.textContent, expected);
  });

  test(`T46 organizer · ${count} after removal from the tray`, async () => {
    const root = await organizer(count + 1);
    const remove = root.querySelector(".ent-cc-note-organizer-remove");
    assert.ok(remove);
    remove.click();
    assert.equal(root.querySelector(".ent-cc-note-organizer-live")?.textContent, expected);
  });

  test(`T46 unlinking a Legacy folder · ${count} stay and ${2 - count} leave`, () => {
    const summaryEl = createFakeDom().document.body;
    const candidates = ["Sample.md", "Another.md"];
    LegacyIndexReviewModal.prototype["updateSummary"].call({
      plan: { candidates, preserveCapacity: 2 }, selectedPaths: new Set(candidates.slice(0, count)),
      summaryEl, updateDisabledState: () => undefined,
    });
    const leaving = 2 - count;
    assert.equal(summaryEl.textContent, `${count} note${suffix} will stay in the Index after you unlink this folder. `
      + `${leaving} ${leaving === 1 ? "note leaves" : "notes leave"} the Index. Markdown files remain untouched.`);
  });
}

test("T46 taxonomy keeps normalized keys on the findings", () => {
  const data = migrateData(null);
  data.portableIndex.libraries = [{ id: "reading", name: "Reading", singularName: "Note", icon: "book-open", order: 0, sourceKind: null, archivedAt: null }];
  const records: VaultRecord[] = [0, 1, 2, 3].map((i) => ({
    path: `Note ${i}.md`, title: "Duplicate", kind: "topic", role: i < 2 ? "supporting" : "library",
    libraryId: i < 2 ? undefined : "reading", domain: "Sample heading", curriculumId: "", topicKind: "Note",
    priority: "", reviewStatus: "", synthesisStatus: "", autoresearchStatus: "", safetyCritical: false,
    sourceCount: 0, aliases: [], relatedTopics: [], parentTopic: "", imageStatus: "", doseStatus: "",
    sourceCoverage: "", folderOrder: "", mtime: 1, aiLock: false,
  }));
  const findings = buildTaxonomyHealthFindings({
    data, records, existingMarkdownPaths: new Set(records.map((item) => item.path)), existingFolderPaths: new Set(), configDir: ".obsidian",
  });
  assert.deepEqual(findings.filter((item) => item.kind === "duplicate-name").map((item) => item.scope).sort(),
    ["index-records:sample heading", "library-records:reading"]);
});

test("T46 Settings uses Linked index folders and Quick append consistently", () => {
  const labels = settingsText();
  const names = [...labels.keys()].filter((name) => /^(?:linked index folders|quick append(?: behavior)?)$/iu.test(name));
  assert.deepEqual(names.sort(), ["Linked index folders", "Quick append", "Quick append behavior"]);
  assert.match(labels.get("Attachments in appended items") ?? "", /^Quick append writes /u);
});

test("T46 both Quick Entry actions use Quick append", (t) => {
  const { host } = harness();
  const view = Object.assign(Object.create(EntVaultCommandCenterView.prototype), {
    app: host.app, plugin: { ...host, isClinicalMode: () => false },
    loadedBaseId: host.getActiveKnowledgeBaseId(), loadedDataEpoch: host.getDataEpoch(),
  }) as EntVaultCommandCenterView;
  const titles: string[] = [];
  t.mock.method(AddActionModal.prototype, "open", function (this: AddActionModal) {
    titles.push(...this.getItems().filter((item) => item.id.startsWith("append-")).map((item) => item.title));
  });
  view.openQuickEntry();
  assert.deepEqual(titles, ["Quick append to current note", "Quick append to another note"]);
});
