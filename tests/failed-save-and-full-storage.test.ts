import assert from "node:assert/strict";
import test from "node:test";
import EntVaultCommandCenterPlugin, { VAULT_RENAME_JOURNAL_KEY } from "../src/main.ts";
import { createDefaultStore, migrateData, type PluginStore } from "../src/model.ts";
import { Notice, TFile } from "./support/obsidian-stub.ts";

// T37 (A2, A4). Obsidian 1.15.1 swallows write errors for plugin data
// (saveData always resolves) and for local storage (saveLocalStorage never
// throws, loadLocalStorage gives null for a value it cannot read). These
// stand-ins behave that way. Synthetic data only.

const DIR = ".obsidian/plugins/knowledge-base-command-center";
const PRIMARY = `${DIR}/data.json`;
const BACKUP = `${DIR}/data.json.bak`;

interface Options {
  /** data.json writes fail silently (the host swallows the error). */
  dropPrimaryWrites?: boolean;
  /** After the first primary write, another device's file replaces it. */
  syncReplacesAfterWrite?: string;
  /** After the first primary write, the file is left cut short. */
  tearAfterWrite?: string;
  /** localStorage values longer than this are silently not stored. */
  quota?: number;
}

function storeText(name: string, vaultId = "vault-t37"): string {
  const data = migrateData(null);
  data.settings.setupComplete = true;
  data.settings.workspaceName = name;
  return JSON.stringify(createDefaultStore(data, 100, vaultId));
}

function harness(files: Record<string, string>, options: Options = {}) {
  const map = new Map<string, string>(Object.entries(files));
  const local = new Map<string, string>();
  const primaryWrites: string[] = [];
  let primaryCount = 0;
  const adapter = {
    exists: async (path: string) => map.has(path),
    read: async (path: string) => {
      const text = map.get(path);
      if (text === undefined) throw new Error("ENOENT");
      return text;
    },
    write: async (path: string, content: string) => {
      if (path === PRIMARY) {
        primaryCount += 1;
        if (options.dropPrimaryWrites) throw new Error("disk full");
        primaryWrites.push(content);
        map.set(path, content);
        if (primaryCount === 1 && options.syncReplacesAfterWrite) map.set(path, options.syncReplacesAfterWrite);
        if (primaryCount === 1 && options.tearAfterWrite) map.set(path, options.tearAfterWrite);
        return;
      }
      map.set(path, content);
    },
    list: async () => ({ files: [...map.keys()], folders: [] as string[] }),
    stat: async (path: string) => {
      const text = map.get(path);
      return text === undefined ? null : { size: new TextEncoder().encode(text).length, mtime: 0, ctime: 0, type: "file" };
    },
  };
  const app = {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [],
      getAbstractFileByPath: () => null,
      createFolder: async () => {},
      create: async () => ({}),
      adapter,
    },
    workspace: { getLeavesOfType: () => [] },
    metadataCache: { getFileCache: () => null },
    fileManager: {},
    // The host: set, swallowing quota errors; get gives null for a missing key.
    saveLocalStorage: (key: string, value: unknown) => {
      if (value === null || value === undefined) { local.delete(key); return; }
      const text = JSON.stringify(value);
      if (options.quota !== undefined && text.length > options.quota) return;
      local.set(key, text);
    },
    loadLocalStorage: (key: string) => {
      const text = local.get(key);
      return text === undefined ? null : JSON.parse(text) as unknown;
    },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, { dir: DIR } as never);
  (plugin as unknown as { loadData: () => Promise<unknown> }).loadData = async () => {
    const text = map.get(PRIMARY);
    if (text === undefined) return null;
    try { return JSON.parse(text) as unknown; } catch { return undefined; }
  };
  // The host's saveData: writeJson swallows every error, so it always resolves.
  (plugin as unknown as { saveData: (value: unknown) => Promise<void> }).saveData = async (value: unknown) => {
    try { await adapter.write(PRIMARY, JSON.stringify(value, undefined, 2)); } catch { /* the real host does this */ }
  };
  Notice.messages.length = 0;
  return { plugin, files: map, local, primaryWrites, app };
}

function rename(plugin: EntVaultCommandCenterPlugin, name: string): Promise<void> {
  const store = (plugin as unknown as { store: PluginStore }).store;
  return plugin.renameKnowledgeBase(store.activeBaseId, name);
}

test("A2: a data.json write the host swallowed is undone on screen, said so, and not read-only", async () => {
  const before = storeText("Original name");
  const h = harness({ [PRIMARY]: before }, { dropPrimaryWrites: true });
  await h.plugin.loadPluginData(false);
  await assert.rejects(rename(h.plugin, "Never saved"), /could not be confirmed as saved.*undone/is);
  assert.equal(h.plugin.data.settings.workspaceName, "Original name", "the change is undone on screen");
  assert.equal(h.plugin.isDataReadOnly(), false, "not read-only");
  assert.equal(h.files.get(PRIMARY), before, "data.json is as it was");
  assert.equal(JSON.parse(h.files.get(BACKUP) ?? "null").bases[0].data.settings.workspaceName, "Original name", ".bak is still the committed store");
  const committed = (h.plugin as unknown as { committedStoreSnapshot: PluginStore | null }).committedStoreSnapshot;
  assert.equal(committed?.bases[0]?.data.settings.workspaceName, "Original name", "the committed state did not advance");
});

test("A2: a good save still saves (no false failure)", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") });
  await h.plugin.loadPluginData(false);
  await rename(h.plugin, "New name");
  assert.equal(h.plugin.data.settings.workspaceName, "New name");
  assert.equal(JSON.parse(h.files.get(PRIMARY) ?? "null").bases[0].data.settings.workspaceName, "New name");
  assert.ok(!Notice.messages.some((m) => /could not be confirmed/.test(m)));
});

test("A2: a synced file that lands right after the write is never written over", async () => {
  const synced = storeText("From another device");
  const h = harness({ [PRIMARY]: storeText("Original name") }, { syncReplacesAfterWrite: synced });
  await h.plugin.loadPluginData(false);
  const generationBefore = (h.plugin as unknown as { externalChangeGeneration: number }).externalChangeGeneration;
  await assert.rejects(rename(h.plugin, "Local edit"), /could not be confirmed as saved/i);
  assert.ok((h.plugin as unknown as { externalChangeGeneration: number }).externalChangeGeneration > generationBefore, "the Sync reload was requested");
  await (h.plugin as unknown as { externalReloadPromise: Promise<void> | null }).externalReloadPromise;
  assert.equal(h.plugin.data.settings.workspaceName, "Original name", "undone on screen");
  assert.equal(h.files.get(PRIMARY), synced, "the synced file is untouched");
  assert.equal(h.primaryWrites.length, 1, "no second write, so no compensation over the Sync file");
});

test("A2: a cut-short data.json after the write is undone on screen and never written over blindly", async () => {
  const torn = '{"version":14,"vaultId":"v';
  const h = harness({ [PRIMARY]: storeText("Original name") }, { tearAfterWrite: torn });
  await h.plugin.loadPluginData(false);
  await assert.rejects(rename(h.plugin, "Local edit"), /could not be confirmed as saved/i);
  assert.equal(h.plugin.data.settings.workspaceName, "Original name");
  assert.equal(h.primaryWrites.length, 1, "no compensating write over a file KBCC cannot read");
  assert.equal(h.plugin.isDataReadOnly(), false);
  assert.equal(JSON.parse(h.files.get(BACKUP) ?? "null").bases[0].data.settings.workspaceName, "Original name", ".bak keeps the committed store for the next start");
});

test("A2: a write whose read-back fails is recorded as a rejected attempt, still with no compensating write", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") }, { tearAfterWrite: '{"version":14,"vaultId":"v' });
  await h.plugin.loadPluginData(false);
  await assert.rejects(rename(h.plugin, "Local edit"), /could not be confirmed as saved/i);
  const rejected = (h.plugin as unknown as { rejectedSemanticAttemptsByBase: Map<string, unknown[]> }).rejectedSemanticAttemptsByBase;
  const store = (h.plugin as unknown as { store: PluginStore }).store;
  assert.ok((rejected.get(store.activeBaseId) ?? []).length > 0, "the attempt is recorded so a later Sync merge cannot bring the edit back");
  assert.equal(h.primaryWrites.length, 1, "no compensating write");
  // Once the file is readable again, the next ordinary save works and moves past the rejected attempt.
  h.files.set(PRIMARY, storeText("Original name"));
  await rename(h.plugin, "Second try");
  assert.equal(h.plugin.data.settings.workspaceName, "Second try");
  assert.equal(JSON.parse(h.files.get(PRIMARY) ?? "null").bases[0].data.settings.workspaceName, "Second try");
});

test("A2: a write overtaken by a synced file is recorded as a rejected attempt too", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") }, { syncReplacesAfterWrite: storeText("From another device") });
  await h.plugin.loadPluginData(false);
  await assert.rejects(rename(h.plugin, "Local edit"), /could not be confirmed as saved/i);
  const rejected = (h.plugin as unknown as { rejectedSemanticAttemptsByBase: Map<string, unknown[]> }).rejectedSemanticAttemptsByBase;
  const store = (h.plugin as unknown as { store: PluginStore }).store;
  assert.ok((rejected.get(store.activeBaseId) ?? []).length > 0);
});

test("A2: newer plugin data stays read-only and is never touched", async () => {
  const newer = JSON.stringify({ version: 9999, vaultId: "vault-future", bases: [] });
  const h = harness({ [PRIMARY]: newer });
  await h.plugin.loadPluginData(false);
  assert.equal(h.plugin.isDataReadOnly(), true);
  await assert.rejects(rename(h.plugin, "x"));
  assert.equal(h.files.get(PRIMARY), newer);
  assert.equal(h.primaryWrites.length, 0);
});

test("A4: required Undo is refused when device storage is full, and nothing is stored", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") }, { quota: 10 });
  await h.plugin.loadPluginData(false);
  const internal = h.plugin as unknown as {
    buildDeviceLocalState(): { state: unknown };
    storeDeviceLocalState(state: unknown, requireStorage: boolean): void;
  };
  const { state } = internal.buildDeviceLocalState();
  assert.throws(() => internal.storeDeviceLocalState(state, true), /storage is full/i);
  assert.equal(h.local.size, 0);
  assert.equal(h.plugin.isDataReadOnly(), false);
});

test("A4: required Undo is stored when there is room", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") });
  await h.plugin.loadPluginData(false);
  const internal = h.plugin as unknown as {
    buildDeviceLocalState(): { state: unknown };
    storeDeviceLocalState(state: unknown, requireStorage: boolean): void;
  };
  internal.storeDeviceLocalState(internal.buildDeviceLocalState().state, true);
  assert.equal(h.local.size, 1);
});

test("A4: a vault rename whose repair notes cannot be saved shows the warning", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") }, { quota: 10 });
  await h.plugin.loadPluginData(false);
  const internal = h.plugin as unknown as { handleVaultRenameEvent(file: unknown, oldPath: string): void };
  internal.handleVaultRenameEvent(new TFile("Notes/New.md"), "Notes/Old.md");
  assert.ok(Notice.messages.some((m) => /could not save its repair notes/.test(m)), "warning shown");
  assert.equal(h.local.has(VAULT_RENAME_JOURNAL_KEY), false);
});

test("A4: with enough room the journal and required Undo still save", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") });
  await h.plugin.loadPluginData(false);
  const internal = h.plugin as unknown as { handleVaultRenameEvent(file: unknown, oldPath: string): void };
  internal.handleVaultRenameEvent(new TFile("Notes/New.md"), "Notes/Old.md");
  assert.ok(!Notice.messages.some((m) => /could not save its repair notes/.test(m)));
});

test("A2: when a synced file lands unannounced, KBCC starts the Sync reload itself and never writes over the file", async () => {
  const synced = storeText("From another device");
  const h = harness({ [PRIMARY]: storeText("Original name") }, { syncReplacesAfterWrite: synced });
  await h.plugin.loadPluginData(false);
  const internal = h.plugin as unknown as { externalChangeGeneration: number; externalReloadPromise: Promise<void> | null };
  const generation = internal.externalChangeGeneration;
  await assert.rejects(rename(h.plugin, "Local edit"), /could not be confirmed as saved/i);
  assert.ok(internal.externalChangeGeneration > generation, "the host was never told, so KBCC started the reload");
  await internal.externalReloadPromise;
  assert.equal(h.files.get(PRIMARY), synced, "the synced file is still exactly as Sync wrote it");
  assert.equal(h.primaryWrites.length, 1);
});

test("A2: restoring a captured file that did not reach the disk is reported, not assumed", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") }, { dropPrimaryWrites: true });
  await h.plugin.loadPluginData(false);
  const internal = h.plugin as unknown as {
    restoreCapturedPluginData(capture: unknown, generation: number): Promise<void>;
    externalChangeGeneration: number;
  };
  const capture = { read: { value: JSON.parse(storeText("Captured")) as unknown }, adapterWriteGeneration: 0 };
  await assert.rejects(internal.restoreCapturedPluginData(capture, internal.externalChangeGeneration), /could not be confirmed/i);
});

test("A4: bootstrap or blocked journal writes that cannot be stored warn instead of assuming success", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") }, { quota: 10 });
  await h.plugin.loadPluginData(false);
  const internal = h.plugin as unknown as { persistVaultRenameJournalObject(journal: unknown): boolean };
  const stored = internal.persistVaultRenameJournalObject({ version: 1, scope: { kind: "bound", vaultId: "v" }, renames: [{ oldPath: "a.md", newPath: "b.md", folderRename: false }], blocked: null });
  assert.equal(stored, false);
  assert.ok(Notice.messages.some((m) => /could not save its repair notes/.test(m)));
});

test("A2: on a device with no committed data yet, a Sync file that lands during the first save is never written over", async () => {
  const synced = storeText("Established organization", "vault-established");
  const h = harness({}, { syncReplacesAfterWrite: synced });
  await h.plugin.loadPluginData(false);
  assert.equal((h.plugin as unknown as { committedStoreSnapshot: unknown }).committedStoreSnapshot, null);
  await assert.rejects(h.plugin.mutate("First edit", () => { h.plugin.data.settings.workspaceName = "Bootstrap edit"; }));
  assert.equal(h.files.get(PRIMARY), synced, "the established file is untouched");
  assert.equal(h.primaryWrites.length, 1, "no compensating write");
  assert.equal(h.plugin.isDataReadOnly(), true, "stays read-only until restart");
});

test("A4: KBCC's own note moves are refused before the move when device storage is full", async () => {
  const full = harness({ [PRIMARY]: storeText("Original name") }, { quota: 100 });
  await full.plugin.loadPluginData(false);
  const check = (h: typeof full) => (h.plugin as unknown as { assertRenameJournalRoom(): void }).assertRenameJournalRoom();
  assert.throws(() => check(full), /storage is full/i);
  assert.equal(full.local.size, 0, "the probe key is removed");
  const roomy = harness({ [PRIMARY]: storeText("Original name") });
  await roomy.plugin.loadPluginData(false);
  check(roomy);
  assert.equal(roomy.local.size, 0, "the probe key is removed");
});

test("A4: promoting a proposal or moving a canonical note with full storage is refused before any rename", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") }, { quota: 100 });
  await h.plugin.loadPluginData(false);
  const renames: string[] = [];
  const file = new TFile("Proposals/Topic.md");
  const app = h.app as unknown as { vault: Record<string, unknown>; fileManager: Record<string, unknown>; metadataCache: Record<string, unknown> };
  app.vault.getAbstractFileByPath = (path: string) => (path === file.path ? file : null);
  app.vault.read = async () => "---\ntype: topic-proposal\n---\nBody";
  app.metadataCache.getFileCache = () => ({ frontmatter: { type: "topic-proposal" } });
  app.fileManager.renameFile = async (_file: unknown, to: string) => { renames.push(to); };
  const internal = h.plugin as unknown as {
    promoteProposal(path: string, value: unknown): Promise<unknown>;
    assertRenameJournalRoom(): void;
  };
  await assert.rejects(internal.promoteProposal(file.path, {
    title: "Laryngeal cleft", domain: "Laryngology", parentPath: "", topicKind: "condition", priority: "P1",
    safetyCritical: true, curriculumId: "ENT-LAR-010", addToCollection: false,
  }), /storage is full/i);
  assert.deepEqual(renames, [], "no rename was sent");
});

test("A4: moving a canonical note to a new place with full storage is refused before any rename", async () => {
  const h = harness({ [PRIMARY]: storeText("Original name") }, { quota: 100 });
  await h.plugin.loadPluginData(false);
  const renames: string[] = [];
  const file = new TFile("ENT/Larynx/Topic.md");
  const app = h.app as unknown as { vault: Record<string, unknown>; fileManager: Record<string, unknown>; metadataCache: Record<string, unknown> };
  app.vault.getAbstractFileByPath = (path: string) => (path === file.path ? file : null);
  app.vault.read = async () => "---\ntype: topic\ncurriculum_id: ENT-LAR-010\n---\nBody";
  app.metadataCache.getFileCache = () => ({ frontmatter: { type: "topic", curriculum_id: "ENT-LAR-010" } });
  app.fileManager.renameFile = async (_file: unknown, to: string) => { renames.push(to); };
  const internal = h.plugin as unknown as { editCanonicalPlacement(path: string, value: unknown): Promise<unknown> };
  await assert.rejects(internal.editCanonicalPlacement(file.path, {
    title: "Laryngeal cleft moved", domain: "Laryngology", parentPath: "", topicKind: "condition", priority: "P1",
    safetyCritical: true, curriculumId: "ENT-LAR-010", addToCollection: false,
  }), /storage is full/i);
  assert.deepEqual(renames, [], "no rename was sent");
});

// Round 4: the other two save paths must behave like the rename path.
const SYNC_NEWER = '{"version":9999,"vaultId":"vault-t37","bases":[]}';
const TORN = '{"version":14,"vaultId":"v';
async function viaSavePluginData(plugin: EntVaultCommandCenterPlugin): Promise<void> {
  plugin.data.settings.workspaceName = "Direct edit";
  await (plugin as unknown as { savePluginData(): Promise<void> }).savePluginData();
}
async function viaMutate(plugin: EntVaultCommandCenterPlugin): Promise<void> {
  await plugin.mutate("Mutate edit", () => { plugin.data.settings.workspaceName = "Mutate edit"; }, { includeSettings: true });
}
for (const [path, run] of [["savePluginData()", viaSavePluginData], ["mutate()", viaMutate]] as const) {
  test(`A2 via ${path}: a cut-short file after the write is never written over, and the plugin is not read-only`, async () => {
    const h = harness({ [PRIMARY]: storeText("Original name") }, { tearAfterWrite: TORN });
    await h.plugin.loadPluginData(false);
    await assert.rejects(run(h.plugin), /could not be confirmed as saved/i);
    assert.equal(h.primaryWrites.length, 1, "no compensating write over the unreadable file");
    assert.equal(h.files.get(PRIMARY), TORN);
    assert.equal(h.plugin.isDataReadOnly(), false);
    assert.equal(h.plugin.data.settings.workspaceName, "Original name", "undone on screen");
  });
  test(`A2 via ${path}: newer data from Sync that lands after the write is never written over`, async () => {
    const h = harness({ [PRIMARY]: storeText("Original name") }, { syncReplacesAfterWrite: SYNC_NEWER });
    await h.plugin.loadPluginData(false);
    await assert.rejects(run(h.plugin));
    assert.equal(h.primaryWrites.length, 1, "no second write");
    assert.equal(h.files.get(PRIMARY), SYNC_NEWER, "the newer file is untouched");
  });
  test(`A2 via ${path}: a write the host swallowed is undone with the plain message, not read-only`, async () => {
    const h = harness({ [PRIMARY]: storeText("Original name") }, { dropPrimaryWrites: true });
    await h.plugin.loadPluginData(false);
    await assert.rejects(run(h.plugin), /could not be confirmed as saved/i);
    assert.equal(h.plugin.isDataReadOnly(), false);
    assert.equal(h.plugin.data.settings.workspaceName, "Original name");
  });
}

test("A2: the Settings fallback saveCompensatingRollback never writes over a file whose read-back failed", async () => {
  for (const options of [{ tearAfterWrite: TORN }, { dropPrimaryWrites: true }]) {
    const h = harness({ [PRIMARY]: storeText("Original name") }, options);
    await h.plugin.loadPluginData(false);
    await assert.rejects(viaSavePluginData(h.plugin), /could not be confirmed as saved/i);
    const writesBefore = h.primaryWrites.length;
    await h.plugin.saveCompensatingRollback();
    assert.equal(h.primaryWrites.length, writesBefore, "no compensating write");
    assert.equal(h.plugin.isDataReadOnly(), false);
  }
});
