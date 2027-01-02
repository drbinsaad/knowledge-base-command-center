/**
 * Keeps the reader's place in a card gallery when its width changes.
 * The number of cards in a row changes with the width, so a scroll position in
 * pixels points at other cards afterwards. This remembers the first card in
 * view instead and brings it back.
 */
export class GalleryPlace {
  private card: { path: string; offset: number; list: string } | null = null;
  /** Where restore() left the list; the place stays until the reader scrolls on. */
  private restoredTop: number | null = null;
  private frame: number | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly scroller: () => HTMLElement | null,
    /** False while the width has changed but the layout has not followed yet. */
    private readonly settled: () => boolean,
    /** Names the list on screen, so a place is never used in another one. */
    private readonly list: () => string,
  ) {
    // Scroll events do not bubble, but the root sees them while they go down.
    root.addEventListener("scroll", this.schedule, { capture: true, passive: true });
  }

  dispose(): void {
    this.root.removeEventListener("scroll", this.schedule, { capture: true });
    if (this.frame !== null) this.root.ownerDocument.defaultView?.cancelAnimationFrame(this.frame);
    this.frame = null;
    this.card = null;
  }

  /** `previousTop` is the scroll position before the width changed. */
  restore(previousTop: number): void {
    const scroller = this.scroller();
    if (!this.card || !scroller || previousTop <= 0 || this.card.list !== this.list()) return;
    const { path, offset } = this.card;
    const card = this.cards(scroller).find((item) => item.dataset.recordPath === path);
    if (!card) return;
    scroller.scrollTop += card.getBoundingClientRect().top - this.visibleTop(scroller) - offset;
    this.restoredTop = scroller.scrollTop;
  }

  private readonly schedule = (): void => {
    const viewWindow = this.root.ownerDocument.defaultView;
    if (this.frame !== null || !viewWindow) return;
    this.frame = viewWindow.requestAnimationFrame(() => {
      this.frame = null;
      this.remember();
    });
  };

  private remember(): void {
    const scroller = this.scroller();
    if (!scroller || !this.settled()) return;
    if (this.restoredTop !== null && Math.abs(scroller.scrollTop - this.restoredTop) < 2) return;
    this.restoredTop = null;
    this.card = null;
    if (scroller.scrollTop <= 0) return;
    const top = this.visibleTop(scroller);
    for (const item of this.cards(scroller)) {
      const offset = item.getBoundingClientRect().top - top;
      if (offset < -1) continue;
      this.card = { path: item.dataset.recordPath ?? "", offset, list: this.list() };
      return;
    }
  }

  private cards(scroller: HTMLElement): HTMLElement[] {
    return Array.from(scroller.querySelectorAll<HTMLElement>(".ent-cc-library-card"));
  }

  /** The phone toolbar stays over the top of the list. */
  private visibleTop(scroller: HTMLElement): number {
    const top = scroller.getBoundingClientRect().top;
    const bar = scroller.querySelector(".ent-cc-mobile-toolbar")?.getBoundingClientRect().bottom ?? top;
    return Math.max(top, bar);
  }
}
