import assert from "node:assert/strict";
import test from "node:test";
import EntVaultCommandCenterPlugin from "../src/main.ts";
import { createDefaultStore, migrateData, STORE_VERSION, type PluginStore } from "../src/model.ts";
import { asRawVersionDraft } from "./support/legacy-fixtures.ts";
import { Notice } from "./support/obsidian-stub.ts";

// T26: Obsidian 1.15.1 gives `null` from loadData() for a missing data.json and
// `undefined`, with no error, for a file it cannot read or parse. These tests
// model the host that way (never a throwing loadData). Synthetic data only.

const DIR = ".obsidian/plugins/knowledge-base-command-center";
const PRIMARY = `${DIR}/data.json`;
const BACKUP = `${DIR}/data.json.bak`;
const TORN = '{"version":14,"vaultId":"vault-synthetic","knowledgeBases":[{"id":"a"';

interface Harness {
  plugin: EntVaultCommandCenterPlugin;
  files: Map<string, string>;
  writes: string[];
  primarySaves: unknown[];
}

function storeText(name: string, vaultId = "vault-t26"): string {
  const data = migrateData(null);
  data.settings.workspaceName = name;
  return JSON.stringify(createDefaultStore(data, 100, vaultId));
}

function harness(
  files: Record<string, string>,
  options: { failCorruptWrites?: boolean; firstLoadUndefinedOnly?: boolean } = {},
): Harness {
  const map = new Map<string, string>(Object.entries(files));
  const writes: string[] = [];
  const primarySaves: unknown[] = [];
  const adapter = {
    exists: async (path: string) => map.has(path),
    read: async (path: string) => {
      const text = map.get(path);
      if (text === undefined) throw new Error("ENOENT");
      return text;
    },
    write: async (path: string, content: string) => {
      if (options.failCorruptWrites && path.includes("data.json.corrupt-")) throw new Error("disk full");
      writes.push(path);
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
    loadLocalStorage: () => null,
    saveLocalStorage: () => {},
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, { dir: DIR } as never);
  let loads = 0;
  // Written as the host does it: missing -> null, unparseable -> undefined, never a throw.
  (plugin as unknown as { loadData: () => Promise<unknown> }).loadData = async () => {
    loads += 1;
    const text = map.get(PRIMARY);
    if (text === undefined) return null;
    if (options.firstLoadUndefinedOnly && loads === 1) return undefined;
    try { return JSON.parse(text) as unknown; } catch { return undefined; }
  };
  (plugin as unknown as { saveData: (value: unknown) => Promise<void> }).saveData = async (value: unknown) => {
    primarySaves.push(structuredClone(value));
    writes.push(`save:${PRIMARY}`);
    map.set(PRIMARY, JSON.stringify(value));
  };
  Notice.messages.length = 0;
  return { plugin, files: map, writes, primarySaves };
}

function copies(h: Harness, prefix: string): string[] {
  return [...h.files.keys()].filter((path) => path.startsWith(`${DIR}/${prefix}`));
}

test("case 1: a truly missing data.json is still a normal empty start with the missing notice", async () => {
  const h = harness({ [BACKUP]: storeText("Kept backup") });
  const result = await h.plugin.loadPluginData(false);
  assert.equal(result.sourceWasMissing, true);
  assert.equal(copies(h, "data.json.bak-kept-").length, 1);
  assert.equal(copies(h, "data.json.corrupt-").length, 0);
  assert.ok(Notice.messages.some((m) => /data\.json is missing/.test(m)));
});

test("case 2: loadData gives undefined but the file vanished before the second look: treated as missing", async () => {
  const h = harness({}, {});
  (h.plugin as unknown as { loadData: () => Promise<unknown> }).loadData = async () => undefined;
  const result = await h.plugin.loadPluginData(false);
  assert.equal(result.sourceWasMissing, true);
  assert.equal(copies(h, "data.json.corrupt-").length, 0);
});

test("case 3: unreadable data.json with a good backup restores the backup and keeps the damaged bytes", async () => {
  const h = harness({ [PRIMARY]: TORN, [BACKUP]: storeText("Recovered organization") });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.sourceWasMissing, false, "must not be called missing");
  assert.equal(result.compatible, true);
  assert.equal(h.plugin.dataCompatibilityWarning, "");
  assert.equal(h.plugin.data.settings.workspaceName, "Recovered organization");
  const kept = copies(h, "data.json.corrupt-");
  assert.equal(kept.length, 1);
  assert.equal(h.files.get(kept[0]), TORN, "the exact damaged bytes are kept");
  assert.ok(Notice.messages.some((m) => /could not be parsed, so the automatic same-device backup was restored/.test(m)));
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
  assert.equal(h.primarySaves.length, 1, "data.json is restored exactly once");
  const onDisk = JSON.parse(h.files.get(PRIMARY) ?? "null") as PluginStore;
  assert.equal(onDisk.bases[0]?.data.settings.workspaceName, "Recovered organization");
  assert.deepEqual(onDisk, JSON.parse(h.files.get(BACKUP) ?? "null"), "data.json now equals the backup");
  const copyWrite = h.writes.findIndex((w) => w.startsWith(`${DIR}/data.json.corrupt-`));
  const saveWrite = h.writes.indexOf(`save:${PRIMARY}`);
  assert.ok(copyWrite >= 0 && saveWrite > copyWrite, "the dated copy exists before data.json is rewritten");
});

test("case 4: unreadable data.json with no backup goes read-only, leaves the file, keeps one dated copy", async () => {
  const h = harness({ [PRIMARY]: TORN });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.sourceWasMissing, false);
  assert.equal(result.compatible, false);
  assert.equal(h.plugin.isDataReadOnly(), true);
  assert.match(h.plugin.dataCompatibilityWarning, /could not be parsed.*read-only.*not overwritten/is);
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
  assert.equal(h.files.get(PRIMARY), TORN, "data.json is untouched");
  const kept = copies(h, "data.json.corrupt-");
  assert.equal(kept.length, 1);
  assert.equal(h.files.get(kept[0]), TORN);
  await h.plugin.savePluginData();
  assert.deepEqual(h.primarySaves, [], "a read-only start never writes data.json");
  assert.equal(h.files.get(PRIMARY), TORN);
});

test("case 4b: a second start with the same damaged file makes no second copy", async () => {
  const h = harness({ [PRIMARY]: TORN });
  await h.plugin.loadPluginData();
  assert.equal(copies(h, "data.json.corrupt-").length, 1);
  const again = harness({});
  again.files.clear();
  for (const [k, v] of h.files) again.files.set(k, v);
  const result = await again.plugin.loadPluginData();
  assert.equal(result.compatible, false);
  assert.equal(copies(again, "data.json.corrupt-").length, 1, "the identical copy is reused");
});

test("case 4c: a backup that is itself unreadable also gives read-only, backup untouched", async () => {
  const h = harness({ [PRIMARY]: TORN, [BACKUP]: '{"version":' });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.compatible, false);
  assert.equal(h.files.get(BACKUP), '{"version":');
  assert.equal(h.files.get(PRIMARY), TORN);
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
});

test("case 5: undefined once but the second read works: the readable file loads, nothing is copied or restored", async () => {
  const good = storeText("Readable primary", "vault-busy");
  const h = harness({ [PRIMARY]: good }, { firstLoadUndefinedOnly: true });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.sourceWasMissing, false);
  assert.equal(h.plugin.data.settings.workspaceName, "Readable primary");
  assert.equal(copies(h, "data.json.corrupt-").length, 0);
  assert.equal(h.files.get(PRIMARY), good);
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
});

test("case 5b: a busy file is never replaced by an older backup", async () => {
  const good = storeText("Readable primary", "vault-busy2");
  const h = harness({ [PRIMARY]: good, [BACKUP]: storeText("Older backup", "vault-busy2") }, { firstLoadUndefinedOnly: true });
  const backupBefore = h.files.get(BACKUP);
  await h.plugin.loadPluginData();
  assert.equal(h.plugin.data.settings.workspaceName, "Readable primary");
  assert.equal(h.files.get(PRIMARY), good);
  assert.equal(h.files.get(BACKUP), backupBefore);
  assert.deepEqual(h.primarySaves, []);
});

test("case 6: the dated copy cannot be made: with a backup it opens read-only and writes nothing", async () => {
  const backupText = storeText("Backup shown read-only");
  const h = harness({ [PRIMARY]: TORN, [BACKUP]: backupText }, { failCorruptWrites: true });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.sourceWasMissing, false);
  assert.equal(result.compatible, false);
  assert.equal(h.plugin.data.settings.workspaceName, "Backup shown read-only");
  assert.equal(h.files.get(PRIMARY), TORN);
  assert.equal(h.files.get(BACKUP), backupText);
  assert.deepEqual(h.primarySaves, []);
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
});

test("case 6b: the dated copy cannot be made and there is no backup: read-only, no copy, not missing", async () => {
  const h = harness({ [PRIMARY]: TORN }, { failCorruptWrites: true });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.sourceWasMissing, false);
  assert.equal(result.compatible, false);
  assert.equal(copies(h, "data.json.corrupt-").length, 0);
  assert.equal(h.files.get(PRIMARY), TORN);
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
});

test("case 7: readable newer data still fails read-only and is not rewritten", async () => {
  const future = JSON.parse(storeText("Future")) as PluginStore;
  asRawVersionDraft(future).version = STORE_VERSION + 1;
  const text = JSON.stringify(future);
  const h = harness({ [PRIMARY]: text });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.compatible, false);
  assert.match(h.plugin.dataCompatibilityWarning, /newer than this build/i);
  assert.equal(h.files.get(PRIMARY), text);
  assert.equal(copies(h, "data.json.corrupt-").length, 0);
});

test("case 8: damaged data.json with a backup from a newer build stays read-only, nothing rewritten", async () => {
  const future = JSON.parse(storeText("Future backup")) as PluginStore;
  asRawVersionDraft(future).version = STORE_VERSION + 1;
  const backupText = JSON.stringify(future);
  const h = harness({ [PRIMARY]: TORN, [BACKUP]: backupText });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.compatible, false);
  assert.equal(result.sourceWasMissing, false);
  assert.equal(h.plugin.isDataReadOnly(), true);
  assert.equal(h.files.get(PRIMARY), TORN);
  assert.equal(h.files.get(BACKUP), backupText);
  assert.deepEqual(h.primarySaves, []);
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
});

test("an existing data.json.corrupt-* with the same name is not overwritten", async () => {
  const h = harness({ [PRIMARY]: TORN, [BACKUP]: storeText("Recovered organization") });
  const realDate = Date;
  const fixed = "2026-12-11T10:00:00.000Z";
  const taken = `${DIR}/data.json.corrupt-2026-12-11T10-00-00-000Z`;
  h.files.set(taken, "different earlier copy");
  class FixedDate extends realDate {
    constructor(value?: string | number) {
      super(value ?? fixed);
    }
  }
  globalThis.Date = FixedDate as unknown as DateConstructor;
  try {
    await h.plugin.loadPluginData();
  } finally {
    globalThis.Date = realDate;
  }
  assert.equal(h.files.get(taken), "different earlier copy", "the earlier copy is untouched");
  const others = copies(h, "data.json.corrupt-").filter((path) => path !== taken);
  assert.equal(others.length, 1);
  assert.equal(h.files.get(others[0]), TORN);
});

test("external capture path is unchanged: undefined from loadData while data.json exists makes no dated copy and adopts no backup", async () => {
  const live = storeText("Live primary", "vault-ext");
  const h = harness({ [PRIMARY]: live, [BACKUP]: storeText("Older backup", "vault-ext") });
  await h.plugin.loadPluginData();
  assert.equal(h.plugin.data.settings.workspaceName, "Live primary");
  (h.plugin as unknown as { loadData: () => Promise<unknown> }).loadData = async () => undefined;
  await h.plugin.onExternalSettingsChange();
  assert.equal(copies(h, "data.json.corrupt-").length, 0, "no dated copy on the capture path");
  assert.equal(h.plugin.data.settings.workspaceName, "Live primary", "the backup is not adopted");
  assert.ok(!Notice.messages.some((m) => /automatic same-device backup was restored/.test(m)));
});

test("a 0-byte data.json (host gives undefined) with no backup goes read-only and is not called missing", async () => {
  const h = harness({ [PRIMARY]: "" });
  const result = await h.plugin.loadPluginData();
  assert.equal(result.sourceWasMissing, false);
  assert.equal(result.compatible, false);
  assert.equal(h.plugin.isDataReadOnly(), true);
  assert.equal(h.files.get(PRIMARY), "");
  assert.deepEqual(h.primarySaves, []);
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
  assert.equal(copies(h, "data.json.corrupt-").length, 1, "one dated copy (empty text) is kept");
});

test("adapter.exists throwing for data.json goes read-only, never missing, and writes nothing", async () => {
  const h = harness({ [PRIMARY]: TORN });
  const adapter = (h.plugin as unknown as { app: { vault: { adapter: { exists: (p: string) => Promise<boolean> } } } }).app.vault.adapter;
  const original = adapter.exists;
  adapter.exists = async (path: string) => {
    if (path === PRIMARY) throw new Error("EIO");
    return original(path);
  };
  const result = await h.plugin.loadPluginData();
  assert.equal(result.sourceWasMissing, false);
  assert.equal(result.compatible, false);
  assert.equal(h.plugin.isDataReadOnly(), true);
  assert.deepEqual(h.writes, []);
  assert.equal(h.files.get(PRIMARY), TORN);
  assert.ok(!Notice.messages.some((m) => /missing/.test(m)));
});
