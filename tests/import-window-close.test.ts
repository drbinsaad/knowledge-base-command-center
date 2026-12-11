import assert from "node:assert/strict";
import test from "node:test";
import { Modal, Notice, Setting } from "./support/obsidian-stub.ts";
import { canonicalJsonString } from "../src/model";
import { ExportImportCenterModal } from "../src/portability-modal";
import { PortfolioTransferModal } from "../src/portfolio-modal";
import { asHtmlElement, createFakeDom } from "./support/fake-dom";

/**
 * Stand-in for the Obsidian 1.15.1 host Modal. On the real host:
 * - the X is `div.modal-header-button` and its click calls `modal.close()`;
 * - Escape is handled by a window-level capture listener that runs before any
 *   listener on `modalEl` and calls `modal.close()` unless already prevented;
 * - an outside click calls `modal.close()` (Mac always; elsewhere only when
 *   `canDismiss()` allows it).
 * `close()` runs `onClose()` once. The support stub's close() does nothing, so
 * this file installs the host behaviour for its own tests only.
 */
type HostModal = {
  modalEl: HTMLElement;
  contentEl: HTMLElement;
  titleEl: HTMLElement;
  close(): void;
  onClose?(): void;
  canDismiss?(): boolean;
};

const hostClosed = new WeakSet<object>();
const stubClose = Object.getOwnPropertyDescriptor(Modal.prototype, "close");
Object.defineProperty(Modal.prototype, "close", {
  configurable: true,
  writable: true,
  value: function hostClose(this: HostModal): void {
    if (hostClosed.has(this)) return;
    hostClosed.add(this);
    this.onClose?.();
  },
});
test.after(() => {
  if (stubClose) Object.defineProperty(Modal.prototype, "close", stubClose);
});

function attachHostChrome(modal: HostModal): { pressX(): void; pressEscape(): void; clickOutside(mac: boolean): void } {
  const x = modal.modalEl.createDiv({ cls: "modal-header-button mod-raised clickable-icon" });
  x.addEventListener("click", () => modal.close());
  return {
    pressX: () => (x as unknown as { click(): void }).click(),
    pressEscape: () => {
      // The host keymap sees the key first, so KBCC cannot prevent it here.
      const event = { key: "Escape", defaultPrevented: false };
      if (!event.defaultPrevented) modal.close();
    },
    clickOutside: (mac) => {
      if (mac || typeof modal.canDismiss !== "function" || modal.canDismiss()) modal.close();
    },
  };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
}

type PortabilityHarness = HostModal & {
  busyAction: string | null;
  centerOpen: boolean;
  completionNotified: boolean;
  dataChanged: boolean;
  openedBaseId: string;
  pendingTimers: Set<number>;
  onComplete?: (changed: boolean) => void;
  render(): void;
  run(kind: string, action: () => Promise<void>): void;
};

function portabilityHarness(busyAction: string | null) {
  const dom = createFakeDom();
  const completions: boolean[] = [];
  const center = Object.create(ExportImportCenterModal.prototype) as PortabilityHarness;
  center.modalEl = asHtmlElement(dom.document.body.createDiv());
  center.contentEl = asHtmlElement(dom.document.body.createDiv());
  center.titleEl = asHtmlElement(dom.document.body.createDiv());
  center.busyAction = busyAction;
  center.centerOpen = true;
  center.completionNotified = false;
  center.dataChanged = false;
  center.openedBaseId = "";
  center.pendingTimers = new Set();
  Object.defineProperty(center, "onComplete", { value: (changed: boolean) => { completions.push(changed); } });
  center.render = () => {};
  return { center, completions, host: attachHostChrome(center) };
}

test("export/import center stays open for X, Escape and outside click while an import runs", () => {
  const { center, completions, host } = portabilityHarness("import");
  Notice.messages.length = 0;
  host.pressX();
  host.pressEscape();
  host.clickOutside(true);
  host.clickOutside(false);
  assert.equal(hostClosed.has(center), false, "a running import must keep its result window open");
  assert.deepEqual(completions, [], "no early completion report while the import runs");
  assert.equal(center.canDismiss?.(), false);
  assert.match(Notice.messages.at(-1) ?? "", /wait/iu);
});

test("export/import center closes normally once no action runs", () => {
  const { center, completions, host } = portabilityHarness(null);
  assert.equal(center.canDismiss?.() ?? true, true);
  host.pressX();
  assert.equal(hostClosed.has(center), true);
  assert.deepEqual(completions, [false]);
});

test("export/import center still closes itself after a running Undo finishes", async () => {
  const { center, completions } = portabilityHarness(null);
  const importedUndo = { label: "Merge Command Center portable export", directIndexPaths: ["Before.md"] };
  let undoCalls = 0;
  const withButtons = center as unknown as {
    completedImportUndoToken: string;
    panelEl: HTMLElement | null;
    plugin: { data: { undoStack: unknown[] }; undo(): Promise<void>; openPlaceholderResolutionQueue(): void };
    renderCompletedImport(value: object): void;
  };
  withButtons.panelEl = null;
  withButtons.completedImportUndoToken = canonicalJsonString(importedUndo);
  withButtons.plugin = {
    data: { undoStack: [importedUndo] },
    async undo(): Promise<void> { undoCalls += 1; },
    openPlaceholderResolutionQueue(): void {},
  };
  const prototype = Setting.prototype as unknown as Record<string, unknown>;
  const clicks: Record<string, () => void> = {};
  prototype.addButton = function addButton(this: unknown, configure: (button: object) => void): unknown {
    let label = "";
    const component = {
      setButtonText(value: string) { label = value; return component; },
      setDisabled() { return component; },
      setCta() { return component; },
      onClick(value: () => void) { clicks[label] = value; return component; },
    };
    configure(component);
    return this;
  };
  try {
    withButtons.renderCompletedImport({
      subjectCatalogImported: false,
      addedSubjects: 0,
      matchedSubjects: 0,
      unresolvedSubjects: 0,
      totalPlaceholders: 0,
      exactCandidatePlaceholders: 0,
    });
  } finally {
    Reflect.deleteProperty(prototype, "addButton");
  }
  clicks["Undo import"]?.();
  await settle();
  assert.equal(undoCalls, 1);
  assert.equal(hostClosed.has(center), true, "the window's own close after Undo must still happen");
  assert.deepEqual(completions, [true]);
});

type PortfolioHarness = HostModal & {
  busy: string | null;
  plan: unknown;
  typedConfirmation: string;
  render(): void;
  run(action: string, callback: () => Promise<void>): void;
  applyPlan(): Promise<void>;
};

function portfolioHarness(applied: string[]) {
  const dom = createFakeDom();
  const plugin = {
    app: {},
    getKnowledgeBases: () => [],
    async applyPortfolioImportPlan(): Promise<string[]> { applied.push("apply"); return []; },
  };
  const modal = new PortfolioTransferModal(plugin as never) as unknown as PortfolioHarness;
  modal.modalEl = asHtmlElement(dom.document.body.createDiv());
  modal.contentEl = asHtmlElement(dom.document.body.createDiv());
  modal.titleEl = asHtmlElement(dom.document.body.createDiv());
  modal.render = () => {};
  return { modal, host: attachHostChrome(modal) };
}

test("portfolio transfer stays open for X, Escape and outside click while it applies", () => {
  const { modal, host } = portfolioHarness([]);
  modal.busy = "apply";
  Notice.messages.length = 0;
  host.pressX();
  host.pressEscape();
  host.clickOutside(true);
  host.clickOutside(false);
  assert.equal(hostClosed.has(modal), false, "a running portfolio import must keep its window open");
  assert.equal(modal.canDismiss?.(), false);
  assert.match(Notice.messages.at(-1) ?? "", /wait/iu);
  modal.busy = null;
  assert.equal(modal.canDismiss?.() ?? true, true);
  host.pressX();
  assert.equal(hostClosed.has(modal), true);
});

test("portfolio transfer still closes itself when a running apply completes", async () => {
  const applied: string[] = [];
  const { modal } = portfolioHarness(applied);
  modal.plan = { synthetic: true };
  modal.typedConfirmation = "";
  modal.run("apply", () => modal.applyPlan());
  await settle();
  assert.deepEqual(applied, ["apply"]);
  assert.equal(hostClosed.has(modal), true);
});

test("both windows still close when their pop-out window goes away mid-action", () => {
  // Host 1.15.1: a pop-out's pagehide calls modal.onWindowClose(), whose base
  // version is close(). The window is gone, so the modal must really close.
  const pageHide = (modal: HostModal & { onWindowClose?(): void }): void => {
    if (typeof modal.onWindowClose === "function") modal.onWindowClose();
    else modal.close();
  };
  const { center, completions } = portabilityHarness("import");
  pageHide(center);
  assert.equal(hostClosed.has(center), true);
  assert.deepEqual(completions, [false], "the completion report is still sent once");
  const { modal } = portfolioHarness([]);
  modal.busy = "apply";
  pageHide(modal);
  assert.equal(hostClosed.has(modal), true);
});
