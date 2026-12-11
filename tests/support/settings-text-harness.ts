import assert from "node:assert/strict";
import type { SettingDefinitionItem, SettingGroup } from "obsidian";
import { migrateData, type PluginData } from "../../src/model.ts";
import { EntCommandCenterSettingsTab } from "../../src/settings.ts";

export function timerWindow() {
  let next = 0;
  const callbacks = new Map<number, () => void>();
  const delays: number[] = [];
  const window = {
    setTimeout(callback: () => void, delay: number) {
      delays.push(delay);
      callbacks.set(++next, callback);
      return next;
    },
    clearTimeout(id: number) { callbacks.delete(id); },
  } as unknown as Window;
  return { window, callbacks, delays };
}

export async function settle(): Promise<void> {
  // All host operations below resolve in microtasks; no wall-clock timer is used.
  for (let i = 0; i < 20; i++) await Promise.resolve();
}

export class TextControl {
  value = "";
  disabled = false;
  dir = "";
  blurs = 0;
  change: ((value: string) => unknown) | undefined;
  readonly listeners = new Map<string, Array<(event: { key?: string }) => void>>();
  readonly inputEl = this;
  constructor(readonly ownerDocument: { defaultView: Window }) {}
  setPlaceholder() { return this; }
  setValue(value: string) { this.value = value; return this; }
  setDisabled(value: boolean) { this.disabled = value; return this; }
  onChange(callback: (value: string) => unknown) { this.change = callback; return this; }
  toggleClass() {}
  addEventListener(type: string, callback: (event: { key?: string }) => void) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(callback);
    this.listeners.set(type, listeners);
  }
  dispatch(type: string, key?: string) {
    for (const callback of this.listeners.get(type) ?? []) callback({ key });
  }
  blur() { this.blurs++; this.dispatch("blur"); }
  type(value: string) {
    // A disabled native input cannot emit a user edit.
    if (this.disabled) return;
    this.value = value;
    this.change?.(value);
  }
}

// Unrelated controls still execute their renderer, but never their callbacks.
class OtherControl {
  readonly selectEl = { addClass() {} };
  readonly buttonEl = { addClass() {} };
  setLimits() { return this; }
  setValue() { return this; }
  setDisabled() { return this; }
  setButtonText() { return this; }
  setIcon() { return this; }
  setTooltip() { return this; }
  setCta() { return this; }
  setWarning() { return this; }
  addOption() { return this; }
  addOptions() { return this; }
  onChange() { return this; }
  onClick() { return this; }
}

export function harness(options: {
  profile?: "generic" | "ent-clinical";
  readOnly?: boolean;
  settings?: Partial<PluginData["settings"]>;
  orphaned?: number;
} = {}) {
  const data = migrateData(null);
  Object.assign(data.settings, {
    setupComplete: true,
    workspaceMode: options.profile ?? "generic",
  }, options.settings);
  const timers = timerWindow();
  const state = { epoch: 1, generation: 0, unloaded: false, attempts: 0, refreshes: 0, updates: 0, compensations: 0 };
  const saved: PluginData[] = [];
  const host = {
    newTabButtons: { enabled: false, setEnabled(_value: boolean) {} },
    app: {
      vault: { configDir: ".obsidian", getAllLoadedFiles: () => [], getMarkdownFiles: () => [] },
      metadataCache: { getFileCache: () => null },
    },
    data,
    dataCompatibilityWarning: "",
    isDataReadOnly: () => options.readOnly ?? false,
    getKnowledgeBases: () => [{ id: "base-a", data }],
    getActiveKnowledgeBaseId: () => "base-a",
    getDataEpoch: () => state.epoch,
    getExternalChangeGeneration: () => state.generation,
    getIndexRecords: () => [],
    getLibraries: () => [],
    librarySubjectCount: () => 0,
    getTemplateFiles: () => [],
    getIndexGroups: () => [],
    getFollowUpCategories: () => [],
    getShortCommandNames: () => false,
    setShortCommandNames: (_on: boolean) => {},
    countOrphanedByPrimaryFolderChange: () => 0,
    countOrphanedByProposalFolderChange: () => options.orphaned ?? 0,
    savePluginData: async (saveOptions?: { finishAfterUnload?: boolean }) => {
      state.attempts++;
      // KBCC refuses to queue any new save once unloaded.
      if (state.unloaded) throw new Error("This plugin instance was unloaded before its operation could start.");
      // KBCC queues savePluginDataOperation on barrier.logicalTail.then(...),
      // so its unloaded check runs at least one microtask after the call. A
      // Settings draft flush queued while loaded may still finish (T22).
      await Promise.resolve();
      if (state.unloaded && saveOptions?.finishAfterUnload !== true) {
        throw new Error("This plugin instance was unloaded before the change could be saved.");
      }
      saved.push(structuredClone(host.data));
    },
    // No rejected semantic head exists when unload rejects before any write.
    saveCompensatingRollback: async () => { state.compensations++; },
    markPersistenceUncertain: (message: string) => { throw new Error(message); },
    refreshViews: async () => { state.refreshes++; },
  };
  const tab = new EntCommandCenterSettingsTab(host.app as never, host as never);
  const ownerDocument = { defaultView: timers.window };
  Object.assign(tab.containerEl, { ownerDocument });
  const controls = new Map<string, TextControl[]>();
  function render() {
    controls.clear();
    function walk(items: SettingDefinitionItem[]) {
      for (const item of items) {
        if ("items" in item && item.items) walk(item.items);
        if (!("render" in item) || !item.render) continue;
        const row = {
          settingEl: { addClass() {}, querySelector: () => controls.get(item.name)?.[0] },
          setDesc() { return this; },
          addText(callback: (text: TextControl) => void) {
            const control = new TextControl(ownerDocument);
            callback(control);
            const list = controls.get(item.name) ?? [];
            list.push(control);
            controls.set(item.name, list);
            return this;
          },
          addButton(callback: (control: OtherControl) => void) { callback(new OtherControl()); return this; },
          addExtraButton(callback: (control: OtherControl) => void) { callback(new OtherControl()); return this; },
          addDropdown(callback: (control: OtherControl) => void) { callback(new OtherControl()); return this; },
          addSlider(callback: (control: OtherControl) => void) { callback(new OtherControl()); return this; },
          addToggle(callback: (control: OtherControl) => void) { callback(new OtherControl()); return this; },
        };
        item.render(row as never, {} as SettingGroup);
      }
    }
    walk(tab.getSettingDefinitions());
  }
  tab.update = () => { state.updates++; render(); };
  render();
  return {
    tab, host, data, state, saved, timers, controls, ownerDocument, render,
    box(name: string) {
      const list = controls.get(name);
      assert.equal(list?.length, 1, `one rendered text box for ${name}`);
      return list[0];
    },
    async fireTimers() {
      for (const [id, callback] of [...timers.callbacks]) {
        timers.callbacks.delete(id);
        callback();
      }
      await settle();
    },
  };
}
