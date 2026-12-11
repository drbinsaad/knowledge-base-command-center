import assert from "node:assert/strict";
import test from "node:test";
import type { SettingDefinitionItem, SettingGroup } from "obsidian";
import { harness } from "./support/settings-text-harness.ts";

for (const readOnly of [false, true]) test(`New tab buttons is device-local, default off, readOnly=${readOnly}`, () => {
  const h = harness({ readOnly });
  const flatten = (items: SettingDefinitionItem[]): SettingDefinitionItem[] => items.flatMap(item =>
    "items" in item && item.items ? flatten(item.items) : [item]);
  const settings = flatten(h.tab.getSettingDefinitions());
  const index = settings.findIndex(item => "name" in item && item.name === "New tab buttons");
  assert.ok(index > 0, "New tab buttons row exists");
  const previous = settings[index - 1];
  assert.ok("name" in previous && previous.name === "Hover previews");
  const setting = settings[index];
  assert.ok("render" in setting && setting.render);
  const values: boolean[] = [];
  h.host.newTabButtons.setEnabled = value => { values.push(value); };
  let selected: boolean | undefined;
  let change: (value: boolean) => unknown = () => assert.fail("missing toggle handler");
  const control = {
    setValue(value: boolean) { selected = value; return this; },
    setDisabled(value: boolean) { assert.equal(value, false); return this; },
    onChange(callback: (value: boolean) => unknown) { change = callback; return this; },
  };
  setting.render({ settingEl: { addClass() {} }, addToggle(callback: (value: typeof control) => void) { callback(control); } } as never, {} as SettingGroup);
  assert.equal(selected, false);
  change(true); change(false);
  assert.deepEqual(values, [true, false]); assert.equal(h.saved.length, 0);
});
