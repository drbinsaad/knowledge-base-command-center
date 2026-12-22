import assert from "node:assert/strict";
import test from "node:test";
import { canonicalJsonString } from "../src/model.ts";
import {
  BACKUP, Notice, PRIMARY, TFile, copies, edited, has, newer, outcome, seed, started, type Device,
} from "./support/shared-queue-host.ts";

// T53, the rules added after the first build: the replaced file is kept on disk
// before the reload, a pending newer-version restore is not cancelled by KBCC's
// own file, a vault rename stops after a deferred reload, and a failed check
// during a reload defers instead of locking KBCC. Synthetic data only.

const S0 = seed();
const addPin = (d: Device, path = "Local.md") => d.plugin.mutate("Add", () => { d.plugin.data.pinnedPaths = [...d.plugin.data.pinnedPaths, path]; });
const same = (a: string, b: string): boolean => {
  try { return canonicalJsonString(JSON.parse(a)) === canonicalJsonString(JSON.parse(b)); } catch { return false; }
};
/** The file is somewhere on this device's disk: data.json, a kept copy or a rescue. */
const onDisk = (files: Map<string, string>, file: string): boolean => [...files.values()].some((content) => same(content, file));

test("a readable file replaced at the write is kept exactly before anything else happens", async () => {
  for (const remote of [edited(S0), newer(edited(S0))]) {
    const d = await started(S0);
    d.atWrite.push(remote);
    let kept = -1;
    d.watch.start = (kind, path) => { if (kept < 0 && kind === "write" && path.includes("data.json.bak-kept-")) kept = d.written.length; };
    await outcome(addPin(d));
    await d.settle();
    assert.equal(kept, 1, "kept after KBCC's one write and before any other");
    assert.deepEqual([...d.files].filter(([path, content]) => path.includes("data.json.bak-kept-") && content === remote).length, 1);
  }
});

test("app killed at any later step: the replaced file is still on disk", async () => {
  for (const remote of [edited(S0), newer(edited(S0))]) {
    const d = await started(S0);
    d.atWrite.push(remote);
    let kept = false;
    let lost = 0;
    let steps = 0;
    d.watch.start = () => {
      if (!kept) { kept = [...d.files].some(([path, content]) => path.includes("data.json.bak-kept-") && content === remote); return; }
      steps += 1;
      if (!onDisk(d.files, remote) && !has([...d.files.values()].join("\n"), "Remote.md")) lost += 1;
    };
    await outcome(addPin(d));
    await d.settle();
    assert.ok(steps > 0, "steps were watched");
    assert.equal(lost, 0);
  }
});

test("if the replaced file cannot be kept the user is told and it is still merged", async () => {
  const d = await started(S0);
  d.atWrite.push(edited(S0));
  d.faults.write = (path) => path.includes("data.json.bak-kept-");
  await outcome(addPin(d));
  await d.settle();
  assert.ok(has(d.disk(), "Remote.md"));
  assert.ok(Notice.messages.some((message) => /copy of it could not be kept/.test(message)));
});

/** Runs one save over a newer-version file and calls `at` when the host starts its n-th step. */
async function overNewer(step: number, at: (d: Device) => void): Promise<{ d: Device; future: string; reached: boolean }> {
  const d = await started(S0);
  const future = newer(edited(S0));
  d.atWrite.push(future);
  let count = 0;
  let reached = false;
  d.watch.start = () => {
    count += 1;
    // Obsidian's call follows a file that Sync has already written.
    if (count === step) { reached = true; queueMicrotask(() => at(d)); }
  };
  await outcome(addPin(d));
  await d.settle();
  return { d, future, reached };
}

test("Obsidian's own call at any step never cancels the restore of a newer-version file", async () => {
  const failed: number[] = [];
  let tried = 0;
  for (let step = 1; step < 60; step += 1) {
    const { d, future, reached } = await overNewer(step, (device) => { void device.plugin.onExternalSettingsChange(); });
    if (!reached) break;
    if (d.atWrite.length) continue; // that run never reached the write, so no file arrived
    tried += 1;
    if (!same(d.files.get(PRIMARY) ?? "", future) || !d.plugin.isDataReadOnly()) failed.push(step);
  }
  assert.ok(tried > 5, `steps tried: ${tried}`);
  assert.deepEqual(failed, []);
});

test("a second call right after the first never cancels that restore either", async () => {
  const failed: string[] = [];
  for (let step = 1; step < 30; step += 1) {
    for (const gap of [1, 2, 4]) {
      const d = await started(S0);
      const future = newer(edited(S0));
      d.atWrite.push(future);
      let count = 0;
      d.watch.start = () => {
        count += 1;
        if (count === step || count === step + gap) queueMicrotask(() => { void d.plugin.onExternalSettingsChange(); });
      };
      await outcome(addPin(d));
      await d.settle();
      if (d.atWrite.length) continue;
      if (!same(d.files.get(PRIMARY) ?? "", future) || !d.plugin.isDataReadOnly()) failed.push(`${step}+${gap}`);
    }
  }
  assert.deepEqual(failed, []);
});

test("a vault rename stops when the file keeps changing, stays pending, and is finished later", async () => {
  const d = await started(S0);
  let latest = S0;
  let count = 0;
  d.watch.start = (kind, path) => {
    if (kind !== "write" || path !== BACKUP || count >= 60) return;
    count += 1;
    latest = edited(latest, "base-b", `R${count}.md`);
    d.files.set(PRIMARY, latest);
  };
  d.seam.handleVaultRenameEvent(new TFile("New.md"), "Old.md");
  await d.seam.vaultRenameRepairQueue;
  await d.settle();
  assert.ok(count < 15, `the rename gave up (${count} rewrites)`);
  assert.equal(d.plugin.isDataReadOnly(), false);
  assert.equal((d.plugin as unknown as { pendingVaultRenames: unknown[] }).pendingVaultRenames.length, 1);
  d.watch.start = undefined;
  d.seam.handleVaultRenameEvent(new TFile("Other-new.md"), "Other-old.md");
  await d.seam.vaultRenameRepairQueue;
  await d.settle();
  assert.equal((d.plugin as unknown as { pendingVaultRenames: unknown[] }).pendingVaultRenames.length, 0);
  const pins = d.disk().bases.map((entry) => entry.data.pinnedPaths);
  assert.ok(pins.every((paths) => paths.includes("New.md") && !paths.includes("Old.md")), JSON.stringify(pins));
});

// The reload has to write here: the incoming file lacks the edit saved before it.
async function reloadWith(arrange: (d: Device) => void): Promise<Device> {
  const d = await started(S0);
  assert.equal(await outcome(addPin(d)), "saved");
  d.files.set(PRIMARY, edited(S0));
  arrange(d);
  d.written.length = 0;
  await d.plugin.onExternalSettingsChange();
  await d.settle();
  return d;
}
/** Fails reads of data.json during the reload's own check, `times` times. */
const failCheck = (times: number) => (d: Device): void => {
  let checking = false;
  let failed = 0;
  d.watch.start = (kind, path) => { if (kind === "write" && path === BACKUP) checking = true; };
  d.faults.read = (path) => {
    if (path !== PRIMARY || !checking || failed >= times) return false;
    failed += 1;
    return true;
  };
};

test("one failed read during a reload is tried again and the merge is saved", async () => {
  const d = await reloadWith(failCheck(1));
  assert.equal(d.plugin.isDataReadOnly(), false);
  assert.ok(has(d.disk(), "Remote.md") && has(d.disk(), "Local.md"));
});

test("a read that keeps failing during a reload defers the save and never locks KBCC", async () => {
  const d = await reloadWith(failCheck(1000));
  assert.equal(d.plugin.isDataReadOnly(), false);
  assert.equal(d.written.length, 0, "nothing was written over the unchecked file");
  assert.ok(Notice.messages.some((message) => /could not be checked/.test(message)));
  d.faults.read = undefined;
  d.watch.start = undefined;
  assert.equal(await outcome(addPin(d, "Later.md")), "saved");
  for (const note of ["Local.md", "Remote.md", "Later.md"]) assert.ok(has(d.disk(), note), note);
});

test("a damaged file that cannot be copied during a reload defers too", async () => {
  const torn = edited(S0).slice(0, 700);
  const d = await reloadWith((device) => {
    device.watch.start = (kind, path) => { if (kind === "write" && path === BACKUP) device.files.set(PRIMARY, torn); };
    device.faults.write = (path) => path.includes("corrupt-");
  });
  assert.equal(d.plugin.isDataReadOnly(), false);
  assert.equal(d.files.get(PRIMARY), torn);
  assert.deepEqual(copies(d), []);
  assert.ok(Notice.messages.some((message) => /could not be checked/.test(message)));
});

test("the limit of three, then a restart: every file that was replaced is still on disk", async () => {
  const d = await started(S0);
  let latest = S0;
  const remotes: string[] = [];
  const queue = () => {
    if (remotes.length >= 8) return;
    latest = edited(latest, "base-b", `R${remotes.length}.md`);
    remotes.push(latest);
    d.atWrite.push(latest);
    d.afterWrite.push(queue);
  };
  queue();
  await outcome(addPin(d));
  await d.settle();
  assert.equal(d.plugin.isDataReadOnly(), false);
  const landed = remotes.slice(0, remotes.length - d.atWrite.length);
  assert.ok(landed.length >= 3, `files that arrived: ${landed.length}`);
  const restarted = new Map(d.files);
  assert.deepEqual(landed.filter((file) => !onDisk(restarted, file)), []);
});

/** A save over a newer-version file; `armed` runs once, as the restore writes its backup. */
async function restoring(armed: (d: Device) => void): Promise<{ d: Device; future: string }> {
  const d = await started(S0);
  const future = newer(edited(S0));
  d.atWrite.push(future);
  let done = false;
  d.watch.start = (kind, path) => {
    if (done || kind !== "write" || path !== BACKUP || ![...d.files.keys()].some((file) => file.includes("data.json.bak-kept-"))) return;
    done = true;
    armed(d);
  };
  await outcome(addPin(d));
  await d.settle();
  assert.ok(done, "the restore was reached");
  return { d, future };
}
const callback = async (d: Device): Promise<void> => { await d.plugin.onExternalSettingsChange(); await d.settle(); };
/** data.json holds the newer file and an edit cannot replace it, now and after a restart. */
async function stillKept(d: Device, future: string): Promise<void> {
  assert.ok(same(d.files.get(PRIMARY) ?? "", future), "the newer file is back in data.json");
  assert.ok(d.plugin.isDataReadOnly());
  assert.notEqual(await outcome(addPin(d, "Later.md")), "saved");
  await d.settle();
  assert.ok(same(d.files.get(PRIMARY) ?? "", future));
  const restarted = await started(d.files.get(PRIMARY) ?? "");
  await restarted.settle();
  assert.ok(restarted.plugin.isDataReadOnly());
}

test("failed checks before the restore never forget a newer-version file", async () => {
  for (const failures of [1, 2]) {
    let left = failures;
    const { d, future } = await restoring((device) => {
      device.faults.read = (path) => path === PRIMARY && left > 0 && left-- > 0;
    });
    assert.equal(left, 0, "every planned failure happened");
    await callback(d);
    await stillKept(d, future);
  }
});

test("one bad callback read while the restore waits does not drop it", async () => {
  for (const bad of ["null", "undefined", "throw", "empty"]) {
    let used = false;
    const { d, future } = await restoring((device) => {
      const real = device.seam.loadData.bind(device.seam);
      device.seam.loadData = async () => {
        device.seam.loadData = real;
        used = true;
        if (bad === "throw") throw new Error("EIO");
        if (bad === "empty") return {};
        return bad === "null" ? null : undefined;
      };
      queueMicrotask(() => { void device.plugin.onExternalSettingsChange(); });
    });
    assert.ok(used, bad);
    await callback(d);
    await stillKept(d, future);
  }
});

test("a file that stays unreadable is retried without a loop and put back once reads work", async () => {
  const { d, future } = await restoring((device) => { device.faults.read = (path) => path === PRIMARY; });
  const rescues = d.rescues.length;
  for (let round = 0; round < 5; round += 1) await callback(d);
  assert.equal(d.written.length, 1, "only the first save wrote data.json");
  assert.equal(d.rescues.length, rescues);
  assert.ok(d.plugin.isDataReadOnly());
  d.faults.read = undefined;
  await callback(d);
  await stillKept(d, future);
});

test("a later file this version understands ends the wait and KBCC is writable again", async () => {
  const { d } = await restoring((device) => { device.faults.read = (path) => path === PRIMARY; });
  d.faults.read = undefined;
  d.files.set(PRIMARY, edited(S0, "base-b", "Compatible.md"));
  await callback(d);
  assert.equal(d.plugin.isDataReadOnly(), false);
  assert.equal(await outcome(addPin(d, "After.md")), "saved");
  await d.settle();
  assert.ok(has(d.disk(), "Compatible.md") && has(d.disk(), "After.md"));
});

test("a failed read as KBCC saves is logged, and a first save with no file is not", async () => {
  const logged: string[] = [];
  const real = console.error;
  console.error = (...args: unknown[]) => { logged.push(args.join(" ")); };
  try {
    const first = await started(null);
    await outcome(first.plugin.savePluginData());
    await first.settle();
    assert.deepEqual(logged, []);
    const d = await started(S0);
    const remote = edited(S0);
    d.atWrite.push(remote);
    let failed = false;
    d.faults.read = (path) => {
      if (failed || path !== PRIMARY || d.files.get(PRIMARY) !== remote) return false;
      failed = true;
      return true;
    };
    await outcome(addPin(d));
    await d.settle();
    assert.ok(failed, "the read at the write was the one that failed");
    assert.equal(logged.filter((line) => /could not read data\.json as it saved/.test(line)).length, 1);
  } finally {
    console.error = real;
  }
});
