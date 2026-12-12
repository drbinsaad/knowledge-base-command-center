import assert from "node:assert/strict";
import test from "node:test";
import * as modals from "../src/modals.ts";
import { asHtmlElement, createFakeDom, type FakeElement } from "./support/fake-dom.ts";

// Step A can load the other tests before these exports are implemented.
const { renderPath, textDirection } = modals as typeof modals & {
  renderPath?: (parent: HTMLElement, path: string) => void;
  textDirection?: (value: string) => "ltr" | "rtl";
};

for (const path of [
  "Knowledge Base/مجلد تجريبي/ملاحظة تجريبية ١.md",
  "المعرفة/Sample Folder/Sample note.md",
  "Knowledge Base/Sample Folder/ملاحظة تجريبية.md",
  "", "/Sample Folder/Sample.md", "Sample.md",
]) {
  test(`T47 renderPath preserves separators and isolates nonempty segments of ${JSON.stringify(path)}`, () => {
    assert.ok(renderPath, "Expected renderPath(parent, path) in src/modals.ts");
    const { document } = createFakeDom();
    const parent = document.body.createDiv();
    // The shared fake only accepts elements in append(). Model native text separators too.
    const textNode = (text: string) => document.createElement("#text", { text });
    Object.assign(document, { createTextNode: textNode });
    parent.append = (...children: (FakeElement | string)[]) => {
      for (const child of children) parent.appendChild(typeof child === "string" ? textNode(child) : child);
    };
    renderPath(asHtmlElement(parent), path);
    assert.equal(parent.textContent, path);
    const segments = parent.children.filter((child) => child.textContent !== "/");
    assert.deepEqual(segments.map((child) => child.textContent), path.split("/").filter(Boolean));
    for (const child of segments) assert.equal(child.tagName.toLowerCase(), "bdi");
  });
}

for (const [value, expected] of [
  ["دليل المبتدئين (نسخة تجريبية)", "rtl"], ["  12 · عنوان رئيسي تجريبي", "rtl"],
  ["Sample heading", "ltr"], ["(1) Sample / المعرفة", "ltr"],
]) {
  test(`T47 the first strong character of “${value}” sets the control direction`, () => {
    assert.ok(textDirection, "Expected textDirection(value) in src/modals.ts");
    assert.equal(textDirection(value), expected);
  });
}
