import assert from "node:assert/strict";
import test from "node:test";
import { createKnowledgeBaseEntry, migrateData, type PluginStore } from "../src/model.ts";
import { EMPTY_PORTABLE_SELECTION } from "../src/portability.ts";
import { createPortfolioExport } from "../src/portfolio.ts";
import {
  Notice, PRIMARY, edited, has, outcome, seed, started, type Device,
} from "./support/shared-queue-host.ts";

// T53: hosts that behave unlike Obsidian 1.15.1, and the two writers that do
// more than one save: portfolio import and stable subject ID allocation.
// Synthetic data only.

const S0 = seed();
const REFUSED = /change from another device arrived just before this edit was saved/;
const addPin = (d: Device, path: string) => d.plugin.mutate("Add", () => { d.plugin.data.pinnedPaths = [...d.plugin.data.pinnedPaths, path]; });
const kept = (d: Device): string[] => [...d.files.keys()].filter((path) => /data\.json\.(bak-kept-|corrupt-)/.test(path));

/** A repeatable stand-in for chance. */
function random(seedValue: number): (limit: number) => number {
  let state = seedValue;
  return (limit) => { state = (state * 48271) % 2147483647; return state % limit; };
}
const ORDERS: Array<[string, () => (waiting: number) => number]> = [
  ["newest first", () => (waiting) => waiting - 1],
  ...[1, 7, 99].map((value): [string, () => (waiting: number) => number] => [`random order ${value}`, () => random(value)]),
];

/** Saves of every ordinary kind, one after another; `pause` runs after each. */
async function ordinaryUse(d: Device, pause: () => Promise<void> = async () => {}): Promise<string[]> {
  const results: string[] = [];
  const save = async (work: () => Promise<unknown>) => { results.push(await outcome(work())); await pause(); };
  for (let round = 0; round < 4; round += 1) {
    await save(() => addPin(d, `Local-${round}.md`));
    d.plugin.data.settings.workspaceSubtitle = `Typed ${round}`;
    await save(() => d.plugin.savePluginData({ finishAfterUnload: true }));
    await save(() => d.plugin.renameKnowledgeBase("base-b", `Beta ${round}`));
    await save(() => d.plugin.undo());
    await d.settle();
  }
  return results;
}
function assertQuiet(d: Device, results: string[]): void {
  assert.deepEqual(results.filter((result) => result !== "saved"), [], "no save is refused");
  assert.equal(d.plugin.isDataReadOnly(), false);
  assert.deepEqual(Notice.messages.filter((message) => !/^(Undid|Redid):/.test(message)), []);
  assert.deepEqual(kept(d), [], "no copy is kept of KBCC's own file");
  assert.equal(d.rescues.length, 0);
  // The last change of each round wins, and each undo takes back that round's added item.
  assert.ok(has(d.disk(), "Typed 3") && has(d.disk(), "Beta 3"));
  assert.deepEqual(d.disk().bases.find((entry) => entry.id === "base-a")?.data.pinnedPaths, ["Old.md"]);
}

for (const [name, pick] of ORDERS) {
  test(`a host without the queue order (${name}): ordinary saves are never refused`, async () => {
    const d = await started(S0);
    d.order.pick = pick();
    assertQuiet(d, await ordinaryUse(d));
  });

  test(`a host without the queue order (${name}): a file that landed before the check is still not lost`, async () => {
    const d = await started(S0);
    d.order.pick = pick();
    d.files.set(PRIMARY, edited(S0));
    assert.match(await outcome(addPin(d, "Local.md")), REFUSED);
    await d.settle();
    assert.equal(await outcome(addPin(d, "Local.md")), "saved");
    await d.settle();
    assert.ok(has(d.disk(), "Remote.md") && has(d.disk(), "Local.md"));
    assert.equal(d.plugin.isDataReadOnly(), false);
  });
}

test("a host that calls KBCC for its own saves: no refusal, loop, copy or read-only", async () => {
  const d = await started(S0);
  let calls = 0;
  d.watch.start = (kind, path) => {
    if (kind !== "write" || path !== PRIMARY) return;
    calls += 1;
    setImmediate(() => { void d.plugin.onExternalSettingsChange(); });
  };
  // A report from the host starts a reload; the next save waits for it, as a person would.
  const results = await ordinaryUse(d, d.settle);
  assert.ok(calls >= results.length, `calls: ${calls}`);
  assert.ok(calls <= results.length * 2, `no save loop: ${calls} writes for ${results.length} saves`);
  assertQuiet(d, results);
});

function portfolioPlan(d: Device) {
  const source = migrateData(null);
  source.settings.workspaceName = "Source";
  source.indexGroupOrder = ["Imported heading"];
  source.portableIndex.groups = [{ id: "imported-heading", title: "Imported heading", order: 0 }];
  const entry = createKnowledgeBaseEntry(source, "base-source", 50);
  const bundle = createPortfolioExport(
    [{ entry, records: [], selection: { ...EMPTY_PORTABLE_SELECTION, index: true } }],
    "2026-08-11T00:00:00.000Z",
    d.plugin.getVaultId(),
  );
  return d.plugin.createPortfolioImportPlan(bundle, [{ sourceBaseId: entry.id, destination: { kind: "existing", baseId: "base-a" }, mode: "replace" }]);
}
const importIt = (d: Device) => {
  const plan = portfolioPlan(d);
  return d.plugin.applyPortfolioImportPlan(plan, plan.confirmationPhrase);
};

test("portfolio import: a file that landed before the check is kept, and a new plan applies both", async () => {
  const d = await started(S0);
  const remote = edited(S0);
  d.files.set(PRIMARY, remote);
  assert.match(await outcome(importIt(d)), REFUSED);
  assert.equal(d.files.get(PRIMARY), remote, "nothing was written over the unread file");
  await d.settle();
  assert.ok(has(d.disk(), "Remote.md"));
  assert.equal(await outcome(importIt(d)), "saved");
  await d.settle();
  assert.ok(has(d.disk(), "Imported heading") && has(d.disk(), "Remote.md"));
  assert.equal(d.plugin.isDataReadOnly(), false);
});

test("portfolio import: a file that lands at the write is merged or rescued, never dropped", async () => {
  const d = await started(S0);
  d.atWrite.push(edited(S0));
  assert.equal(await outcome(importIt(d)), "saved");
  await d.settle();
  assert.ok(has(d.disk(), "Imported heading"));
  assert.ok(has(d.disk(), "Remote.md") || d.rescues.some((content) => has(content, "Remote.md")));
  assert.equal(d.plugin.isDataReadOnly(), false);
});

const exportStudy = (d: Device) => d.plugin.createPortfolioExport([{ baseId: "base-a", selection: { ...EMPTY_PORTABLE_SELECTION, study: true } }], "2026-08-12T00:00:00.000Z");
const subjects = (store: PluginStore) => store.bases.find((entry) => entry.id === "base-a")?.data.portableIndex.subjects.map((subject) => subject.id) ?? [];

test("subject ID allocation: a file that landed before the check is kept, the export is refused, a retry has both", async () => {
  const d = await started(S0);
  const remote = edited(S0);
  d.files.set(PRIMARY, remote);
  assert.match(await outcome(exportStudy(d)), REFUSED);
  assert.equal(d.files.get(PRIMARY), remote);
  await d.settle();
  assert.ok(has(d.disk(), "Remote.md"));
  const bundle = await exportStudy(d);
  await d.settle();
  const id = bundle.packages[0]?.package.components.study?.pinnedSubjectIds[0] ?? "";
  assert.ok(id && subjects(d.disk()).includes(id), "the exported ID is on disk");
  assert.ok(has(d.disk(), "Remote.md"));
});

test("subject ID allocation: a file that lands at the write is merged and the exported ID stays", async () => {
  const d = await started(S0);
  d.atWrite.push(edited(S0));
  const bundle = await exportStudy(d);
  await d.settle();
  const id = bundle.packages[0]?.package.components.study?.pinnedSubjectIds[0] ?? "";
  assert.ok(id && subjects(d.disk()).includes(id));
  assert.ok(has(d.disk(), "Remote.md") || d.rescues.some((content) => has(content, "Remote.md")));
  assert.equal(d.plugin.isDataReadOnly(), false);
});
