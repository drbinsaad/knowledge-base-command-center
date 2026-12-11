import assert from "node:assert/strict";
import test from "node:test";
import type { SettingDefinitionItem, SettingGroup } from "obsidian";
import { migrateData } from "../src/model.ts";
import { harness } from "./support/settings-text-harness.ts";

test("Open notes labels same-tab as Last note tab and preserves the saved value", () => {
  const saved = migrateData(null);
  saved.settings.openNoteBehavior = "same-tab";
  const loaded = migrateData(JSON.parse(JSON.stringify(saved)));
  assert.equal(loaded.settings.openNoteBehavior, "same-tab");
  const h = harness({ settings: loaded.settings });
  const flatten = (items: SettingDefinitionItem[]): SettingDefinitionItem[] => items.flatMap(item =>
    "items" in item && item.items ? flatten(item.items) : [item]);
  const setting = flatten(h.tab.getSettingDefinitions()).find(item => "name" in item && item.name === "Open notes");
  assert.ok(setting && "render" in setting && setting.render);
  let options: Record<string, string> = {};
  let selected = "";
  const control = {
    addOptions(value: Record<string, string>) { options = value; return this; },
    setValue(value: string) { selected = value; return this; },
    setDisabled() { return this; },
    onChange() { return this; },
  };
  setting.render({ settingEl: { addClass() {} }, addDropdown(callback: (value: typeof control) => void) { callback(control); } } as never, {} as SettingGroup);
  assert.equal(options["same-tab"], "Last note tab");
  assert.ok(!Object.values(options).includes("Current tab"));
  assert.equal(selected, "same-tab");
});
