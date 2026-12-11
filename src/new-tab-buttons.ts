import { App, EventRef, setIcon, WorkspaceLeaf } from "obsidian";

export const NEW_TAB_BUTTONS_KEY = "ent-vault-command-center.new-tab-buttons.v1";
const marker = "kbcc-new-tab-action";

export class NewTabButtons {
  private active = false;
  private listener?: EventRef;
  private observers = new Map<HTMLElement, MutationObserver>();

  constructor(private app: App, private actions: { openMain(): void; openQuickEntry(): void }) {}

  get enabled(): boolean { return this.active; }

  load(): void {
    try {
      this.active = typeof this.app.loadLocalStorage === "function" && this.app.loadLocalStorage(NEW_TAB_BUTTONS_KEY) === true;
    } catch { this.active = false; }
    if (this.active) this.start();
  }

  setEnabled(value: boolean): void {
    try {
      if (typeof this.app.saveLocalStorage === "function") this.app.saveLocalStorage(NEW_TAB_BUTTONS_KEY, value);
    } catch { /* Device storage may be unavailable. */ }
    this.active = value;
    if (value) this.start(); else this.stop();
  }

  private start(): void {
    if (this.listener) return;
    this.listener = this.app.workspace.on("layout-change", () => { if (this.enabled) this.scan(); });
    this.app.workspace.onLayoutReady(() => { if (this.enabled) this.scan(); });
  }

  private listFor(leaf: WorkspaceLeaf): HTMLElement | undefined {
    try {
      const view = leaf.view;
      if (typeof view?.getViewType !== "function" || view.getViewType() !== "empty") return;
      const root = view.containerEl;
      for (const list of root.querySelectorAll<HTMLElement>(".empty-state-action-list")) {
        const parent = list.parentElement;
        const state = parent?.parentElement;
        if (parent?.classList.contains("empty-state-container") && state?.classList.contains("empty-state") && root.contains(state)
          && Array.from(list.children).some(child => child.classList.contains("empty-state-action") && !child.classList.contains(marker))) return list;
      }
    } catch { /* An unfamiliar host page is left alone. */ }
  }

  private scan(): void {
    for (const [list, observer] of this.observers) {
      if (!list.isConnected) { observer.disconnect(); this.observers.delete(list); }
    }
    this.app.workspace.iterateAllLeaves(leaf => {
      try {
        const list = this.listFor(leaf);
        if (!list?.isConnected) return;
        if (!this.observers.has(list)) {
          const Observer = ((list.win ?? window) as Window & { MutationObserver?: typeof MutationObserver }).MutationObserver;
          if (typeof Observer !== "function") return;
          const observer = new Observer(() => { if (this.enabled) this.ensure(list, leaf); });
          observer.observe(list, { childList: true });
          this.observers.set(list, observer);
        }
        this.ensure(list, leaf);
      } catch { /* Host DOM support is optional. */ }
    });
  }

  private ensure(list: HTMLElement, leaf: WorkspaceLeaf): void {
    try {
      if (this.listFor(leaf) !== list) return;
      const labels = ["Knowledge base", "Quick entry"];
      const existing = list.querySelectorAll(`.${marker}`);
      if (existing.length === 2 && labels.every((label, index) => existing[index].getAttribute("aria-label") === label)) return;
      const create = (tag: "div" | "span", classes: string): HTMLElement => {
        const element = list.createEl(tag, { cls: classes });
        element.remove();
        return element;
      };
      const buttons = labels.map((label, index) => {
        const button = create("div", `text-icon-button tappable mod-pill empty-state-action ${marker}`);
        button.setAttribute("role", "button");
        button.setAttribute("tabindex", "0");
        button.setAttribute("aria-label", label);
        const icon = create("span", "text-button-icon");
        setIcon(icon, index ? "zap" : "library-big");
        const text = create("span", "text-button-label");
        text.textContent = label;
        button.append(icon, text);
        const activate = () => { if (index) this.actions.openQuickEntry(); else this.actions.openMain(); };
        button.addEventListener("click", activate);
        button.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); activate(); }
        });
        return button;
      });
      this.remove(list);
      list.prepend(...buttons);
    } catch {
      this.observers.get(list)?.disconnect();
      this.observers.delete(list);
      this.remove(list);
    }
  }

  private remove(root: HTMLElement): void {
    root.querySelectorAll(`.${marker}`).forEach(button => button.remove());
  }

  stop(): void {
    this.active = false;
    if (this.listener) this.app.workspace.offref(this.listener);
    this.listener = undefined;
    for (const [list, observer] of this.observers) { observer.disconnect(); this.remove(list); }
    this.observers.clear();
    this.app.workspace.iterateAllLeaves(leaf => {
      try { this.remove(leaf.view.containerEl); } catch { /* A closed leaf may have no container. */ }
    });
  }
}
