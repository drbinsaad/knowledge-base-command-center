import assert from "node:assert/strict";
import test from "node:test";
import EntVaultCommandCenterPlugin from "../src/main.ts";
import { createDefaultStore, migrateData, type PluginStore } from "../src/model.ts";
import { TFile } from "./support/obsidian-stub.ts";

// T27 A3: a typed Settings draft must reach disk when the app goes to the
// background or quits. The stand-in behaves like Obsidian 1.15.1 here: the
// plugin registers DOM listeners, the workspace keeps the `quit` callback, and
// quitting hands the plugin a Tasks object but never calls onunload.

type Listener = () => void;
interface DraftTab {
  scheduleTextSave(refresh?: boolean): void;
  containerEl: unknown;
}
interface Tasks { addPromise(promise: Promise<unknown>): void }

async function turns(count = 30): Promise<void> {
  for (let turn = 0; turn < count; turn += 1) await Promise.resolve();
}

async function quitHarness(vaultId: string) {
  const fakeDocument = { hidden: false };
  const timers = new Map<number, Listener>();
  const delays = new Map<number, number>();
  let nextTimer = 1;
  const fakeWindow = {
    setTimeout: (callback: Listener, delay: number) => {
      const id = nextTimer++;
      timers.set(id, callback);
      delays.set(id, delay);
      return id;
    },
    clearTimeout: (id: number) => { timers.delete(id); },
  };
  const globals = globalThis as Record<string, unknown>;
  const priorDocument = globals.document;
  const priorWindow = globals.window;
  globals.document = fakeDocument;
  globals.window = fakeWindow;
  const restore = () => {
    globals.document = priorDocument;
    globals.window = priorWindow;
  };

  const slots: { layoutReady?: Listener; quit?: (tasks: Tasks) => unknown } = {};
  const domListeners: Array<{ target: unknown; type: string; listener: Listener }> = [];
  const localStorage = new Map<string, unknown>();
  const app = {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [],
      getAbstractFileByPath: () => null,
      createFolder: async () => {},
      create: async (path: string) => new TFile(path),
      on: () => ({ unsubscribe: () => {} }),
    },
    workspace: {
      getActiveFile: () => null,
      getLeavesOfType: () => [],
      onLayoutReady: (callback: Listener) => { slots.layoutReady = callback; },
      on: (name: string, callback: (tasks: Tasks) => unknown) => {
        if (name === "quit") slots.quit = callback;
        return { unsubscribe: () => {} };
      },
    },
    metadataCache: { getFileCache: () => null, on: () => ({ unsubscribe: () => {} }) },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(localStorage.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { localStorage.set(key, structuredClone(value)); },
  };
  let disk: PluginStore = createDefaultStore(migrateData(null), 100, vaultId);
  const saved: PluginStore[] = [];
  let holdSave: Promise<void> | null = null;
  const plugin = new EntVaultCommandCenterPlugin(app as never, {
    id: "ent-vault-command-center",
    name: "Knowledge Base Command Center",
    version: "0.27.3",
  } as never);
  const seam = plugin as unknown as Record<string, unknown>;
  seam.registerObsidianProtocolHandler = () => {};
  seam.registerDomEvent = (target: unknown, type: string, listener: Listener) => {
    domListeners.push({ target, type, listener });
  };
  let unloadCalls = 0;
  const realUnload = plugin.onunload.bind(plugin);
  plugin.onunload = () => { unloadCalls += 1; realUnload(); };
  plugin.loadData = async () => structuredClone(disk);
  await plugin.onload();
  assert.ok(slots.layoutReady, "onload defers listeners to layout readiness");
  slots.layoutReady();
  plugin.saveData = async (value: unknown) => {
    if (holdSave) await holdSave;
    disk = structuredClone(value) as PluginStore;
    saved.push(disk);
  };

  const tab = seam.settingsTab as DraftTab;
  Object.assign(tab, { containerEl: { ownerDocument: { defaultView: fakeWindow } }, update: () => {} });

  return {
    plugin,
    tab,
    saved,
    timers,
    delays,
    disk: () => disk,
    unloadCalls: () => unloadCalls,
    holdSaves(gate: Promise<void> | null) { holdSave = gate; },
    typeDraft(text: string) {
      plugin.data.settings.workspaceSubtitle = text;
      tab.scheduleTextSave();
    },
    hide() {
      fakeDocument.hidden = true;
      for (const entry of domListeners) {
        if (entry.target === fakeDocument && entry.type === "visibilitychange") entry.listener();
      }
    },
    quit(): Promise<unknown>[] {
      const handed: Promise<unknown>[] = [];
      assert.ok(slots.quit, "the plugin listens for the workspace quit event");
      slots.quit({ addPromise: (promise) => { handed.push(promise); } });
      return handed;
    },
    restore,
  };
}

function activeSubtitle(store: PluginStore): string | undefined {
  return store.bases.find((entry: PluginStore["bases"][number]) => entry?.id === store.activeBaseId)?.data.settings.workspaceSubtitle;
}

test("T27: a draft typed just before the page is hidden is saved once, and a second hidden event saves nothing", async () => {
  const h = await quitHarness("vault-t27-hidden-draft");
  try {
    h.typeDraft("Typed just before swiping home");
    h.hide();
    await turns();
    assert.equal(h.saved.length, 1, "the hidden page saved the draft before the 0.6 s wait");
    assert.equal(activeSubtitle(h.disk()), "Typed just before swiping home");
    h.hide();
    await turns();
    assert.equal(h.saved.length, 1, "a second hidden event finds no draft");
  } finally {
    h.restore();
  }
});

test("T27: quit saves the draft and hands Obsidian a promise that settles only after the save", async () => {
  const h = await quitHarness("vault-t27-quit-waits");
  try {
    let release: Listener = () => {};
    h.holdSaves(new Promise<void>((resolve) => { release = resolve; }));
    h.typeDraft("Typed just before Cmd+Q");
    const handed = h.quit();
    assert.equal(handed.length, 1, "one promise handed to Obsidian's quit tasks");
    let settled = false;
    void handed[0].then(() => { settled = true; });
    await turns();
    assert.equal(settled, false, "quit waits while the save is still running");
    assert.equal(h.unloadCalls(), 0, "quitting never calls onunload");
    release();
    await turns(200);
    assert.equal(settled, true);
    assert.equal(h.saved.length, 1);
    assert.equal(activeSubtitle(h.disk()), "Typed just before Cmd+Q");
  } finally {
    h.restore();
  }
});

test("T27: quit never waits longer than about 3 seconds for a save that never ends", async () => {
  const h = await quitHarness("vault-t27-quit-cap");
  try {
    h.holdSaves(new Promise<void>(() => {}));
    h.typeDraft("Typed before a stuck save");
    const pendingBefore = new Set(h.timers.keys());
    const handed = h.quit();
    let settled = false;
    void handed[0].then(() => { settled = true; });
    await turns();
    assert.equal(settled, false);
    const capTimers = [...h.timers.keys()].filter((id) => !pendingBefore.has(id));
    assert.equal(capTimers.length, 1, "one cap timer, no polling");
    assert.equal(h.delays.get(capTimers[0]), 3000, "the cap is the owner's 3 seconds");
    h.timers.get(capTimers[0])!();
    await turns();
    assert.equal(settled, true, "the cap lets Obsidian quit");
  } finally {
    h.restore();
  }
});

test("T27: in read-only state the hidden page and quit save nothing", async () => {
  const h = await quitHarness("vault-t27-read-only");
  try {
    const readOnly = h.plugin as unknown as { dataCompatibilityWarning: string };
    readOnly.dataCompatibilityWarning = "Simulated read-only state.";
    h.typeDraft("Typed while data is read-only");
    assert.equal(h.timers.size, 1, "the draft waits in the 0.6 s buffer");
    h.hide();
    assert.equal(h.timers.size, 0, "the hidden page did take the draft out of the buffer");
    await turns();
    h.typeDraft("Typed while data is read-only, then quit");
    const handed = h.quit();
    assert.equal([...h.timers.values()].length, 1, "quit took the draft out of the buffer; only its cap timer is left");
    await Promise.all(handed);
    await turns();
    assert.equal(h.saved.length, 0, "read-only state writes nothing");
  } finally {
    h.restore();
  }
});

test("T27: a hidden page followed by quit saves the draft once", async () => {
  const h = await quitHarness("vault-t27-hidden-then-quit");
  try {
    h.typeDraft("Typed, then hidden, then quit");
    h.hide();
    await Promise.all(h.quit());
    await turns();
    assert.equal(h.saved.length, 1);
    assert.equal(activeSubtitle(h.disk()), "Typed, then hidden, then quit");
  } finally {
    h.restore();
  }
});

test("T27: after a Sync reload or base switch, the hidden page and quit drop the old draft instead of saving it", async () => {
  const h = await quitHarness("vault-t27-stale-draft");
  try {
    const seam = h.plugin as unknown as { dataEpoch: number; externalChangeGeneration: number };
    h.typeDraft("Typed before synced data replaced this base");
    seam.externalChangeGeneration += 1;
    h.hide();
    await turns();
    h.typeDraft("Typed before the active base changed");
    seam.dataEpoch += 1;
    await Promise.all(h.quit());
    await turns();
    assert.equal(h.saved.length, 0, "stale text is never written over newer data");
    assert.equal(h.timers.size, 1, "both drafts left the buffer; only the quit cap timer is left");
  } finally {
    h.restore();
  }
});
