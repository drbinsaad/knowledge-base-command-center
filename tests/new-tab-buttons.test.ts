import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import type { App } from "obsidian";
import { NEW_TAB_BUTTONS_KEY, NewTabButtons } from "../src/new-tab-buttons.ts";
import { createFakeDom, type FakeElement } from "./support/fake-dom.ts";

class Observer {
  static all: Observer[] = [];
  list?: FakeElement;
  previous: FakeElement[] = [];
  calls = 0;
  constructor(readonly callback: () => void) { Observer.all.push(this); }
  observe(list: FakeElement, options: MutationObserverInit) {
    assert.deepEqual(options, { childList: true });
    this.list = list;
    this.previous = [...list.children];
  }
  disconnect() { this.list = undefined; }
  static flush() {
    for (let turn = 0; turn < 10; turn++) {
      let changed = false;
      for (const observer of this.all) {
        const children = observer.list?.children;
        if (!children || (children.length === observer.previous.length && children.every((node, i) => node === observer.previous[i]))) continue;
        observer.previous = [...children];
        observer.calls++;
        observer.callback();
        changed = true;
      }
      if (!changed) return;
    }
    assert.fail("observer did not settle");
  }
}
function scene() {
  const dom = createFakeDom();
  const createElement = dom.document.createElement.bind(dom.document);
  dom.document.createElement = (...args) => {
    const element = createElement(...args);
    Object.defineProperty(element, "className", {
      get: () => element.classList.toString(),
      set: (value: string) => { element.removeClass(element.className); element.addClass(value); },
    });
    return element;
  };
  const root = dom.document.body.createDiv();
  const state = root.createDiv({ cls: "empty-state" });
  const container = state.createDiv({ cls: "empty-state-container" });
  const list = container.createDiv({ cls: "empty-state-action-list" });
  Object.defineProperty(list, "isConnected", { get: () => dom.document.body.contains(list) });
  const actionList = Object.assign(list, { win: dom.window, prepend(...nodes: FakeElement[]) {
    for (const node of [...nodes].reverse()) {
      node.remove(); node.parentElement = list; list.children.unshift(node);
    }
  } });
  const refill = () => {
    list.empty();
    for (const label of ["New note", "New base"]) list.createDiv({ cls: "text-icon-button tappable mod-pill empty-state-action", text: label, attr: { role: "button", tabindex: "0", "aria-label": label } });
  };
  refill();
  return { ...dom, root, state, container, list: actionList, refill, view: { getViewType: () => "empty", containerEl: root } };
}
function setup(t: TestContext, stored: unknown = undefined) {
  Observer.all = [];
  const first = scene();
  t.mock.method(globalThis, "setTimeout", () => { throw new Error("no timers"); });
  t.mock.method(globalThis, "setInterval", () => { throw new Error("no polling"); });
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.assign(first.window, { MutationObserver: Observer });
  Object.defineProperty(globalThis, "window", { configurable: true, value: first.window });
  t.after(() => { if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow); else Reflect.deleteProperty(globalThis, "window"); });
  const leaves = [first];
  const listeners = new Set<() => void>();
  const writes: unknown[][] = [];
  const ready: Array<() => void> = [];
  const app = {
    loadLocalStorage(key: string) { assert.equal(key, NEW_TAB_BUTTONS_KEY); return stored; },
    saveLocalStorage(key: string, value: unknown) { writes.push([key, value]); },
    workspace: {
      iterateAllLeaves(callback: (leaf: typeof first) => void) { leaves.forEach(callback); },
      on(name: string, callback: () => void) { assert.equal(name, "layout-change"); listeners.add(callback); return callback; },
      offref(callback: () => void) { listeners.delete(callback); },
      onLayoutReady(callback: () => void) { ready.push(callback); callback(); },
    },
  };
  const calls = [0, 0];
  const buttons = new NewTabButtons(app as unknown as App, { openMain: () => { calls[0]++; }, openQuickEntry: () => { calls[1]++; } });
  t.after(() => buttons.stop());
  return { ...first, app, buttons, leaves, listeners, writes, ready, calls, layout: () => [...listeners].forEach(callback => callback()) };
}
function snapshot(list: FakeElement): string {
  return JSON.stringify([list.tagName, list.className, [...list.attributes], list.textContent, list.children.map(snapshot)]);
}
function check(list: FakeElement) {
  assert.equal(list.querySelectorAll(".kbcc-new-tab-action").length, 2);
  assert.deepEqual(list.children.slice(0, 2).map(node => node.textContent), ["Knowledge base", "Quick entry"]);
  for (const node of list.children.slice(0, 2)) {
    assert.equal(node.getAttribute("aria-label"), node.textContent);
    assert.equal(node.getAttribute("role"), "button");
    assert.equal(node.getAttribute("tabindex"), "0");
    for (const cls of ["text-icon-button", "tappable", "mod-pill", "empty-state-action"]) assert.ok(node.hasClass(cls));
    assert.ok(node.querySelector(".text-button-icon"));
    assert.ok(node.querySelector(".text-button-label"));
    assert.equal(node.ownerDocument, list.ownerDocument);
  }
}
test("default off leaves the host byte-identical and starts nothing", t => {
  const h = setup(t); const before = snapshot(h.list); const nodes = [...h.list.children];
  h.buttons.load();
  assert.equal(h.buttons.enabled, false);
  assert.equal(h.listeners.size, 0); assert.equal(Observer.all.length, 0);
  assert.equal(snapshot(h.list), before); assert.deepEqual(h.list.children, nodes);
});
for (const value of ["true", 1, {}]) test(`nonboolean storage ${JSON.stringify(value)} is off`, t => {
  const h = setup(t, value); h.buttons.load();
  assert.equal(h.buttons.enabled, false); assert.equal(h.listeners.size, 0); assert.equal(Observer.all.length, 0);
});
test("missing and throwing storage APIs are harmless", t => {
  const h = setup(t);
  Reflect.deleteProperty(h.app, "loadLocalStorage"); assert.doesNotThrow(() => h.buttons.load());
  assert.equal(h.buttons.enabled, false);
  h.app.loadLocalStorage = () => { throw new Error("synthetic"); };
  assert.doesNotThrow(() => h.buttons.load()); assert.equal(h.buttons.enabled, false);
  h.app.saveLocalStorage = () => { throw new Error("synthetic"); };
  assert.doesNotThrow(() => h.buttons.setEnabled(true)); check(h.list);
  Reflect.deleteProperty(h.app, "saveLocalStorage"); assert.doesNotThrow(() => h.buttons.setEnabled(false));
});
test("on inserts first, preserves hosts, and survives repeated rebuilds without looping", t => {
  const h = setup(t, true); const hosts = [...h.list.children]; const before = hosts.map(snapshot);
  h.buttons.load(); check(h.list);
  assert.deepEqual(h.list.children.slice(2), hosts); assert.deepEqual(hosts.map(snapshot), before);
  assert.equal(h.listeners.size, 1); assert.equal(Observer.all.length, 1);
  for (let i = 0; i < 5; i++) { h.refill(); Observer.flush(); h.layout(); check(h.list); }
  assert.equal(Observer.all.length, 1); assert.ok(Observer.all[0].calls <= 12);
  h.buttons.setEnabled(true); assert.equal(h.listeners.size, 1);
});
test("a foreign observer can keep its button first without looping", t => {
  const h = setup(t, true);
  const foreign = h.list.createDiv({ cls: "empty-state-action", text: "New Drawing" });
  const observer = new Observer(() => {
    if (h.list.children[0] !== foreign) h.list.prepend(foreign);
  });
  observer.observe(h.list, { childList: true });
  t.after(() => observer.disconnect());
  h.buttons.load();
  Observer.flush();
  assert.ok(Observer.all.every(item => item.calls <= 3));
  assert.equal(h.list.children[0], foreign);
  assert.deepEqual(h.list.querySelectorAll(".kbcc-new-tab-action").map(node => node.getAttribute("aria-label")), ["Knowledge base", "Quick entry"]);
});
const wrong: Array<[string, (h: ReturnType<typeof setup>) => void]> = [
  ["markdown", h => { h.view.getViewType = () => "markdown"; }],
  ["missing plugin", h => { h.view.getViewType = () => "missing-plugin"; }],
  ["missing list", h => { h.list.remove(); }],
  ["wrong nesting", h => { h.root.appendChild(h.list); }],
  ["indirect nesting", h => { h.state.createDiv().appendChild(h.container); }],
  ["empty list", h => { h.list.empty(); }],
  ["no host action", h => { h.list.empty(); h.list.createDiv({ text: "unknown" }); }],
  ["throwing type", h => { h.view.getViewType = () => { throw new Error("synthetic"); }; }],
  ["missing type", h => { Reflect.deleteProperty(h.view, "getViewType"); }],
  ["missing container", h => { Reflect.deleteProperty(h.view, "containerEl"); }],
  ["missing observer", h => { Reflect.deleteProperty(h.window, "MutationObserver"); }],
];
for (const [name, change] of wrong) test(`wrong shape: ${name}`, t => {
  const h = setup(t, true); change(h); const before = snapshot(h.list);
  assert.doesNotThrow(() => h.buttons.load()); assert.equal(snapshot(h.list), before); assert.equal(Observer.all.length, 0);
});
test("click, Enter and Space activate once; other keys do nothing", t => {
  const h = setup(t, true); h.buttons.load(); check(h.list);
  for (const button of h.list.children.slice(0, 2)) {
    button.click();
    for (const key of ["Enter", " "]) assert.equal(button.dispatch("keydown", { key }).defaultPrevented, true);
    button.dispatch("keydown", { key: "Escape" });
  }
  assert.deepEqual(h.calls, [3, 3]);
});
test("disable cleans every window and delayed callbacks, and re-enable works", t => {
  const h = setup(t, true); const second = scene(); Object.assign(second.window, { MutationObserver: Observer }); h.leaves.push(second);
  h.buttons.load(); check(h.list); check(second.list);
  const pending = [...h.listeners, ...h.ready];
  h.buttons.setEnabled(false);
  assert.deepEqual(h.writes.at(-1), [NEW_TAB_BUTTONS_KEY, false]);
  assert.equal(h.listeners.size, 0); assert.ok(Observer.all.every(observer => !observer.list));
  for (const leaf of h.leaves) assert.equal(leaf.list.querySelectorAll(".kbcc-new-tab-action").length, 0);
  h.refill(); pending.forEach(callback => callback()); Observer.flush();
  assert.equal(h.list.querySelectorAll(".kbcc-new-tab-action").length, 0);
  h.buttons.stop(); h.buttons.stop(); h.buttons.setEnabled(true); check(h.list); check(second.list);
});
test("layout finds new leaves and disconnects detached lists", t => {
  const h = setup(t, true); h.buttons.load(); const old = Observer.all[0];
  const second = scene(); Object.assign(second.window, { MutationObserver: Observer }); h.leaves.push(second);
  h.root.remove(); h.leaves.shift(); h.layout();
  assert.equal(old.list, undefined); check(second.list);
});
test("observer rechecks the view and nesting before inserting", t => {
  const h = setup(t, true); h.buttons.load(); h.refill(); h.view.getViewType = () => "markdown";
  Observer.flush(); assert.equal(h.list.querySelectorAll(".kbcc-new-tab-action").length, 0);
  h.view.getViewType = () => "empty"; h.root.appendChild(h.list); h.refill(); Observer.flush();
  assert.equal(h.list.querySelectorAll(".kbcc-new-tab-action").length, 0);
});
