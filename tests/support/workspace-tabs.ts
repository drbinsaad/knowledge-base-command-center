import type { TFile } from "./obsidian-stub.ts";

/**
 * Small stand-in for one Obsidian tab group, modelling the behaviour observed
 * in Obsidian 1.15.1 that matters for "which tab does the user see":
 * - revealLeaf selects the tab but does not change the active leaf.
 * - setActiveLeaf returns early for the current leaf (no tab selection);
 *   otherwise it makes the leaf current and selects its tab.
 * - getLeaf(false) returns the active leaf when it can navigate, even if hidden.
 * - getLeaf("tab") reuses an empty tab, else inserts a new leaf.
 */
export interface FakeView {
  getViewType(): string;
  /** Whether the host may navigate (reuse) a leaf showing this view. */
  navigation: boolean;
  file?: TFile | null;
}

export const EMPTY_VIEW_TYPE = "empty";

export function emptyView(): FakeView {
  return { getViewType: () => EMPTY_VIEW_TYPE, navigation: true };
}

export function markdownView(file: TFile): FakeView {
  return { getViewType: () => "markdown", navigation: true, file };
}

export class FakeLeaf {
  activeTime = 0;
  pinned = false;
  constructor(private readonly workspace: FakeWorkspace, public view: FakeView) {}

  async setViewState(state: { type: string; active?: boolean }): Promise<void> {
    this.view = { getViewType: () => state.type, navigation: state.type === EMPTY_VIEW_TYPE };
  }

  async openFile(file: TFile, state?: { active?: boolean }): Promise<void> {
    this.view = markdownView(file);
    if (state?.active) this.workspace.setActiveLeaf(this, { focus: true });
  }

  detach(): void {
    this.workspace.removeLeaf(this);
  }
}

export class FakeWorkspace {
  leaves: FakeLeaf[] = [];
  /** The tab the user can see. */
  frontLeaf: FakeLeaf | null = null;
  /** The leaf that receives commands (workspace.activeLeaf). */
  activeLeaf: FakeLeaf | null = null;
  focusNewTab = true;
  private clock = 0;

  /** Adds a leaf at the end of the group; optionally makes it current and front. */
  addLeaf(view: FakeView, makeCurrent = false): FakeLeaf {
    const leaf = new FakeLeaf(this, view);
    this.leaves.push(leaf);
    if (makeCurrent) this.setActiveLeaf(leaf, { focus: true });
    return leaf;
  }

  removeLeaf(leaf: FakeLeaf): void {
    this.leaves = this.leaves.filter((entry) => entry !== leaf);
    const next = this.mostRecent(this.leaves);
    if (this.frontLeaf === leaf) this.frontLeaf = next;
    if (this.activeLeaf === leaf) this.activeLeaf = next;
  }

  getLeavesOfType(type: string): FakeLeaf[] {
    return this.leaves.filter((leaf) => leaf.view.getViewType() === type);
  }

  getActiveViewOfType<T extends object>(type: abstract new (...args: never[]) => T): T | null {
    const view = this.activeLeaf?.view;
    return view instanceof type ? view : null;
  }

  async revealLeaf(leaf: FakeLeaf): Promise<void> {
    this.frontLeaf = leaf;
  }

  setActiveLeaf(leaf: FakeLeaf, _state?: { focus?: boolean }): void {
    if (leaf === this.activeLeaf) return;
    this.activeLeaf = leaf;
    this.frontLeaf = leaf;
    leaf.activeTime = ++this.clock;
  }

  getLeaf(kind?: false | "tab"): FakeLeaf {
    if (kind === "tab") return this.createLeafInTabGroup();
    return this.getUnpinnedLeaf();
  }

  private getUnpinnedLeaf(): FakeLeaf {
    const active = this.activeLeaf;
    if (active && canNavigate(active)) return active;
    const visible = this.leaves.filter((leaf) => leaf === this.frontLeaf && canNavigate(leaf));
    const best = this.mostRecent(visible);
    if (best) return best;
    const created = this.addLeaf(emptyView());
    this.setActiveLeaf(created, { focus: true });
    return created;
  }

  private createLeafInTabGroup(): FakeLeaf {
    const last = this.mostRecent(this.leaves);
    if (last && last.view.getViewType() === EMPTY_VIEW_TYPE) return last;
    const created = this.addLeaf(emptyView());
    if (this.focusNewTab) this.setActiveLeaf(created, { focus: true });
    return created;
  }

  private mostRecent(leaves: FakeLeaf[]): FakeLeaf | null {
    let best: FakeLeaf | null = null;
    for (const leaf of leaves) if (!best || leaf.activeTime > best.activeTime) best = leaf;
    return best;
  }
}

function canNavigate(leaf: FakeLeaf): boolean {
  return leaf.view.navigation && !leaf.pinned;
}
