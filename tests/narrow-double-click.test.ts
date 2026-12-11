import assert from "node:assert/strict";
import test from "node:test";
import { EntVaultCommandCenterView } from "../src/view.ts";

for (const compact of [true, false]) {
  test(`T32 compact=${compact}: suppress only double-click follow-ups after title selection for 500 ms`, () => {
    const root = new EventTarget();
    let renders = 0;
    let now = 1000;
    const originalNow = Date.now;
    Date.now = () => now;
    const view = Object.assign(Object.create(EntVaultCommandCenterView.prototype), {
      contentEl: root,
      plugin: { data: {} },
      guardLoadedBase: () => true,
      isCompactInspectorLayout: () => compact,
      scheduleSelectionSave: () => undefined,
      render: () => { renders++; },
      syncSelectedRecordRows: () => undefined,
      renderInspector: () => undefined,
    }) as { selectRecord(path: string, event?: MouseEvent): void; mobileInspectorOpen: boolean };
    const click = (type: string, detail: number) => {
      const event = new Event(type, { cancelable: true });
      Object.defineProperty(event, "detail", { value: detail });
      root.dispatchEvent(event);
      return event.defaultPrevented;
    };
    try {
      view.selectRecord("Research/Example.md", { detail: 1 } as MouseEvent);
      assert.equal(view.mobileInspectorOpen, compact);
      assert.equal(renders, compact ? 1 : 0);
      assert.equal(click("click", 2), compact);
      assert.equal(click("dblclick", 2), compact);
      assert.equal(click("click", 0), false, "keyboard activation works immediately and ends the guard");
      assert.equal(click("click", 2), false, "nothing is dropped after the guard ended");
      const rearm = (): void => { view.mobileInspectorOpen = false; view.selectRecord("Research/Example.md", { detail: 1 } as MouseEvent); };
      rearm();
      assert.equal(click("click", 1), false, "a deliberate single tap works immediately");
      assert.equal(click("click", 2), false, "a single tap ends the guard");
      rearm();
      now += 499;
      assert.equal(click("click", 2), compact);
      rearm();
      now += 500;
      assert.equal(click("click", 2), false, "protection ends after the double-click window");
      view.mobileInspectorOpen = false;
      view.selectRecord("Research/Other.md", { detail: 0 } as MouseEvent);
      assert.equal(click("click", 2), false, "keyboard selection does not arm pointer protection");
    } finally { Date.now = originalNow; }
  });
}
