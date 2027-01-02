import assert from "node:assert/strict";
import test from "node:test";
import { GalleryPlace } from "../src/gallery-place.ts";

function gallery(): { place: GalleryPlace; scroller: { scrollTop: number }; scroll: (top: number) => void; show: (key: string) => void } {
  let listener: (() => void) | null = null;
  let key = "books";
  const scroller = {
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 0, bottom: 500 }),
    querySelector: () => null,
    querySelectorAll: () => [0, 1, 2, 3].map((index) => ({
      dataset: { recordPath: `Book ${index}.md` },
      getBoundingClientRect: () => ({ top: index * 300 - scroller.scrollTop }),
    })),
  };
  const viewWindow = { requestAnimationFrame: (run: () => void) => { run(); return null; }, cancelAnimationFrame: () => undefined };
  const root = {
    ownerDocument: { defaultView: viewWindow },
    addEventListener: (_type: string, run: () => void) => { listener = run; },
    removeEventListener: () => { listener = null; },
  };
  const place = new GalleryPlace(root as never, () => scroller as never, () => true, () => key);
  return { place, scroller, scroll: (top) => { scroller.scrollTop = top; listener?.(); }, show: (next) => { key = next; } };
}

test("T66: the first visible card comes back after the width changes", () => {
  const { place, scroller, scroll } = gallery();
  scroll(600);
  scroller.scrollTop = 100;
  place.restore(600);
  assert.equal(scroller.scrollTop, 600);
});

test("T66: a card remembered in another list, or a list left at its top, is not scrolled", () => {
  const { place, scroller, scroll, show } = gallery();
  scroll(600);
  show("papers");
  scroller.scrollTop = 50;
  place.restore(50);
  assert.equal(scroller.scrollTop, 50);
  show("books");
  scroller.scrollTop = 0;
  place.restore(0);
  assert.equal(scroller.scrollTop, 0);
});
