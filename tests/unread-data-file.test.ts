import assert from "node:assert/strict";
import test from "node:test";
import { canonicalJsonString, migrateData, snapshotPersonal, type PluginStore } from "../src/model.ts";
import { EntVaultCommandCenterView } from "../src/view.ts";
import {
  BACKUP, Notice, PRIMARY, TFile, copies, device, edited, has, newer, outcome, seed, started, type Device,
} from "./support/shared-queue-host.ts";

// T53 (with T51): KBCC never loses a data.json that it has not read.
// "Before the check": another device's file lands, Obsidian says nothing yet.
// "At the write": it lands at the last moment the real queue allows.

const S0 = seed();
const REFUSED = /change from another device arrived just before this edit was saved/;
const pins = (d: Device) => d.plugin.data.pinnedPaths;
const addPin = (d: Device, path = "Local.md") => d.plugin.mutate("Add", () => { d.plugin.data.pinnedPaths = [...pins(d), path]; });
const pinned = (store: PluginStore, base = "base-a") => store.bases.find((entry) => entry.id === base)?.data.pinnedPaths ?? [];
/** Rescued stores, private conflict files only. */
const rescued = (d: Device, note: string) => d.rescues.some((content) => has(content, note));

interface Writer {
  name: string;
  prepare?: (d: Device) => Promise<unknown>;
  run: (d: Device) => Promise<unknown>;
  done: (store: PluginStore) => boolean;
  /** The other device edits this base. */
  remote?: "base-a" | "base-b";
}
interface Internals {
  commitBaseStoreChange(change: () => void, requireUndo: boolean, ids: string[], label: string): Promise<void>;
  bumpEntrySemanticRevision(entry: unknown): boolean;
}
const WRITERS: Writer[] = [
  { name: "direct save", run: (d) => { d.plugin.data.settings.workspaceName = "Direct"; return d.plugin.savePluginData(); }, done: (s) => has(s, "Direct") },
  { name: "settings draft", run: (d) => { d.plugin.data.settings.workspaceSubtitle = "Typed"; return d.plugin.savePluginData({ finishAfterUnload: true }); }, done: (s) => has(s, "Typed") },
  { name: "organization change", run: (d) => addPin(d), done: (s) => pinned(s).includes("Local.md") },
  { name: "undo", prepare: (d) => addPin(d, "Undo.md"), run: (d) => d.plugin.undo(), done: (s) => !pinned(s).includes("Undo.md") },
  {
    name: "batch over two bases",
    run: (d) => {
      const inner = d.plugin as unknown as Internals;
      return inner.commitBaseStoreChange(() => {
        for (const entry of d.seam.store.bases) {
          const before = snapshotPersonal(entry.data, "Batch", false, false, false, false);
          entry.data.pinnedPaths = [...entry.data.pinnedPaths, "Batch.md"];
          entry.data.undoStack = [...entry.data.undoStack, before];
          entry.data.redoStack = [];
          inner.bumpEntrySemanticRevision(entry);
        }
      }, true, ["base-a", "base-b"], "Note Organizer");
    },
    done: (s) => pinned(s).includes("Batch.md") && pinned(s, "base-b").includes("Batch.md"),
    remote: undefined,
  },
  { name: "create base", run: (d) => d.plugin.createKnowledgeBase("Gamma", "generic", "Gamma"), done: (s) => has(s, "Gamma") },
  { name: "archive base", run: (d) => d.plugin.archiveKnowledgeBase("base-b"), done: (s) => s.bases.find((entry) => entry.id === "base-b")?.archivedAt !== null, remote: "base-a" },
  {
    name: "delete base", prepare: (d) => d.plugin.archiveKnowledgeBase("base-b"),
    run: (d) => d.plugin.deleteArchivedKnowledgeBase("base-b", d.seam.store.bases.find((entry) => entry.id === "base-b")?.updatedAt ?? 0),
    done: (s) => !s.bases.some((entry) => entry.id === "base-b"), remote: "base-a",
  },
  { name: "rename base", run: (d) => d.plugin.renameKnowledgeBase("base-a", "Renamed"), done: (s) => has(s, "Renamed") },
];

async function ready(writer: Writer): Promise<{ d: Device; remote: string }> {
  const d = await started(S0);
  await writer.prepare?.(d);
  await d.settle();
  d.written.length = 0;
  Notice.messages.length = 0;
  return { d, remote: edited(d.files.get(PRIMARY) ?? "", writer.remote ?? "base-b") };
}

for (const writer of WRITERS) {
  test(`1: ${writer.name}: a file that landed before the check is kept, the edit is refused with a message, a retry saves both`, async () => {
    const { d, remote } = await ready(writer);
    d.files.set(PRIMARY, remote);
    assert.match(await outcome(writer.run(d)), REFUSED);
    assert.equal(d.files.get(PRIMARY), remote, "nothing was written over the unread file");
    await d.settle();
    assert.ok(has(d.disk(), "Remote.md") && has(d.seam.store, "Remote.md"), "the other device's edit is live here");
    assert.equal(d.plugin.isDataReadOnly(), false);
    assert.equal(await outcome(writer.run(d)), "saved");
    await d.settle();
    assert.ok(writer.done(d.disk()) && has(d.disk(), "Remote.md"), "both edits are on disk");
  });

  test(`2: ${writer.name}: a file that lands at the write is merged with the saved edit`, async () => {
    const { d, remote } = await ready(writer);
    d.atWrite.push(remote);
    assert.equal(await outcome(writer.run(d)), "saved");
    await d.settle();
    for (const store of [d.disk(), d.seam.store]) assert.ok(writer.done(store), "the edit is kept");
    assert.ok(has(d.disk(), "Remote.md") || rescued(d, "Remote.md"), "the other device's edit is live or in a rescue");
    assert.equal(d.plugin.isDataReadOnly(), false);
  });
}

for (const point of ["before the check", "at the write"]) {
  test(`1-2: vault rename: a file that lands ${point} is merged and the rename stays`, async () => {
    const d = await started(S0);
    const remote = edited(S0);
    if (point === "at the write") d.atWrite.push(remote); else d.files.set(PRIMARY, remote);
    d.seam.handleVaultRenameEvent(new TFile("New.md"), "Old.md");
    await d.seam.vaultRenameRepairQueue;
    await d.settle();
    assert.ok(pinned(d.disk()).includes("New.md") && pinned(d.disk(), "base-b").includes("New.md"), "the rename is on disk");
    if (point === "before the check") {
      assert.ok(has(d.disk(), "Remote.md"));
      assert.deepEqual(Notice.messages, []);
    } else {
      // The rename and the other device changed the same base: a real overlap.
      assert.ok(has(d.disk(), "Remote.md") || rescued(d, "Remote.md"));
      assert.ok(Notice.messages.some((message) => /overlapped with this one/.test(message)));
    }
  });

  test(`3: a newer-version file that lands ${point} ends exactly on disk; KBCC is read-only and its own state rescued`, async () => {
    const d = await started(S0);
    const future = newer(edited(S0));
    if (point === "at the write") d.atWrite.push(future); else d.files.set(PRIMARY, future);
    await outcome(addPin(d));
    await d.settle();
    assert.equal(canonicalJsonString(d.disk()), canonicalJsonString(JSON.parse(future)));
    assert.equal(d.plugin.isDataReadOnly(), true);
    if (point === "at the write") assert.ok(rescued(d, "Local.md"), "the saved edit is in a rescue file");
  });

  test(`3: a file of unknown shape that lands ${point} ends on disk unchanged`, async () => {
    const d = await started(S0);
    const unknown = JSON.stringify({ somethingElse: [1, 2, 3] });
    if (point === "at the write") d.atWrite.push(unknown); else d.files.set(PRIMARY, unknown);
    await outcome(addPin(d));
    await d.settle();
    assert.deepEqual(d.disk(), JSON.parse(unknown));
    assert.equal(d.plugin.isDataReadOnly(), true);
  });
}

test("2: same base: the edit that does not win is in a private rescue file, with a notice", async () => {
  const d = await started(S0);
  d.atWrite.push(edited(S0, "base-a"));
  assert.equal(await outcome(addPin(d)), "saved");
  await d.settle();
  for (const note of ["Local.md", "Remote.md"]) assert.ok(has(d.disk(), note) || rescued(d, note), `${note} is live or rescued`);
  assert.ok(Notice.messages.some((message) => /overlapped with this one/.test(message)));
});

test("2: a file that lands after a save and is never reported is found by the next save", async () => {
  const d = await started(S0);
  assert.equal(await outcome(addPin(d)), "saved");
  d.files.set(PRIMARY, edited(d.files.get(PRIMARY) ?? ""));
  assert.match(await outcome(addPin(d, "Second.md")), REFUSED);
  await d.settle();
  assert.equal(await outcome(addPin(d, "Second.md")), "saved");
  for (const note of ["Local.md", "Second.md", "Remote.md"]) assert.ok(has(d.disk(), note), note);
});

test("2: a file at the write, then Obsidian's own call: the saved edit stays and the file is merged", async () => {
  const d = await started(S0);
  d.atWrite.push(edited(S0));
  d.afterWrite.push(() => { void d.plugin.onExternalSettingsChange(); });
  assert.equal(await outcome(addPin(d)), "saved");
  await d.settle();
  assert.ok(has(d.disk(), "Local.md") && has(d.disk(), "Remote.md"));
});

test("2: a file replaced by a write that then fails is still merged", async () => {
  const d = await started(S0);
  d.atWrite.push(edited(S0));
  d.faults.saveThrows = true;
  assert.match(await outcome(addPin(d)), /older host/);
  await d.settle();
  assert.ok(has(d.disk(), "Remote.md"));
  assert.equal(d.plugin.isDataReadOnly(), false);
});

test("1: no data.json at startup: a file that arrives unreported is adopted, not replaced", async () => {
  for (const atWrite of [false, true]) {
    const d = await started(null);
    if (atWrite) d.atWrite.push(edited(S0)); else d.files.set(PRIMARY, edited(S0));
    assert.notEqual(await outcome(addPin(d)), "saved");
    await d.settle();
    assert.equal(d.disk().vaultId, "vault-t53");
    assert.ok(has(d.disk(), "Remote.md"));
    assert.equal(await outcome(addPin(d)), "saved");
  }
});

test("1: restoring a captured file never replaces a third file that nobody read", async () => {
  for (const atWrite of [false, true]) {
    const d = await started(S0);
    const third = newer(S0, "third");
    if (atWrite) d.atWrite.push(third); else d.files.set(PRIMARY, third);
    await outcome(d.seam.restoreCapturedPluginData({ read: { value: JSON.parse(newer(S0, "captured")) }, adapterWriteGeneration: -1 }, d.seam.externalChangeGeneration));
    await d.settle();
    assert.deepEqual(d.disk(), JSON.parse(third));
  }
});

// 4. No false alarm.
test("4: ordinary saves are never refused", async () => {
  const d = await started(S0);
  for (const name of ["a.md", "b.md", "c.md"]) assert.equal(await outcome(addPin(d, name)), "saved");
  assert.equal(d.written.length, 3);
  await d.plugin.onExternalSettingsChange();
  await d.settle();
  assert.equal(await outcome(addPin(d, "d.md")), "saved");
  assert.deepEqual(Notice.messages, []);
});

test("cost: an ordinary save reads data.json three times: check, with the write, read-back", async () => {
  const d = await started(S0);
  assert.equal(await outcome(addPin(d)), "saved");
  assert.equal(d.reads.primary, 3);
});

const flat = (): string => { const data = migrateData(null); data.settings.setupComplete = true; data.pinnedPaths = ["Old.md"]; return JSON.stringify(data); };
const reordered = (value: unknown): unknown => Array.isArray(value) ? value.map(reordered)
  : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).reverse().map(([key, item]) => [key, reordered(item)])) : value;
const STARTS: Array<[string, string | null, string?]> = [
  ["a normal file", S0],
  ["an older flat file", flat()],
  ["an older store version", JSON.stringify({ ...JSON.parse(S0) as object, version: 16 })],
  ["a missing file", null],
  ["an empty object", "{}"],
  ["null", "null"],
  ["a file restored from the backup", S0.slice(0, 300), S0],
];
for (const [name, text, backup] of STARTS) {
  test(`4: the first save after starting on ${name} is not refused`, async () => {
    const d = device(text);
    if (backup) d.files.set(BACKUP, backup);
    await d.plugin.loadPluginData(true);
    assert.equal(await outcome(addPin(d)), "saved");
    assert.equal(await outcome(addPin(d, "Again.md")), "saved");
    assert.ok(has(d.disk(), "Again.md"));
    assert.equal(copies(d).length, backup ? 1 : 0);
  });
}

test("4: other formatting and key order, view state in the file, or an older updatedAt never refuse a save", async () => {
  const view = JSON.parse(S0) as PluginStore;
  if (view.bases[0]) view.bases[0].data.selectedPath = "Old.md";
  const older = JSON.parse(S0) as PluginStore;
  for (const entry of older.bases) entry.updatedAt -= 5;
  for (const [name, text] of [["view state", JSON.stringify(view)], ["older time", JSON.stringify(older)], ["key order", JSON.stringify(reordered(JSON.parse(S0)), null, 7)]] as const) {
    const direct = await started(text);
    assert.equal(await outcome(addPin(direct)), "saved", `${name} at startup`);
    const d = await started(S0);
    d.files.set(PRIMARY, text);
    await d.plugin.onExternalSettingsChange();
    await d.settle();
    d.written.length = 0;
    assert.equal(await outcome(addPin(d)), "saved", `${name} after a Sync call`);
    assert.equal(d.written.length, 1);
  }
  const silent = await started(S0);
  silent.files.set(PRIMARY, JSON.stringify(reordered(JSON.parse(S0)), null, 7));
  assert.equal(await outcome(addPin(silent)), "saved", "other formatting, never reported");
});

test("4: KBCC's own cut-short write is written again without a copy", async () => {
  const d = await started(S0);
  d.afterWrite.push(() => { d.files.set(PRIMARY, (d.files.get(PRIMARY) ?? "").slice(0, 600)); });
  assert.match(await outcome(addPin(d)), /could not be confirmed/);
  assert.equal(await outcome(addPin(d)), "saved");
  assert.deepEqual(copies(d), []);
});

test("4: KBCC's own write that landed but could not be read back is not called foreign", async () => {
  const d = await started(S0);
  let own = "";
  d.afterWrite.push(() => { own = d.files.get(PRIMARY) ?? ""; d.files.set(PRIMARY, own.slice(0, 600)); });
  assert.match(await outcome(addPin(d)), /could not be confirmed/);
  d.files.set(PRIMARY, own);
  assert.equal(await outcome(addPin(d, "Next.md")), "saved");
  assert.equal(d.written.length, 2, "one write each: no reload in between");
});

test("4: a write that throws after the bytes landed is repaired, not refused", async () => {
  const d = await started(S0);
  d.faults.saveThrows = true;
  assert.match(await outcome(addPin(d)), /older host/);
  await d.settle();
  assert.equal(d.plugin.isDataReadOnly(), false);
  assert.equal(pinned(d.disk()).includes("Local.md"), false, "the repair save reached disk");
});

// 5. Cut-short and unreadable files.
for (const point of ["before the check", "at the write"]) {
  test(`5: another device's cut-short file that lands ${point} is kept as an exact copy and the save works`, async () => {
    const d = await started(S0);
    const torn = edited(S0).slice(0, 700);
    if (point === "at the write") d.atWrite.push(torn); else d.files.set(PRIMARY, torn);
    assert.equal(await outcome(addPin(d)), "saved");
    await d.settle();
    assert.ok(has(d.disk(), "Local.md"));
    assert.deepEqual(copies(d).map((path) => d.files.get(path)), [torn]);
  });
}

test("5: if that copy cannot be kept the save is refused, the file stays, and a later save works", async () => {
  const d = await started(S0);
  const torn = edited(S0).slice(0, 700);
  d.files.set(PRIMARY, torn);
  d.faults.write = (path) => path.includes("corrupt-");
  assert.match(await outcome(addPin(d)), /damaged and a copy of it could not be kept/);
  assert.equal(d.files.get(PRIMARY), torn);
  assert.equal(d.plugin.isDataReadOnly(), false);
  d.faults.write = undefined;
  assert.equal(await outcome(addPin(d)), "saved");
});

test("5: a file that exists but cannot be read is not written over", async () => {
  const d = await started(S0);
  const remote = edited(S0);
  d.files.set(PRIMARY, remote);
  let failing = true;
  d.faults.read = (path) => failing && path === PRIMARY;
  assert.match(await outcome(addPin(d)), /could not be read/);
  assert.equal(d.files.get(PRIMARY), remote);
  failing = false;
  assert.match(await outcome(addPin(d)), REFUSED);
});

// 6. The reload's own write.
test("6: a second file that lands before the reload writes is merged too, and that merge reaches disk", async () => {
  for (const atWrite of [false, true]) {
    const d = await started(S0);
    assert.equal(await outcome(addPin(d)), "saved");
    const first = edited(S0); // lacks Local.md, so the reload must write
    const second = edited(first, "base-b", "Second.md");
    d.files.set(PRIMARY, first);
    if (atWrite) d.atWrite.push(second);
    let armed = !atWrite;
    d.watch.start = (kind, path) => { if (armed && kind === "write" && path === BACKUP) { armed = false; d.files.set(PRIMARY, second); } };
    await d.plugin.onExternalSettingsChange();
    await d.settle();
    for (const store of [d.disk(), d.seam.store]) {
      for (const note of ["Local.md", "Remote.md", "Second.md"]) assert.ok(has(store, note), `${note}, at the write: ${atWrite}`);
    }
    assert.equal(d.plugin.isDataReadOnly(), false);
  }
});

test("6: a file rewritten without end stops after three refused writes; the next save after it calms down writes everything", async () => {
  const d = await started(S0);
  assert.equal(await outcome(addPin(d)), "saved");
  d.written.length = 0;
  let latest = S0;
  let count = 0;
  d.watch.start = (kind, path) => {
    if (kind !== "write" || path !== BACKUP || count >= 60) return;
    count += 1;
    latest = edited(latest, "base-b", `R${count}.md`);
    d.files.set(PRIMARY, latest);
  };
  d.files.set(PRIMARY, latest = edited(latest));
  await d.plugin.onExternalSettingsChange();
  await d.settle();
  assert.ok(count >= 3 && count < 10, `the reload ended (${count} rewrites)`);
  assert.equal(d.written.length, 0, "nothing was written over an unread file");
  assert.equal(d.plugin.isDataReadOnly(), false);
  assert.ok(has(d.seam.store, "Local.md") && has(d.seam.store, "R3.md"), "the merge is kept in memory");
  assert.ok(Notice.messages.some((message) => /keeps changing/.test(message)), "the user is told");
  d.watch.start = undefined;
  assert.equal(await outcome(addPin(d, "Later.md")), "saved");
  for (const note of ["Local.md", "Later.md", "Remote.md", "R3.md"]) assert.ok(has(d.disk(), note), note);
});

test("6: with an open view, the reload's own clean-up save also stops while the file keeps changing", async () => {
  const d = await started(S0);
  const view = Object.create(EntVaultCommandCenterView.prototype) as { reload: () => Promise<void> };
  view.reload = async () => {};
  d.app.workspace.getLeavesOfType = () => [{ view }];
  assert.equal(await outcome(addPin(d)), "saved");
  // Every arriving file holds a duplicate pin, which the clean-up wants to save.
  const doubled = (text: string, note: string): string => {
    const store = JSON.parse(text) as PluginStore;
    for (const entry of store.bases) entry.data.pinnedPaths = ["Old.md", "Old.md"];
    return edited(JSON.stringify(store), "base-a", note);
  };
  let latest = doubled(S0, "Remote.md");
  let count = 0;
  d.watch.start = (kind, path) => {
    if (kind !== "write" || path !== BACKUP || count >= 60) return;
    count += 1;
    latest = doubled(latest, `R${count}.md`);
    d.files.set(PRIMARY, latest);
  };
  d.files.set(PRIMARY, latest);
  d.written.length = 0;
  await d.plugin.onExternalSettingsChange();
  await d.settle();
  assert.ok(count >= 3 && count < 10, `the reload ended (${count} rewrites)`);
  assert.equal(d.written.length, 0);
  assert.equal(d.plugin.isDataReadOnly(), false);
});

test("4: a store too deeply nested to compare never stops the plugin from loading", async () => {
  const text = `${S0.slice(0, -1)},"deep":${"[".repeat(9000)}${"]".repeat(9000)}}`;
  const d = device(text);
  await d.plugin.loadPluginData(true);
  await outcome(addPin(d));
  if (d.plugin.isDataReadOnly()) assert.equal(d.files.get(PRIMARY), text);
});

test("6: a reload that fails before the merge does not count its file as read", async () => {
  const d = await started(S0);
  const remote = edited(S0);
  d.files.set(PRIMARY, remote);
  const inner = d.plugin as unknown as { resolveExternalCaptureOutcome: (...values: unknown[]) => Promise<unknown> };
  const real = inner.resolveExternalCaptureOutcome.bind(d.plugin);
  inner.resolveExternalCaptureOutcome = async () => { inner.resolveExternalCaptureOutcome = real; throw new Error("simulated failure"); };
  await assert.rejects(d.plugin.onExternalSettingsChange(), /simulated failure/);
  assert.match(await outcome(addPin(d)), REFUSED);
  assert.equal(d.files.get(PRIMARY), remote);
});

// 7. Startup, replacement and quitting.
const V16 = JSON.stringify({ ...JSON.parse(S0) as object, version: 16 });
test("7: a file that lands before the startup migration write is kept; read-only, and a later Sync call recovers", async () => {
  const d = device(V16);
  const remote = edited(S0);
  Notice.messages.length = 0;
  d.watch.start = (kind, path) => { if (kind === "write" && path === BACKUP) { d.watch.start = undefined; d.files.set(PRIMARY, remote); } };
  await d.plugin.loadPluginData(true);
  await d.settle();
  assert.equal(d.files.get(PRIMARY), remote);
  assert.equal(d.plugin.isDataReadOnly(), true);
  assert.ok(Notice.messages.some((message) => /arrived while Knowledge Base Command Center was starting/.test(message)));
  await d.plugin.onExternalSettingsChange();
  await d.settle();
  assert.equal(d.plugin.isDataReadOnly(), false, "no App-wide lock was left behind");
  assert.equal(await outcome(addPin(d)), "saved");
  assert.ok(has(d.disk(), "Remote.md") && has(d.disk(), "Local.md"));
});

test("7: a file that lands at the startup write is merged once startup has finished", async () => {
  for (const [text, backup] of [[V16, null], [S0.slice(0, 300), S0]] as const) {
    const d = device(text);
    if (backup) d.files.set(BACKUP, backup);
    d.atWrite.push(edited(S0));
    await d.plugin.loadPluginData(true);
    await d.settle();
    assert.ok(has(d.disk(), "Remote.md"));
    assert.equal(d.plugin.isDataReadOnly(), false);
  }
});

test("7: a replaced plugin instance: a file that lands during the handover is kept", async () => {
  const d = await started(S0);
  const old = addPin(d);
  while (d.written.length === 0) await new Promise((resolve) => setImmediate(resolve));
  d.plugin.onunload();
  const next = d.make();
  await next.loadPluginData(true);
  await old;
  const remote = edited(d.files.get(PRIMARY) ?? "");
  d.files.set(PRIMARY, remote);
  const add = () => next.mutate("Add", () => { next.data.pinnedPaths = [...next.data.pinnedPaths, "Next.md"]; });
  assert.match(await outcome(add()), REFUSED);
  await (next as unknown as { externalReloadPromise: Promise<void> | null }).externalReloadPromise;
  assert.equal(await outcome(add()), "saved");
  for (const note of ["Local.md", "Next.md", "Remote.md"]) assert.ok(has(d.disk(), note), note);
});

for (const how of ["unload", "quit", "hidden"]) {
  for (const point of ["before the check", "at the write"]) {
    test(`7: a Settings draft at ${how}, another device's file ${point}: neither is lost`, async () => {
      const globals = globalThis as Record<string, unknown>;
      const prior = { document: globals.document, window: globals.window };
      const page = { hidden: false };
      const listeners: Array<() => void> = [];
      globals.document = page;
      globals.window = { setTimeout: () => 1, clearTimeout: () => {} };
      try {
        const d = device(S0);
        const inner = d.plugin as unknown as Record<string, unknown>;
        inner.registerObsidianProtocolHandler = () => {};
        inner.registerDomEvent = (target: unknown, type: string, listener: () => void) => { if (target === page && type === "visibilitychange") listeners.push(listener); };
        await d.plugin.onload();
        d.slots.layoutReady?.();
        await d.settle();
        const tab = inner.settingsTab as { scheduleTextSave(): void };
        Object.assign(tab, { containerEl: { ownerDocument: { defaultView: globals.window } }, update: () => {} });
        if (point === "at the write") d.atWrite.push(edited(S0)); else d.files.set(PRIMARY, edited(S0));
        d.plugin.data.settings.workspaceSubtitle = "Typed draft";
        tab.scheduleTextSave();
        const waits: Promise<unknown>[] = [];
        if (how === "unload") d.plugin.onunload();
        else if (how === "quit") d.slots.quit?.({ addPromise: (promise) => { waits.push(promise); } });
        else { page.hidden = true; for (const listener of listeners) listener(); }
        // At quit Obsidian waits for this promise only.
        if (how === "quit") await Promise.all(waits); else await d.settle();
        const everywhere = [d.files.get(PRIMARY) ?? "", ...d.rescues];
        assert.ok(everywhere.some((content) => has(content, "Remote.md")), "the other device's edit is on disk");
        assert.ok(everywhere.some((content) => has(content, "Typed draft")), "the draft is on disk");
        if (point === "before the check") assert.ok(has(d.disk(), "Remote.md"), "the other device's file won");
      } finally {
        Object.assign(globals, prior);
      }
    });
  }
}

// 8. Both changes together, two devices.
test("8: two devices edit, their files cross at every point, and both end with the same content", async () => {
  for (const base of ["base-a", "base-b"] as const) {
    for (const point of ["before the check", "at the write", "just after"] as const) {
      const one = await started(S0);
      const two = await started(S0);
      if (base === "base-b") await two.plugin.switchKnowledgeBase("base-b");
      assert.equal(await outcome(two.plugin.mutate("Remote", () => { two.plugin.data.nextStudyPaths = ["Remote.md"]; })), "saved");
      const remote = two.files.get(PRIMARY) ?? "";
      if (point === "before the check") one.files.set(PRIMARY, remote);
      else if (point === "at the write") one.atWrite.push(remote);
      const result = await outcome(addPin(one));
      if (point === "just after") { one.files.set(PRIMARY, remote); void one.plugin.onExternalSettingsChange(); }
      await one.settle();
      assert.ok(has(one.disk(), "Remote.md") || rescued(one, "Remote.md"), `on this device, before anything syncs back: ${base}, ${point}`);
      if (result !== "saved") assert.match(result, REFUSED);
      for (let hop = 0; hop < 3; hop += 1) {
        for (const [from, to] of [[one, two], [two, one]] as const) {
          to.files.set(PRIMARY, from.files.get(PRIMARY) ?? "");
          await to.plugin.onExternalSettingsChange();
          await to.settle();
        }
      }
      const content = (d: Device) => d.disk().bases.map((entry) => [entry.id, entry.semanticHash]);
      assert.deepEqual(content(one), content(two), `${base}, ${point}`);
      const kept = (note: string) => has(one.disk(), note) || rescued(one, note) || rescued(two, note);
      assert.ok(kept("Remote.md"), `the other edit, ${base}, ${point}`);
      assert.ok(result !== "saved" || kept("Local.md"), `the saved edit, ${base}, ${point}`);
      assert.equal(one.plugin.isDataReadOnly() || two.plugin.isDataReadOnly(), false);
    }
  }
});
