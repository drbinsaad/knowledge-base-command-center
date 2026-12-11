import assert from "node:assert/strict";
import test from "node:test";
import { Plugin, type Command, type SettingDefinitionItem, type SettingGroup } from "obsidian";
import EntVaultCommandCenterPlugin from "../src/main.ts";
import { EntVaultCommandCenterView } from "../src/view.ts";
import { migrateData } from "../src/model.ts";
import { harness } from "./support/settings-text-harness.ts";
import { renameCommandPrefix, SHORT_COMMAND_NAMES_KEY } from "../src/short-command-names.ts";

const LONG = "Knowledge Base Command Center";
const MANIFEST = { id: "ent-vault-command-center", name: LONG, version: "0.27.3" };

/**
 * Obsidian 1.15.1 Plugin.addCommand: prefixes the id and the name, stores the
 * SAME object in the app registry and returns it. A later change of its name
 * is what the command list then shows.
 */
function useHostAddCommand(t: { after(fn: () => void): void }): Map<string, Command> {
  const registry = new Map<string, Command>();
  const proto = Plugin.prototype as unknown as { addCommand: (command: Command) => Command };
  const original = proto.addCommand;
  proto.addCommand = function (this: { manifest: typeof MANIFEST }, command: Command): Command {
    command.id = `${this.manifest.id}:${command.id}`;
    command.name = `${this.manifest.name}: ${command.name}`;
    registry.set(command.id, command);
    return command;
  };
  t.after(() => { proto.addCommand = original; });
  return registry;
}

function loadedPlugin(local: Map<string, unknown>) {
  const app = {
    vault: {
      configDir: ".obsidian",
      getMarkdownFiles: () => [],
      getAllLoadedFiles: () => [],
      getAbstractFileByPath: () => null,
      on: () => ({ unsubscribe: () => {} }),
    },
    workspace: { getLeavesOfType: () => [], onLayoutReady: () => {} },
    metadataCache: { getFileCache: () => null, resolvedLinks: {}, on: () => ({ unsubscribe: () => {} }) },
    fileManager: {},
    loadLocalStorage: (key: string) => structuredClone(local.get(key) ?? null),
    saveLocalStorage: (key: string, value: unknown) => { local.set(key, structuredClone(value)); },
  };
  const plugin = new EntVaultCommandCenterPlugin(app as never, MANIFEST as never);
  (plugin as unknown as { loadedData: unknown }).loadedData = { settings: { workspaceMode: "generic", setupComplete: true } };
  Object.assign(plugin, { registerObsidianProtocolHandler: () => {} });
  return plugin as EntVaultCommandCenterPlugin & { setShortCommandNames(on: boolean): void; getShortCommandNames(): boolean };
}

const names = (registry: Map<string, Command>) => [...registry.values()].map((command) => command.name);

test("switch off (no saved value): command names are exactly as today", async (t) => {
  const registry = useHostAddCommand(t);
  const plugin = loadedPlugin(new Map());
  await plugin.onload();
  assert.ok(registry.size >= 40, `registered ${registry.size}`);
  for (const name of names(registry)) assert.ok(name.startsWith(`${LONG}: `), name);
  assert.equal(registry.get("ent-vault-command-center:quick-entry")?.name, `${LONG}: Quick entry…`);
  plugin.onunload();
});

test("switch on: own commands read 'KBCC: …' on the same objects; ids unchanged", async (t) => {
  const registry = useHostAddCommand(t);
  const plugin = loadedPlugin(new Map([[SHORT_COMMAND_NAMES_KEY, true]]));
  await plugin.onload();
  const ids = [...registry.keys()];
  for (const name of names(registry)) assert.ok(name.startsWith("KBCC: ") && !name.includes(LONG), name);
  assert.equal(registry.get("ent-vault-command-center:quick-entry")?.name, "KBCC: Quick entry…");
  assert.deepEqual([...registry.values()].map((command) => command.id), ids);
  plugin.onunload();
  for (const name of names(registry)) assert.ok(name.startsWith(`${LONG}: `), `unload restores: ${name}`);
});

test("turning the switch on and off renames live, saves per device, and covers later Library commands", async (t) => {
  const registry = useHostAddCommand(t);
  const local = new Map<string, unknown>();
  const plugin = loadedPlugin(local);
  await plugin.onload();
  plugin.setShortCommandNames(true);
  assert.equal(local.get(SHORT_COMMAND_NAMES_KEY), true);
  assert.equal(registry.get("ent-vault-command-center:open-workspace")?.name, "KBCC: Open main page");
  // A command added later (for example a new Library) is shortened at once.
  plugin.addCommand({ id: "open-library-late", name: "Open late library", callback: () => {} });
  assert.equal(registry.get("ent-vault-command-center:open-library-late")?.name, "KBCC: Open late library");
  plugin.setShortCommandNames(false);
  assert.equal(local.get(SHORT_COMMAND_NAMES_KEY), null);
  for (const name of names(registry)) assert.ok(name.startsWith(`${LONG}: `), name);
  plugin.onunload();
});

test("odd command objects are left alone without an error", () => {
  const cases: unknown[] = [null, undefined, 5, {}, { name: 7 }, { name: "Other plugin: Do" }, { name: `${LONG}Quick` }];
  for (const value of cases) {
    const before = JSON.stringify(value);
    assert.doesNotThrow(() => renameCommandPrefix(value, LONG, true));
    assert.equal(JSON.stringify(value), before);
  }
  const frozen = Object.freeze({ id: "x", name: `${LONG}: Frozen` });
  assert.doesNotThrow(() => renameCommandPrefix(frozen, LONG, true));
  assert.equal(frozen.name, `${LONG}: Frozen`);
  const getterOnly = { get name() { return `${LONG}: Getter`; } };
  assert.doesNotThrow(() => renameCommandPrefix(getterOnly, LONG, true));
  const plain = { id: "y", name: `${LONG}: Quick entry…` };
  renameCommandPrefix(plain, LONG, true);
  assert.equal(plain.name, "KBCC: Quick entry…");
  renameCommandPrefix(plain, LONG, false);
  assert.equal(plain.name, `${LONG}: Quick entry…`);
});

test("the tab title is KBCC", () => {
  assert.equal(EntVaultCommandCenterView.prototype.getDisplayText.call({}), "KBCC");
});

test("settings show 'Short command names', off by default, and the toggle calls the host", () => {
  const h = harness({ readOnly: true });
  const calls: boolean[] = [];
  Object.assign(h.host, { getShortCommandNames: () => false, setShortCommandNames: (on: boolean) => { calls.push(on); } });
  const flatten = (items: SettingDefinitionItem[]): SettingDefinitionItem[] => items.flatMap((item) =>
    "items" in item && item.items ? flatten(item.items) : [item]);
  const setting = flatten(h.tab.getSettingDefinitions()).find((item) => "name" in item && item.name === "Short command names");
  assert.ok(setting && "render" in setting && setting.render);
  let value: boolean | undefined;
  let disabled = false;
  let change: ((on: boolean) => unknown) | undefined;
  const toggle = {
    setValue(next: boolean) { value = next; return this; },
    setDisabled(next: boolean) { disabled = next; return this; },
    onChange(callback: (on: boolean) => unknown) { change = callback; return this; },
  };
  setting.render({ settingEl: { addClass() {} }, addToggle(callback: (control: typeof toggle) => void) { callback(toggle); } } as never, {} as SettingGroup);
  assert.equal(value, false);
  assert.equal(disabled, false, "a per-device display choice is not blocked by read-only data");
  change?.(true);
  assert.deepEqual(calls, [true]);
});

test("an odd saved value loads as off, and nothing is added to data.json", async (t) => {
  for (const odd of ["true", 1, {}, false]) {
    const registry = useHostAddCommand(t);
    const plugin = loadedPlugin(new Map([[SHORT_COMMAND_NAMES_KEY, odd]]));
    await plugin.onload();
    for (const name of names(registry)) assert.ok(name.startsWith(`${LONG}: `), `${JSON.stringify(odd)}: ${name}`);
    plugin.onunload();
  }
  assert.equal((migrateData(null).settings as unknown as Record<string, unknown>).shortCommandNames, undefined);
});

test("an unreadable saved value starts KBCC normally with the switch off", async (t) => {
  const registry = useHostAddCommand(t);
  const plugin = loadedPlugin(new Map());
  Object.assign(plugin.app, { loadLocalStorage: () => { throw new Error("storage unavailable"); } });
  await plugin.onload();
  assert.ok(registry.size >= 40);
  for (const name of names(registry)) assert.ok(name.startsWith(`${LONG}: `), name);
  plugin.onunload();
});

test("a failed save still renames the commands for this session, without an error", async (t) => {
  const registry = useHostAddCommand(t);
  const plugin = loadedPlugin(new Map());
  await plugin.onload();
  Object.assign(plugin.app, { saveLocalStorage: () => { throw new Error("storage full"); } });
  const warn = t.mock.method(console, "warn", () => {});
  assert.doesNotThrow(() => plugin.setShortCommandNames(true));
  assert.equal(plugin.getShortCommandNames(), true);
  for (const name of names(registry)) assert.ok(name.startsWith("KBCC: "), name);
  assert.equal(warn.mock.callCount(), 1);
  assert.doesNotMatch(String(warn.mock.calls[0]?.arguments.join(" ")), /storage full/, "fixed label only");
  plugin.onunload();
});
