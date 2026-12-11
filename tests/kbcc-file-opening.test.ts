import assert from "node:assert/strict";
import test from "node:test";
import EntVaultCommandCenterPlugin, { KBCC_RETURN_NAVIGATION_STATE_KEY } from "../src/main.ts";
import { createDefaultStore, migrateData } from "../src/model.ts";
import { TFile } from "./support/obsidian-stub.ts";

type LeafArgs = unknown[];

interface OpenLeafSpec { path: string; activeTime?: number; type?: string }

async function fixture(behavior: "same-tab" | "split" | "new-tab", openFailure?: Error, openLeafSpecs: OpenLeafSpec[] = []) {
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.settings.openNoteBehavior = behavior;
  const localValues = new Map<string, unknown>();
  const leafRequests: LeafArgs[] = [];
  const opened: string[] = [];
  let foregroundPath: string | null = null;
  const revealed: unknown[] = [];
  const activated: Array<{ leaf: unknown; focus: boolean | undefined }> = [];
  // Tabs that already exist. Like a tab the host has not loaded yet, they
  // expose their note only through getViewState, never through leaf.view.
  const openLeaves = openLeafSpecs.map((spec) => ({
    spec,
    activeTime: spec.activeTime,
    getViewState: () => ({ type: spec.type ?? "markdown", state: { file: spec.path } }),
    openFile: async (file: TFile) => { opened.push(file.path); },
  }));
  const app = {
    vault: { configDir: ".obsidian", getMarkdownFiles: () => [], getAbstractFileByPath: () => null },
    workspace: {
      getLeavesOfType: (type: string) => type === "markdown" ? openLeaves.filter((leaf) => (leaf.spec.type ?? "markdown") === "markdown") : [],
      revealLeaf: async (leaf: unknown) => { revealed.push(leaf); },
      setActiveLeaf: (leaf: unknown, options?: { focus?: boolean }) => { activated.push({ leaf, focus: options?.focus }); },
      getLeaf: (...args: unknown[]) => {
        leafRequests.push(args);
        return {
          openFile: async (file: TFile, state?: { active?: boolean }) => {
            if (openFailure) throw openFailure;
            opened.push(file.path);
            // Obsidian can create tabs in the background. When active is
            // omitted, openFile preserves whether this leaf was active.
            if (state?.active ?? args[0] !== "tab") foregroundPath = file.path;
          },
        };
      },
    },
    metadataCache: { getFileCache: () => ({ frontmatter: {} }), resolvedLinks: {} },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(localValues.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { localValues.set(key, structuredClone(value)); },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, {} as never) as EntVaultCommandCenterPlugin & { loadedData: unknown };
  plugin.loadedData = createDefaultStore(data, 1, "vault-file-opening-test");
  await plugin.loadPluginData();
  let captures = 0;
  const sourceView = {
    captureReturnViewState: () => {
      captures += 1;
      return { activeTab: "collections", selectedPath: "Notes/a.md", query: "q", detailVisible: true, browseRowLimit: 900, browseStructureLimit: 600, listScrollTop: 5, detailScrollTop: 6 };
    },
  };
  return { plugin, leafRequests, opened, localValues, sourceView: sourceView as never, captures: () => captures, foregroundPath: () => foregroundPath, openLeaves, revealed, activated };
}

test("O1 non-Markdown files opened from KBCC request a new tab for every open preference", async () => {
  for (const behavior of ["same-tab", "split", "new-tab"] as const) {
    for (const path of ["Files/Paper.pdf", "Files/Scan.PNG", "Files/data.custom", "Files/NoExtension"]) {
      const f = await fixture(behavior);
      await f.plugin.openFile(new TFile(path), f.sourceView);
      assert.deepEqual(f.leafRequests, [["tab"]], `${behavior} ${path}`);
      assert.deepEqual(f.opened, [path], "the host still performs the open");
      assert.equal(f.captures(), 0, "the origin view is not asked for a note return route");
      assert.equal(f.localValues.has(KBCC_RETURN_NAVIGATION_STATE_KEY), false);
    }
  }
});

test("O2 Markdown keeps all three open preferences and its durable return route", async () => {
  const expected: Record<string, unknown[]> = { "same-tab": [false], split: ["split", "vertical"], "new-tab": ["tab"] };
  for (const behavior of ["same-tab", "split", "new-tab"] as const) {
    const f = await fixture(behavior);
    await f.plugin.openFile(new TFile("Notes/Topic.md"), f.sourceView);
    assert.deepEqual(f.leafRequests, [expected[behavior]], behavior);
    assert.equal(f.captures(), 1);
    const durable = f.localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY) as { routes?: Array<{ notePath?: string }> } | undefined;
    assert.equal(durable?.routes?.[0]?.notePath, "Notes/Topic.md");
  }
});

test("O3 without a KBCC origin non-Markdown files keep the preference-based leaf", async () => {
  const expected: Record<string, unknown[]> = { "same-tab": [false], split: ["split", "vertical"], "new-tab": ["tab"] };
  for (const behavior of ["same-tab", "split", "new-tab"] as const) {
    const f = await fixture(behavior);
    await f.plugin.openFile(new TFile("Files/Paper.pdf"));
    assert.deepEqual(f.leafRequests, [expected[behavior]], behavior);
    assert.deepEqual(f.opened, ["Files/Paper.pdf"]);
  }
});

test("O4 an open failure rejects to the caller after requesting the new tab, with the exact path available", async () => {
  const f = await fixture("same-tab", new Error("simulated host open failure"));
  await assert.rejects(f.plugin.openFile(new TFile("Files/Paper.pdf"), f.sourceView), /simulated host open failure/u);
  assert.deepEqual(f.leafRequests, [["tab"]]);
  assert.deepEqual(f.opened, []);
  assert.equal(f.foregroundPath(), null);
});

test("O5 deliberate note opens show the note even when new tabs open in the background", async () => {
  for (const behavior of ["same-tab", "split", "new-tab"] as const) {
    const f = await fixture(behavior);
    await f.plugin.openFile(new TFile("Notes/Topic.md"), f.sourceView);
    assert.equal(f.foregroundPath(), "Notes/Topic.md", behavior);
    assert.deepEqual(f.opened, ["Notes/Topic.md"]);
    const durable = f.localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY) as { routes?: Array<{ notePath?: string }> };
    assert.equal(durable.routes?.[0]?.notePath, "Notes/Topic.md");
  }
});

test("O6 supported attachment opens show their new tab while retaining the command center", async () => {
  for (const path of ["Files/Review.pdf", "Files/Diagram.png", "Files/Audio.mp3"]) {
    const f = await fixture("same-tab");
    await f.plugin.openFile(new TFile(path), f.sourceView);
    assert.deepEqual(f.leafRequests, [["tab"]]);
    assert.equal(f.foregroundPath(), path);
    assert.equal(f.captures(), 0);
  }
});

test("O7 a note that is already open is shown in its own tab instead of a second copy, for every open preference", async () => {
  for (const behavior of ["same-tab", "split", "new-tab"] as const) {
    const f = await fixture(behavior, undefined, [{ path: "Notes/Other.md" }, { path: "Notes/Topic.md" }]);
    await f.plugin.openFile(new TFile("Notes/Topic.md"), f.sourceView);
    assert.deepEqual(f.leafRequests, [], `${behavior}: no new tab, split or current-tab leaf is requested`);
    assert.deepEqual(f.opened, [], `${behavior}: the open tab is not reloaded`);
    assert.deepEqual(f.revealed, [f.openLeaves[1]], `${behavior}: the existing tab is brought to the front`);
    assert.deepEqual(f.activated, [{ leaf: f.openLeaves[1], focus: true }], behavior);
    assert.equal(f.captures(), 1, "the return route to KBCC is still captured");
    const durable = f.localValues.get(KBCC_RETURN_NAVIGATION_STATE_KEY) as { routes?: Array<{ notePath?: string }> } | undefined;
    assert.equal(durable?.routes?.[0]?.notePath, "Notes/Topic.md");
  }
});

test("O8 when two tabs already show the note, the most recently used one is shown", async () => {
  for (const [times, expectedIndex] of [[[10, 30, 20], 1], [[30, 10, 20], 0], [[10, 20, 30], 2]] as const) {
    const f = await fixture("new-tab", undefined, times.map((activeTime) => ({ path: "Notes/Topic.md", activeTime })));
    await f.plugin.openFile(new TFile("Notes/Topic.md"), f.sourceView);
    assert.deepEqual(f.leafRequests, []);
    assert.deepEqual(f.revealed, [f.openLeaves[expectedIndex]], times.join(","));
  }
  const unknownTimes = await fixture("new-tab", undefined, [{ path: "Notes/Topic.md" }, { path: "Notes/Topic.md" }]);
  await unknownTimes.plugin.openFile(new TFile("Notes/Topic.md"), unknownTimes.sourceView);
  assert.deepEqual(unknownTimes.revealed, [unknownTimes.openLeaves[0]], "without usage times the first matching tab is shown");
});

test("O9 other open tabs do not change how a note that is not open yet is opened", async () => {
  const expected: Record<string, unknown[]> = { "same-tab": [false], split: ["split", "vertical"], "new-tab": ["tab"] };
  for (const behavior of ["same-tab", "split", "new-tab"] as const) {
    const f = await fixture(behavior, undefined, [{ path: "Notes/Other.md" }, { path: "Notes/topic.md" }, { path: "Notes/Topic.md", type: "pdf" }]);
    await f.plugin.openFile(new TFile("Notes/Topic.md"), f.sourceView);
    assert.deepEqual(f.leafRequests, [expected[behavior]], behavior);
    assert.deepEqual(f.opened, ["Notes/Topic.md"]);
    assert.equal(f.foregroundPath(), "Notes/Topic.md");
    assert.deepEqual(f.activated, []);
  }
});

test("O10 a non-Markdown file opened from KBCC still gets a new tab even when a tab reports its path", async () => {
  const f = await fixture("new-tab", undefined, [{ path: "Files/Paper.pdf" }]);
  await f.plugin.openFile(new TFile("Files/Paper.pdf"), f.sourceView);
  assert.deepEqual(f.leafRequests, [["tab"]]);
  assert.deepEqual(f.opened, ["Files/Paper.pdf"]);
});
