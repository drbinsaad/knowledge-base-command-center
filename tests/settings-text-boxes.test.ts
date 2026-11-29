import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { PluginData } from "../src/model.ts";
import { ConfirmModal } from "../src/modals.ts";
import { Notice } from "./support/obsidian-stub.ts";
import { harness, settle, timerWindow } from "./support/settings-text-harness.ts";

type Rule = "buffered" | "enter-or-blur" | "read-only";
type Entry = {
  name: string;
  field: keyof PluginData["settings"];
  rule: Rule;
  site: string;
  profile?: "generic" | "ent-clinical";
  refresh: boolean;
  emptyIgnored?: boolean;
  folder?: boolean;
  settings?: Partial<PluginData["settings"]>;
};
const live = (name: string, field: Entry["field"], extra: Partial<Entry> = {}): Entry => ({
  name, field, rule: "buffered", site: name, refresh: true, ...extra,
});
// Explicit inventory: helpers share one source call site, inline controls do not.
const inventory: Entry[] = [
  live("Command center name", "workspaceName", { rule: "read-only", refresh: false }),
  live("Protected indexed-notes folder", "primaryFolder", { rule: "read-only", refresh: false, profile: "ent-clinical" }),
  live("Header description", "workspaceSubtitle"),
  live("Index name", "indexLabel", { emptyIgnored: true }),
  live("Item singular", "itemSingular", { emptyIgnored: true }),
  live("Item plural", "itemPlural", { emptyIgnored: true }),
  live("Group name", "groupLabel", { emptyIgnored: true }),
  live("Folder grouping root", "primaryFolder", { site: "folderSetting", folder: true, profile: "generic" }),
  live("Default new-note folder", "defaultNoteFolder", { site: "folderSetting", folder: true }),
  live("Templates folder", "templatesFolder", { site: "folderSetting", folder: true }),
  live("Exports folder", "exportsFolder", { site: "folderSetting", folder: true, emptyIgnored: true }),
  live("Fixed attachment folder", "attachmentFolder", { refresh: false, folder: true, settings: { attachmentStorageMode: "fixed-folder" } }),
  live("Attachment marker", "attachmentMarker", { refresh: false, emptyIgnored: true, settings: { attachmentInsertionMode: "marker" } }),
  live("Attachment heading", "attachmentHeading", { refresh: false, emptyIgnored: true, settings: { attachmentInsertionMode: "heading" } }),
  live("Inbox folder", "proposalFolder", { rule: "enter-or-blur", site: "guardedFolderSetting", folder: true, emptyIgnored: true }),
  live("Inbox name", "inboxLabel", { emptyIgnored: true }),
  live("ID property", "idProperty", { site: "propertySetting" }),
  live("Group property", "groupProperty", { site: "propertySetting" }),
  live("Parent property", "parentProperty", { site: "propertySetting" }),
];
const profiles = ["generic", "ent-clinical"] as const;

for (const profile of profiles) {
  test(`inventory: ${profile} renders exactly the named text boxes with their saving rules`, async () => {
    const expected = inventory.filter((entry) => !entry.profile || entry.profile === profile);
    const h = harness({ profile });
    assert.equal([...h.controls.values()].flat().length, 18);
    assert.deepEqual([...h.controls.keys()].sort(), expected.map((entry) => entry.name).sort());
    for (const entry of expected) {
      const field = harness({ profile, settings: entry.settings });
      const box = field.box(entry.name);
      assert.equal(box.disabled, entry.rule === "read-only", entry.name);
      assert.equal(Boolean(box.change), entry.rule !== "read-only", entry.name);
      assert.equal(box.listeners.has("blur"), entry.rule !== "read-only", entry.name);
      assert.equal(box.listeners.has("keydown"), entry.rule !== "read-only", entry.name);
      box.type("01 Inbox/T19 draft");
      assert.equal(field.saved.length, 0, entry.name);
      assert.equal(field.timers.callbacks.size, entry.rule === "buffered" ? 1 : 0, entry.name);
      await field.fireTimers();
      assert.equal(field.saved.length, entry.rule === "buffered" ? 1 : 0, entry.name);
      if (entry.rule === "buffered") assert.equal(field.saved[0].settings[entry.field], "01 Inbox/T19 draft", entry.name);
      assert.equal(field.state.refreshes, entry.rule === "buffered" && entry.refresh ? 1 : 0, entry.name);
      assert.equal(field.state.updates, 0, entry.name);
    }
  });
}

test("inventory: source text-box call sites equal the explicit inventory", () => {
  const source = readFileSync(new URL("../src/settings.ts", import.meta.url), "utf8");
  const sites = new Set(inventory.map((entry) => entry.site));
  assert.equal(sites.size, 14);
  assert.equal((source.match(/\brow\.addText\s*\(/g) ?? []).length, sites.size);
});

for (const entry of inventory.filter((entry) => entry.rule === "buffered")) {
  test(`${entry.name}: twenty rendered edits coalesce into one save and the prescribed refresh`, async () => {
    const h = harness({ profile: entry.profile, settings: entry.settings });
    const box = h.box(entry.name);
    for (let i = 0; i < 20; i++) box.type(`Draft ${i}`);
    assert.equal(h.saved.length, 0);
    assert.equal(h.state.refreshes, 0);
    assert.equal(h.state.updates, 0);
    assert.equal(h.timers.callbacks.size, 1);
    assert.deepEqual(h.timers.delays, Array<number>(20).fill(600));
    await h.fireTimers();
    assert.equal(h.saved.length, 1);
    assert.equal(h.saved[0].settings[entry.field], "Draft 19");
    assert.equal(h.state.refreshes, Number(entry.refresh));
    assert.equal(h.state.updates, 0);
    box.blur();
    h.tab.hide();
    await h.fireTimers();
    assert.equal(h.saved.length, 1, "blur, hide and expired timers do not duplicate a save");
    box.type("Draft 19");
    await h.fireTimers();
    assert.equal(h.saved.length, 1, "unchanged text does not write again");
  });
  if (entry.emptyIgnored || entry.folder) {
    test(`${entry.name}: rejected input leaves persisted settings unchanged`, async () => {
      for (const value of [...(entry.emptyIgnored ? ["   "] : []), ...(entry.folder ? ["../outside"] : [])]) {
        const h = harness({ profile: entry.profile, settings: entry.settings });
        const baseline = structuredClone(h.data.settings);
        h.box(entry.name).type(value);
        h.box(entry.name).blur();
        await h.fireTimers();
        assert.deepEqual(h.data.settings, baseline);
        assert.equal(h.saved.length, 0);
        assert.equal(h.state.refreshes, 0);
        assert.equal(h.state.updates, 0);
      }
    });
  }
}

for (const action of ["Enter", "blur", "hide"] as const) {
  test(`buffered rendered draft commits immediately on ${action}`, async () => {
    const h = harness();
    const box = h.box("Header description");
    box.type("Latest description");
    box.dispatch("keydown", "Escape");
    assert.equal(h.saved.length, 0);
    if (action === "Enter") box.dispatch("keydown", "Enter");
    else if (action === "blur") box.blur();
    else h.tab.hide();
    await settle();
    assert.equal(h.saved.length, 1);
    assert.equal(h.saved[0].settings.workspaceSubtitle, "Latest description");
    assert.equal(h.state.refreshes, 1);
    assert.equal(h.state.updates, 0);
    assert.equal(box.blurs, action === "hide" ? 0 : 1);
    assert.equal(h.timers.callbacks.size, 0);
    await h.fireTimers();
    assert.equal(h.saved.length, 1);
  });
}

test("buffered pop-out draft schedules and clears only its owning window timer", async () => {
  const h = harness();
  const popout = timerWindow();
  h.ownerDocument.defaultView = popout.window;
  const box = h.box("Header description");
  assert.equal(box.ownerDocument.defaultView, popout.window);
  for (let i = 0; i < 20; i++) box.type(`Popout ${i}`);
  assert.equal(h.timers.callbacks.size, 0);
  assert.equal(popout.callbacks.size, 1);
  for (const callback of [...popout.callbacks.values()]) callback();
  await settle();
  assert.equal(popout.callbacks.size, 0);
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].settings.workspaceSubtitle, "Popout 19");
  assert.equal(h.state.refreshes, 1);
  assert.equal(h.state.updates, 0);
});

for (const stale of ["epoch", "generation", "replacement"] as const) {
  test(`Sync ${stale} invalidates a rendered buffered draft before its timer`, async () => {
    Notice.messages.length = 0;
    const h = harness();
    h.box("Header description").type("Stale draft");
    if (stale === "replacement") h.host.data = structuredClone(h.data);
    else h.state[stale]++;
    h.host.data.settings.workspaceSubtitle = "Synced description";
    await h.fireTimers();
    assert.equal(h.saved.length, 0);
    assert.equal(h.state.attempts, 0);
    assert.equal(h.state.refreshes, 0);
    assert.equal(h.state.updates, 1);
    assert.equal(h.box("Header description").value, "Synced description");
    assert.equal(Notice.messages.filter((message) => message.includes("synced data was replaced")).length, 1);
  });
}

for (const profile of profiles) {
  for (const readOnly of [false, true]) {
    test(`${profile}: read-only text boxes remain disabled (compatibility mode ${readOnly})`, async () => {
      const h = harness({ profile, readOnly });
      const baseline = structuredClone(h.data);
      for (const entry of inventory.filter((item) => (!item.profile || item.profile === profile) && (readOnly || item.rule === "read-only"))) {
        const box = h.box(entry.name);
        assert.equal(box.disabled, true, entry.name);
        box.type("Must not save");
        box.dispatch("keydown", "Enter");
        box.blur();
      }
      h.tab.hide();
      await h.fireTimers();
      assert.deepEqual(h.data, baseline);
      assert.equal(h.saved.length, 0);
      assert.equal(h.state.refreshes, 0);
      assert.equal(h.state.updates, 0);
    });
  }
}

for (const name of ["Fixed attachment folder", "Attachment marker", "Attachment heading"]) {
  test(`${name}: disabled outside its selected mode`, () => {
    const h = harness({ settings: { attachmentStorageMode: "obsidian", attachmentInsertionMode: "cursor" } });
    assert.equal(h.box(name).disabled, true);
  });
}

for (const profile of profiles) {
  for (const action of ["Enter", "blur"] as const) {
    test(`${profile}: Inbox folder saves once on ${action}, not while typing or when unchanged`, async () => {
      const h = harness({ profile, settings: { proposalFolder: "01 Inbox/Old" } });
      const box = h.box("Inbox folder");
      box.type("01 Inbox/New");
      await h.fireTimers();
      assert.equal(h.data.settings.proposalFolder, "01 Inbox/Old");
      assert.equal(h.saved.length, 0);
      assert.equal(h.state.refreshes, 0);
      assert.equal(h.state.updates, 0);
      if (action === "Enter") box.dispatch("keydown", "Enter");
      else box.blur();
      await settle();
      assert.equal(h.saved.length, 1);
      assert.equal(h.saved[0].settings.proposalFolder, "01 Inbox/New");
      assert.equal(h.state.refreshes, 1);
      assert.equal(h.state.updates, 1);
      assert.equal(box.blurs, 1);
      const updated = h.box("Inbox folder");
      updated.type("01 Inbox/New");
      updated.dispatch("keydown", "Enter");
      updated.blur();
      await h.fireTimers();
      assert.equal(h.saved.length, 1);
      assert.equal(h.state.refreshes, 1);
      assert.equal(h.state.updates, 1);
    });
  }
}

test("Inbox folder asks before orphaning notes and saves only after confirmation", async (t) => {
  const opened: ConfirmModal[] = [];
  t.mock.method(ConfirmModal.prototype, "open", function (this: ConfirmModal) { opened.push(this); });
  const h = harness({ orphaned: 2, settings: { proposalFolder: "Old Inbox" } });
  const box = h.box("Inbox folder");
  box.type("New Inbox");
  box.dispatch("keydown", "Enter");
  await settle();
  assert.equal(opened.length, 1);
  assert.equal(h.saved.length, 0);
  assert.equal(h.data.settings.proposalFolder, "Old Inbox");
  assert.equal(box.value, "Old Inbox");
  assert.equal(h.state.refreshes, 0);
  assert.equal(h.state.updates, 0);
  await (opened[0] as unknown as { onConfirm(): Promise<void> }).onConfirm();
  await settle();
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].settings.proposalFolder, "New Inbox");
  assert.equal(h.state.refreshes, 1);
  assert.equal(h.state.updates, 1);
});

for (const stale of ["epoch", "generation"] as const) {
  test(`Inbox folder refuses a stale ${stale} draft on Enter`, async () => {
    Notice.messages.length = 0;
    const h = harness({ settings: { proposalFolder: "Old Inbox" } });
    const box = h.box("Inbox folder");
    box.type("Stale Inbox");
    h.state[stale]++;
    h.data.settings.proposalFolder = "Synced Inbox";
    box.dispatch("keydown", "Enter");
    await settle();
    assert.equal(h.saved.length, 0);
    assert.equal(h.data.settings.proposalFolder, "Synced Inbox");
    assert.equal(h.state.refreshes, 0);
    assert.equal(h.state.updates, 0);
    assert.equal(Notice.messages.length, 1);
    assert.match(Notice.messages[0], /changed|reloaded|synced/);
  });
}

test("Inbox folder commits from a pop-out input without a timer or duplicate blur save", async () => {
  const h = harness({ settings: { proposalFolder: "Old Inbox" } });
  const popout = timerWindow();
  h.ownerDocument.defaultView = popout.window;
  const box = h.box("Inbox folder");
  box.type("Popout Inbox");
  assert.equal(h.saved.length, 0);
  box.dispatch("keydown", "Enter");
  await settle();
  assert.equal(box.blurs, 1);
  assert.equal(popout.callbacks.size, 0);
  assert.equal(h.timers.callbacks.size, 0);
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].settings.proposalFolder, "Popout Inbox");
  assert.equal(h.state.refreshes, 1);
  assert.equal(h.state.updates, 1);
});

test("Inbox folder rejects empty and invalid paths on Enter and blur", async () => {
  for (const value of ["", "../outside"]) {
    const h = harness({ settings: { proposalFolder: "Old Inbox" } });
    const box = h.box("Inbox folder");
    box.type(value);
    box.dispatch("keydown", "Enter");
    box.blur();
    await h.fireTimers();
    assert.equal(h.data.settings.proposalFolder, "Old Inbox");
    assert.equal(h.saved.length, 0);
    assert.equal(h.state.refreshes, 0);
    assert.equal(h.state.updates, 0);
  }
});

test("Inbox question dismissal retains the stored folder without saving", async (t) => {
  let questions = 0;
  t.mock.method(ConfirmModal.prototype, "open", () => { questions++; });
  const h = harness({ orphaned: 1, settings: { proposalFolder: "Old Inbox" } });
  const box = h.box("Inbox folder");
  box.type("New Inbox");
  box.blur();
  // Dismissal never calls onConfirm, and focus leaving again must not commit it.
  box.blur();
  h.tab.hide();
  await h.fireTimers();
  assert.equal(questions, 1);
  assert.equal(box.value, "Old Inbox");
  assert.equal(h.data.settings.proposalFolder, "Old Inbox");
  assert.equal(h.saved.length, 0);
  assert.equal(h.state.refreshes, 0);
  assert.equal(h.state.updates, 0);
});

test("Inbox folder does not commit a typed draft when Settings closes", async () => {
  const h = harness({ settings: { proposalFolder: "Old Inbox" } });
  h.box("Inbox folder").type("New Inbox");
  h.tab.hide();
  await h.fireTimers();
  assert.equal(h.saved.length, 0);
  assert.equal(h.data.settings.proposalFolder, "Old Inbox");
});

test("T22: a rendered draft typed just before plugin unload reaches disk", {
  todo: "T22: save a Settings draft typed just before the plugin shuts down",
}, async () => {
  const h = harness();
  const draft = "Description typed immediately before unload";
  h.box("Header description").type(draft);
  // Obsidian 1.15.1 desktop: Component.unload clean-ups remove the Settings
  // tab and hide it before onunload sets unloaded, all in the same tick (T22).
  h.tab.hide();
  h.state.unloaded = true;
  await settle();
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].settings.workspaceSubtitle, draft);
});

test("a timer that fires after plugin shut-down never writes", async () => {
  Notice.messages.length = 0;
  const h = harness();
  const draft = "Description typed immediately before unload";
  h.box("Header description").type(draft);
  assert.equal(h.saved.length, 0);
  assert.equal(h.timers.callbacks.size, 1);
  h.state.unloaded = true;
  await h.fireTimers();
  assert.equal(h.state.attempts, 1);
  assert.equal(h.saved.length, 0, "an unloaded plugin must not write");
  assert.ok(Notice.messages.some((message) => message.includes("prior value was restored")));
});
