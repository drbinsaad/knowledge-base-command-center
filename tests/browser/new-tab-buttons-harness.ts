import type { App } from "obsidian";
import { NewTabButtons } from "../../src/new-tab-buttons";

const leaves: Array<{ view: { getViewType(): string; containerEl: HTMLElement } }> = [];
function scene(id: string, type: string, nested = true) {
  const root = document.body.createEl("section"); root.id = id;
  const container = nested ? root.createDiv({ cls: "empty-state" }).createDiv({ cls: "empty-state-container" }) : root;
  container.createDiv({ cls: "empty-state-action-list" });
  leaves.push({ view: { getViewType: () => type, containerEl: root } });
}
scene("valid", "empty"); scene("wrong-type", "markdown"); scene("wrong-shape", "empty", false);
function rebuild() {
  for (const leaf of leaves) {
    const list = leaf.view.containerEl.querySelector<HTMLElement>(".empty-state-action-list")!;
    list.replaceChildren(...["New note", "New base"].map(label => {
      const button = list.createDiv();
      button.className = "text-icon-button tappable mod-pill empty-state-action";
      button.setAttribute("role", "button"); button.tabIndex = 0; button.setAttribute("aria-label", label);
      button.createSpan({ cls: "text-button-icon" });
      button.createSpan({ cls: "text-button-label", text: label });
      return button;
    }));
  }
}
rebuild();
const calls = [0, 0];
const listeners = new Set<() => void>();
const app = { loadLocalStorage: () => null, saveLocalStorage() {}, workspace: {
  iterateAllLeaves(callback: (leaf: typeof leaves[number]) => void) { leaves.forEach(callback); },
  on(_name: string, callback: () => void) { listeners.add(callback); return callback; },
  offref(callback: () => void) { listeners.delete(callback); },
  onLayoutReady(callback: () => void) { callback(); },
} };
const buttons = new NewTabButtons(app as unknown as App, { openMain: () => { calls[0]++; }, openQuickEntry: () => { calls[1]++; } });
buttons.load();
export const harness = { enable: (value: boolean) => buttons.setEnabled(value), rebuild, calls };
export type NewTabButtonsHarness = typeof harness;
Object.assign(window, { newTabButtonsHarness: harness });
