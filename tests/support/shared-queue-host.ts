import EntVaultCommandCenterPlugin from "../../src/main.ts";
import {
  STORE_VERSION, boundedSemanticLineage, createDefaultStore, createKnowledgeBaseEntry, migrateData, nextSemanticHead,
  semanticEntryFingerprint, type PluginStore,
} from "../../src/model.ts";
import { Notice, TFile } from "./obsidian-stub.ts";

// T53. A stand-in for Obsidian 1.15.1's file layer: every read and write, those
// of Sync included, goes through ONE first-in-first-out queue; saveData queues
// its write in the caller's turn and swallows errors; loadData gives null for a
// missing and undefined for an unreadable file. Sync is reported to the plugin
// only when a test asks for it. Synthetic data only.

export const DIR = ".obsidian/plugins/knowledge-base-command-center";
export const PRIMARY = `${DIR}/data.json`;
export const BACKUP = `${DIR}/data.json.bak`;

const globals = globalThis as Record<string, unknown>;
globals.window ??= { setTimeout: () => 1, clearTimeout: () => {} };

export interface Seam {
  store: PluginStore;
  committedStoreSnapshot: PluginStore | null;
  externalReloadPromise: Promise<void> | null;
  vaultRenameRepairQueue: Promise<void>;
  externalChangeGeneration: number;
  leaving: boolean;
  handleVaultRenameEvent(file: TFile, oldPath: string): void;
  restoreCapturedPluginData(capture: { read: { value: unknown }; adapterWriteGeneration: number }, generation: number): Promise<void>;
  loadData(): Promise<unknown>;
  saveData(value: unknown): Promise<void>;
}

interface Operation { turn: number; run: () => void }

export function device(text: string | null) {
  const files = new Map<string, string>();
  if (text !== null) files.set(PRIMARY, text);
  const local = new Map<string, string>();
  const operations: Operation[] = [];
  const rescues: string[] = [];
  const written: string[] = [];
  const reads = { primary: 0 };
  const faults: { read?: (path: string) => boolean; write?: (path: string) => boolean; saveThrows?: boolean } = {};
  /** Called when the queue starts an operation. */
  const watch: { start?: (kind: "read" | "write", path: string, content: string) => void } = {};
  /** Files that Sync queued at the last possible moment before KBCC's next writes. */
  const atWrite: string[] = [];
  /** Each runs once, right after the bytes of KBCC's next write are in place. */
  const afterWrite: Array<() => void> = [];
  /** A host without that order: which of the waiting operations runs next. */
  const order: { pick?: (waiting: number) => number } = {};
  let turn = 0;
  let turnOpen = false;
  let running = false;
  const currentTurn = (): number => {
    if (!turnOpen) {
      turnOpen = true;
      queueMicrotask(() => { turnOpen = false; turn += 1; });
    }
    return turn;
  };
  const pump = (): void => {
    if (running) return;
    running = true;
    setImmediate(() => {
      const next = operations.splice(order.pick?.(operations.length) ?? 0, 1)[0];
      next?.run();
      running = false;
      if (operations.length > 0) pump();
    });
  };
  const queue = <T>(work: () => T): Promise<T> => new Promise<T>((resolve, reject) => {
    operations.push({ turn: currentTurn(), run: () => { try { resolve(work()); } catch (error) { reject(error instanceof Error ? error : new Error("host fault")); } } });
    pump();
  });
  const adapter = {
    exists: (path: string) => queue(() => files.has(path)),
    stat: (path: string) => queue(() => {
      const content = files.get(path);
      return content === undefined ? null : { type: "file", size: new TextEncoder().encode(content).length, mtime: 0, ctime: 0 };
    }),
    list: () => queue(() => ({ files: [...files.keys()], folders: [] as string[] })),
    read: (path: string) => queue(() => {
      watch.start?.("read", path, "");
      if (path === PRIMARY) reads.primary += 1;
      if (faults.read?.(path)) throw new Error("EIO");
      const content = files.get(path);
      if (content === undefined) throw new Error("ENOENT");
      return content;
    }),
    write: (path: string, content: string) => queue(() => {
      watch.start?.("write", path, content);
      if (faults.write?.(path)) throw new Error("ENOSPC");
      files.set(path, content);
    }),
  };
  const slots: { layoutReady?: () => void; quit?: (tasks: { addPromise(promise: Promise<unknown>): void }) => void } = {};
  const unsubscribed = () => ({ unsubscribe: () => {} });
  const app = {
    vault: {
      on: unsubscribed,
      configDir: ".obsidian", getMarkdownFiles: () => [], getAbstractFileByPath: () => null, createFolder: async () => {},
      create: async (path: string, content: string) => {
        await adapter.write(path, content);
        rescues.push(content);
        return new TFile(path);
      },
      adapter,
    },
    workspace: {
      getLeavesOfType: () => [] as unknown[], getActiveFile: () => null,
      onLayoutReady: (callback: () => void) => { slots.layoutReady = callback; },
      on: (name: string, callback: () => void) => { if (name === "quit") slots.quit = callback; return unsubscribed(); },
    },
    metadataCache: { getFileCache: () => null, on: unsubscribed }, fileManager: {},
    saveLocalStorage: (key: string, value: unknown) => { if (value === null || value === undefined) local.delete(key); else local.set(key, JSON.stringify(value)); },
    loadLocalStorage: (key: string) => local.has(key) ? JSON.parse(local.get(key) ?? "null") as unknown : null,
  };
  /** A plugin instance on this device; a second call is the instance that replaces the first. */
  const make = () => {
    const created = new EntVaultCommandCenterPlugin(app as never, { id: "ent-vault-command-center", name: "Knowledge Base Command Center", version: "0.28.1", dir: DIR } as never);
    const inner = created as unknown as Seam;
    inner.loadData = async () => {
      if (!await adapter.exists(PRIMARY)) return null;
      const content = await adapter.read(PRIMARY);
      try { return JSON.parse(content) as unknown; } catch { return undefined; }
    };
    inner.saveData = async (value: unknown) => {
      const content = JSON.stringify(value, undefined, 2);
      const landing = atWrite.shift();
      if (landing !== undefined) {
        // Sync queued its write one turn earlier: it goes in front of everything
        // KBCC queued together with this write, and behind all older work.
        let at = operations.length;
        while (at > 0 && operations[at - 1]?.turn === currentTurn()) at -= 1;
        operations.splice(at, 0, { turn: -1, run: () => { files.set(PRIMARY, landing); } });
      }
      written.push(content);
      const done = adapter.write(PRIMARY, content);
      const after = afterWrite.shift();
      if (after) void done.then(after, () => {});
      try { await done; } catch { /* the real host hides this */ }
      if (faults.saveThrows) { faults.saveThrows = false; throw new Error("older host: write failed"); }
    };
    return created;
  };
  const plugin = make();
  const seam = plugin as unknown as Seam;
  const settle = async (): Promise<void> => {
    for (let round = 0; round < 40; round += 1) {
      await new Promise((resolve) => setImmediate(resolve));
      await seam.externalReloadPromise;
    }
  };
  return {
    plugin, seam, make, files, written, rescues, reads, faults, order, watch, atWrite, afterWrite, settle, app, slots,
    disk: () => JSON.parse(files.get(PRIMARY) ?? "null") as PluginStore,
  };
}
export type Device = ReturnType<typeof device>;

/** A device that has started on `text` and is idle. */
export async function started(text: string | null): Promise<Device> {
  const created = device(text);
  await created.plugin.loadPluginData(true);
  created.written.length = 0;
  created.reads.primary = 0;
  Notice.messages.length = 0;
  return created;
}

export function seed(): string {
  const data = (name: string) => {
    const created = migrateData(null);
    created.settings.setupComplete = true;
    created.settings.workspaceName = name;
    created.pinnedPaths = ["Old.md"];
    return created;
  };
  const store = createDefaultStore(data("Alpha"), 100, "vault-t53");
  store.bases = [createKnowledgeBaseEntry(data("Alpha"), "base-a", 100), createKnowledgeBaseEntry(data("Beta"), "base-b", 101)];
  store.activeBaseId = "base-a";
  return JSON.stringify(store);
}

/** The file another device saves after one real edit: `note` joins that base's next-study list. */
export function edited(text: string, base: "base-a" | "base-b" = "base-b", note = "Remote.md"): string {
  const store = JSON.parse(text) as PluginStore;
  const entry = store.bases.find((candidate) => candidate.id === base);
  if (!entry) throw new Error("no such base");
  const parent = entry.semanticHead;
  entry.data.nextStudyPaths = [...entry.data.nextStudyPaths, note];
  entry.semanticRevision += 1;
  entry.semanticHash = semanticEntryFingerprint(entry);
  entry.semanticHead = nextSemanticHead(parent, entry.semanticHash);
  entry.semanticLineage = boundedSemanticLineage([parent, ...entry.semanticLineage], entry.semanticHead);
  entry.updatedAt += 1;
  return JSON.stringify(store);
}

export const newer = (text: string, mark = "x"): string => JSON.stringify({ ...JSON.parse(text) as object, version: STORE_VERSION + 1, future: mark });
export const has = (store: PluginStore | string, note: string): boolean => (typeof store === "string" ? store : JSON.stringify(store)).includes(`"${note}"`);
export const copies = (d: Device): string[] => [...d.files.keys()].filter((path) => path.includes("data.json.corrupt-"));
export const outcome = (work: Promise<unknown>): Promise<string> => work.then(() => "saved", (error: unknown) => (error as Error).message);
export { Notice, TFile };
