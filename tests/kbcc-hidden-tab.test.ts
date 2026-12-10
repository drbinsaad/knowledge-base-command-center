import assert from "node:assert/strict";
import test from "node:test";
import EntVaultCommandCenterPlugin from "../src/main.ts";
import { createDefaultStore, migrateData } from "../src/model.ts";
import { EntVaultCommandCenterView, VIEW_TYPE } from "../src/view.ts";
import { TFile } from "./support/obsidian-stub.ts";
import { FakeWorkspace, emptyView, markdownView, type FakeLeaf } from "./support/workspace-tabs.ts";

const ALPHA = "Notes/Alpha.md";
const BETA = "Notes/Beta.md";

async function fixture(behavior: "same-tab" | "new-tab", otherTab: "empty" | "beta") {
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.settings.openNoteBehavior = behavior;
  const workspace = new FakeWorkspace();
  const kbccView = Object.assign(Object.create(EntVaultCommandCenterView.prototype), {
    getViewType: () => VIEW_TYPE,
    navigation: false,
    captureReturnViewState: () => ({ activeTab: "collections", selectedPath: null, query: "", detailVisible: false, browseRowLimit: 900, browseStructureLimit: 600, listScrollTop: 0, detailScrollTop: 0 }),
  });
  const kbccLeaf = workspace.addLeaf(kbccView as never, true);
  const other = workspace.addLeaf(otherTab === "empty" ? emptyView() : markdownView(new TFile(BETA)), true);
  const localValues = new Map<string, unknown>();
  const app = {
    vault: { configDir: ".obsidian", getMarkdownFiles: () => [], getAbstractFileByPath: () => null },
    workspace,
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(localValues.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { localValues.set(key, structuredClone(value)); },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as EntVaultCommandCenterPlugin & { loadedData: unknown };
  plugin.loadedData = createDefaultStore(data, 1, "vault-hidden-tab-test");
  await plugin.loadPluginData();
  // Start state: KBCC exists but the other tab is in front and current.
  assert.equal(workspace.activeLeaf, other);
  assert.equal(workspace.frontLeaf, other);
  return { plugin, workspace, kbccLeaf, other };
}

const cases = [
  ["new-tab", "empty"],
  ["new-tab", "beta"],
  ["same-tab", "beta"],
  ["same-tab", "empty"],
] as const;

for (const [behavior, otherTab] of cases) {
  test(`T24 ${behavior} with a ${otherTab} tab: the opened note ends up in the front tab`, async () => {
    const f = await fixture(behavior, otherTab);
    await f.plugin.activateView();
    assert.equal(f.workspace.activeLeaf, f.kbccLeaf, "KBCC is the active leaf");
    assert.equal(f.workspace.frontLeaf, f.kbccLeaf, "KBCC is the front tab");

    await f.plugin.openFile(new TFile(ALPHA));
    const alphaLeaf: FakeLeaf | undefined = f.workspace.leaves.find((leaf) => leaf.view.file?.path === ALPHA);
    assert.ok(alphaLeaf, "Alpha is open in some leaf");
    assert.equal(f.workspace.frontLeaf, alphaLeaf, "the leaf showing Alpha is the front tab");
  });
}

test("T24 stand-in rules: reveal does not make a leaf current; re-activating the current leaf does not select its tab", async () => {
  const ws = new FakeWorkspace();
  const a = ws.addLeaf(emptyView(), true);
  const b = ws.addLeaf(emptyView());
  await ws.revealLeaf(b);
  assert.equal(ws.frontLeaf, b);
  assert.equal(ws.activeLeaf, a, "reveal leaves the active leaf alone");
  ws.setActiveLeaf(a, { focus: true });
  assert.equal(ws.frontLeaf, b, "setActiveLeaf on the current leaf returns early without selecting its tab");
  ws.setActiveLeaf(b, { focus: true });
  ws.setActiveLeaf(a, { focus: true });
  assert.equal(ws.frontLeaf, a, "a changed active leaf selects its tab");
});

test("T24 openFile alone: a note loaded into the current but hidden tab is brought to the front", async () => {
  const f = await fixture("same-tab", "beta");
  // Another caller showed KBCC without making it current (reveal only).
  await f.workspace.revealLeaf(f.kbccLeaf);
  assert.equal(f.workspace.activeLeaf, f.other);
  await f.plugin.openFile(new TFile(ALPHA));
  assert.equal(f.other.view.file?.path, ALPHA, "Alpha loaded into the current tab");
  assert.equal(f.workspace.frontLeaf, f.other, "the leaf showing Alpha is the front tab");
});
