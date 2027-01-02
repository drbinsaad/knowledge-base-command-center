import { ItemView, Menu, Notice, Platform, setIcon, TFile, WorkspaceLeaf } from "obsidian";
import type EntVaultCommandCenterPlugin from "./main";
import { countLabel } from "./note-organizer-surfaces";
import { captureViewFocus, restoreViewFocus, readableStatus, relativeUpdatedTime, recordAvailabilitySummary } from "./view-state";
import { GalleryPlace } from "./gallery-place";
import { DEFAULT_INSPECTOR_WIDTH, MIN_SPLIT_WIDTH, hasStoredSplitChoice, isOpenFoldingPhone, loadWorkspaceLayoutPreference, saveWorkspaceLayoutPreference, WorkspaceResizeController, type WorkspaceLayoutPreference } from "./workspace-layout";
import { cleanSearchViewFilters, type SearchViewFilters } from "./model";
import type { CatalogPlacementTarget } from "./main";
import { IndexManagerModal, REMOVAL_PLACEMENT_AND_UNDO_NOTE, type ManagerTab } from "./index-manager";
import { ExportImportCenterModal } from "./portability-modal";
import { PortfolioTransferModal } from "./portfolio-modal";
import { CreateKnowledgeBaseModal, ManageKnowledgeBasesModal } from "./knowledge-base-modal";
import { LibraryEditorModal, ManageLibrariesModal } from "./library-modal";
import { resolveLibraryIconId } from "./library-icons";
import { DEFAULT_LIBRARY_DISPLAY_PROFILE, type LibraryDisplayProfile } from "./library-display-profile";
import { libraryPropertyText, ownLibraryProperty, renderLibraryCover, resolveLibraryCoverFromProperty } from "./library-cover";
import { ATTACHMENT_PAGE_SIZE, collectNoteAttachments, focusAttachmentNear, focusedAttachmentRow, MISSING_REFERENCE_TEXT, renderNoteAttachments } from "./note-attachments";
import { TouchDragController, type TouchDragTarget } from "./touch-drag";
import {
  MAX_KBCC_RETURN_BROWSE_LIMIT,
  type KbccReturnViewState,
} from "./kbcc-return-navigation";
import {
  buildEligiblePlaceholderMatchNotes,
  buildPlaceholderResolutionQueue,
  type PlaceholderMatchNote,
} from "./membership-explanation";
import { MembershipExplanationModal } from "./membership-explanation-modal";
import { CreatedNoteRecoveryModal } from "./created-note-recovery-modal";
import { localeInvariantTaxonomyKey } from "./taxonomy-health";
import { previewPlaceholderLinkEffects } from "./placeholder-link-effects";
import { placeholderChoiceLabels, projectPlaceholderCandidates, unresolvedChoiceSubjects } from "./placeholder-link-choice";
import {
  buildCurriculumTree,
  canonicalPath,
  childSubheadings,
  curriculumChildPaths,
  curriculumDescendantPaths,
  CurriculumDomainTree,
  curriculumSiblingPaths,
  CurriculumTreeNode,
  CurriculumTreeResult,
  curriculumVisualHasChanges,
  emptyCurriculumTree,
  errorMessage,
  expectedParentCurriculumId,
  GenericNoteFormValue,
  IndexFolderSource,
  isExtensionCurriculumId,
  LayoutHeading,
  LibraryDefinition,
  libraryIdFromTab,
  libraryTabId,
  LayoutSubheading,
  limitSnapshotStack,
  MainTab,
  makeId,
  MAX_LAYOUT_DEPTH,
  matchesParsedQuery,
  metadataHasGap,
  ParsedQuery,
  parseQuery,
  moveCurriculumVisual,
  pathIsInIndexFolderSources,
  pathIsInsideFolder,
  recordBelongsToIndex,
  resolveExpectedParentPath,
  roleLabel,
  restoreSnapshot,
  resetCurriculumVisualPath,
  shouldHandleRowShortcut,
  snapshotPersonal,
  snapshotStackDepthIsTruncated,
  TopicFormValue,
  PluginSettings,
  PluginData,
  TemplateTokenContext,
  unknownQueryTokens,
  VaultRecord,
  visualPlacementPathSet,
} from "./model";
import {
  DEFAULT_CROSS_BASE_SEARCH_LIMIT,
  collectionSearchPaths,
  knowledgeBaseSearchRank,
  type KnowledgeBaseSearchGroup as BoundedKnowledgeBaseSearchGroup,
  type KnowledgeBaseSearchResultSet as BoundedKnowledgeBaseSearchResultSet,
  type KnowledgeBaseSearchSource,
  type KnowledgeBaseSearchSourceIdentity,
} from "./search";
import {
  AddActionModal,
  CollectionPickerModal,
  type CollectionTarget,
  collectionTargets,
  ConfirmModal,
  createOpenedBaseGuard,
  IndexGroupModal,
  KnowledgeNoteModal,
  type NoteDestinationSeed,
  RecordPickerModal,
  renderPath,
  StringPickerModal,
  TextPromptModal,
  TopicEditorModal,
  VaultFilePickerModal,
  WorkspaceSetupModal,
} from "./modals";

const STALE_CHOICE_NOTICE = "That choice is out of date. Nothing was changed.";
export const VIEW_TYPE = "ent-vault-command-center-view";
export const MAX_RENDERED_SEARCH_RESULTS = DEFAULT_CROSS_BASE_SEARCH_LIMIT;
export const MAX_RENDERED_BROWSE_RECORDS = 300;
export const MAX_RENDERED_BROWSE_STRUCTURES = 300;
export type KnowledgeBaseSearchGroup = BoundedKnowledgeBaseSearchGroup<KnowledgeBaseSearchSourceIdentity>;
export type KnowledgeBaseSearchResultSet = BoundedKnowledgeBaseSearchResultSet<KnowledgeBaseSearchSourceIdentity>;

interface Membership {
  headingId: string;
  subheadingId?: string;
}

/**
 * Where the unified quick-create form will file the note after creation. The
 * Inbox is the default and stores nothing: the note simply lives in the
 * configured Inbox folder. Layout ids are re-resolved at submit time because
 * Sync can replace collections and library layouts while the form is open.
 */
type QuickCreateDestination =
  | { kind: "inbox" }
  | { kind: "index"; group: string }
  | { kind: "collection"; headingId: string; subheadingId?: string; label: string }
  | { kind: "library"; libraryId: string; target: CatalogPlacementTarget; label: string };

type CatalogDestination = "topic" | { libraryId: string };

interface LibraryMembership extends Membership {
  libraryId: string;
}

type TouchOrigin =
  | { kind: "index"; path: string }
  | { kind: "library"; path: string; libraryId: string; membership: Membership | null }
  | { kind: "collection"; path: string; membership: Membership };

type TouchDestinationNode =
  | { kind: "index"; group: string; path?: string }
  | { kind: "library"; libraryId: string; membership: Membership; path?: string; subjectId?: string }
  | { kind: "collection"; membership: Membership; path?: string };

interface TouchMoveDestination {
  node: TouchDestinationNode;
  position: "before" | "inside" | "after";
}

interface TouchMoveSource {
  origin: TouchOrigin;
  data: PluginData;
  baseId: string;
  epoch: number;
  generation: number;
  externalGeneration: number;
  renderToken: string;
  tab: MainTab;
  fingerprint: string;
  recordFingerprint: string;
  descendants: Set<string>;
  /** The record array published when the gesture began (replaced, never edited in place, by the plugin). */
  structure: readonly VaultRecord[];
  /** A later search generation already proven to leave that projection unchanged. */
  provenGeneration?: number;
}

interface CreateKnowledgeNoteFormContext {
  createLabel?: string;
  hideCollectionToggle?: boolean;
  contextNotice?: string;
  tokenContext?: TemplateTokenContext;
  /** Optional combined creator for flows that must commit their own filing. */
  createNote?: (value: GenericNoteFormValue) => Promise<TFile>;
  /** Re-resolved immediately before the Markdown file is created. */
  placementIssue?: () => string | null;
}

interface DragMembership extends Membership {
  kind: "membership";
  path: string;
}

interface LibraryDragMembership extends LibraryMembership {
  kind: "library-membership";
  subjectId: string;
  ownerViewId: string;
  renderToken: string;
  baseId: string;
  dataEpoch: number;
}

type NewLibraryDragMembership = Omit<LibraryDragMembership, "ownerViewId" | "renderToken" | "baseId" | "dataEpoch">;

interface CurriculumDrag {
  kind: "curriculum-record";
  path: string;
}

interface CollectionsLayoutContext {
  kind: "collections";
  heading: LayoutHeading;
  mutable: boolean;
}

interface LibraryLayoutContext {
  kind: "library";
  heading: LayoutHeading;
  library: LibraryDefinition;
  bySubjectId: Map<string, VaultRecord>;
}

/** Per-heading context threaded through the shared Collections/library renderer. */
type LayoutRenderContext = CollectionsLayoutContext | LibraryLayoutContext;

interface QueueDefinition {
  id: string;
  title: string;
  description: string;
  records: VaultRecord[];
}

interface TabDefinition { id: MainTab; label: string; icon: string }

const libraryIdForTab = (tab: MainTab): string | null => libraryIdFromTab(tab);

/** Only identities explicitly completed from an imported placeholder may change or remove their local binding. */
export function canRelinkPortableRecord(
  record: Pick<VaultRecord, "portableId" | "portableRelinkable" | "isPlaceholder">,
): boolean {
  return Boolean(record.portableId && record.portableRelinkable && !record.isPlaceholder);
}

/** Confirmation text for "Reset all visual arrangement". Wording only; the reset behaviour is unchanged. */
export function resetAllVisualArrangementMessage(clinical: boolean): string {
  return `All visual nesting and custom order will return to the ${clinical ? "canonical note metadata" : "configured parent metadata and folder grouping"}, so the remaining siblings go back to their default order. Source notes will not be changed. Undo restores the earlier organization while it is still available.`;
}

function libraryLabel(library: Pick<LibraryDefinition, "name" | "singularName">, plural = false): string {
  return plural ? library.name : library.singularName;
}

function libraryIcon(library: Pick<LibraryDefinition, "icon">): string {
  return resolveLibraryIconId(library.icon);
}

export type IndexMembershipProvenanceKind =
  | "direct"
  | "linked-folder"
  | "imported-placeholder"
  | "protected-source";

export interface IndexMembershipProvenance {
  kind: IndexMembershipProvenanceKind;
  /** Exact desktop label. Compact panes use compactLabel but retain ariaLabel. */
  label: string;
  compactLabel: string;
  ariaLabel: string;
}

export interface IndexMembershipProvenanceData {
  settings: Pick<PluginSettings, "workspaceMode">;
  directIndexPaths: readonly string[];
  indexFolderSources: readonly IndexFolderSource[];
  manualIndexPaths?: readonly string[];
  excludedIndexPaths?: readonly string[];
  directMembershipPathSet?: ReadonlySet<string>;
  excludedIndexPathSet?: ReadonlySet<string>;
}

/**
 * Explain why one row belongs to this knowledge base. Library and Hidden
 * records intentionally return null: visual library placement and exclusion
 * are destinations outside the Index, not Index membership provenance.
 */
export function indexMembershipProvenance(
  record: Pick<VaultRecord, "path" | "isPlaceholder" | "libraryId" | "portableId" | "portableIndexed">,
  data: IndexMembershipProvenanceData,
): IndexMembershipProvenance | null {
  if (record.libraryId
    || record.portableIndexed === false
    || (data.excludedIndexPathSet
      ? data.excludedIndexPathSet.has(record.path)
      : (data.excludedIndexPaths ?? []).includes(record.path))) return null;

  if (record.isPlaceholder) {
    return {
      kind: "imported-placeholder",
      label: "Imported placeholder",
      compactLabel: "Imported",
      ariaLabel: "Index membership: Imported placeholder",
    };
  }

  const direct = data.directMembershipPathSet
    ? data.directMembershipPathSet.has(record.path)
    : data.directIndexPaths.includes(record.path) || (data.manualIndexPaths ?? []).includes(record.path);
  if (direct) {
    return {
      kind: "direct",
      label: "Direct",
      compactLabel: "Direct",
      ariaLabel: "Index membership: Direct",
    };
  }

  if (data.settings.workspaceMode === "ent-clinical") {
    return {
      kind: "protected-source",
      label: "Protected source",
      compactLabel: "Protected",
      ariaLabel: "Index membership: Protected clinical source",
    };
  }

  if (pathIsInIndexFolderSources(record.path, data.indexFolderSources)) {
    return {
      kind: "linked-folder",
      label: "Linked folder",
      compactLabel: "Linked",
      ariaLabel: "Index membership: Linked folder",
    };
  }

  return null;
}

export interface LegacyIndexReviewPlanSummary {
  source: Pick<IndexFolderSource, "id" | "path">;
  sourceFolderAvailable?: boolean;
  candidates: readonly unknown[];
}

function quotedFolderList(paths: string[]): string {
  const displayed = paths.slice(0, 2).map((path) => `“${path === "/" ? "Vault root" : path}”`);
  if (paths.length > 2) return `${displayed.join(", ")}, and ${paths.length - 2} more`;
  if (displayed.length === 2) return `${displayed[0]} and ${displayed[1]}`;
  return displayed[0] ?? "";
}

/** User-facing warning copy kept pure so source counts and overlap rules stay testable. */
export function legacyIndexSourceWarningText(plans: readonly LegacyIndexReviewPlanSummary[]): string {
  if (plans.length === 0) return "";
  const folders = quotedFolderList(plans.map((plan) => plan.source.path));
  const candidates = plans.reduce((sum, plan) => sum + plan.candidates.length, 0);
  const unavailable = plans.filter((plan) => plan.sourceFolderAvailable === false);
  const sourceLead = plans.length === 1
    ? `Legacy linked folder ${folders} is still active.`
    : `Legacy linked folders ${folders} are still active.`;
  if (unavailable.length > 0) {
    return `${sourceLead} ${unavailable.length === 1 ? "One linked folder is" : `${unavailable.length.toLocaleString()} linked folders are`} unavailable on this device, so their notes cannot be counted safely. Let Obsidian Sync finish or restore the ${unavailable.length === 1 ? "folder" : "folders"} before unlinking.`;
  }
  const behavior = candidates === 0
    ? `No current notes depend only on ${plans.length === 1 ? "this link" : "these links"}, but future notes stored there will enter the Index automatically.`
    : `${candidates.toLocaleString()} ${candidates === 1 ? "note currently enters" : "notes currently enter"} the Index automatically because ${candidates === 1 ? "it is" : "they are"} stored there.`;
  return `${sourceLead} ${behavior}`;
}

interface SearchRecordContext {
  source: KnowledgeBaseSearchSource;
  showIndexProvenance?: boolean;
}

export interface SearchViewportLayout {
  height: number;
  keyboardInset: number;
  keyboardOpen: boolean;
  shift: number;
}

export type PaneLayout = "wide" | "compact" | "narrow";

export const PANE_WIDE_MIN_WIDTH = 1050;
export const PANE_COMPACT_MIN_WIDTH = 680;

/** Classify the space Obsidian assigned to this leaf, independent of window size. */
export function classifyPaneWidth(width: number): PaneLayout {
  const safeWidth = Number.isFinite(width) ? Math.max(0, width) : 0;
  if (safeWidth >= PANE_WIDE_MIN_WIDTH) return "wide";
  if (safeWidth >= PANE_COMPACT_MIN_WIDTH) return "compact";
  return "narrow";
}

function measuredPaneWidth(element: HTMLElement): number {
  const rectWidth = element.getBoundingClientRect().width;
  const clientWidth = element.clientWidth;
  return Math.max(
    Number.isFinite(rectWidth) ? rectWidth : 0,
    Number.isFinite(clientWidth) ? clientWidth : 0,
  );
}

const SCREEN_RECHECK_DELAYS_MS = [100, 400, 1200];

/**
 * Observe one stable Obsidian leaf element using its owning window. A zero-width
 * callback means the stacked tab is temporarily hidden, not that its layout
 * should be discarded.
 */
export function observePaneWidth(element: HTMLElement, onWidth: (width: number) => void): () => void {
  const viewWindow = element.ownerDocument.defaultView;
  if (!viewWindow) return () => undefined;
  let active = true;
  const report = (width: number): void => {
    if (active && Number.isFinite(width) && width > 0) onWidth(width);
  };
  const sync = (): void => report(measuredPaneWidth(element));
  const ResizeObserverConstructor = (viewWindow as Window & {
    ResizeObserver?: typeof ResizeObserver;
  }).ResizeObserver;
  if (ResizeObserverConstructor) {
    const observer = new ResizeObserverConstructor((entries) => {
      const entry = entries.find((candidate) => candidate.target === element);
      report(entry?.contentRect.width ?? measuredPaneWidth(element));
    });
    observer.observe(element);
    sync();
    return () => {
      active = false;
      observer.disconnect();
    };
  }
  viewWindow.addEventListener("resize", sync);
  sync();
  return () => {
    active = false;
    viewWindow.removeEventListener("resize", sync);
  };
}

/**
 * Fit the focused search route into the part of an iOS layout viewport that is
 * not covered by the virtual keyboard. The command center begins below
 * Obsidian's own title bar, so subtract the keyboard inset from its measured
 * content height instead of assigning visualViewport.height directly. When
 * iOS pans the visual viewport below the route's layout top, `shift` moves the
 * route down and its returned height is reduced by the same amount.
 */
export function calculateSearchViewportLayout(
  innerHeight: number,
  contentHeight: number,
  viewportHeight: number,
  viewportOffsetTop = 0,
  contentTop = 0,
): SearchViewportLayout {
  const safeInnerHeight = Number.isFinite(innerHeight) ? Math.max(1, innerHeight) : 1;
  const safeContentHeight = Number.isFinite(contentHeight)
    ? Math.max(1, Math.min(contentHeight, safeInnerHeight))
    : safeInnerHeight;
  const safeViewportHeight = Number.isFinite(viewportHeight)
    ? Math.max(1, Math.min(viewportHeight, safeInnerHeight))
    : safeInnerHeight;
  const safeOffsetTop = Number.isFinite(viewportOffsetTop)
    ? Math.max(0, Math.min(viewportOffsetTop, safeInnerHeight))
    : 0;
  const safeContentTop = Number.isFinite(contentTop)
    ? Math.max(-safeInnerHeight, Math.min(contentTop, safeInnerHeight))
    : 0;
  const visibleBottom = Math.min(safeInnerHeight, safeOffsetTop + safeViewportHeight);
  const keyboardInset = Math.max(0, safeInnerHeight - visibleBottom);
  // During iOS keyboard panning, visualViewport.offsetTop can move below the
  // command center's layout-viewport top. Move the focused route into view and
  // remove the same amount from its height so its bottom remains visible too.
  const shift = Math.max(0, safeOffsetTop - safeContentTop);
  return {
    height: Math.max(1, Math.round(safeContentHeight - keyboardInset - shift)),
    keyboardInset: Math.round(keyboardInset),
    keyboardOpen: safeInnerHeight - safeViewportHeight > 100,
    shift: Math.round(shift),
  };
}

export function tabDefinitions(
  settings: PluginSettings,
  _records: ReadonlyArray<Pick<VaultRecord, "kind" | "libraryId">> = [],
  configuredLibraries: ReadonlyArray<LibraryDefinition> = [],
): TabDefinition[] {
  const tabs: TabDefinition[] = [
    { id: "curriculum", label: settings.indexLabel, icon: "library" },
    { id: "inbox", label: settings.inboxLabel, icon: "inbox" },
    { id: "collections", label: "My Collections", icon: "folders" },
    { id: "queues", label: "Smart Queues", icon: "list-checks" },
  ];
  for (const library of [...configuredLibraries]
    .filter((candidate) => candidate.archivedAt === null)
    .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name))) {
    tabs.push({ id: libraryTabId(library.id), label: library.name, icon: libraryIcon(library) });
  }
  return tabs;
}

function iconButton(parent: HTMLElement, icon: string, label: string, className = ""): HTMLButtonElement {
  const button = parent.createEl("button", {
    cls: `ent-cc-icon-button ${className}`.trim(),
    attr: { type: "button", "aria-label": label, title: label },
  });
  setIcon(button, icon);
  return button;
}

const PLACEHOLDER_STATUS_LABEL = "No note";
const RECORD_KEYBOARD_SHORTCUTS = "Enter Space M P";

/** Render a non-interactive icon without hiding its meaning from assistive technology. */
function statusIconBadge(parent: HTMLElement, className: string, icon: string, label: string): HTMLElement {
  const badge = parent.createSpan({
    cls: className,
    attr: { role: "img", "aria-label": label, title: label },
  });
  setIcon(badge, icon);
  return badge;
}

/** Compatibility protection must be visible before a write-only control is activated. */
function disableWhenReadOnly(button: HTMLButtonElement, readOnly: boolean, action: string): void {
  if (!readOnly) return;
  const explanation = `${action} is unavailable while organization data is read-only`;
  button.disabled = true;
  button.setAttribute("title", explanation);
  button.setAttribute("aria-label", explanation);
}

/** Accessible in-view entry point shared by desktop and compact mobile layouts. */
export function createQuickEntryButton(parent: HTMLElement, onActivate: () => void): HTMLButtonElement {
  const button = parent.createEl("button", {
    cls: "ent-cc-button ent-cc-quick-entry-button",
    attr: { type: "button", "aria-label": "Open quick entry", title: "Open quick entry" },
  });
  setIcon(button.createSpan(), "zap");
  button.createSpan({ cls: "ent-cc-quick-entry-label", text: "Quick entry" });
  button.addEventListener("click", onActivate);
  return button;
}

/** Marks a disclosure control so assistive technology can announce open/closed state. */
function disclosureButton(parent: HTMLElement, collapsed: boolean, label: string, key = label): HTMLButtonElement {
  const button = iconButton(parent, collapsed ? "chevron-right" : "chevron-down", `${collapsed ? "Expand" : "Collapse"} ${label}`, "ent-cc-disclosure");
  button.setAttribute("aria-expanded", String(!collapsed));
  button.setAttribute("data-kbcc-focus", `disclosure:${key}`);
  return button;
}

function titleForTab(
  tab: MainTab,
  settings: PluginSettings,
  records: VaultRecord[] = [],
  libraries: LibraryDefinition[] = [],
): string {
  return tabDefinitions(settings, records, libraries).find((item) => item.id === tab)?.label ?? "Records";
}

function uniqueRecords(records: VaultRecord[]): VaultRecord[] {
  const seen = new Set<string>();
  return records.filter((record) => {
    if (seen.has(record.path)) return false;
    seen.add(record.path);
    return true;
  });
}

/** Search is intentionally knowledge-base wide; tabs organize browsing, not discovery. */
export function matchingKnowledgeBaseRecords(records: VaultRecord[], query: string): VaultRecord[] {
  const parsedQuery = parseQuery(query);
  const matches = uniqueRecords(records.filter((record) => matchesParsedQuery(record, parsedQuery)));
  const rankByPath = new Map(matches.map((record) => [record.path, knowledgeBaseSearchRank(record, parsedQuery)]));
  return matches.sort((a, b) => {
    const rankDifference = (rankByPath.get(a.path) ?? 0) - (rankByPath.get(b.path) ?? 0);
    return rankDifference || a.title.localeCompare(b.title);
  });
}

type LayoutNode = LayoutHeading | LayoutSubheading;

/** All subject references in a node's subtree, in render order. */
function layoutSubjects(node: LayoutNode): string[] {
  const subjects = [...node.subjects];
  for (const child of childSubheadings(node)) subjects.push(...layoutSubjects(child));
  return subjects;
}

/** First subheading anywhere beneath a node that satisfies the predicate. */
function findNestedSubheading(node: LayoutNode, predicate: (candidate: LayoutSubheading) => boolean): LayoutSubheading | null {
  for (const child of childSubheadings(node)) {
    if (predicate(child)) return child;
    const nested = findNestedSubheading(child, predicate);
    if (nested) return nested;
  }
  return null;
}

/** Heading-to-node chain for a nested subheading id; null when the id is absent. */
function subheadingChain(
  heading: LayoutHeading,
  subheadingId: string,
): { chain: LayoutNode[]; node: LayoutSubheading } | null {
  const walk = (trail: LayoutNode[], parent: LayoutNode): { chain: LayoutNode[]; node: LayoutSubheading } | null => {
    const chain = [...trail, parent];
    for (const child of childSubheadings(parent)) {
      if (child.id === subheadingId) return { chain: [...chain, child], node: child };
      const nested = walk(chain, child);
      if (nested) return nested;
    }
    return null;
  };
  return walk([], heading);
}

/**
 * Owning top-level heading for a layout-unique id. nested is the node itself
 * when the id names a subheading at any depth, and null when it names the
 * heading; the plugin quick-entry API takes the two ids separately.
 */
function findLayoutNode(headings: LayoutHeading[], id: string): { heading: LayoutHeading; nested: LayoutSubheading | null } | null {
  for (const heading of headings) {
    if (heading.id === id) return { heading, nested: null };
    const nested = findNestedSubheading(heading, (node) => node.id === id);
    if (nested) return { heading, nested };
  }
  return null;
}

/** Visit every node in these layouts depth-first with its depth (heading = 1) and title path. */
function visitLayoutNodes(
  headings: LayoutHeading[],
  visit: (node: LayoutNode, depth: number, titles: string[]) => void,
): void {
  const walk = (node: LayoutNode, depth: number, titles: string[]): void => {
    visit(node, depth, titles);
    for (const child of childSubheadings(node)) walk(child, depth + 1, [...titles, child.title]);
  };
  for (const heading of headings) walk(heading, 1, [heading.title]);
}

/** Count subheadings nested anywhere beneath a node. */
function countNestedSubheadings(node: LayoutNode): number {
  return childSubheadings(node).reduce((sum, child) => sum + 1 + countNestedSubheadings(child), 0);
}

/**
 * Mutable child list of a node, created on demand. Callers that can empty the
 * list must restore the canonical leaf form via dropEmptyChildList afterwards.
 */
function ensureChildList(node: LayoutNode): LayoutSubheading[] {
  if (!node.subheadings) node.subheadings = [];
  return node.subheadings;
}

/** Canonical cleaned data keeps the nested key only while children exist. */
function dropEmptyChildList(node: LayoutNode, isHeading: boolean): void {
  if (!isHeading && node.subheadings && node.subheadings.length === 0) delete node.subheadings;
}

/** Levels occupied by a node's own subtree, counting the node itself as one. */
function layoutSubtreeHeight(node: LayoutNode): number {
  return 1 + childSubheadings(node).reduce((deepest, child) => Math.max(deepest, layoutSubtreeHeight(child)), 0);
}

/**
 * Every node under one heading that may become a subheading's new parent.
 *
 * A node can never move under itself or under one of its own descendants: the
 * subtree would detach from the layout, so both are skipped outright. The
 * remaining nodes must also leave room for the whole moved subtree, whose own
 * height can be more than one level — a destination at depth D receives a
 * subtree of height H and ends at level D + H, which MAX_LAYOUT_DEPTH caps.
 * The heading itself is offered as the explicit top-level destination.
 */
function subheadingReparentTargets(heading: LayoutHeading, subheadingId: string): CollectionTarget[] {
  const located = subheadingChain(heading, subheadingId);
  if (!located) return [];
  const height = layoutSubtreeHeight(located.node);
  const targets: CollectionTarget[] = [];
  const visit = (node: LayoutNode, depth: number, path: string): void => {
    // Returning here also skips the whole subtree below the moved node.
    if (node.id === subheadingId) return;
    if (depth + height <= MAX_LAYOUT_DEPTH) {
      targets.push(node.id === heading.id
        ? { headingId: heading.id, label: `${heading.title} (top level)` }
        : { headingId: heading.id, subheadingId: node.id, label: path });
    }
    for (const child of childSubheadings(node)) visit(child, depth + 1, `${path} / ${child.title}`);
  };
  visit(heading, 1, heading.title);
  return targets;
}

function collectionPaths(collections: LayoutHeading[]): string[] {
  const paths: string[] = [];
  for (const heading of collections) paths.push(...layoutSubjects(heading));
  return paths;
}

function queueRecords(queues: QueueDefinition[]): VaultRecord[] {
  const records: VaultRecord[] = [];
  for (const queue of queues) records.push(...queue.records);
  return records;
}

export class EntVaultCommandCenterView extends ItemView {
  private records: VaultRecord[] = [];
  private recordByPath = new Map<string, VaultRecord>();
  private placeholderQueueCache: {
    records: VaultRecord[];
    baseId: string;
    candidateGeneration: number;
    candidateSettingsKey: string;
    ordered: VaultRecord[];
    total: number;
    withCandidates: number;
  } | null = null;
  private curriculum: CurriculumTreeResult = emptyCurriculumTree();
  private query = "";
  private searchScope: "all" | "current" | "library" | "collection" = "all";
  private searchCollectionId = "";
  private searchAvailability: "all" | "linked" | "placeholders" = "all";
  private searchLinkedFirst = false;
  private viewDensity: "comfortable" | "compact" = "comfortable";
  private workspaceOptionsOpen = false;
  private mobileFiltersOpen = false;
  private noteDetailsOpen = false;
  private inspectorSelectedByUser = false;
  private workspaceLayoutPreference: WorkspaceLayoutPreference = { inspectorWidth: DEFAULT_INSPECTOR_WIDTH, tabletSplit: false };
  private galleryPlace: GalleryPlace | null = null;
  /** False until the user turns split view on or off on this device. */
  private splitChosen = false;
  private workspaceResize: WorkspaceResizeController | null = null;
  private inspectorExpanded = false;
  private inspectorExpandedReturn: { path: string; listScrollTop: number; detailScrollTop: number } | null = null;
  private layoutStorageWarningShown = false;
  private parsedQuery: ParsedQuery = parseQuery("");
  private searchDebounce: number | null = null;
  private setupTimer: number | null = null;
  private selectionSaveTimer: number | null = null;
  private selectionSavePromise: Promise<void> | null = null;
  /** Window that owns the currently rendered leaf and therefore its timers. */
  private timerWindow: Window = window.activeWindow ?? window;
  private windowMigrationCleanup: (() => void) | null = null;
  private editMode = false;
  private curriculumArrangeMode = false;
  private mobileInspectorOpen = false;
  private mobileInspectorNeedsFocus = false;
  private mobileTreeScrollTop = 0;
  private mobileInspectorScrollTop = 0;
  private workspaceEl: HTMLElement | null = null;
  private treeEl: HTMLElement | null = null;
  private inspectorEl: HTMLElement | null = null;
  private countEl: HTMLElement | null = null;
  private searchStatusEl: HTMLElement | null = null;
  private globalSearchResult: BoundedKnowledgeBaseSearchResultSet<KnowledgeBaseSearchSource> | null = null;
  private globalSearchResultKey = "";
  private globalSearchResultScopeKey = "";
  private globalSearchPendingKey = "";
  private globalSearchErrorKey = "";
  private globalSearchErrorMessage = "";
  private globalSearchRequestGeneration = 0;
  private pendingReturnScroll: {
    searchKey: string;
    listScrollTop: number;
    detailScrollTop: number;
  } | null = null;
  private browseRowLimit = MAX_RENDERED_BROWSE_RECORDS;
  private browseStructureLimit = MAX_RENDERED_BROWSE_STRUCTURES;
  private browseRowsRendered = 0;
  private browseRowsOmitted = 0;
  private browseStructuresRendered = 0;
  private browseStructuresOmitted = 0;
  private viewClosed = false;
  /** Volatile attachment-list state for the selected note; keyed by base and note, never persisted. */
  private attachmentView: { key: string; revealed: number; focusedPath: string | null; focusedIndex: number } | null = null;
  /** One view-owned feedback region that outlives rerenders until replaced or dismissed. */
  private viewFeedback: { message: string; tone: "status" | "error"; source: string } | null = null;
  private viewFeedbackEl: HTMLElement | null = null;
  private viewFeedbackOrigin: HTMLElement | null = null;
  /** Bumped on base change and close so a delayed action cannot write into a context it no longer belongs to. */
  private feedbackGeneration = 0;
  private searchViewportWindow: Window | null = null;
  private searchPointerCleanup: (() => void) | null = null;
  private mobileToolbarCleanup: (() => void) | null = null;
  private paneLayout: PaneLayout = "narrow";
  private paneWidth = 0;
  private paneLayoutRenderInProgress = false;
  private paneResizeWindow: Window | null = null;
  private paneResizeCleanup: (() => void) | null = null;
  private screenRecheckCleanup: (() => void) | null = null;
  private collapsedQueues = new Set<string>();
  private showEmptyQueues = false;
  private collapsedCurriculumDomains = new Set<string>();
  private collapsedCurriculumNodes = new Set<string>();
  private visualPlacementPaths = new Set<string>();
  private readonly viewInstanceId = makeId("view");
  /** Invalidates an in-flight desktop drag whenever its rendered tree is replaced. */
  private libraryDragRenderToken = makeId("library-drag-render");
  /** In-flight drag payload; browsers keep dataTransfer unreadable during dragover. */
  private activeLibraryDrag: LibraryDragMembership | null = null;
  private touchDrag: TouchDragController<TouchMoveSource, TouchMoveDestination> | null = null;
  private touchTargets = new Map<HTMLElement, { node: TouchDestinationNode; label: string }>();
  /** A harmless display refresh arrived while a touch gesture or its commit was pending; replayed once afterwards. */
  private touchRefreshDirty = false;
  private touchDropsInFlight = 0;
  private setupPromptShown = false;
  private loadedBaseId = "";
  private loadedDataEpoch = 0;
  private staleViewNoticeShown = false;
  private compactClickGuardCleanup: (() => void) | null = null;
  private compactClickGuardUntil = 0;
  private indexProvenanceCache: WeakMap<object, IndexMembershipProvenanceData> | null = null;

  constructor(leaf: WorkspaceLeaf, private readonly plugin: EntVaultCommandCenterPlugin) {
    super(leaf);
    this.collapsedQueues = new Set(plugin.data.collapsed.queues);
    this.collapsedCurriculumDomains = new Set(plugin.data.collapsed.curriculumDomains);
    this.collapsedCurriculumNodes = new Set(plugin.data.collapsed.curriculumNodes);
    this.loadedBaseId = plugin.getActiveKnowledgeBaseId();
    this.loadedDataEpoch = this.currentDataEpoch();
  }

  getViewType(): string { return VIEW_TYPE; }
  getDisplayText(): string { return "KBCC"; }
  getIcon(): string { return "library-big"; }

  async onOpen(): Promise<void> {
    this.viewClosed = false;
    this.workspaceLayoutPreference = loadWorkspaceLayoutPreference(this.app);
    this.splitChosen = hasStoredSplitChoice(this.app);
    this.bindWindowMigration();
    this.measureAndApplyPaneLayout(false);
    await this.reload();
    if (this.viewClosed) return;
    this.bindPaneLayout();
    this.bindSearchViewportLayout();
    if (!this.plugin.data.settings.setupComplete && !this.setupPromptShown) {
      this.setupPromptShown = true;
      this.scheduleSetupPrompt();
    }
  }

  async onClose(): Promise<void> {
    this.viewClosed = true;
    this.compactClickGuardCleanup?.();
    this.compactClickGuardCleanup = null;
    this.compactClickGuardUntil = 0;
    this.disposeWorkspaceResize();
    this.destroyTouchDrag();
    this.clearSearchPointerInteraction();
    this.unbindMobileToolbarLayout();
    this.globalSearchRequestGeneration += 1;
    this.globalSearchPendingKey = "";
    this.pendingReturnScroll = null;
    this.viewFeedback = null;
    this.feedbackGeneration += 1;
    this.viewFeedbackEl = null;
    this.viewFeedbackOrigin = null;
    this.attachmentView = null;
    this.unbindWindowMigration();
    this.unbindPaneLayout();
    this.unbindSearchViewportLayout();
    const selectionSavePending = this.selectionSaveTimer !== null;
    for (const timer of [this.setupTimer, this.searchDebounce, this.selectionSaveTimer]) {
      if (timer !== null) this.timerWindow.clearTimeout(timer);
    }
    this.setupTimer = null;
    this.searchDebounce = null;
    this.selectionSaveTimer = null;
    // A pending selection must still reach disk when the view closes.
    if (selectionSavePending || this.selectionSavePromise) {
      try {
        if (selectionSavePending) await this.saveSelectionState();
        else await this.selectionSavePromise;
      } catch (error) {
        new Notice(errorMessage(error));
      }
    }
  }

  onResize(): void {
    if (this.viewClosed) return;
    this.touchDrag?.cancel();
    const ownerWindow = this.contentEl.ownerDocument.defaultView;
    if (ownerWindow && ownerWindow !== this.timerWindow) {
      // Fallback for Obsidian builds or test hosts that do not expose
      // HTMLElement.onWindowMigrated(). The migration hook remains the
      // deterministic path; onResize keeps older hosts safe.
      this.handleWindowMigration(ownerWindow);
      return;
    }
    // Obsidian can adopt a leaf into a pop-out window. Rebind both observers
    // to the element's current owner instead of retaining the original window.
    this.bindPaneLayout();
    this.bindSearchViewportLayout();
    this.measureAndApplyPaneLayout();
    this.syncSearchViewportLayout();
  }

  /**
   * Obsidian migrates an existing leaf element when it moves into or out of a
   * pop-out. Rebind every window-owned observer and move pending timers before
   * the old window can be closed or background-throttled.
   */
  private bindWindowMigration(): void {
    this.unbindWindowMigration();
    const ownerWindow = this.contentEl.ownerDocument.defaultView;
    if (ownerWindow) this.timerWindow = ownerWindow;
    if (typeof this.contentEl.onWindowMigrated !== "function") return;
    this.windowMigrationCleanup = this.contentEl.onWindowMigrated((migratedWindow) => {
      this.handleWindowMigration(migratedWindow);
    });
  }

  private unbindWindowMigration(): void {
    this.windowMigrationCleanup?.();
    this.windowMigrationCleanup = null;
  }

  private handleWindowMigration(migratedWindow: Window): void {
    if (this.viewClosed) return;
    this.workspaceResize?.cancel();
    this.destroyTouchDrag();
    this.clearSearchPointerInteraction();
    this.unbindMobileToolbarLayout();
    const searchRow = this.contentEl?.querySelector<HTMLElement>(".ent-cc-search-row");
    if (searchRow && !searchRow.contains(this.contentEl.ownerDocument.activeElement)) {
      this.contentEl.querySelector<HTMLElement>(".ent-cc-shell")?.removeClass("is-search-focused");
    }
    // The callback argument is Obsidian's authoritative destination window.
    // ownerDocument is expected to agree after adoption, while the explicit
    // value also keeps this deterministic during the migration callback.
    const ownerWindow = migratedWindow;
    const previousWindow = this.timerWindow;
    const setupPending = this.setupTimer !== null;
    const searchPending = this.searchDebounce !== null;
    const selectionPending = this.selectionSaveTimer !== null;
    if (previousWindow !== ownerWindow) {
      for (const timer of [this.setupTimer, this.searchDebounce, this.selectionSaveTimer]) {
        if (timer !== null) previousWindow.clearTimeout(timer);
      }
      this.setupTimer = null;
      this.searchDebounce = null;
      this.selectionSaveTimer = null;
      this.timerWindow = ownerWindow;
    }
    this.bindPaneLayout();
    this.bindSearchViewportLayout();
    this.measureAndApplyPaneLayout();
    this.syncSearchViewportLayout();
    this.bindMobileToolbarLayout();
    if (setupPending) this.scheduleSetupPrompt();
    if (searchPending) this.scheduleSearchRefresh(0);
    if (selectionPending) this.scheduleSelectionSave();
  }

  private scheduleSetupPrompt(delay = 100): void {
    if (this.viewClosed || this.plugin.data.settings.setupComplete) return;
    if (this.setupTimer !== null) this.timerWindow.clearTimeout(this.setupTimer);
    const ownsBase = this.createOpenedBaseGuard();
    this.setupTimer = this.timerWindow.setTimeout(() => {
      this.setupTimer = null;
      if (this.viewClosed || !ownsBase()) return;
      this.openSetupWizard();
    }, delay);
  }

  private scheduleSearchRefresh(delay = 120): void {
    if (this.searchDebounce !== null) this.timerWindow.clearTimeout(this.searchDebounce);
    const scheduledQuery = this.query;
    const scheduledBaseId = this.loadedBaseId;
    const scheduledDataEpoch = this.loadedDataEpoch;
    this.searchDebounce = this.timerWindow.setTimeout(() => {
      this.searchDebounce = null;
      if (this.viewClosed
        || scheduledQuery !== this.query
        || scheduledBaseId !== this.plugin.getActiveKnowledgeBaseId()
        || scheduledDataEpoch !== this.currentDataEpoch()) return;
      this.renderTree();
      this.resetSearchScrollPosition();
      this.timerWindow.requestAnimationFrame(() => {
        if (!this.viewClosed && scheduledQuery === this.query) this.resetSearchScrollPosition();
      });
    }, delay);
  }

  private scheduleSelectionSave(delay = 1000): void {
    if (this.selectionSaveTimer !== null) this.timerWindow.clearTimeout(this.selectionSaveTimer);
    const ownsBase = this.createOpenedBaseGuard();
    this.selectionSaveTimer = this.timerWindow.setTimeout(() => {
      this.selectionSaveTimer = null;
      if (this.viewClosed || !ownsBase()) return;
      this.run(() => this.saveSelectionState());
    }, delay);
  }

  async reload(withinOperation = false): Promise<void> {
    const focusBefore = captureViewFocus(this.contentEl);
    this.captureAttachmentFocus();
    const listScrollBefore = this.paneLayout === "wide" ? this.treeEl?.scrollTop ?? 0 : this.workspaceEl?.scrollTop ?? 0;
    const detailScrollBefore = this.paneLayout === "wide" ? this.inspectorEl?.scrollTop ?? 0
      : this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-body")?.scrollTop ?? 0;
    this.measureAndApplyPaneLayout(false);
    const activeBaseId = this.plugin.getActiveKnowledgeBaseId();
    const dataEpoch = this.currentDataEpoch();
    const baseChanged = this.loadedBaseId !== activeBaseId;
    const dataChanged = this.loadedDataEpoch !== dataEpoch;
    // A refresh that changes neither base nor data identity is only a display update. Replacing the
    // DOM under a touch gesture (or its pending commit) would cancel a valid move, so replay it once afterwards.
    if (!baseChanged && !dataChanged && this.touchGestureBusy()) {
      this.touchRefreshDirty = true;
      return;
    }
    this.touchRefreshDirty = false;
    const focusedSearch = this.contentEl?.querySelector?.('.ent-cc-search-box input[type="search"]') as HTMLInputElement | null | undefined;
    const searchWasFocused = Boolean(focusedSearch && focusedSearch.ownerDocument.activeElement === focusedSearch);
    const searchSelectionStart = focusedSearch?.selectionStart ?? null;
    const searchSelectionEnd = focusedSearch?.selectionEnd ?? null;
    if (baseChanged || dataChanged) {
      // Delayed work was scheduled by the previously rendered base. Once this
      // view adopts the replacement data object, those callbacks would appear
      // current again and could save/search the wrong base.
      if (this.searchDebounce !== null) this.timerWindow.clearTimeout(this.searchDebounce);
      if (this.selectionSaveTimer !== null) this.timerWindow.clearTimeout(this.selectionSaveTimer);
      this.searchDebounce = null;
      this.selectionSaveTimer = null;
      this.globalSearchResult = null;
      this.globalSearchResultKey = "";
      this.globalSearchResultScopeKey = "";
      this.globalSearchPendingKey = "";
      this.globalSearchErrorKey = "";
      this.globalSearchErrorMessage = "";
      this.globalSearchRequestGeneration += 1;
      this.pendingReturnScroll = null;
      this.loadedBaseId = activeBaseId;
      this.loadedDataEpoch = dataEpoch;
      this.staleViewNoticeShown = false;
      // A Sync refresh of the same base must not erase what the user is typing.
      // A real base switch intentionally starts from that base's clean route.
      if (baseChanged) {
        // Feedback about the previous base's files must not describe this one,
        // and a delayed completion from that base must not repopulate it.
        this.viewFeedback = null;
        this.feedbackGeneration += 1;
        this.query = "";
        this.parsedQuery = parseQuery("");
        this.searchScope = "all";
        this.searchCollectionId = "";
        this.searchAvailability = "all";
        this.searchLinkedFirst = false;
        this.inspectorSelectedByUser = false;
        this.mobileInspectorOpen = false;
        this.mobileInspectorNeedsFocus = false;
        this.mobileTreeScrollTop = 0;
        this.mobileInspectorScrollTop = 0;
      }
      this.editMode = false;
      this.curriculumArrangeMode = false;
      this.collapsedQueues = new Set(this.plugin.data.collapsed.queues);
      this.collapsedCurriculumDomains = new Set(this.plugin.data.collapsed.curriculumDomains);
      this.collapsedCurriculumNodes = new Set(this.plugin.data.collapsed.curriculumNodes);
    }
    this.records = this.plugin.getRecords();
    this.recordByPath = new Map(this.records.map((record) => [record.path, record]));
    const reconciled = await this.plugin.reconcileRecords(this.records, withinOperation);
    if (this.viewClosed) return;
    // A gesture may have begun while reconciling.
    if (!baseChanged && !dataChanged && this.touchGestureBusy()) {
      this.touchRefreshDirty = true;
      return;
    }
    if (reconciled) {
      this.records = this.plugin.getRecords();
      this.recordByPath = new Map(this.records.map((record) => [record.path, record]));
    }
    if (!tabDefinitions(this.plugin.data.settings, this.records, this.plugin.getLibraries())
      .some((tab) => tab.id === this.plugin.data.activeTab)
      && !this.plugin.isDataReadOnly()) {
      this.plugin.data.activeTab = "curriculum";
      if (this.searchScope === "library") this.searchScope = "current";
      await this.plugin.saveViewState(withinOperation);
      if (this.viewClosed || !this.guardLoadedBase()) return;
    }
    this.curriculum = buildCurriculumTree(
      this.records,
      this.plugin.data.curriculumVisual,
      this.plugin.data.settings.workspaceMode === "ent-clinical",
    );
    if (!baseChanged && this.hasGlobalSearch() && this.globalSearchResultKey !== this.globalSearchKey()) {
      this.pendingReturnScroll = { searchKey: this.globalSearchKey(), listScrollTop: listScrollBefore, detailScrollTop: detailScrollBefore };
    }
    // Ordinary vault changes can refresh only the result tree. Keeping the
    // input node alive prevents iOS from dismissing the software keyboard.
    if (searchWasFocused && !baseChanged && !dataChanged && this.treeEl) {
      this.refreshChromeCounts();
      this.renderTree();
      // The wide-layout inspector pane must not keep showing a record this
      // vault change deleted or renamed. Compact layouts render the inspector
      // as its own route and have no pane element here.
      if (!this.isCompactInspectorLayout() && this.inspectorEl) this.renderInspector();
      return;
    }
    // The snapshot above predates the awaits. Whatever the user chose since then
    // (render() restores that itself) outranks it.
    const focusAtRender = captureViewFocus(this.contentEl);
    const focusUnchanged = !focusAtRender || (focusBefore !== null
      && focusAtRender.key === focusBefore.key && focusAtRender.id === focusBefore.id
      && focusAtRender.label === focusBefore.label && focusAtRender.tag === focusBefore.tag);
    this.render(!baseChanged);
    if (!baseChanged && this.contentEl?.ownerDocument) {
      this.restoreReturnScrollPosition(listScrollBefore, detailScrollBefore);
      // Focus the user moved to another surface meanwhile must not be pulled back either.
      if (focusUnchanged && this.focusBelongsToView()) restoreViewFocus(this.contentEl, focusBefore);
    }
    // Same rule as above: only a user who is still where the snapshot was taken gets the search box back.
    if (searchWasFocused && !baseChanged && focusUnchanged && this.focusBelongsToView()) {
      const replacement = this.contentEl.querySelector<HTMLInputElement>('.ent-cc-search-box input[type="search"]');
      replacement?.focus({ preventScroll: true });
      if (replacement && searchSelectionStart !== null && searchSelectionEnd !== null
        && typeof replacement.setSelectionRange === "function") {
        replacement.setSelectionRange(searchSelectionStart, searchSelectionEnd);
      }
    }
  }

  /** Runs a fire-and-forget action, surfacing failures (for example read-only data) as a Notice. */
  private run(action: () => Promise<unknown>): void {
    void action().catch((error) => new Notice(errorMessage(error)));
  }

  /**
   * Bind a delayed modal, picker, or menu callback to the knowledge base that
   * opened it. This also covers the rare Sync fallback where that base was
   * archived or removed on another device while the local dialog stayed open.
   */
  private createOpenedBaseGuard(): () => boolean {
    // Capture the owner of the rendered DOM, not merely whichever base the
    // plugin has already switched to. During the async switch window old rows
    // can still receive a click while plugin.data points at the new base.
    return createOpenedBaseGuard(this.plugin, {
      message: "The active knowledge base changed. Close and reopen this action before continuing.",
      openedBaseId: this.loadedBaseId || this.plugin.getActiveKnowledgeBaseId(),
      openedDataEpoch: this.loadedBaseId ? this.loadedDataEpoch : this.currentDataEpoch(),
    });
  }

  private currentDataEpoch(): number {
    return typeof this.plugin.getDataEpoch === "function" ? this.plugin.getDataEpoch() : 0;
  }

  private currentSearchGeneration(): number {
    return typeof this.plugin.getSearchGeneration === "function" ? this.plugin.getSearchGeneration() : 0;
  }

  private globalSearchKey(query = this.query): string {
    return [
      this.plugin.getActiveKnowledgeBaseId(),
      this.currentDataEpoch(),
      this.currentSearchGeneration(),
      query,
      this.searchScope,
      this.searchScope === "collection" ? this.searchCollectionId : "",
      this.searchAvailability,
      this.searchLinkedFirst,
      this.searchScope === "library" ? libraryIdForTab(this.plugin.data.activeTab) : "",
    ].join("\u0000");
  }

  private globalSearchScopeKey(): string {
    return [
      this.plugin.getActiveKnowledgeBaseId(),
      this.currentDataEpoch(),
      this.currentSearchGeneration(),
      this.searchScope,
      this.searchScope === "collection" ? this.searchCollectionId : "",
      this.searchAvailability,
      this.searchLinkedFirst,
      this.searchScope === "library" ? libraryIdForTab(this.plugin.data.activeTab) : "",
    ].join("\u0000");
  }

  private currentSearchFilters(): SearchViewFilters {
    return cleanSearchViewFilters({ scope: this.searchScope, collectionId: this.searchCollectionId, availability: this.searchAvailability, linkedFirst: this.searchLinkedFirst });
  }

  private restoreSearchFilters(filters: SearchViewFilters, tab: MainTab): void {
    this.searchScope = filters.scope === "library" && !libraryIdForTab(tab) ? "current" : filters.scope ?? "all";
    this.searchCollectionId = filters.scope === "collection" ? filters.collectionId ?? "" : "";
    this.searchAvailability = filters.availability ?? "all";
    this.searchLinkedFirst = filters.linkedFirst ?? false;
  }

  private cancelPendingGlobalSearch(): void {
    this.globalSearchRequestGeneration += 1;
    this.globalSearchPendingKey = "";
    this.globalSearchErrorKey = "";
    this.globalSearchErrorMessage = "";
    this.pendingReturnScroll = null;
  }

  private requestGlobalSearch(key: string, query: string): void {
    if (this.globalSearchPendingKey === key) return;
    const requestGeneration = ++this.globalSearchRequestGeneration;
    this.globalSearchPendingKey = key;
    this.globalSearchErrorKey = "";
    this.globalSearchErrorMessage = "";
    const cancelled = (): boolean => this.viewClosed
      || requestGeneration !== this.globalSearchRequestGeneration
      || this.globalSearchKey(query) !== key;
    void this.plugin.searchKnowledgeBases(query, {
      limit: MAX_RENDERED_SEARCH_RESULTS,
      isCancelled: cancelled,
      ...((this.searchScope ?? "all") !== "all" ? { baseIds: [this.plugin.getActiveKnowledgeBaseId()] } : {}),
      ...(this.searchScope === "library" ? { libraryId: libraryIdForTab(this.plugin.data.activeTab) ?? undefined } : {}),
      ...(this.searchScope === "collection" ? { collectionId: this.searchCollectionId ?? "" } : {}),
      availability: this.searchAvailability,
      linkedFirst: this.searchLinkedFirst,
    }).then((result) => {
      if (!result || cancelled()) {
        if (requestGeneration === this.globalSearchRequestGeneration && this.globalSearchPendingKey === key) {
          this.globalSearchPendingKey = "";
        }
        return;
      }
      this.globalSearchResult = result;
      this.globalSearchResultKey = key;
      this.globalSearchResultScopeKey = this.globalSearchScopeKey();
      this.globalSearchPendingKey = "";
      this.renderTree();
      const pendingReturn = this.pendingReturnScroll?.searchKey === key
        ? this.pendingReturnScroll
        : null;
      if (pendingReturn) {
        this.pendingReturnScroll = null;
        this.restoreReturnScrollPosition(pendingReturn.listScrollTop, pendingReturn.detailScrollTop);
      } else {
        this.resetSearchScrollPosition();
      }
    }).catch((error) => {
      if (cancelled()) return;
      this.globalSearchPendingKey = "";
      this.globalSearchErrorKey = key;
      this.globalSearchErrorMessage = errorMessage(error);
      if (this.pendingReturnScroll?.searchKey === key) this.pendingReturnScroll = null;
      new Notice(this.globalSearchErrorMessage);
      // renderGlobalSearchResults recognizes the error key and will not retry
      // until the user explicitly chooses Retry or changes the query.
      this.renderTree();
    });
  }

  /** Block clicks from the old DOM during the brief async base-switch save. */
  private guardLoadedBase(): boolean {
    if (this.loadedBaseId === this.plugin.getActiveKnowledgeBaseId()
      && this.loadedDataEpoch === this.currentDataEpoch()) return true;
    if (!this.staleViewNoticeShown) {
      this.staleViewNoticeShown = true;
      new Notice("The knowledge base changed. Wait for the command center to refresh, then try again.", 5000);
    }
    return false;
  }

  /** Serialize selection writes and expose the active write to onClose(). */
  private saveSelectionState(): Promise<void> {
    if (!this.guardLoadedBase()) return Promise.resolve();
    const previous = this.selectionSavePromise?.catch(() => undefined) ?? Promise.resolve();
    const save = previous.then(() => this.plugin.saveViewState());
    this.selectionSavePromise = save;
    return save.finally(() => {
      if (this.selectionSavePromise === save) this.selectionSavePromise = null;
    });
  }

  private persistCollapseState(): void {
    if (!this.guardLoadedBase()) return;
    this.plugin.data.collapsed = {
      curriculumDomains: [...this.collapsedCurriculumDomains],
      curriculumNodes: [...this.collapsedCurriculumNodes],
      queues: [...this.collapsedQueues],
    };
    this.run(() => this.plugin.saveViewState());
  }

  public openQuickEntry(explicitCurrentPath?: string): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const settings = this.plugin.data.settings;
    const bases = this.plugin.getKnowledgeBases();
    const actions = [
      ...(bases.length > 1 ? [{
        id: "switch-base",
        title: `Knowledge base: ${settings.workspaceName}`,
        description: "Choose which independent knowledge base receives this entry.",
        icon: "library-big",
      }] : []),
      { id: "create-subject", title: "Create subject without a note", description: `Add a portable No note subject to ${settings.indexLabel}; create or link its Markdown note later.`, icon: "bookmark-plus" },
      {
        id: "create-note",
        title: "Create note",
        description: this.plugin.isClinicalMode()
          ? "Choose the protected proposal workflow or a custom Library, then empty or template-based content."
          : `Files into ${settings.inboxLabel} by default; the form can re-target ${settings.indexLabel}, a Collection, or a library.`,
        icon: "file-plus-2",
      },
      { id: "add-current", title: "Add current note", description: "Use the note that was active when Quick Entry opened; its file is not moved or rewritten.", icon: "panel-top" },
      { id: "add-existing", title: "Add existing note", description: "Choose an existing Markdown note, then its Index, Library, or Collection destination.", icon: "list-plus" },
      { id: "append-current", title: "Quick append to current note", description: "Add a source, question, thought, lecture, reading item, or other follow-up under its managed category.", icon: "list-end" },
      { id: "append-existing", title: "Quick append to another note", description: "Choose a Markdown note, then append one categorized follow-up item without moving the file.", icon: "file-input" },
      { id: "create-heading", title: "Create heading", description: "Create an Index group, Collection heading, or Library heading.", icon: "folder-plus" },
      { id: "create-subheading", title: "Create subheading", description: "Create a nested Index subject, Collection subheading, or Library subheading.", icon: "list-tree" },
      { id: "more", title: "More add actions", description: "Open the full Add or create menu for proposals, advanced workflows, and other actions.", icon: "ellipsis" },
    ];
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      if (action.id === "switch-base") this.openQuickEntryBasePicker(explicitCurrentPath);
      else if (action.id === "create-subject") this.startQuickCreatePlaceholder();
      else if (action.id === "create-note") this.startQuickCreateNote();
      else if (action.id === "add-current") this.startQuickAddCurrentNote(explicitCurrentPath);
      else if (action.id === "add-existing") this.startQuickAddExistingNote();
      else if (action.id === "append-current") this.plugin.openQuickAppendCurrentNote(explicitCurrentPath);
      else if (action.id === "append-existing") this.plugin.openQuickAppendExistingNote();
      else if (action.id === "create-heading") this.startQuickCreateHeading();
      else if (action.id === "create-subheading") this.startQuickCreateSubheading();
      else this.openAddActions();
    }, `Quick Entry — ${settings.workspaceName}`).open();
  }

  public openPlaceholderResolutionQueue(): void {
    if (!this.guardLoadedBase()) return;
    const queue = this.unresolvedPlaceholderQueue();
    this.query = "";
    this.parsedQuery = parseQuery("");
    this.collapsedQueues.delete("imported-placeholders");
    this.plugin.data.collapsed.queues = [...this.collapsedQueues];
    this.run(async () => {
      if (this.plugin.data.activeTab !== "queues") await this.changeTab("queues", true);
      else {
        await this.plugin.saveViewState();
        if (this.guardLoadedBase()) this.render();
      }
      if (queue.total === 0) new Notice("No imported placeholders need a Markdown note in this knowledge base.");
    });
  }

  public startResolveNextPlaceholder(): void {
    if (!this.guardLoadedBase()) return;
    const next = this.unresolvedPlaceholderQueue().ordered[0];
    if (!next) {
      new Notice("No imported placeholders need a Markdown note in this knowledge base.");
      return;
    }
    this.openPlaceholderActions(next);
  }

  private openQuickEntryBasePicker(explicitCurrentPath?: string): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const activeId = this.plugin.getActiveKnowledgeBaseId();
    const bases = this.plugin.getKnowledgeBases();
    new AddActionModal(this.app, bases.map((entry) => ({
      id: entry.id,
      title: entry.data.settings.workspaceName,
      description: entry.id === activeId
        ? "Current knowledge base"
        : `Switch to this ${entry.data.settings.workspaceMode === "ent-clinical" ? "ENT clinical" : "Generic"} knowledge base.`,
      icon: entry.id === activeId ? "check" : "library-big",
    })), (action) => {
      if (!ownsBase()) return;
      this.run(async () => {
        // The guard is checked immediately before the intentional switch. A
        // Sync replacement or another base switch while the picker was open
        // must never be mistaken for the user's explicit destination choice.
        if (!ownsBase()) return;
        if (action.id !== this.plugin.getActiveKnowledgeBaseId()) await this.plugin.switchKnowledgeBase(action.id);
        // Switching invalidates this view's original data guard. Re-acquire the
        // active view after the committed switch before opening another form.
        const activeView = await this.plugin.activateView();
        activeView.openQuickEntry(explicitCurrentPath);
      });
    }, "Choose knowledge base").open();
  }

  public startQuickCreatePlaceholder(): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    new TextPromptModal(this.app, {
      title: "Create subject without a note",
      placeholder: "Subject name",
      submitLabel: "Choose group",
      onSubmit: (title) => {
        if (!ownsBase()) return;
        new IndexGroupModal(this.app, {
          title: `Place “${title}” in ${this.plugin.data.settings.indexLabel}`,
          groupLabel: this.plugin.data.settings.groupLabel,
          initialValue: this.plugin.getIndexGroups()[0] ?? "Ungrouped",
          existingGroups: this.plugin.getIndexGroups(),
          submitLabel: "Create placeholder",
          onSubmit: async (group) => {
            if (!ownsBase()) return;
            await this.plugin.createQuickEntryPlaceholder({ title, group });
            if (!ownsBase()) return;
            new Notice(`Created “${title}” as a No note subject. No Markdown file was created.`);
          },
        }).open();
      },
    }).open();
  }

  public startQuickCreateHeading(): void {
    if (!this.guardLoadedBase()) return;
    const libraries = this.plugin.getLibraries();
    const actions = [
      { id: "index", title: `${this.plugin.data.settings.indexLabel} group`, description: "Create a stable visual group that can remain empty until subjects are added.", icon: "library" },
      { id: "collection", title: "Collection heading", description: "Create a reusable cross-category list.", icon: "folders" },
      ...libraries.map((library) => ({
        id: `library:${library.id}`,
        title: `${library.name} heading`,
        description: `Create an empty visual heading inside ${library.name}.`,
        icon: libraryIcon(library),
      })),
    ];
    const ownsBase = this.createOpenedBaseGuard();
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      if (action.id === "index") {
        new TextPromptModal(this.app, {
          title: `Create ${this.plugin.data.settings.groupLabel.toLocaleLowerCase()}`,
          placeholder: `${this.plugin.data.settings.groupLabel} name`,
          submitLabel: "Create heading",
          onSubmit: async (title) => {
            if (!ownsBase()) return;
            await this.plugin.createQuickEntryIndexGroup(title);
          },
        }).open();
      } else if (action.id === "collection") {
        new TextPromptModal(this.app, {
          title: "Create collection heading",
          placeholder: "Collection name",
          submitLabel: "Create heading",
          onSubmit: async (title) => {
            if (!ownsBase()) return;
            await this.plugin.createQuickEntryCollectionHeading(title);
          },
        }).open();
      } else {
        const libraryId = action.id.slice("library:".length);
        const library = this.plugin.getLibrary(libraryId);
        if (!library) return;
        new TextPromptModal(this.app, {
          title: `Create heading in ${library.name}`,
          placeholder: "Heading name",
          submitLabel: "Create heading",
          onSubmit: async (title) => {
            if (!ownsBase()) return;
            await this.plugin.createQuickEntryLibraryHeading(libraryId, title);
          },
        }).open();
      }
    }, "Create heading").open();
  }

  public startQuickCreateSubheading(): void {
    if (!this.guardLoadedBase()) return;
    const actions = [
      ...(this.plugin.getIndexRecords().length > 0 ? [{
        id: "index",
        title: `Nested ${this.plugin.data.settings.itemSingular}`,
        description: `Create a No note subject beneath an existing ${this.plugin.data.settings.indexLabel} subject.`,
        icon: "list-tree",
      }] : []),
      ...(this.plugin.data.collections.length > 0 ? [{
        id: "collection",
        title: "Collection subheading",
        description: "Choose a Collection heading or nested subheading, then create one subheading inside it.",
        icon: "folders",
      }] : []),
      ...this.plugin.getLibraries()
        .filter((library) => (this.plugin.data.portableIndex.libraryLayouts[library.id] ?? []).length > 0)
        .map((library) => ({
          id: `library:${library.id}`,
          title: `${library.name} subheading`,
          description: `Choose a heading or nested subheading inside ${library.name}.`,
          icon: libraryIcon(library),
        })),
    ];
    if (actions.length === 0) {
      new Notice("Create a parent index subject, collection heading, or library heading first.");
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      if (action.id === "index") this.openQuickIndexParentPicker();
      else if (action.id === "collection") this.openQuickCollectionHeadingPicker();
      else this.openQuickLibraryHeadingPicker(action.id.slice("library:".length));
    }, "Create subheading").open();
  }

  private openQuickIndexParentPicker(): void {
    const ownsBase = this.createOpenedBaseGuard();
    new RecordPickerModal(
      this.app,
      this.plugin.getIndexRecords(),
      "Choose parent subject",
      "Search indexed subjects…",
      (parent) => {
        if (!ownsBase()) return;
        new TextPromptModal(this.app, {
          title: `New subject under ${parent.title}`,
          placeholder: "Subheading or subject name",
          submitLabel: "Create placeholder",
          onSubmit: async (title) => {
            if (!ownsBase()) return;
            await this.plugin.createQuickEntryPlaceholder({ title, group: parent.domain || "Ungrouped", parentPath: parent.path });
            if (!ownsBase()) return;
            new Notice(`Created “${title}” under “${parent.title}” without creating a Markdown file.`);
          },
        }).open();
      },
    ).open();
  }

  /** Every node below the depth cap can parent one more subheading level. */
  private quickSubheadingParentActions(headings: LayoutHeading[]): Array<{ id: string; title: string; description: string; icon: string }> {
    const parents: Array<{ id: string; title: string; description: string; icon: string }> = [];
    visitLayoutNodes(headings, (node, depth, titles) => {
      if (depth >= MAX_LAYOUT_DEPTH) return;
      const nested = countNestedSubheadings(node);
      parents.push({
        id: node.id,
        title: titles.join(" / "),
        description: `${nested} nested subheading${nested === 1 ? "" : "s"}`,
        icon: "folder",
      });
    });
    return parents;
  }

  private openQuickCollectionHeadingPicker(): void {
    const ownsBase = this.createOpenedBaseGuard();
    new AddActionModal(this.app, this.quickSubheadingParentActions(this.plugin.data.collections), (action) => {
      if (!ownsBase()) return;
      const located = findLayoutNode(this.plugin.data.collections, action.id);
      if (!located) return;
      const parent = located.nested ?? located.heading;
      new TextPromptModal(this.app, {
        title: `New subheading in ${parent.title}`,
        placeholder: "Subheading name",
        submitLabel: "Create subheading",
        onSubmit: async (title) => {
          if (!ownsBase()) return;
          await this.plugin.createQuickEntryCollectionSubheading(located.heading.id, title, located.nested?.id);
        },
      }).open();
    }, "Choose Collection heading or subheading").open();
  }

  private openQuickLibraryHeadingPicker(libraryId: string): void {
    const library = this.plugin.getLibrary(libraryId);
    if (!library) return;
    const layout = this.plugin.data.portableIndex.libraryLayouts[libraryId] ?? [];
    if (layout.length === 0) {
      new Notice(`Create a heading in ${library.name} first.`);
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    new AddActionModal(this.app, this.quickSubheadingParentActions(layout), (action) => {
      if (!ownsBase()) return;
      const located = findLayoutNode(this.plugin.data.portableIndex.libraryLayouts[libraryId] ?? [], action.id);
      if (!located) return;
      const parent = located.nested ?? located.heading;
      new TextPromptModal(this.app, {
        title: `New subheading in ${parent.title}`,
        placeholder: "Subheading name",
        submitLabel: "Create subheading",
        onSubmit: async (title) => {
          if (!ownsBase()) return;
          await this.plugin.createQuickEntryLibrarySubheading(libraryId, located.heading.id, title, located.nested?.id);
        },
      }).open();
    }, `Choose heading or subheading in ${library.name}`).open();
  }

  public startQuickCreateNote(): void {
    if (!this.guardLoadedBase()) return;
    if (!this.plugin.isClinicalMode()) {
      this.openQuickCreateNoteForm();
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    const libraries = this.plugin.getLibraries().filter((library) => library.sourceKind === null);
    const actions = [
      {
        id: "proposal",
        title: "Create unverified topic proposal",
        description: "Use the protected clinical Inbox workflow; Quick Entry never bypasses review safeguards.",
        icon: "shield-alert",
      },
      ...libraries.map((library) => ({
        id: `library:${library.id}`,
        title: `Create ${library.singularName}`,
        description: `Create a note and classify it in ${library.name}.`,
        icon: libraryIcon(library),
      })),
    ];
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      if (action.id === "proposal") this.startCreateProposal();
      else {
        const libraryId = action.id.slice("library:".length);
        this.openQuickLibraryPlacementPicker(libraryId, (target) => this.startCreateLibraryNote(libraryId, target));
      }
    }, "Quick create note").open();
  }

  /**
   * The unified create-note form for the generic profile. The note files into
   * the Inbox by default; the Destination row re-targets the same form at an
   * Index group, a Collection heading or subheading, or a Library placement
   * without reopening it. Clinical mode never reaches here — its protected
   * proposal workflow is preserved in startQuickCreateNote.
   */
  public openQuickCreateNoteForm(): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const settings = this.plugin.data.settings;
    let destination: QuickCreateDestination = { kind: "inbox" };
    const initialSeed = this.quickCreateDestinationSeed(destination);
    new KnowledgeNoteModal(this.app, {
      itemSingular: settings.itemSingular,
      contextNotice: initialSeed.contextNotice,
      templates: this.plugin.getTemplateFiles(),
      initial: {
        title: "",
        folder: initialSeed.folder,
        mode: initialSeed.mode,
        templatePath: initialSeed.templatePath,
        addToCollection: false,
      },
      destination: {
        label: initialSeed.label,
        onEdit: (apply) => {
          if (!ownsBase()) return;
          this.openQuickCreateDestinationPicker((chosen) => {
            if (!ownsBase()) return;
            destination = chosen;
            apply(this.quickCreateDestinationSeed(chosen));
          });
        },
      },
      validate: (value) => {
        if (!ownsBase()) return "The active knowledge base changed. Close and reopen this form.";
        // Inbox membership is derived purely from the note living inside the
        // configured Inbox folder. A folder that drifts outside it would
        // create a note that belongs to nothing — invisible to the Inbox,
        // the Index, and search — so the mismatch must fail loudly here.
        const inboxIssue = destination.kind === "inbox" ? this.quickCreateInboxFolderIssue(value.folder) : null;
        if (inboxIssue) return inboxIssue;
        return this.plugin.validateGenericNote(value);
      },
      onSubmit: async (value) => {
        if (!ownsBase()) return;
        const tokenContext = this.quickCreateTokenContext(destination);
        const file = await this.plugin.createKnowledgeNote(value, tokenContext);
        if (!ownsBase()) {
          // The file exists but no registration can safely run against the
          // replaced knowledge base; the user must at least learn its path.
          new Notice(`The note was created at ${file.path}, but the active knowledge base changed before it could be filed. Use Add existing note to place it.`, 10000);
          return;
        }
        const notice = await this.applyQuickCreateDestination(file, destination, ownsBase);
        if (!ownsBase()) {
          new Notice(`The note was created at ${file.path}. The active knowledge base changed while it was being filed; verify its placement.`, 10000);
          return;
        }
        if (!notice) return;
        new Notice(notice);
        if (value.addToCollection && destination.kind !== "collection") this.openCollectionPicker(file.path, undefined, false, () => this.openCreatedNote(file));
        else await this.openCreatedNote(file);
      },
    }).open();
  }

  /**
   * Inbox membership requires the note to live inside the configured Inbox
   * folder; returns the blocking explanation when the given form folder
   * cannot satisfy that, and null when the destination is coherent.
   */
  private quickCreateInboxFolderIssue(folder: string): string | null {
    const settings = this.plugin.data.settings;
    const proposalFolder = settings.proposalFolder.trim().replace(/^\/+|\/+$/gu, "");
    if (!proposalFolder) {
      return `No ${settings.inboxLabel} folder is configured, so this knowledge base has no ${settings.inboxLabel}. Pick another destination with Change…, or set the ${settings.inboxLabel} folder in Settings first.`;
    }
    const cleanFolder = folder.trim().replace(/^\/+|\/+$/gu, "");
    if (cleanFolder === proposalFolder || cleanFolder.startsWith(`${proposalFolder}/`)) return null;
    return `The ${settings.inboxLabel} destination files notes inside ${proposalFolder}. Change the destination folder back, or pick another destination with Change….`;
  }

  /** The form prefills each destination would open with in its dedicated legacy flow. */
  private quickCreateDestinationSeed(destination: QuickCreateDestination): NoteDestinationSeed {
    const settings = this.plugin.data.settings;
    switch (destination.kind) {
      case "inbox":
        return {
          label: settings.inboxLabel,
          folder: settings.proposalFolder,
          mode: settings.defaultNewNoteMode,
          templatePath: settings.defaultTemplatePath,
          contextNotice: `Files into ${settings.proposalFolder.trim() || `the unconfigured ${settings.inboxLabel} folder`} without joining ${settings.indexLabel}. Use Change… to pick ${settings.indexLabel}, a Collection, or a library instead.`,
          hideCollectionToggle: false,
        };
      case "index":
        return {
          label: `${settings.indexLabel} / ${destination.group}`,
          folder: settings.defaultNoteFolder,
          mode: settings.defaultNewNoteMode,
          templatePath: settings.defaultTemplatePath,
          contextNotice: `Will be added to ${settings.indexLabel} under ${destination.group} after creation. Existing notes are never changed.`,
          hideCollectionToggle: false,
        };
      case "collection":
        return {
          label: `Collections / ${destination.label}`,
          folder: settings.defaultNoteFolder,
          mode: settings.defaultNewNoteMode,
          templatePath: settings.defaultTemplatePath,
          contextNotice: `Will be linked under ${destination.label} in My Collections after creation. The note file stays at the destination folder below.`,
          hideCollectionToggle: true,
        };
      case "library": {
        const library = this.plugin.getLibrary(destination.libraryId);
        const profile = this.plugin.getEffectiveLibraryNoteProfile(destination.libraryId);
        return {
          label: destination.label,
          folder: profile.folder,
          mode: profile.mode,
          templatePath: profile.templatePath,
          contextNotice: `Will be classified in ${library?.name ?? "the selected library"} after creation. The Markdown note is not rewritten.`,
          hideCollectionToggle: false,
        };
      }
    }
  }

  private quickCreateTokenContext(destination: QuickCreateDestination): TemplateTokenContext {
    if (destination.kind !== "library") return {};
    const library = this.plugin.getLibrary(destination.libraryId);
    if (!library) return {};
    return this.libraryTemplateTokenContext(library, destination.target);
  }

  /**
   * Files the freshly created note into the chosen destination and returns the
   * completion notice. Every layout id is re-resolved here because Sync can
   * replace collections, layouts, or libraries while the form was open; a
   * vanished destination leaves the note in its folder and says so instead of
   * failing the submission after the file already exists.
   */
  private async applyQuickCreateDestination(
    file: TFile,
    destination: QuickCreateDestination,
    ownsBase: () => boolean,
  ): Promise<string | null> {
    const settings = this.plugin.data.settings;
    const itemLabel = `${settings.itemSingular[0]?.toUpperCase() ?? "N"}${settings.itemSingular.slice(1)}`;
    try {
      switch (destination.kind) {
        case "inbox": {
          // Safety net for drift the form validation cannot see (settings
          // changed mid-form through Sync, or a case-insensitive filesystem
          // merging differently-cased folders): a note outside the configured
          // Inbox folder has no record at all, so rather than letting it
          // silently vanish from the plugin, register it in the Index.
          const proposalFolder = settings.proposalFolder.trim().replace(/^\/+|\/+$/gu, "");
          if (!proposalFolder || !pathIsInsideFolder(file.path, proposalFolder)) {
            await this.plugin.mutate(`Add created ${settings.itemSingular} to ${settings.indexLabel}`, () => {
              this.plugin.setDirectIndexMembershipState(file.path, true);
              this.plugin.data.selectedPath = file.path;
            });
            return `${itemLabel} created at ${file.path}, which is outside the configured ${settings.inboxLabel} folder, so it was added to ${settings.indexLabel} to stay findable. Existing notes were not changed.`;
          }
          this.plugin.data.selectedPath = file.path;
          await this.plugin.saveViewState();
          if (!ownsBase()) return null;
          await this.reload();
          return `${itemLabel} created in ${settings.inboxLabel}. Existing notes were not changed.`;
        }
        case "index": {
          await this.plugin.assignRecordToCatalog(file.path, "topic", { headingTitle: destination.group });
          return `${itemLabel} created in ${settings.indexLabel} under ${destination.group}. Existing notes were not changed.`;
        }
        case "collection": {
          const heading = this.plugin.data.collections.find((item) => item.id === destination.headingId);
          const subheadingExists = !destination.subheadingId
            || (heading !== undefined && subheadingChain(heading, destination.subheadingId) !== null);
          if (!heading || !subheadingExists) {
            // Without the collection link the note may sit outside every
            // visibility root; index it so it cannot vanish from the plugin.
            const rescued = await this.rescueUnfiledCreatedNote(file, ownsBase);
            return `${itemLabel} created at ${file.path}, but the chosen collection destination no longer exists${rescued ? `, so it was added to ${settings.indexLabel}` : ""}. Use Add to a collection to place it.`;
          }
          await this.plugin.mutate("Add created note to collection", () => {
            if (!this.addMembership(file.path, { headingId: destination.headingId, subheadingId: destination.subheadingId })) {
              throw new Error("That collection destination no longer exists. Organize the saved note into an available collection.");
            }
          });
          return `${itemLabel} created and linked under ${destination.label} in My Collections. The note file was not changed.`;
        }
        case "library": {
          const library = this.plugin.getLibrary(destination.libraryId);
          if (!library || library.archivedAt !== null) {
            const rescued = await this.rescueUnfiledCreatedNote(file, ownsBase);
            return `${itemLabel} created at ${file.path}, but the chosen library is no longer available${rescued ? `, so it was added to ${settings.indexLabel}` : ""}. Classify it from the record's actions menu.`;
          }
          await this.plugin.assignRecordToLibrary(file.path, destination.libraryId, destination.target);
          return `${library.singularName} created and added to ${library.name}. The Markdown note was not rewritten.`;
        }
      }
    } catch (error) {
      await this.showCreatedNoteRecovery(file, error, ownsBase);
      return null;
    }
  }

  /**
   * Destination picker for the unified create-note form: Inbox first as the
   * default, then the Index (group prompt), Collections (full-path targets,
   * with a first-heading prompt when none exist), then each library through
   * the same placement picker Quick Entry already uses.
   */
  private openQuickCreateDestinationPicker(onChosen: (destination: QuickCreateDestination) => void): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const settings = this.plugin.data.settings;
    const itemLower = settings.itemSingular.toLocaleLowerCase();
    const actions = [
      {
        id: "inbox",
        title: settings.inboxLabel,
        description: `Default. File the new ${itemLower} in ${settings.inboxLabel} without adding it to ${settings.indexLabel}.`,
        icon: "inbox",
      },
      {
        id: "index",
        title: settings.indexLabel,
        description: `Choose a ${settings.groupLabel.toLocaleLowerCase()}; the new ${itemLower} joins ${settings.indexLabel} after creation.`,
        icon: "library",
      },
      {
        id: "collection",
        title: "Collection",
        description: "Choose a Collection heading or subheading; the new note is linked there after creation.",
        icon: "folders",
      },
      ...this.plugin.getLibraries().map((library) => ({
        id: `library:${library.id}`,
        title: library.name,
        description: `Create a ${library.singularName.toLocaleLowerCase()} and classify it in ${library.name}.`,
        icon: libraryIcon(library),
      })),
    ];
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      if (action.id === "inbox") onChosen({ kind: "inbox" });
      else if (action.id === "index") {
        new IndexGroupModal(this.app, {
          title: `Choose ${settings.groupLabel.toLocaleLowerCase()}`,
          groupLabel: settings.groupLabel,
          initialValue: this.plugin.getIndexGroups()[0] ?? "Ungrouped",
          existingGroups: this.plugin.getIndexGroups(),
          submitLabel: "Use this destination",
          onSubmit: (group) => {
            if (!ownsBase()) return;
            onChosen({ kind: "index", group });
          },
        }).open();
      } else if (action.id === "collection") {
        const targets = collectionTargets(this.plugin.data.collections);
        const createCollection = (): void => {
          if (!ownsBase()) return;
          new TextPromptModal(this.app, {
            title: "New collection",
            placeholder: "Collection name",
            submitLabel: "Create heading",
            onSubmit: async (title) => {
              if (!ownsBase()) return;
              const headingId = await this.plugin.createQuickEntryCollectionHeading(title);
              if (!ownsBase()) return;
              const heading = this.plugin.data.collections.find((item) => item.id === headingId);
              if (!heading) return;
              onChosen({ kind: "collection", headingId, label: heading.title });
            },
          }).open();
        };
        if (targets.length === 0) {
          createCollection();
          return;
        }
        new CollectionPickerModal(this.app, targets, "Add", (target) => {
          if (!ownsBase()) return;
          onChosen({ kind: "collection", headingId: target.headingId, subheadingId: target.subheadingId, label: target.label });
        }, "collection", createCollection).open();
      } else {
        const libraryId = action.id.slice("library:".length);
        const library = this.plugin.getLibrary(libraryId);
        if (!library) return;
        this.openQuickLibraryPlacementPicker(libraryId, (target) => {
          const layout = this.plugin.data.portableIndex.libraryLayouts[libraryId] ?? [];
          const targetLabel = collectionTargets(layout)
            .find((candidate) => candidate.headingId === target.headingId && candidate.subheadingId === target.subheadingId)
            ?.label;
          onChosen({
            kind: "library",
            libraryId,
            target,
            label: targetLabel ? `${library.name} / ${targetLabel}` : library.name,
          });
        });
      }
    }, "Choose destination").open();
  }

  public startQuickAddExistingNote(): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const libraries = this.plugin.getLibraries()
      .filter((library) => !this.plugin.isClinicalMode() || library.sourceKind === null);
    const actions = [
      ...(!this.plugin.isClinicalMode() ? [{ id: "index", title: `Add to ${this.plugin.data.settings.indexLabel}`, description: "Choose an eligible Markdown note and its visual group.", icon: "library" }] : []),
      ...libraries.map((library) => ({ id: `library:${library.id}`, title: `Add to ${library.name}`, description: "Classify an existing note without changing its file.", icon: libraryIcon(library) })),
      { id: "collection", title: "Add to a Collection", description: "Choose an existing note, then a Collection heading or subheading.", icon: "folders" },
    ];
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      if (action.id === "index") this.startAddExistingToIndex();
      else if (action.id === "collection") this.startLinkVaultNote(false);
      else {
        const libraryId = action.id.slice("library:".length);
        this.openQuickLibraryPlacementPicker(libraryId, (target) => this.startAddExistingToLibrary(libraryId, target));
      }
    }, "Add existing note").open();
  }

  public startQuickAddCurrentNote(explicitPath?: string): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const file = explicitPath ? this.app.vault.getAbstractFileByPath(explicitPath) : this.app.workspace.getActiveFile();
    if (!(file instanceof TFile) || file.extension.toLocaleLowerCase() !== "md") {
      new Notice("Open a Markdown note first, then run quick entry: add current note.");
      return;
    }
    const libraries = this.plugin.getLibraries()
      .filter((library) => !this.plugin.isClinicalMode() || library.sourceKind === null);
    const actions = [
      ...(!this.plugin.isClinicalMode() ? [{ id: "index", title: `Add to ${this.plugin.data.settings.indexLabel}`, description: "Choose a visual group; the current note stays in place.", icon: "library" }] : []),
      ...libraries.map((library) => ({ id: `library:${library.id}`, title: `Add to ${library.name}`, description: "Classify the current note without changing it.", icon: libraryIcon(library) })),
      { id: "collection", title: "Add to a Collection", description: "Place the current note in a reusable list.", icon: "folders" },
    ];
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      if (action.id === "index") this.startQuickAddCurrentToIndex(file.path);
      else if (action.id === "collection") this.startAddCurrentNote(file.path);
      else {
        const libraryId = action.id.slice("library:".length);
        this.openQuickLibraryPlacementPicker(
          libraryId,
          (target) => this.startAddCurrentToLibrary(libraryId, file.path, target),
        );
      }
    }, `Add “${file.basename}”`).open();
  }

  private openQuickLibraryPlacementPicker(
    libraryId: string,
    onChoose: (target: CatalogPlacementTarget) => void | Promise<void>,
  ): void {
    if (!this.guardLoadedBase()) return;
    const library = this.plugin.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) return;
    const ownsBase = this.createOpenedBaseGuard();
    const layout = this.plugin.data.portableIndex.libraryLayouts[libraryId] ?? [];
    if (layout.length === 0) {
      new TextPromptModal(this.app, {
        title: `Create the first heading in ${library.name}`,
        placeholder: "Heading name",
        submitLabel: "Create heading and continue",
        onSubmit: async (title) => {
          if (!ownsBase()) return;
          const headingId = await this.plugin.createQuickEntryLibraryHeading(libraryId, title);
          if (!ownsBase()) return;
          await onChoose({ headingId });
        },
      }).open();
      return;
    }
    const targets = collectionTargets(layout);
    new CollectionPickerModal(this.app, targets, "Add", async (target) => {
      if (!ownsBase()) return;
      await onChoose({ headingId: target.headingId, subheadingId: target.subheadingId });
    }, `heading or subheading in ${library.name}`).open();
  }

  private startQuickAddCurrentToIndex(path: string): void {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) {
      new Notice("The previously active Markdown note could not be found.");
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    this.offerPlaceholderLinkChoice(file, ownsBase, () => new IndexGroupModal(this.app, {
      title: `Place “${file.basename}” in ${this.plugin.data.settings.indexLabel}`,
      groupLabel: this.plugin.data.settings.groupLabel,
      initialValue: this.plugin.suggestedIndexGroup(file),
      existingGroups: this.plugin.getIndexGroups(),
      submitLabel: `Add to ${this.plugin.data.settings.indexLabel}`,
      onSubmit: async (group) => {
        if (!ownsBase()) return;
        await this.plugin.assignRecordToCatalog(file.path, "topic", { headingTitle: group });
        if (!ownsBase()) return;
        new Notice(`Added “${file.basename}” under ${group}. The Markdown note was not changed.`);
      },
    }).open());
  }

  /**
   * Before an existing note is placed in the Index, offer every same-base unresolved subject whose exact
   * normalized title or configured ID matches it. The user links one explicitly or adds the note separately;
   * closing the choice cancels. The linking itself stays in the guarded resolvePortableSubject service.
   */
  private offerPlaceholderLinkChoice(file: TFile, ownsBase: () => boolean, addSeparately: () => void): void {
    const data = this.plugin.data;
    const index = data.portableIndex;
    const unresolved = unresolvedChoiceSubjects(index, data.settings.indexLabel, (id) => this.plugin.getLibrary(id)?.name);
    const note = unresolved.length > 0 && !this.plugin.isDataReadOnly() ? this.placeholderMatchNotes([file])[0] : undefined;
    const candidates = note ? projectPlaceholderCandidates(note, unresolved) : [];
    if (candidates.length === 0) {
      addSeparately();
      return;
    }
    const separately = `Add “${file.basename}” separately, without linking`;
    const labels = placeholderChoiceLabels(candidates);
    new StringPickerModal(this.app, [separately, ...labels], `“${file.basename}” matches an imported subject`,
      "Link a subject, or add separately", async (choice) => {
        if (choice === separately) {
          if (ownsBase()) addSeparately();
          return;
        }
        const candidate = candidates[labels.indexOf(choice)];
        // A stale choice (base, file, subject or binding changed) changes nothing. Read the live data:
        // a Sync reload may have replaced the object captured when the picker opened.
        const current = this.app.vault.getAbstractFileByPath(file.path);
        const subject = candidate && this.plugin.getPortableSubject(candidate.id);
        // The exact chosen file object, not merely a file at the same path.
        if (!ownsBase() || !subject || current !== file || subject.title !== candidate.title
          || this.plugin.data.portableIndex.resolvedPathBySubjectId[subject.id]) {
          new Notice(STALE_CHOICE_NOTICE);
          return;
        }
        await this.resolvePortableSubjectLink(subject.id, subject.title, file);
      }).open();
  }

  public openAddActions(): void {
    const ownsBase = this.createOpenedBaseGuard();
    const settings = this.plugin.data.settings;
    const activeLibraryId = libraryIdForTab(this.plugin.data.activeTab);
    const activeLibrary = activeLibraryId ? this.plugin.getLibrary(activeLibraryId) : null;
    const activeLibraryAcceptsManualAdd = Boolean(activeLibrary
      && (!this.plugin.isClinicalMode() || activeLibrary.sourceKind === null));
    const addableLibraries = this.plugin.getLibraries()
      .filter((library) => !this.plugin.isClinicalMode() || library.sourceKind === null);
    const actions = [
      ...(activeLibrary && activeLibraryAcceptsManualAdd ? [
        { id: "create-active-library", title: `Create ${libraryLabel(activeLibrary)}`, description: `Create a Markdown note and classify it directly in ${libraryLabel(activeLibrary, true)}.`, icon: "file-plus-2" },
        { id: "existing-active-library", title: `Add existing note to ${libraryLabel(activeLibrary, true)}`, description: "Classify an existing Markdown note without moving or rewriting it.", icon: "list-plus" },
        { id: "current-active-library", title: `Add current note to ${libraryLabel(activeLibrary, true)}`, description: "Classify the open Markdown note without changing its file.", icon: "panel-top" },
      ] : []),
      {
        id: "create-note",
        title: `Create ${settings.itemSingular}`,
        description: this.plugin.isClinicalMode()
          ? "Start with an empty note or choose a Markdown template and destination folder."
          : `Files into ${settings.inboxLabel} by default; the form can re-target ${settings.indexLabel}, a Collection, or a library.`,
        icon: "file-plus-2",
      },
      ...(!this.plugin.isClinicalMode() ? [{ id: "index-existing", title: `Add existing note to ${settings.indexLabel}`, description: `Index any eligible Markdown note without moving or editing its file.`, icon: "list-plus" }] : []),
      ...(this.plugin.isClinicalMode() ? [{ id: "vault-note", title: "Link an existing vault note", description: "Add a Markdown note to a collection without moving or modifying the note.", icon: "file-plus-2" }] : []),
      { id: "current-note", title: "Add current note", description: "Place the currently open note in a collection.", icon: "panel-top" },
      { id: "new-collection", title: "New collection", description: "Create a personal collection without moving or editing notes.", icon: "folder-plus" },
      ...(!activeLibraryAcceptsManualAdd && addableLibraries.length > 0 ? [
        { id: "choose-library", title: "Add to library…", description: "Choose a library, then create, select, or use the current note without changing Markdown.", icon: "library" },
      ] : []),
      { id: "new-library", title: "New library…", description: "Create another top-level section with its own headings and subheadings.", icon: "library-big" },
      { id: "existing-topic", title: `Add indexed ${settings.itemSingular}`, description: `Choose from ${settings.indexLabel} and place it under any collection heading or subheading.`, icon: "library" },
      ...(!this.plugin.isClinicalMode() ? [{ id: "vault-note", title: "Link an existing vault note to a collection", description: "Add a Markdown note to a collection without moving or modifying the note.", icon: "file-plus-2" }] : []),
    ];
    if (this.plugin.isClinicalMode()) actions.push({ id: "proposal", title: "Create topic proposal", description: "Capture an unverified clinical scaffold in the Topic Inbox for later promotion.", icon: "inbox" });
    if (this.plugin.isClinicalMode() && settings.enableAdvancedCanonicalActions) {
      actions.push(
        { id: "canonical", title: "Create canonical topic (advanced)", description: "Create an empty unverified topic directly at a validated curriculum ID and path.", icon: "shield-alert" },
        { id: "any-note", title: "Link any Markdown note (advanced)", description: "Include normally restricted areas in the picker; the note is still never moved or edited.", icon: "file-lock-2" },
      );
    }
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      if (action.id === "create-active-library" && activeLibrary) this.startCreateLibraryNote(activeLibrary.id);
      else if (action.id === "existing-active-library" && activeLibrary) this.startAddExistingToLibrary(activeLibrary.id);
      else if (action.id === "current-active-library" && activeLibrary) this.startAddCurrentToLibrary(activeLibrary.id);
      else if (action.id === "choose-library") this.openLibraryAddPicker();
      else if (action.id === "new-library") new LibraryEditorModal(this.plugin, null, () => this.render()).open();
      else if (action.id === "new-collection") this.promptNewCollection();
      else if (action.id === "create-note") {
        if (this.plugin.isClinicalMode()) this.startCreateKnowledgeNote();
        else this.openQuickCreateNoteForm();
      }
      else if (action.id === "index-existing") this.startAddExistingToIndex();
      else if (action.id === "existing-topic") this.startAddExistingTopic();
      else if (action.id === "vault-note") this.startLinkVaultNote(false);
      else if (action.id === "current-note") this.startAddCurrentNote();
      else if (action.id === "proposal") this.startCreateProposal();
      else if (action.id === "canonical") this.startCreateCanonical();
      else if (action.id === "any-note") this.startLinkVaultNote(true);
    }, `Add to ${settings.workspaceName}`).open();
  }

  private openLibraryAddPicker(): void {
    if (!this.guardLoadedBase()) return;
    const libraries = this.plugin.getLibraries()
      .filter((library) => !this.plugin.isClinicalMode() || library.sourceKind === null);
    if (libraries.length === 0) {
      new Notice("Create a custom library first, or add native clinical records through their existing source folders.");
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    new AddActionModal(this.app, libraries.map((library) => ({
      id: library.id,
      title: library.name,
      description: `Add a ${library.singularName.toLocaleLowerCase()} without moving or rewriting its Markdown note.`,
      icon: libraryIcon(library),
    })), (action) => {
      if (ownsBase()) this.openCatalogAddActions(action.id);
    }, "Choose a library").open();
  }

  private openCatalogAddActions(libraryId: string): void {
    if (!this.guardLoadedBase()) return;
    const library = this.plugin.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) return;
    if (this.plugin.isClinicalMode() && library.sourceKind !== null) {
      new Notice(`The built-in ${library.name} library follows native clinical source classification. Create a custom library for visual-only classification.`);
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    new AddActionModal(this.app, [
      { id: "create", title: `Create ${libraryLabel(library)}`, description: `Create a Markdown note and classify it directly in ${libraryLabel(library, true)}.`, icon: "file-plus-2" },
      { id: "existing", title: "Add existing note", description: "Choose any eligible Markdown note; its path and contents will not change.", icon: "list-plus" },
      { id: "current", title: "Add current note", description: "Use the currently open Markdown note without modifying it.", icon: "panel-top" },
    ], (action) => {
      if (!ownsBase()) return;
      if (action.id === "create") this.startCreateLibraryNote(libraryId);
      else if (action.id === "existing") this.startAddExistingToLibrary(libraryId);
      else this.startAddCurrentToLibrary(libraryId);
    }, `Add to ${library.name}`).open();
  }

  private libraryCreatePlacementIssue(libraryId: string, target: CatalogPlacementTarget): string | null {
    if (typeof this.plugin.isDataReadOnly === "function" && this.plugin.isDataReadOnly()) {
      return "Creating notes is unavailable while organization data is read-only.";
    }
    const library = this.plugin.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) return "That library is no longer available.";
    if (this.plugin.isClinicalMode() && library.sourceKind !== null) {
      return `The built-in ${library.name} library follows native clinical source classification.`;
    }
    const layout = this.libraryLayout(libraryId);
    const heading = target.headingId
      ? layout.find((candidate) => candidate.id === target.headingId)
      : target.subheadingId
        ? layout.find((candidate) => subheadingChain(candidate, target.subheadingId ?? "") !== null)
        : undefined;
    if (target.headingId && !heading) return "That library heading is no longer available. Reopen the action and try again.";
    if (target.subheadingId && (!heading || !subheadingChain(heading, target.subheadingId))) {
      return "That library subheading is no longer available. Reopen the action and try again.";
    }
    return null;
  }

  private startCreateLibraryNote(libraryId: string, target: CatalogPlacementTarget = {}): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const library = this.plugin.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) {
      new Notice("That library is no longer available.");
      return;
    }
    if (this.plugin.isClinicalMode() && library.sourceKind !== null) {
      new Notice(`The built-in ${library.name} library follows native clinical source classification.`);
      return;
    }
    const placementIssue = (): string | null => {
      if (!ownsBase()) return "The active knowledge base changed. Close and reopen this form.";
      return this.libraryCreatePlacementIssue(libraryId, target);
    };
    const initialPlacementIssue = placementIssue();
    if (initialPlacementIssue) {
      new Notice(initialPlacementIssue);
      return;
    }
    const profile = this.plugin.getEffectiveLibraryNoteProfile(libraryId);
    const creationPolicy = {
      openedData: this.plugin.data,
      openedBaseId: this.plugin.getActiveKnowledgeBaseId(),
      openedDataEpoch: this.plugin.getDataEpoch(),
      openedExternalChangeGeneration: this.plugin.getExternalChangeGeneration?.() ?? 0,
    };
    const targetLabel = target.headingId || target.subheadingId
      ? collectionTargets(this.libraryLayout(libraryId))
        .find((candidate) => (!target.headingId || candidate.headingId === target.headingId)
          && candidate.subheadingId === target.subheadingId)?.label
      : undefined;
    const placementLabel = targetLabel ? `${library.name} / ${targetLabel}` : library.name;
    this.startCreateKnowledgeNote({
      folder: profile.folder,
      mode: profile.mode,
      templatePath: profile.templatePath,
    }, false, async () => { /* The combined creator already committed exact placement. */ }, `${library.singularName} created${targetLabel ? ` under ${placementLabel}` : ` and added to ${library.name}`}. The Markdown note was not rewritten.`, {
      createLabel: library.singularName,
      contextNotice: target.headingId || target.subheadingId
        ? `This Markdown note will be classified under ${placementLabel} after creation. This destination is fixed for this action.`
        : `This Markdown note will be classified in ${library.name} after creation. You can choose its heading or subheading from the record’s actions menu.`,
      createNote: (value) => this.plugin.createKnowledgeNoteInLibrary(value, libraryId, target, creationPolicy),
      placementIssue,
    });
  }

  private libraryTemplateTokenContext(
    library: LibraryDefinition,
    target: CatalogPlacementTarget = {},
    record?: VaultRecord,
  ): TemplateTokenContext {
    const layout = this.plugin.data.portableIndex.libraryLayouts[library.id] ?? [];
    const heading = target.headingId
      ? layout.find((candidate) => candidate.id === target.headingId)
      : target.subheadingId
        ? layout.find((candidate) => findNestedSubheading(candidate, (node) => node.id === target.subheadingId) !== null)
        : undefined;
    // {{yaml:category}} resolves to the exact node the subject is placed in,
    // however deep, falling back to the heading title.
    const subheading = target.subheadingId && heading
      ? findNestedSubheading(heading, (node) => node.id === target.subheadingId) ?? undefined
      : undefined;
    const subject = record?.portableId ? this.plugin.getPortableSubject(record.portableId) : null;
    const parent = subject?.parentId ? this.plugin.getPortableSubject(subject.parentId) : null;
    return {
      id: record?.curriculumId ?? "",
      category: subheading?.title ?? heading?.title ?? record?.domain ?? library.name,
      parent: parent?.title ?? record?.parentTopic ?? "",
      library: library.name,
      type: library.singularName,
    };
  }

  private libraryPlacementForSubject(libraryId: string, subjectId: string | undefined): CatalogPlacementTarget {
    if (!subjectId) return {};
    for (const heading of this.plugin.data.portableIndex.libraryLayouts[libraryId] ?? []) {
      if (heading.subjects.includes(subjectId)) return { headingId: heading.id };
      const subheading = findNestedSubheading(heading, (node) => node.subjects.includes(subjectId));
      if (subheading) return { headingId: heading.id, subheadingId: subheading.id };
    }
    return {};
  }

  private startAddExistingToLibrary(libraryId: string, target: CatalogPlacementTarget = {}): void {
    if (!this.guardLoadedBase()) return;
    const library = this.plugin.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) return;
    const ownsBase = this.createOpenedBaseGuard();
    const alreadyClassified = new Set(this.records
      .filter((record) => record.libraryId === libraryId && !record.isPlaceholder)
      .map((record) => record.path));
    const files = this.plugin.getVaultNoteFiles(false).filter((file) => !alreadyClassified.has(file.path));
    if (files.length === 0) {
      new Notice(`Every eligible Markdown note is already classified in ${library.name}.`);
      return;
    }
    new VaultFilePickerModal(this.app, files, `Add existing note to ${library.name}`, async (file) => {
      if (!ownsBase()) return;
      await this.plugin.assignRecordToLibrary(file.path, libraryId, target);
      if (!ownsBase()) return;
      new Notice(`Added “${file.basename}” to ${library.name}. The note stayed at ${file.path} and its contents were not changed.`);
    }).open();
  }

  private startAddCurrentToLibrary(
    libraryId: string,
    explicitPath?: string,
    target: CatalogPlacementTarget = {},
  ): void {
    if (!this.guardLoadedBase()) return;
    const library = this.plugin.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) return;
    const ownsBase = this.createOpenedBaseGuard();
    const file = explicitPath ? this.app.vault.getAbstractFileByPath(explicitPath) : this.app.workspace.getActiveFile();
    if (!(file instanceof TFile) || file.extension.toLocaleLowerCase() !== "md") {
      new Notice(`Open a Markdown note first, then add it to ${library.name}.`);
      return;
    }
    this.run(async () => {
      if (!ownsBase()) return;
      await this.plugin.assignRecordToLibrary(file.path, libraryId, target);
      if (!ownsBase()) return;
      new Notice(`Added “${file.basename}” to ${library.name}. The Markdown note was not changed.`);
    });
  }

  public openIndexManager(initialTab: ManagerTab = "indexed"): void {
    new IndexManagerModal(this.plugin, initialTab).open();
  }

  public openPortabilityCenter(mode: "export" | "import" = "export"): void {
    new ExportImportCenterModal(this.plugin, mode).open();
  }

  public openPortfolioTransfer(): void {
    new PortfolioTransferModal(this.plugin).open();
  }

  public openKnowledgeBaseManager(): void {
    new ManageKnowledgeBasesModal(this.plugin).open();
  }

  public openLibraryManager(): void {
    new ManageLibrariesModal(this.plugin, () => this.render()).open();
  }

  private showKnowledgeBaseMenu(event: MouseEvent): void {
    const menu = new Menu();
    const activeId = this.plugin.getActiveKnowledgeBaseId();
    for (const entry of this.plugin.getKnowledgeBases()) {
      menu.addItem((item) => item
        .setTitle(`${entry.data.settings.workspaceName}${entry.id === activeId ? " (current)" : ""}`)
        .setIcon(entry.id === activeId ? "check" : "library-big")
        .setDisabled(entry.id === activeId)
        .onClick(() => this.run(() => this.plugin.switchKnowledgeBase(entry.id))));
    }
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("New knowledge base…").setIcon("plus").onClick(() => new CreateKnowledgeBaseModal(this.plugin).open()));
    menu.addItem((item) => item.setTitle("Manage knowledge bases…").setIcon("settings-2").onClick(() => this.openKnowledgeBaseManager()));
    menu.showAtMouseEvent(event);
  }

  private openPortableSubjectLinkPicker(record: VaultRecord): void {
    const ownsBase = this.createOpenedBaseGuard();
    const subjectId = record.portableId;
    if (!subjectId) {
      new Notice("This imported subject has no portable identity.");
      return;
    }
    const subject = this.plugin.getPortableSubject(subjectId);
    if (!subject) {
      new Notice("This portable subject no longer exists.");
      return;
    }
    const currentPath = this.plugin.data.portableIndex.resolvedPathBySubjectId[subjectId] ?? "";
    const files = this.plugin.getVaultNoteFiles(false).filter((file) => file.path !== currentPath);
    if (files.length === 0) {
      new Notice(currentPath
        ? "No other eligible Markdown notes are available to link."
        : "No eligible Markdown notes are available to link.");
      return;
    }
    const titleKey = localeInvariantTaxonomyKey(subject.title);
    const configuredIdKey = subject.configuredId ? localeInvariantTaxonomyKey(subject.configuredId) : "";
    const ownerByPath = new Map(Object.entries(this.plugin.data.portableIndex.resolvedPathBySubjectId)
      .filter(([candidateId]) => candidateId !== subjectId)
      .map(([candidateId, path]) => [path, candidateId] as const));
    const matchNoteByPath = new Map(this.placeholderMatchNotes(files).map((candidate) => [candidate.path, candidate]));
    const candidateByPath = new Map<string, { rank: number; label: string }>();
    for (const file of files) {
      const candidate = matchNoteByPath.get(file.path);
      if (!candidate) continue;
      const titleMatches = localeInvariantTaxonomyKey(candidate.title) === titleKey;
      const idMatches = Boolean(configuredIdKey
        && candidate.curriculumId
        && localeInvariantTaxonomyKey(candidate.curriculumId) === configuredIdKey);
      if (!titleMatches && !idMatches) continue;
      const owner = ownerByPath.get(file.path);
      const kind = titleMatches && idMatches
        ? { rank: 0, label: `Exact title + configured ID candidate (${subject.title} · ${subject.configuredId})` }
        : idMatches
          ? { rank: 2, label: `Exact configured ID candidate (${subject.configuredId})` }
          : { rank: 4, label: `Exact title candidate (${subject.title})` };
      candidateByPath.set(file.path, {
        rank: kind.rank + (owner ? 1 : 0),
        label: owner ? `${kind.label} — existing portable identity` : `${kind.label} — review before linking`,
      });
    }
    files.sort((left, right) => (candidateByPath.get(left.path)?.rank ?? 10)
      - (candidateByPath.get(right.path)?.rank ?? 10)
      || left.basename.localeCompare(right.basename)
      || left.path.localeCompare(right.path));
    new VaultFilePickerModal(
      this.app,
      files,
      `${currentPath ? "Change linked note for" : "Link note to"} “${record.title}”`,
      (file) => {
        if (!ownsBase()) return;
        return this.resolvePortableSubjectLink(subjectId, record.title, file);
      },
      (file) => candidateByPath.get(file.path)?.label ?? "",
    ).open();
  }

  private async resolvePortableSubjectLink(subjectId: string, subjectTitle: string, file: TFile): Promise<void> {
    const ownsBase = this.createOpenedBaseGuard();
    if (!ownsBase()) return;
    // The path and file object the user chose; a rename or replacement afterwards is never applied.
    const reviewedPath = file.path;
    this.reviewPlaceholderEffects(ownsBase, "link", subjectId, reviewedPath, () => {
      const title = this.plugin.getPortableSubject(subjectId)?.title ?? subjectTitle;
      const ownerId = Object.entries(this.plugin.data.portableIndex.resolvedPathBySubjectId)
        .find(([candidateId, path]) => candidateId !== subjectId && path === reviewedPath)?.[0] ?? "";
      const owner = ownerId ? this.plugin.getPortableSubject(ownerId) : null;
      return {
        title: ownerId ? "Merge portable subjects?" : "Link note to imported subject?",
        intro: ownerId
          ? `“${file.basename}” is already linked to the imported subject “${owner?.title ?? file.basename}”. Linking it to “${title}” will merge that portable identity into this subject and remove the duplicate identity. The Markdown note will not be changed, and Undo remains available.`
          : `“${title}” will be linked to “${file.basename}”. The Markdown note will not be changed, and Undo remains available.`,
        label: ownerId ? "Merge and link" : "Link note",
        current: () => file.path === reviewedPath && this.app.vault.getAbstractFileByPath(reviewedPath) === file,
        apply: async () => {
          await (ownerId
            ? this.plugin.resolvePortableSubject(subjectId, reviewedPath, true)
            : this.plugin.resolvePortableSubject(subjectId, reviewedPath));
        },
        done: () => new Notice(ownerId
          ? `Linked “${title}” to “${file.basename}” after merging the duplicate portable identity. The Markdown note was not changed.`
          : `Linked “${title}” to “${file.basename}”. The Markdown note was not changed.`),
      };
    });
  }

  /**
   * Shows the exact organization effects of a link/unlink on a bounded clone,
   * then re-derives them at confirm. A changed binding or placement means the
   * reviewed text is stale: nothing is written and a fresh review opens.
   */
  private reviewPlaceholderEffects(
    ownsBase: () => boolean,
    kind: "link" | "unlink",
    subjectId: string,
    linkPath: string,
    makeReview: () => { title: string; intro: string; label: string; current(): boolean; apply(): Promise<void>; done(): void },
  ): void {
    const effects = previewPlaceholderLinkEffects(this.plugin.data, kind, subjectId, linkPath);
    if (!effects) {
      new Notice(STALE_CHOICE_NOTICE);
      return;
    }
    // Built fresh for every review, so a reopened review never reuses stale names or owner text.
    const review = makeReview();
    new ConfirmModal(this.app, review.title, `${review.intro} ${effects.lines.join(" ")}`, review.label, async () => {
      if (!ownsBase()) return;
      if (!review.current()) {
        new Notice(STALE_CHOICE_NOTICE);
        return;
      }
      if (previewPlaceholderLinkEffects(this.plugin.data, kind, subjectId, linkPath)?.key !== effects.key) {
        new Notice("The organization changed while you were reviewing. Nothing was changed; review the new effects.");
        this.reviewPlaceholderEffects(ownsBase, kind, subjectId, linkPath, makeReview);
        return;
      }
      await review.apply();
      if (!ownsBase()) return;
      review.done();
    }).open();
  }

  private confirmPortableSubjectUnlink(record: VaultRecord): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const subjectId = record.portableId;
    if (!subjectId) {
      new Notice("This note has no portable subject identity to unlink.");
      return;
    }
    const reviewedPath = this.plugin.data.portableIndex.resolvedPathBySubjectId[subjectId] ?? record.path;
    this.reviewPlaceholderEffects(ownsBase, "unlink", subjectId, "", () => {
      const title = this.plugin.getPortableSubject(subjectId)?.title ?? record.title;
      return {
        title: "Unlink note from imported subject?",
        intro: `“${title}” will return to a No note placeholder with its imported hierarchy. The Markdown note at ${reviewedPath} will not be moved, changed, or deleted. Undo remains available.`,
        label: "Unlink note",
        current: () => this.plugin.data.portableIndex.resolvedPathBySubjectId[subjectId] === reviewedPath,
        apply: () => this.plugin.unlinkPortableSubject(subjectId),
        done: () => new Notice(`Unlinked “${title}”. The imported subject is a placeholder again, and the Markdown note was not changed.`),
      };
    });
  }

  private openPlaceholderActions(record: VaultRecord): void {
    if (!this.guardLoadedBase()) return;
    if (typeof this.plugin.isDataReadOnly === "function" && this.plugin.isDataReadOnly()) {
      new Notice("Creating or linking a placeholder is unavailable while organization data is read-only.", 8000);
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    if (!record.portableId) {
      new Notice("This imported subject has no portable identity.");
      return;
    }
    const settings = this.plugin.data.settings;
    const library = record.libraryId ? this.plugin.getLibrary(record.libraryId) : null;
    const canCreateGenericNote = !this.plugin.isClinicalMode() || library?.sourceKind === null;
    const actions = !canCreateGenericNote
      ? [
          ...(record.kind === "topic" ? [{ id: "proposal", title: "Create unverified proposal", description: "Create a safety-gated topic proposal in the configured clinical Inbox, then link it.", icon: "shield-alert" }] : []),
          { id: "link", title: "Link existing note", description: "Connect this subject to an existing Markdown note without changing that note.", icon: "link" },
          { id: "keep", title: "Keep placeholder", description: "Leave the subject in the index with no Markdown note for now.", icon: "bookmark" },
        ]
      : [
          { id: "empty", title: "Create empty note", description: "Create a blank Markdown note and retain this subject’s group and hierarchy.", icon: "file-plus" },
          { id: "template", title: "Create from template", description: "Choose a local template, create a note, and retain this subject’s placement.", icon: "copy-plus" },
          { id: "link", title: "Link existing note", description: "Connect this subject to an existing Markdown note without changing that note.", icon: "link" },
          { id: "keep", title: "Keep placeholder", description: "Leave the subject in the index with no Markdown note for now.", icon: "bookmark" },
    ];
    new AddActionModal(this.app, actions, (action) => {
      if (!ownsBase()) return;
      const resolve = (file: TFile): Promise<void> => this.plugin.resolvePortableSubject(record.portableId ?? "", file.path);
      const profile = library
        ? this.plugin.getEffectiveLibraryNoteProfile(library.id)
        : { folder: settings.defaultNoteFolder, mode: settings.defaultNewNoteMode, templatePath: settings.defaultTemplatePath };
      const tokenContext = library
        ? this.libraryTemplateTokenContext(
            library,
            this.libraryPlacementForSubject(library.id, record.portableId),
            record,
          )
        : {
            id: record.curriculumId,
            category: record.domain,
            parent: record.parentTopic,
            library: "",
            type: record.topicKind,
          };
      const formContext = library ? {
        createLabel: library.singularName,
        contextNotice: `This note will resolve “${record.title}” in ${library.name} without rewriting any existing Markdown note.`,
        tokenContext,
      } : { tokenContext };
      if (action.id === "empty" || action.id === "template") {
        // Preflight the linking step BEFORE the note form opens: a freshly
        // created note would be orphaned if resolvePortableSubject rejected
        // it after the file already existed. The onCreated rescue remains
        // as the backstop for failures this check cannot foresee.
        const compatibilityIssue = this.plugin.placeholderNoteCompatibilityIssue(record.portableId ?? "", profile.folder);
        if (compatibilityIssue) {
          new Notice(compatibilityIssue);
          return;
        }
        this.startCreateKnowledgeNote(
          { title: record.title, folder: profile.folder, mode: action.id === "empty" ? "empty" : "template", templatePath: profile.templatePath },
          false,
          resolve,
          undefined,
          formContext,
        );
      } else if (action.id === "proposal") {
        this.startCreateProposal({ title: record.title, domain: record.domain, topicKind: "condition", priority: "P2", safetyCritical: false }, resolve);
      } else if (action.id === "link") {
        this.openPortableSubjectLinkPicker(record);
      } else {
        new Notice(`“${record.title}” remains available as a placeholder.`);
      }
    }, `Complete “${record.title}”`).open();
  }

  private openMembershipExplanation(record: VaultRecord): void {
    if (!this.guardLoadedBase()) return;
    new MembershipExplanationModal(this.app, record, this.plugin.data).open();
  }

  /**
   * A clinical note is visible only inside the proposal folder (Inbox), the
   * primary clinical folder, or a native source root. Returns the blocking
   * explanation for a folder the clinical classifier would never surface —
   * the ENT default note folder "01 Inbox" is such a folder, which orphaned
   * every plain clinical create until this guard existed.
   */
  private clinicalCreateFolderIssue(folder: string): string | null {
    if (!this.plugin.isClinicalMode()) return null;
    const settings = this.plugin.data.settings;
    const cleanFolder = folder.trim().replace(/^\/+|\/+$/gu, "");
    const roots = [settings.proposalFolder, settings.primaryFolder]
      .map((root) => root.trim().replace(/^\/+|\/+$/gu, ""))
      .filter(Boolean);
    if (roots.some((root) => cleanFolder === root || cleanFolder.startsWith(`${root}/`))) return null;
    return `In the clinical profile, a plain note is only visible inside ${roots.join(" or ")}. Choose one of those folders, or use the protected proposal workflow.`;
  }

  public startCreateKnowledgeNote(
    initial: Partial<GenericNoteFormValue> = {},
    indexAfterCreate = !this.plugin.isClinicalMode(),
    onCreated?: (file: TFile) => void | Promise<void>,
    completionMessage?: string,
    formContext?: CreateKnowledgeNoteFormContext,
  ): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const settings = this.plugin.data.settings;
    const clinicalMode = this.plugin.isClinicalMode();
    // The ENT default note folder is "01 Inbox", which no clinical classifier
    // branch surfaces (the proposal folder is a SUBfolder of it). A plain
    // clinical create must start inside the Inbox it will actually appear in.
    const seededFolder = initial.folder
      ?? (clinicalMode && !onCreated ? settings.proposalFolder : settings.defaultNoteFolder);
    const { placementIssue, createNote, ...modalContext } = formContext ?? {};
    new KnowledgeNoteModal(this.app, {
      itemSingular: settings.itemSingular,
      ...modalContext,
      templates: this.plugin.getTemplateFiles(),
      initial: {
        title: initial.title ?? "",
        folder: seededFolder,
        mode: initial.mode ?? settings.defaultNewNoteMode,
        templatePath: initial.templatePath ?? settings.defaultTemplatePath,
        addToCollection: initial.addToCollection ?? false,
      },
      validate: (value) => {
        if (!ownsBase()) return "The active knowledge base changed. Close and reopen this form.";
        const currentPlacementIssue = placementIssue?.();
        if (currentPlacementIssue) return currentPlacementIssue;
        if (!onCreated) {
          const clinicalIssue = this.clinicalCreateFolderIssue(value.folder);
          if (clinicalIssue) return clinicalIssue;
        }
        return this.plugin.validateGenericNote(value);
      },
      onSubmit: async (value) => {
        if (!ownsBase()) return;
        const currentPlacementIssue = placementIssue?.();
        if (currentPlacementIssue) throw new Error(currentPlacementIssue);
        const file = createNote
          ? await createNote(value)
          : await this.plugin.createKnowledgeNote(value, modalContext.tokenContext);
        if (!ownsBase()) {
          // The base changed under the form after the file was written; no
          // registration can safely run against the replacement data, so the
          // user must at least learn where the file is.
          new Notice(`The note was created at ${file.path}, but the active knowledge base changed before it could be filed. Use Add existing note to place it.`, 10000);
          return;
        }
        try {
          if (onCreated) {
            await onCreated(file);
          } else if (indexAfterCreate && !clinicalMode) {
            await this.plugin.mutate(`Add created ${settings.itemSingular} to ${settings.indexLabel}`, () => {
              this.plugin.setDirectIndexMembershipState(file.path, true);
              this.plugin.data.selectedPath = file.path;
            });
          } else {
            this.plugin.data.selectedPath = file.path;
            await this.plugin.saveViewState();
            if (!ownsBase()) throw new Error("The active knowledge base changed; verify the saved note's placement.");
            await this.reload();
            if (!ownsBase()) throw new Error("The active knowledge base changed; verify the saved note's placement.");
            if (!clinicalMode && !this.plugin.getRecord(file.path)) {
              await this.rescueUnfiledCreatedNote(file, ownsBase);
              if (!ownsBase()) throw new Error("The active knowledge base changed; verify the saved note's placement.");
              new Notice(`${settings.itemSingular[0]?.toUpperCase() ?? "N"}${settings.itemSingular.slice(1)} created at ${file.path}, which is outside every visible area, so it was added to ${settings.indexLabel} to stay findable.`, 10000);
              if (value.addToCollection) this.openCollectionPicker(file.path, undefined, false, () => this.openCreatedNote(file));
              else await this.openCreatedNote(file);
              return;
            }
          }
          if (!ownsBase()) throw new Error("The active knowledge base changed; verify the saved note's placement.");
        } catch (error) {
          await this.showCreatedNoteRecovery(file, error, ownsBase);
          return;
        }
        new Notice(completionMessage ?? (onCreated
          ? `${settings.itemSingular[0]?.toUpperCase() ?? "N"}${settings.itemSingular.slice(1)} created and linked to the imported subject.`
          : `${settings.itemSingular[0]?.toUpperCase() ?? "N"}${settings.itemSingular.slice(1)} created${indexAfterCreate && !clinicalMode ? ` and added to ${settings.indexLabel}` : ""}. Existing notes were not changed.`));
        if (value.addToCollection) this.openCollectionPicker(file.path, undefined, false, () => this.openCreatedNote(file));
        else await this.openCreatedNote(file);
      },
    }).open();
  }

  /**
   * Last-resort registration for a note that exists on disk but would appear
   * in no tab: generic mode indexes it manually; clinical mode never receives
   * silent manual membership (startup repair would prune it), so clinical
   * callers surface the path in their notice instead. A note that already
   * classifies to a visible record (its folder makes it a proposal or topic)
   * is left exactly where it is — reports false so notices stay truthful.
   */
  private async rescueUnfiledCreatedNote(file: TFile, ownsBase: () => boolean): Promise<boolean> {
    if (this.plugin.isClinicalMode() || !ownsBase()) return false;
    if (this.plugin.getRecord(file.path)) return false;
    const settings = this.plugin.data.settings;
    await this.plugin.mutate(`Add created ${settings.itemSingular} to ${settings.indexLabel}`, () => {
      this.plugin.setDirectIndexMembershipState(file.path, true);
      this.plugin.data.selectedPath = file.path;
    });
    return true;
  }

  private async showCreatedNoteRecovery(file: TFile, error: unknown, ownsBase: () => boolean): Promise<void> {
    // A second failed persistence attempt must never conceal the saved file.
    try { await this.rescueUnfiledCreatedNote(file, ownsBase); } catch { /* The recovery UI below does not depend on saving plugin data. */ }
    const reason = `The note was created at ${file.path}, but it could not be filed: ${errorMessage(error)}`;
    new Notice(reason, 10000);
    const currentFile = (): TFile => {
      const current = this.app.vault.getAbstractFileByPath(file.path);
      if (!(current instanceof TFile) || current !== file) throw new Error("The saved note was moved or replaced. Locate it in the file explorer before continuing.");
      return current;
    };
    new CreatedNoteRecoveryModal(this.app, file.path, reason,
      async () => this.plugin.openFile(currentFile(), this),
      () => this.plugin.openNoteOrganizer([currentFile().path], "command")).open();
  }

  private async openCreatedNote(file: TFile): Promise<void> {
    try { await this.plugin.openFile(file, this); }
    catch (error) { new Notice(`The note is saved at ${file.path}, but could not be opened: ${errorMessage(error)}`, 10000); }
  }

  public openSetupWizard(): void {
    if (!this.guardLoadedBase()) return;
    if (this.plugin.isClinicalMode()) {
      new Notice("Setup is only for generic knowledge bases. Change this one from the plugin settings instead.", 7000);
      return;
    }
    if (this.plugin.isDataReadOnly()) {
      new Notice("Editing is paused to protect your data, so setup cannot run now. Run the sync and backup status command for details.", 8000);
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    new WorkspaceSetupModal(this.app, this.plugin.data.settings, async (value, reviewed) => {
      // Ownership, writability, Generic mode, path/template validation and the
      // reviewed Inbox effects are all rechecked inside the one required-Undo
      // settings transaction, immediately before it writes.
      await this.plugin.commitSetupSettings(value, reviewed, ownsBase);
      if (!ownsBase()) return;
      await this.plugin.refreshViews();
      if (!ownsBase()) return;
      const settings = this.plugin.data.settings;
      new Notice(`${settings.workspaceName} is ready. Next, choose Add → Add existing note to Index to bring in your notes. No existing note was modified.`, 10000);
    }, {
      // Live reads: a settled no-op Sync reload replaces the settings object.
      currentInboxFolder: () => this.plugin.data.settings.proposalFolder,
      countInboxOnlyAffected: (nextFolder) => this.plugin.countOrphanedByProposalFolderChange(nextFolder),
    }).open();
  }

  public startAddExistingTopic(): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const topics = this.plugin.getIndexRecords();
    const settings = this.plugin.data.settings;
    new RecordPickerModal(this.app, topics, `Add indexed ${settings.itemSingular}`, `Search title, ID, ${settings.groupLabel.toLowerCase()}, or path…`, (record) => {
      if (!ownsBase()) return;
      this.openCollectionPicker(record.path);
    }).open();
  }

  public startAddExistingToIndex(): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    if (this.plugin.isClinicalMode()) {
      new Notice("Direct index membership is available in the generic knowledge-base profile.");
      return;
    }
    const files = this.plugin.getIndexCandidateFiles();
    const settings = this.plugin.data.settings;
    if (files.length === 0) {
      new Notice(`Every eligible Markdown note is already in ${settings.indexLabel}.`);
      return;
    }
    new VaultFilePickerModal(this.app, files, `Add existing note to ${settings.indexLabel}`, async (file) => {
      if (!ownsBase()) return;
      this.offerPlaceholderLinkChoice(file, ownsBase, () => new IndexGroupModal(this.app, {
        title: `Place “${file.basename}” in ${settings.indexLabel}`,
        groupLabel: settings.groupLabel,
        initialValue: this.plugin.suggestedIndexGroup(file),
        existingGroups: this.plugin.getIndexGroups(),
        submitLabel: `Add to ${settings.indexLabel}`,
        onSubmit: async (group) => {
          if (!ownsBase()) return;
          await this.plugin.assignRecordToCatalog(file.path, "topic", { headingTitle: group });
          if (!ownsBase()) return;
          new Notice(`Added to ${settings.indexLabel} under ${group}. The note stayed at ${file.path}.`);
        },
      }).open());
    }).open();
  }

  public startLinkVaultNote(includeRestricted = false): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    new VaultFilePickerModal(this.app, this.plugin.getVaultNoteFiles(includeRestricted), includeRestricted ? "Link any Markdown note (advanced)" : "Link an existing vault note", (file) => {
      if (!ownsBase()) return;
      this.openCollectionPicker(file.path);
    }).open();
  }

  private startCollectionNote(target: Membership, create: boolean): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const currentTarget = (): CollectionTarget | undefined => collectionTargets(this.plugin.data.collections)
      .find((candidate) => candidate.headingId === target.headingId && candidate.subheadingId === target.subheadingId);
    const placementIssue = (): string | null => {
      if (!ownsBase()) return "The active knowledge base changed. Close and reopen this action.";
      if (this.plugin.isDataReadOnly()) return "Organization is read-only.";
      return currentTarget() ? null : "That collection destination no longer exists. Reopen the action.";
    };
    const label = currentTarget()?.label;
    const issue = placementIssue();
    if (issue || !label) { new Notice(issue ?? "That collection destination no longer exists."); return; }
    const place = async (file: TFile): Promise<void> => {
      const assertCurrentFile = (): void => {
        if (file.extension.toLocaleLowerCase() !== "md" || this.app.vault.getAbstractFileByPath(file.path) !== file) {
          throw new Error("That Markdown note is no longer available. Reopen the action and choose it again.");
        }
      };
      const issue = placementIssue();
      if (issue) throw new Error(issue);
      assertCurrentFile();
      await this.plugin.mutate("Add note to collection", () => {
        const issue = placementIssue();
        if (issue) throw new Error(issue);
        assertCurrentFile();
        if (!this.addMembership(file.path, target)) throw new Error("That collection destination no longer exists.");
      });
    };
    if (create) {
      this.startCreateKnowledgeNote({}, false, place, `Note created and added to ${label}.`, {
        contextNotice: `This note will be added to ${label}. The collection destination is fixed for this action.`,
        hideCollectionToggle: true,
        placementIssue,
      });
    } else {
      new VaultFilePickerModal(this.app, this.plugin.getVaultNoteFiles(false), `Add existing note to ${label}`, async (file) => {
        if (!ownsBase()) return;
        await place(file);
        if (ownsBase()) new Notice(`Added to ${label}. The source note stayed in place.`);
      }).open();
    }
  }

  public startAddCurrentNote(explicitPath?: string): void {
    if (!this.guardLoadedBase()) return;
    const file = explicitPath ? this.app.vault.getAbstractFileByPath(explicitPath) : this.app.workspace.getActiveFile();
    if (explicitPath && !(file instanceof TFile)) {
      new Notice("The previously active Markdown note could not be found.");
      return;
    }
    if (!file) {
      new Notice("Open a Markdown note first, then run add current note.");
      return;
    }
    if (!(file instanceof TFile) || file.extension.toLocaleLowerCase() !== "md") {
      new Notice("Only Markdown notes can be added to collections. Open a .md note first.");
      return;
    }
    this.openCollectionPicker(file.path);
  }

  public startCreateProposal(initial: Partial<TopicFormValue> = {}, onCreated?: (file: TFile) => void | Promise<void>): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const canonicalRoot = this.plugin.data.settings.primaryFolder;
    new TopicEditorModal(this.app, {
      mode: "proposal",
      title: "Create topic proposal",
      submitLabel: "Create in Topic Inbox",
      proposalFolder: this.plugin.data.settings.proposalFolder,
      canonicalRoot,
      canonicalRecords: this.plugin.getCanonicalTopics(),
      initial,
      validate: (value) => ownsBase()
        ? this.plugin.validateProposal(value)
        : "The active knowledge base changed. Close and reopen this form.",
      onSubmit: async (value) => {
        if (!ownsBase()) return;
        const file = await this.plugin.createProposal(value);
        const checkBase = (): void => {
          if (!ownsBase()) throw new Error("The active knowledge base changed; verify the saved note's placement.");
        };
        try {
          checkBase();
          if (onCreated) {
            await onCreated(file);
            checkBase();
            // Route to the newly created Inbox proposal. Its portable subject
            // also remains projected in the index until promotion.
            this.plugin.data.activeTab = "inbox";
            this.plugin.data.selectedPath = file.path;
            this.mobileInspectorOpen = false;
            this.mobileInspectorNeedsFocus = false;
            await this.plugin.saveViewState();
            checkBase();
            await this.reload();
            checkBase();
            new Notice("Unverified topic proposal created and linked to the imported subject.");
          } else {
            this.plugin.data.activeTab = "inbox";
            this.plugin.data.selectedPath = file.path;
            await this.plugin.saveViewState();
            checkBase();
            await this.reload();
            checkBase();
            new Notice("Topic proposal created as unverified in the inbox.");
          }
          if (value.addToCollection) this.openCollectionPicker(file.path);
        } catch (error) {
          await this.showCreatedNoteRecovery(file, error, ownsBase);
        }
      },
    }).open();
  }

  public startCreateCanonical(initial: Partial<TopicFormValue> = {}): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const canonicalRoot = this.plugin.data.settings.primaryFolder;
    if (!this.plugin.data.settings.enableAdvancedCanonicalActions) {
      new Notice("Advanced canonical actions are disabled in settings.");
      return;
    }
    new TopicEditorModal(this.app, {
      mode: "canonical",
      title: "Create canonical topic — advanced",
      submitLabel: "Create unverified canonical topic",
      proposalFolder: this.plugin.data.settings.proposalFolder,
      canonicalRoot,
      canonicalRecords: this.plugin.getCanonicalTopics(),
      initial,
      validate: (value) => ownsBase()
        ? this.plugin.validateCanonical(value)
        : "The active knowledge base changed. Close and reopen this form.",
      resolveExpectedParentPath: (value) => ownsBase()
        ? resolveExpectedParentPath(value.curriculumId, value.domain, this.plugin.getCanonicalTopics())
        : "",
      onSubmit: async (value) => {
        if (!ownsBase()) return;
        const file = await this.plugin.createCanonical(value);
        const checkBase = (): void => {
          if (!ownsBase()) throw new Error("The active knowledge base changed; verify the saved note's placement.");
        };
        try {
          checkBase();
          this.plugin.data.activeTab = "curriculum";
          this.plugin.data.selectedPath = file.path;
          await this.plugin.saveViewState();
          checkBase();
          await this.reload();
          checkBase();
          new Notice("Canonical scaffold created with review_status: unverified.");
          if (value.addToCollection) this.openCollectionPicker(file.path);
        } catch (error) {
          await this.showCreatedNoteRecovery(file, error, ownsBase);
        }
      },
    }).open();
  }

  public startPromoteProposal(input?: VaultRecord): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const canonicalRoot = this.plugin.data.settings.primaryFolder;
    const record = input ?? this.recordByPath.get(this.plugin.data.selectedPath);
    if (!record || record.role !== "proposal") {
      new Notice("Select a topic inbox proposal first.");
      return;
    }
    if (record.aiLock) {
      new Notice("This proposal has AI lock enabled and cannot be promoted.");
      return;
    }
    new TopicEditorModal(this.app, {
      mode: "promote",
      title: `Promote “${record.title}”`,
      submitLabel: "Promote as unverified topic",
      proposalFolder: this.plugin.data.settings.proposalFolder,
      canonicalRoot,
      canonicalRecords: this.plugin.getCanonicalTopics(),
      initial: {
        title: record.sourceTitle || record.title,
        domain: record.domain,
        parentPath: this.parentPathFor(record),
        topicKind: record.topicKind,
        priority: record.priority || "P2",
        safetyCritical: record.safetyCritical,
        addToCollection: false,
      },
      validate: (value) => ownsBase()
        ? this.plugin.validateCanonical(value, record.path)
        : "The active knowledge base changed. Close and reopen this form.",
      resolveExpectedParentPath: (value) => ownsBase()
        ? resolveExpectedParentPath(value.curriculumId, value.domain, this.plugin.getCanonicalTopics())
        : "",
      previewDetails: (value) => ownsBase()
        ? this.promotionPreviewDetails(record, value, canonicalRoot)
        : ["The active knowledge base changed. Close and reopen this form."],
      onSubmit: async (value) => {
        if (!ownsBase()) return;
        const file = await this.plugin.promoteProposal(record.path, value);
        if (!ownsBase()) return;
        this.plugin.data.activeTab = "curriculum";
        this.plugin.data.selectedPath = file.path;
        await this.plugin.saveViewState();
        if (!ownsBase()) return;
        await this.reload();
        if (!ownsBase()) return;
        new Notice("Proposal promoted. It remains unverified pending human review.");
      },
    }).open();
  }

  public startEditCanonicalPlacement(input?: VaultRecord): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const canonicalRoot = this.plugin.data.settings.primaryFolder;
    const record = input ?? this.recordByPath.get(this.plugin.data.selectedPath);
    if (!record || record.role !== "canonical") {
      new Notice("Select a canonical topic first.");
      return;
    }
    if (!this.plugin.data.settings.enableAdvancedCanonicalActions) {
      new Notice("Advanced canonical actions are disabled in settings.");
      return;
    }
    if (record.aiLock) {
      new Notice("This note has AI lock enabled and cannot be changed.");
      return;
    }
    // The parent picker must never offer the topic itself or its own
    // descendants: choosing one would write a parent cycle into frontmatter
    // that the tree can only render by silently discarding the placement.
    const descendants = curriculumDescendantPaths(this.curriculum, record.path);
    new TopicEditorModal(this.app, {
      mode: "placement",
      title: `Edit placement for “${record.title}”`,
      submitLabel: "Apply structural placement",
      proposalFolder: this.plugin.data.settings.proposalFolder,
      canonicalRoot,
      canonicalRecords: this.plugin.getCanonicalTopics()
        .filter((candidate) => candidate.path !== record.path && !descendants.has(candidate.path)),
      initial: {
        title: record.sourceTitle || record.title,
        domain: record.domain,
        parentPath: this.parentPathFor(record),
        topicKind: record.topicKind,
        priority: record.priority || "P2",
        safetyCritical: record.safetyCritical,
        curriculumId: record.curriculumId,
        addToCollection: false,
      },
      validate: (value) => ownsBase()
        ? this.plugin.validateCanonical(value, record.path)
        : "The active knowledge base changed. Close and reopen this form.",
      resolveExpectedParentPath: (value) => ownsBase()
        ? resolveExpectedParentPath(value.curriculumId, value.domain, this.plugin.getCanonicalTopics())
        : "",
      onSubmit: async (value) => {
        if (!ownsBase()) return;
        const file = await this.plugin.editCanonicalPlacement(record.path, value);
        if (!ownsBase()) return;
        this.plugin.data.selectedPath = file.path;
        await this.plugin.saveViewState();
        if (!ownsBase()) return;
        await this.reload();
        if (!ownsBase()) return;
        new Notice("Canonical placement updated; review status was preserved.");
      },
    }).open();
  }

  private parentPathFor(record: VaultRecord): string {
    return record.parentTopic ? this.plugin.resolveLink(record.parentTopic, record.path, this.recordByPath)?.path ?? "" : "";
  }

  private promotionPreviewDetails(record: VaultRecord, value: TopicFormValue, canonicalRoot?: string): string[] {
    const parent = this.plugin.getCanonicalTopics().find((candidate) => candidate.path === value.parentPath);
    return [
      `Move from ${record.path}`,
      `Move to ${canonicalPath(value, canonicalRoot) || "Choose a valid destination"}`,
      `Curriculum placement: ${value.curriculumId || "ID required"}${parent ? ` under ${parent.curriculumId}` : ""}`,
      `Preserve ${record.sourceCount} source entr${record.sourceCount === 1 ? "y" : "ies"}; review_status stays unverified`,
      `Preserve ${countLabel(this.plugin.countMemberships(record.path), "collection membership", "collection membership(s)")}; ${countLabel(this.plugin.getBacklinkPaths(record.path).length, "backlink source", "backlink source(s)")} detected`,
    ];
  }

  private render(preserveBrowseLimits = false): void {
    this.disposeWorkspaceResize();
    this.destroyTouchDrag();
    this.clearSearchPointerInteraction();
    this.unbindMobileToolbarLayout();
    const focusedControl = this.mobileInspectorNeedsFocus ? null : captureViewFocus(this.contentEl);
    this.captureAttachmentFocus();
    // Native details toggle events are queued; read the live state before
    // replacement so an immediate keyboard action cannot close the panel.
    const currentOptions = this.contentEl.querySelector<HTMLDetailsElement>(".ent-cc-workspace-options");
    if (currentOptions) this.workspaceOptionsOpen = currentOptions.open;
    const currentFilters = this.contentEl.querySelector<HTMLDetailsElement>(".ent-cc-mobile-filters");
    if (currentFilters) this.mobileFiltersOpen = currentFilters.open;
    const currentNoteDetails = this.inspectorEl?.querySelector<HTMLDetailsElement>(".ent-cc-note-details");
    if (currentNoteDetails) this.noteDetailsOpen = currentNoteDetails.open;
    this.indexProvenanceCache = new WeakMap<object, IndexMembershipProvenanceData>();
    // A full route/tab render returns to the bounded initial page. Incremental
    // "Show more" actions use renderTree() and therefore preserve their limit.
    if (!preserveBrowseLimits) {
      this.browseRowLimit = MAX_RENDERED_BROWSE_RECORDS;
      this.browseStructureLimit = MAX_RENDERED_BROWSE_STRUCTURES;
    }
    const compact = this.isCompactInspectorLayout();
    const mobileBrowse = Platform.isMobile && compact;
    if (compact && this.mobileInspectorOpen) {
      const currentBody = this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-body");
      if (currentBody && !this.paneLayoutRenderInProgress) this.mobileInspectorScrollTop = currentBody.scrollTop;
      // Scroll is restored on every re-render, but focus moves only when the
      // route is actually entered (selectRecord); a background refresh must
      // not pull focus away from whatever the user is doing.
    }
    this.contentEl.empty();
    this.contentEl.addClass("ent-cc-view");
    this.contentEl.toggleClass("is-density-compact", this.viewDensity === "compact");
    this.applyPaneLayoutClasses();
    const shell = this.contentEl.createDiv({ cls: `ent-cc-shell is-pane-${this.paneLayout}` });

    if (compact && this.mobileInspectorOpen && !this.recordByPath.has(this.plugin.data.selectedPath)) {
      this.mobileInspectorOpen = false;
      this.mobileInspectorNeedsFocus = false;
    }

    if (this.plugin.dataCompatibilityWarning) {
      shell.createDiv({ cls: "ent-cc-compatibility-warning", text: this.plugin.dataCompatibilityWarning, attr: { role: "alert" } });
    }
    this.renderLegacyIndexSourceWarning(shell);

    if (compact && this.mobileInspectorOpen && this.recordByPath.has(this.plugin.data.selectedPath)) {
      shell.addClass("is-inspector-route");
      this.workspaceEl = null;
      this.treeEl = null;
      this.createInspector(shell);
      this.renderInspector();
      restoreViewFocus(this.contentEl, focusedControl);
      this.scheduleTouchRefreshSettle();
      return;
    }

    shell.toggleClass("is-mobile-browse", mobileBrowse);
    this.mountViewFeedback(shell);
    const header = shell.createDiv({ cls: "ent-cc-header" });
    const titleBlock = header.createDiv({ cls: "ent-cc-title-block" });
    const kickerRow = titleBlock.createDiv({ cls: "ent-cc-title-kicker-row" });
    const baseSwitcher = kickerRow.createEl("button", {
      cls: "ent-cc-base-switcher",
      type: "button",
      attr: {
        "aria-label": `Switch knowledge base. Current: ${this.plugin.data.settings.workspaceName}`,
        title: `${this.plugin.data.settings.workspaceName} — switch knowledge base`,
      },
    });
    setIcon(baseSwitcher.createSpan({ cls: "ent-cc-base-switcher-icon" }), "library-big");
    baseSwitcher.createSpan({ cls: "ent-cc-base-switcher-name", text: this.plugin.data.settings.workspaceName, attr: { dir: "auto" } });
    setIcon(baseSwitcher.createSpan({ cls: "ent-cc-base-switcher-icon" }), "chevrons-up-down");
    baseSwitcher.addEventListener("click", (event) => this.showKnowledgeBaseMenu(event));
    const workspaceTitle = titleBlock.createEl("h1", { text: this.plugin.data.settings.workspaceName, attr: { dir: "auto" } });
    const workspaceSubtitle = titleBlock.createEl("p", { text: this.plugin.data.settings.workspaceSubtitle });
    const health = titleBlock.createDiv({ cls: "ent-cc-health-summary", attr: { "aria-label": "Vault knowledge summary" } });
    this.populateHealthSummary(health);

    const primaryActions = header.createDiv({ cls: "ent-cc-header-actions" });
    const readOnly = typeof this.plugin.isDataReadOnly === "function" && this.plugin.isDataReadOnly();
    if (!this.plugin.data.settings.setupComplete) {
      const setup = primaryActions.createEl("button", { cls: "ent-cc-button ent-cc-add-button", type: "button" });
      setIcon(setup.createSpan(), "settings-2");
      setup.createSpan({ text: "Set up" });
      disableWhenReadOnly(setup, readOnly, "Set up");
      setup.addEventListener("click", () => this.openSetupWizard());
    }
    const globalAdd = primaryActions.createEl("button", { cls: "ent-cc-button ent-cc-add-button ent-cc-primary-button ent-cc-main-add", type: "button" });
    setIcon(globalAdd.createSpan(), "plus");
    globalAdd.createSpan({ text: "Add" });
    disableWhenReadOnly(globalAdd, readOnly, "Add");
    globalAdd.addEventListener("click", () => this.openAddActions());
    const organize = primaryActions.createEl("button", {
      cls: "ent-cc-button ent-cc-note-organizer-launch",
      type: "button",
      attr: {
        "aria-label": "Organize notes. You can also drop existing Obsidian Markdown notes here.",
        title: "Organize notes across knowledge bases",
      },
    });
    const options = primaryActions.createEl("details", { cls: "ent-cc-workspace-options" });
    options.open = this.workspaceOptionsOpen;
    options.addEventListener("toggle", () => {
      if (!options.isConnected) return;
      this.workspaceOptionsOpen = options.open;
      if (options.open && !mobileBrowse) {
        const filters = this.contentEl.querySelector<HTMLDetailsElement>(".ent-cc-mobile-filters");
        if (filters) filters.open = false;
        this.mobileFiltersOpen = false;
      }
    });
    const optionsSummary = options.createEl("summary", {
      cls: "ent-cc-button", text: "Details",
      attr: { "data-kbcc-focus": "workspace-options" },
    });
    options.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !options.open) return;
      event.preventDefault();
      event.stopPropagation();
      options.open = false;
      this.workspaceOptionsOpen = false;
      optionsSummary.focus({ preventScroll: true });
    });
    const detailsPanel = options.createDiv({ cls: "ent-cc-workspace-details-panel" });
    const detailsCopy = detailsPanel.createDiv({ cls: "ent-cc-title-block ent-cc-mobile-details-copy" });
    detailsCopy.append(workspaceTitle, workspaceSubtitle, health);
    const actions = detailsPanel.createDiv({ cls: "ent-cc-workspace-options-actions" });
    this.renderWorkspaceLayoutControl(actions);
    if (mobileBrowse) {
      // Keep one instance of each action and its native disclosure semantics.
      // The phone's first row is reserved for base selection, Add, and Details.
      const setup = primaryActions.querySelector<HTMLElement>(".ent-cc-add-button:not(.ent-cc-main-add)");
      if (setup) actions.append(setup);
      actions.append(organize);
    }
    setIcon(organize.createSpan(), "network");
    organize.createSpan({ text: "Organize" });
    const organizerReadOnlyNotice = "Organizing notes is unavailable while organization data is read-only.";
    disableWhenReadOnly(organize, readOnly, "Organize notes");
    organize.addEventListener("click", () => {
      if (readOnly) {
        this.setViewFeedback(organizerReadOnlyNotice, "error", "organizer");
        return;
      }
      this.plugin.openNoteOrganizer();
    });
    const acceptsOrganizerDrop = (event: DragEvent): boolean => {
      const types = event.dataTransfer ? Array.from(event.dataTransfer.types).map((type) => type.toLocaleLowerCase()) : [];
      return !types.includes("files") && (types.includes("text/plain") || types.includes("text/uri-list"));
    };
    organize.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (readOnly) {
        organize.removeClass("is-drop-target");
        if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
        return;
      }
      const accepts = acceptsOrganizerDrop(event);
      organize.toggleClass("is-drop-target", accepts);
      if (event.dataTransfer) event.dataTransfer.dropEffect = accepts ? "copy" : "none";
    });
    organize.addEventListener("dragleave", (event) => {
      if (!organize.contains(event.relatedTarget as Node | null)) organize.removeClass("is-drop-target");
    });
    organize.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      organize.removeClass("is-drop-target");
      if (readOnly) {
        this.setViewFeedback(organizerReadOnlyNotice, "error", "organizer");
        return;
      }
      this.plugin.openNoteOrganizerDrop(event.dataTransfer);
    });
    if (this.plugin.data.activeTab === "curriculum") {
      const manage = actions.createEl("button", { cls: "ent-cc-button", type: "button" });
      setIcon(manage.createSpan(), "list-tree");
      manage.createSpan({ text: "Manage" });
      manage.addEventListener("click", () => this.openIndexManager());
      const arrange = (this.curriculumArrangeMode || !mobileBrowse ? primaryActions : actions).createEl("button", {
        cls: `ent-cc-button ${this.curriculumArrangeMode ? "is-active" : ""}`,
        type: "button",
        attr: { "aria-pressed": String(this.curriculumArrangeMode) },
      });
      setIcon(arrange.createSpan(), this.curriculumArrangeMode ? "check" : "move");
      arrange.createSpan({ text: this.curriculumArrangeMode ? "Done" : "Arrange" });
      disableWhenReadOnly(arrange, readOnly, "Arrange Index");
      arrange.addEventListener("click", () => {
        this.curriculumArrangeMode = !this.curriculumArrangeMode;
        this.render(true);
        if (!this.curriculumArrangeMode) this.contentEl.querySelector<HTMLElement>(".ent-cc-workspace-options summary")?.focus({ preventScroll: true });
      });
    }
    if (this.plugin.data.activeTab === "collections") {
      const edit = (this.editMode || !mobileBrowse ? primaryActions : actions).createEl("button", {
        cls: `ent-cc-button ${this.editMode ? "is-active" : ""}`,
        type: "button",
        attr: { "aria-pressed": String(this.editMode) },
      });
      setIcon(edit.createSpan(), "pencil");
      edit.createSpan({ text: this.editMode ? "Done" : "Edit" });
      disableWhenReadOnly(edit, readOnly, "Edit collections");
      edit.addEventListener("click", () => {
        this.editMode = !this.editMode;
        this.render(true);
        if (!this.editMode) this.contentEl.querySelector<HTMLElement>(".ent-cc-workspace-options summary")?.focus({ preventScroll: true });
      });
    }
    const activeLibraryId = libraryIdForTab(this.plugin.data.activeTab);
    const activeLibrary = activeLibraryId ? this.plugin.getLibrary(activeLibraryId) : null;
    if (activeLibraryId && activeLibrary) {
      const addHeading = actions.createEl("button", { cls: "ent-cc-button", type: "button" });
      setIcon(addHeading.createSpan(), "folder-plus");
      addHeading.createSpan({ text: "New heading" });
      disableWhenReadOnly(addHeading, readOnly, "Create a Library heading");
      addHeading.addEventListener("click", () => this.promptNewLibraryHeading(activeLibraryId));
      const edit = (this.editMode || !mobileBrowse ? primaryActions : actions).createEl("button", {
        cls: `ent-cc-button ${this.editMode ? "is-active" : ""}`,
        type: "button",
        attr: { "aria-pressed": String(this.editMode) },
      });
      setIcon(edit.createSpan(), this.editMode ? "check" : "list-tree");
      edit.createSpan({ text: this.editMode ? "Done" : "Arrange" });
      disableWhenReadOnly(edit, readOnly, "Arrange Library records");
      edit.addEventListener("click", () => {
        if (this.editMode) {
          this.editMode = false;
          this.render(true);
          this.contentEl.querySelector<HTMLElement>(".ent-cc-workspace-options summary")?.focus({ preventScroll: true });
          return;
        }
        const ownsBase = this.createOpenedBaseGuard();
        this.run(async () => {
          if (!ownsBase()) return;
          await this.plugin.initializeLibraryCatalog(activeLibraryId);
          if (!ownsBase()) return;
          this.editMode = true;
          this.render();
        });
      });
    }
    // Desktop keeps Arrange/Edit and Undo beside Add; the phone's first row is
    // reserved for base selection, Add, and Details.
    const undo = iconButton(mobileBrowse ? actions : primaryActions, "undo-2", "Undo last organization change", "ent-cc-history-action");
    if (!mobileBrowse) primaryActions.append(options);
    undo.disabled = readOnly || this.plugin.data.undoStack.length === 0;
    disableWhenReadOnly(undo, readOnly, "Undo an organization change");
    undo.addEventListener("click", () => this.run(() => this.plugin.undo()));
    const redo = iconButton(actions, "redo-2", "Redo last organization change", "ent-cc-history-action");
    redo.disabled = readOnly || this.plugin.data.redoStack.length === 0;
    disableWhenReadOnly(redo, readOnly, "Redo an organization change");
    redo.addEventListener("click", () => this.run(() => this.plugin.redo()));
    iconButton(actions, "ellipsis-vertical", "Command center actions").addEventListener("click", (event) => this.showGlobalMenu(event));
    const density = actions.createEl("button", {
      cls: "ent-cc-button ent-cc-density-toggle", type: "button",
      text: this.viewDensity === "compact" ? "Comfortable" : "Compact",
      attr: { "aria-label": this.viewDensity === "compact" ? "Use comfortable view density" : "Use compact view density", "data-kbcc-focus": "density" },
    });
    density.addEventListener("click", () => {
      this.viewDensity = this.viewDensity === "compact" ? "comfortable" : "compact";
      const focus = captureViewFocus(this.contentEl);
      const scroll = this.paneLayout === "wide" ? this.treeEl?.scrollTop ?? 0 : this.workspaceEl?.scrollTop ?? 0;
      this.render(true);
      this.restoreReturnScrollPosition(scroll, 0);
      restoreViewFocus(this.contentEl, focus);
    });

    const mobileToolbar = mobileBrowse ? shell.createDiv({ cls: "ent-cc-mobile-toolbar" }) : undefined;
    this.renderTabs(mobileToolbar ?? shell);
    this.renderSearch(shell, mobileToolbar);

    const workspace = shell.createDiv({ cls: "ent-cc-workspace" });
    this.workspaceEl = workspace;
    if (mobileBrowse) {
      // The existing compact scroll owner now includes the chrome, so even
      // expanded controls can scroll away. Desktop keeps its original panes.
      // Warnings remain visible and never enter either disclosure.
      for (const child of Array.from(shell.children)) {
        if (child !== workspace) workspace.append(child);
      }
    }
    const panelId = `ent-cc-record-panel-${this.viewInstanceId}`;
    this.treeEl = workspace.createDiv({
      cls: "ent-cc-tree-panel",
      attr: {
        id: panelId,
        role: "tabpanel",
        "aria-labelledby": this.tabElementId(this.plugin.data.activeTab),
        "aria-describedby": `ent-cc-record-shortcuts-${this.viewInstanceId}`,
        tabindex: "0",
      },
    });
    this.renderTree();
    if (!compact) {
      workspace.addClass("is-adjustable-workspace");
      const separator = workspace.createDiv({ cls: "ent-cc-workspace-separator", attr: { "data-kbcc-focus": "workspace-separator", "data-ignore-swipe": "true", "aria-controls": `ent-cc-inspector-${this.viewInstanceId}` } });
      this.createInspector(workspace);
      this.renderInspector();
      workspace.toggleClass("is-inspector-collapsed", !this.inspectorSelectedByUser);
      workspace.toggleClass("is-inspector-expanded", this.inspectorExpanded && this.inspectorSelectedByUser);
      this.workspaceResize = new WorkspaceResizeController(workspace, separator, this.getWorkspaceLayoutPreference().inspectorWidth, (width) => {
        const preference = this.getWorkspaceLayoutPreference();
        // Saving the width must not store "off" for a split that is on by default.
        preference.tabletSplit = this.usesSplitView();
        preference.inspectorWidth = width;
        this.saveWorkspaceLayoutPreference();
      });
    } else {
      this.inspectorEl = null;
      workspace.addClass("is-inspector-collapsed");
    }

    const footer = shell.createDiv({ cls: "ent-cc-footer" });
    setIcon(footer.createSpan(), "shield-check");
    footer.createSpan({ text: this.plugin.isClinicalMode()
      ? "Personal organization stays separate. New clinical scaffolds are unverified and never set review approval."
      : "Personal organization and visual hierarchy stay in plugin data. Index actions never move or rewrite source notes." });
    restoreViewFocus(this.contentEl, focusedControl);
    this.bindMobileToolbarLayout();
    this.scheduleTouchRefreshSettle();
  }

  private renderLegacyIndexSourceWarning(parent: HTMLElement): void {
    if (this.plugin.isClinicalMode()) return;
    let plans: LegacyIndexReviewPlanSummary[] = [];
    let preparationError = "";
    try {
      plans = this.plugin.getLegacyIndexReviewPlans?.() ?? [];
    } catch (error) {
      preparationError = errorMessage(error, "The legacy folder review is too large to prepare safely.");
    }
    const legacySources = this.plugin.data.indexFolderSources
      .filter((source) => source.origin === "legacy-primary-folder");
    if (plans.length === 0 && legacySources.length === 0) return;
    const readOnly = this.plugin.isDataReadOnly();
    const warning = parent.createDiv({
      cls: "ent-cc-legacy-index-warning",
      attr: { role: "region", "aria-label": "Legacy linked folder review required" },
    });
    const icon = warning.createSpan({ cls: "ent-cc-legacy-index-warning-icon", attr: { "aria-hidden": "true" } });
    setIcon(icon, "triangle-alert");
    const warningText = preparationError
      ? `${preparationError} The inherited folder link remains active; no Markdown was changed.`
      : legacyIndexSourceWarningText(plans);
    warning.createSpan({
      cls: "ent-cc-legacy-index-warning-text",
      text: `${warningText}${readOnly ? " Organization is read-only; resolve the protection state before reviewing." : ""}`,
    });
    const review = warning.createEl("button", {
      cls: "ent-cc-button",
      type: "button",
      text: "Review…",
      attr: readOnly ? { title: "Resolve the read-only protection state before reviewing" } : {},
    });
    review.disabled = readOnly || Boolean(preparationError);
    review.addEventListener("click", () => {
      if (readOnly || preparationError) return;
      this.plugin.openLegacyIndexReview?.();
    });
  }

  private createInspector(parent: HTMLElement): void {
    this.inspectorEl = parent.createEl("aside", {
      cls: "ent-cc-inspector",
      attr: { id: `ent-cc-inspector-${this.viewInstanceId}`, "aria-label": "Selected knowledge record" },
    });
    this.inspectorEl.addEventListener("keydown", (event) => this.handleMobileInspectorKeydown(event));
  }

  private renderTabs(parent: HTMLElement): void {
    const tabs = tabDefinitions(this.plugin.data.settings, this.records, this.plugin.getLibraries());
    const libraryId = libraryIdForTab(this.plugin.data.activeTab);
    const tabRow = parent.createDiv({ cls: "ent-cc-tabs-row" });
    const labelId = `ent-cc-tabs-label-${this.viewInstanceId}`;
    tabRow.createSpan({ cls: "ent-cc-visually-hidden", text: "Command center sections", attr: { id: labelId } });
    // Obsidian uses aria-label as hover-tooltip text. Label this scrolling
    // region by reference so its accessible name does not cover the search bar.
    const bar = tabRow.createDiv({ cls: "ent-cc-tabs", attr: { role: "tablist", "aria-labelledby": labelId } });
    let libraryGroup: HTMLElement | null = null;
    for (const tab of tabs) {
      if (libraryIdForTab(tab.id) && !libraryGroup) {
        const groupLabelId = `ent-cc-libraries-label-${this.viewInstanceId}`;
        libraryGroup = bar.createDiv({ cls: "ent-cc-library-tabs", attr: { role: "group", "aria-labelledby": groupLabelId } });
        libraryGroup.createSpan({ cls: "ent-cc-library-tabs-label", text: "Libraries", attr: { id: groupLabelId } });
      }
      const button = (libraryIdForTab(tab.id) ? libraryGroup ?? bar : bar).createEl("button", {
        cls: `ent-cc-tab ${this.plugin.data.activeTab === tab.id ? "is-active" : ""}`,
        attr: {
          id: this.tabElementId(tab.id),
          role: "tab",
          "data-tab": tab.id,
          "aria-selected": String(this.plugin.data.activeTab === tab.id),
          "aria-controls": `ent-cc-record-panel-${this.viewInstanceId}`,
          tabindex: this.plugin.data.activeTab === tab.id ? "0" : "-1",
        },
      });
      setIcon(button.createSpan(), tab.icon);
      button.createSpan({ cls: "ent-cc-tab-label", text: tab.label });
      this.updateTabCountBadge(button.createSpan({ cls: "ent-cc-tab-count" }), tab.id);
      button.addEventListener("click", () => this.run(() => this.changeTab(tab.id)));
      button.addEventListener("keydown", (event) => {
        const index = tabs.findIndex((candidate) => candidate.id === tab.id);
        const rtl = button.ownerDocument.defaultView?.getComputedStyle(bar).direction === "rtl";
        const forward = rtl ? "ArrowLeft" : "ArrowRight";
        const backward = rtl ? "ArrowRight" : "ArrowLeft";
        const nextIndex = event.key === "Home" ? 0
          : event.key === "End" ? tabs.length - 1
            : event.key === forward ? (index + 1) % tabs.length
              : event.key === backward ? (index - 1 + tabs.length) % tabs.length
                : -1;
        if (nextIndex < 0) return;
        event.preventDefault();
        const nextTab = tabs[nextIndex];
        if (nextTab) this.run(() => this.changeTab(nextTab.id, true));
      });
    }
    const menuLabelId = `ent-cc-sections-menu-label-${this.viewInstanceId}`;
    const chooser = tabRow.createEl("button", {
      cls: "ent-cc-icon-button ent-cc-tabs-menu-button",
      attr: { type: "button", "aria-haspopup": "menu", "aria-expanded": "false", "aria-labelledby": menuLabelId,
        "data-kbcc-focus": "all-sections" },
    });
    setIcon(chooser.createSpan({ attr: { "aria-hidden": "true" } }), "list");
    chooser.createSpan({ cls: "ent-cc-visually-hidden", text: "All sections", attr: { id: menuLabelId } });
    chooser.addEventListener("click", () => {
      const baseId = this.plugin.getActiveKnowledgeBaseId();
      const menu = new Menu();
      for (const tab of tabDefinitions(this.plugin.data.settings, this.records, this.plugin.getLibraries())) {
        menu.addItem((item) => item.setTitle(tab.label).setIcon(tab.icon)
          .setChecked(tab.id === this.plugin.data.activeTab)
          .onClick(() => {
            if (this.viewClosed || !this.contentEl.contains(chooser) || baseId !== this.plugin.getActiveKnowledgeBaseId()) return;
            const available = tabDefinitions(this.plugin.data.settings, this.records, this.plugin.getLibraries());
            if (available.some((entry) => entry.id === tab.id)) this.run(() => this.changeTab(tab.id, true));
          }));
      }
      menu.onHide(() => {
        chooser.setAttribute("aria-expanded", "false");
        if (this.contentEl.contains(chooser) && chooser.ownerDocument.activeElement === chooser.ownerDocument.body) chooser.focus({ preventScroll: true });
      });
      const bounds = chooser.getBoundingClientRect();
      chooser.setAttribute("aria-expanded", "true");
      menu.setParentElement(chooser).showAtPosition({ x: bounds.left, y: bounds.bottom }, chooser.ownerDocument);
    });
    if (libraryId) {
      const settings = iconButton(tabRow, "settings-2", "Library settings", "ent-cc-library-settings-button");
      settings.setAttribute("data-kbcc-focus", "library-settings");
      settings.addEventListener("click", () => this.plugin.openLibrarySettings(libraryId));
    }
    this.revealActiveTab(bar);
  }

  private revealActiveTab(tablist: HTMLElement): void {
    this.timerWindow.setTimeout(() => {
      if (this.viewClosed
        || (typeof this.contentEl?.contains === "function" && !this.contentEl.contains(tablist))) return;
      const active = tablist.querySelector<HTMLElement>('[aria-selected="true"]');
      if (active) {
        // Pan only the horizontal strip on every device. scrollIntoView can
        // move the vertical browse owner or surrounding Obsidian workspace.
        const barRect = tablist.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();
        const rtl = tablist.ownerDocument.defaultView?.getComputedStyle(tablist).direction === "rtl";
        const offset = activeRect.width > barRect.width
          ? rtl ? activeRect.right - barRect.right : activeRect.left - barRect.left
          : activeRect.left - barRect.left + (activeRect.width - barRect.width) / 2;
        tablist.scrollLeft += offset;
      }
    }, 0);
  }

  private tabElementId(tab: MainTab): string {
    return `ent-cc-tab-${tab}-${this.viewInstanceId}`;
  }

  private async changeTab(tab: MainTab, focusTab = false): Promise<void> {
    if (!this.guardLoadedBase()) return;
    this.plugin.data.activeTab = tab;
    if (this.searchScope === "library" && !libraryIdForTab(tab)) this.searchScope = "current";
    this.inspectorSelectedByUser = false;
    this.inspectorExpanded = false;
    this.inspectorExpandedReturn = null;
    this.mobileInspectorOpen = false;
    this.editMode = false;
    this.curriculumArrangeMode = false;
    await this.plugin.saveViewState();
    if (!this.guardLoadedBase()) return;
    this.render();
    if (focusTab) this.contentEl.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus({ preventScroll: true });
  }

  private startCollectionSearch(headingId: string): void {
    if (!this.guardLoadedBase()) return;
    if (!this.plugin.data.collections.some((heading) => heading.id === headingId)) {
      new Notice("That collection is no longer available. Reopen the collections tab and choose again.");
      return;
    }
    this.searchScope = "collection";
    this.searchCollectionId = headingId;
    this.query = "";
    this.parsedQuery = parseQuery("");
    this.cancelPendingGlobalSearch();
    this.render();
    this.contentEl?.querySelector<HTMLInputElement>('.ent-cc-search-box input[type="search"]')?.focus({ preventScroll: true });
  }

  private collectionSearchLabel(): string {
    const collection = this.plugin.data.collections.find((heading) => heading.id === this.searchCollectionId);
    return collection ? `Collection: ${collection.title}` : "Collection unavailable";
  }

  async openMainTab(tab: "inbox" | "curriculum"): Promise<void> {
    await this.changeTab(tab, true);
  }

  async openLibrary(libraryId: string): Promise<void> {
    const library = this.plugin.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) {
      throw new Error("That Library is no longer available in the active knowledge base.");
    }
    await this.changeTab(libraryTabId(libraryId), true);
  }

  /** Capture the exact visible route before this view opens a Markdown note. */
  public captureReturnViewState(): KbccReturnViewState {
    const compact = this.paneLayout !== "wide";
    const inspectorBody = this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-body");
    const selectedPath = this.plugin.data.selectedPath;
    return {
      activeTab: this.plugin.data.activeTab,
      selectedPath,
      query: this.query,
      ...this.currentSearchFilters(),
      // A wide inspector is already visible beside the list. Preserve that
      // semantic detail route so a later compact return opens the same record.
      detailVisible: Boolean(selectedPath) && Boolean(compact ? this.mobileInspectorOpen : this.inspectorSelectedByUser),
      browseRowLimit: Math.min(MAX_KBCC_RETURN_BROWSE_LIMIT, Math.max(1, this.browseRowLimit)),
      browseStructureLimit: Math.min(MAX_KBCC_RETURN_BROWSE_LIMIT, Math.max(1, this.browseStructureLimit)),
      listScrollTop: Math.max(0, compact
        ? this.workspaceEl?.scrollTop ?? this.mobileTreeScrollTop
        : this.treeEl?.scrollTop ?? this.mobileTreeScrollTop),
      detailScrollTop: Math.max(0, compact
        ? inspectorBody?.scrollTop ?? this.mobileInspectorScrollTop
        : this.inspectorEl?.scrollTop ?? this.mobileInspectorScrollTop),
    };
  }

  /** Restore a note-bound route after its knowledge base has been activated. */
  public async restoreReturnViewState(state: KbccReturnViewState): Promise<boolean> {
    if (!this.guardLoadedBase()) return false;
    const availableTabs = tabDefinitions(this.plugin.data.settings, this.records, this.plugin.getLibraries());
    if (!availableTabs.some((tab) => tab.id === state.activeTab)) return false;
    this.cancelPendingGlobalSearch();
    this.globalSearchResult = null;
    this.globalSearchResultKey = "";
    this.globalSearchResultScopeKey = "";
    this.query = state.query;
    this.restoreSearchFilters(state, state.activeTab);
    this.parsedQuery = parseQuery(state.query);
    this.plugin.data.activeTab = state.activeTab;
    this.plugin.data.selectedPath = state.selectedPath && this.recordByPath.has(state.selectedPath)
      ? state.selectedPath
      : "";
    this.browseRowLimit = Math.min(MAX_KBCC_RETURN_BROWSE_LIMIT, Math.max(1, state.browseRowLimit));
    this.browseStructureLimit = Math.min(MAX_KBCC_RETURN_BROWSE_LIMIT, Math.max(1, state.browseStructureLimit));
    this.mobileTreeScrollTop = state.listScrollTop;
    this.mobileInspectorScrollTop = state.detailScrollTop;
    this.mobileInspectorOpen = state.detailVisible && Boolean(this.plugin.data.selectedPath);
    this.inspectorSelectedByUser = this.mobileInspectorOpen;
    this.mobileInspectorNeedsFocus = false;
    if (!await this.persistReturnedViewStateBestEffort()) return false;
    this.pendingReturnScroll = this.hasGlobalSearch()
      ? {
          searchKey: this.globalSearchKey(),
          listScrollTop: state.listScrollTop,
          detailScrollTop: state.detailScrollTop,
        }
      : null;
    this.render(true);
    this.restoreReturnScrollPosition(state.listScrollTop, state.detailScrollTop);
    this.focusReturnDestination(state.activeTab);
    return true;
  }

  /** Open a clean Command Center home when the note has no matching origin. */
  public async openHomePage(): Promise<void> {
    if (!this.guardLoadedBase()) return;
    const availableTabs = tabDefinitions(this.plugin.data.settings, this.records, this.plugin.getLibraries());
    const homeTab = availableTabs.some((tab) => tab.id === this.plugin.data.settings.defaultTab)
      ? this.plugin.data.settings.defaultTab
      : "curriculum";
    this.cancelPendingGlobalSearch();
    this.globalSearchResult = null;
    this.globalSearchResultKey = "";
    this.globalSearchResultScopeKey = "";
    this.query = "";
    this.parsedQuery = parseQuery("");
    this.plugin.data.activeTab = homeTab;
    this.restoreSearchFilters({}, homeTab);
    this.inspectorSelectedByUser = false;
    this.inspectorExpanded = false;
    this.inspectorExpandedReturn = null;
    this.plugin.data.selectedPath = "";
    this.mobileInspectorOpen = false;
    this.mobileInspectorNeedsFocus = false;
    this.mobileTreeScrollTop = 0;
    this.mobileInspectorScrollTop = 0;
    if (!await this.persistReturnedViewStateBestEffort()) return;
    this.render();
    this.restoreReturnScrollPosition(0, 0);
    this.focusReturnDestination(homeTab);
  }

  /** A device-local write failure must not prevent an explicit in-session navigation. */
  private async persistReturnedViewStateBestEffort(): Promise<boolean> {
    if (this.viewClosed) return false;
    let persistenceError: unknown = null;
    await this.plugin.saveViewState(false, (error) => { persistenceError = error; });
    // A base/epoch change is a real stale-view boundary, not a persistence
    // failure to ignore. Only render when this view still owns the live data.
    if (this.viewClosed || !this.guardLoadedBase()) return false;
    if (persistenceError) {
      console.warn("Knowledge Base Command Center could not persist returned view state", persistenceError);
      new Notice("The command center page opened, but this device could not preserve its current view state for a restart.", 8000);
    }
    return true;
  }

  /** Explicit editor-header navigation must establish focus inside the revealed view. */
  private focusReturnDestination(tab: MainTab): void {
    const focus = (): void => {
      if (this.viewClosed) return;
      const compactInspector = this.paneLayout !== "wide" && this.mobileInspectorOpen;
      const target = compactInspector
        ? this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-close")
        : this.contentEl.querySelector<HTMLElement>(`[data-tab="${tab}"]`);
      target?.focus({ preventScroll: true });
    };
    focus();
    this.timerWindow.requestAnimationFrame(focus);
  }

  private restoreReturnScrollPosition(listScrollTop: number, detailScrollTop: number): void {
    const compact = this.paneLayout !== "wide";
    const listOwner = compact ? this.workspaceEl : this.treeEl;
    const inspectorBody = this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-body");
    const detailOwner = compact ? inspectorBody : this.inspectorEl;
    const baseId = this.plugin.getActiveKnowledgeBaseId();
    const tab = this.plugin.data.activeTab;
    const query = this.query;
    const scope = this.searchScope;
    const collectionId = this.searchCollectionId;
    const availability = this.searchAvailability;
    const linkedFirst = this.searchLinkedFirst;
    const apply = (): void => {
      if (this.viewClosed || this.plugin.getActiveKnowledgeBaseId() !== baseId || this.plugin.data.activeTab !== tab
        || this.query !== query || this.searchScope !== scope || this.searchCollectionId !== collectionId
        || this.searchAvailability !== availability || this.searchLinkedFirst !== linkedFirst) return;
      // A later navigation may replace the leaf before these frames run.
      // Never apply this route's position to its replacement scroll owner.
      if (listOwner && listOwner === (compact ? this.workspaceEl : this.treeEl)) listOwner.scrollTop = listScrollTop;
      const currentDetailOwner = compact
        ? this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-body") : this.inspectorEl;
      if (detailOwner && detailOwner === currentDetailOwner) detailOwner.scrollTop = detailScrollTop;
    };
    apply();
    this.timerWindow.requestAnimationFrame(() => {
      apply();
      this.timerWindow.requestAnimationFrame(apply);
    });
  }

  private tabCount(tab: MainTab): number {
    if (tab === "curriculum") {
      const topicsOnly = this.plugin.isClinicalMode();
      return this.records.filter((record) => recordBelongsToIndex(record, topicsOnly)).length;
    }
    if (tab === "inbox") return this.records.filter((record) => record.role === "proposal").length;
    if (tab === "collections") return new Set(collectionPaths(this.plugin.data.collections)).size;
    if (tab === "queues") return uniqueRecords(queueRecords(this.smartQueues())).length;
    const libraryId = libraryIdForTab(tab);
    return libraryId ? this.records.filter((record) => record.libraryId === libraryId).length : 0;
  }

  private updateTabCountBadge(badge: HTMLElement, tab: MainTab): void {
    const count = this.tabCount(tab);
    const units = `${tab === "collections" ? "member " : ""}${count === 1 ? "entry" : "entries"}`;
    badge.setText(tab === "collections" ? `${count} ${count === 1 ? "member" : "members"}` : String(count));
    badge.setAttribute("aria-label", `${count} ${units}`);
    badge.setAttribute("title", `${count} ${units}`);
  }

  private populateHealthSummary(health: HTMLElement): void {
    health.empty();
    const indexRecords = this.plugin.getIndexRecords();
    const indexCount = indexRecords.length;
    const placeholders = indexRecords.filter((record) => record.isPlaceholder).length;
    // The entry total always shows; other counts appear only once they are non-zero.
    const count = (value: number, singular: string, plural: string, always = false): void => {
      if (always || value > 0) health.createSpan({ text: `${value} ${value === 1 ? singular : plural}` });
    };
    count(indexCount, "index entry", "index entries", true);
    count(indexCount - placeholders, "linked note", "linked notes");
    count(placeholders, "without a linked note", "without linked notes");
    const proposalCount = this.records.filter((record) => record.role === "proposal").length;
    if (this.plugin.isClinicalMode()) {
      const reviewedCount = this.records.filter((record) => record.reviewStatus === "reviewed").length;
      count(reviewedCount, "marked reviewed", "marked reviewed");
      count(proposalCount, "in inbox", "in inbox");
      return;
    }
    count(proposalCount, "in inbox", "in inbox");
    count(this.plugin.data.collections.length, "collection", "collections");
    count(this.plugin.data.pinnedPaths.length, "pinned", "pinned");
  }

  /** Refresh count-only chrome without replacing the focused mobile search input. */
  private refreshChromeCounts(): void {
    const health = this.contentEl.querySelector<HTMLElement>(".ent-cc-health-summary");
    if (health) this.populateHealthSummary(health);
    const availableTabs = new Set(tabDefinitions(
      this.plugin.data.settings,
      this.records,
      this.plugin.getLibraries(),
    ).map((tab) => tab.id));
    this.contentEl.querySelectorAll<HTMLElement>(".ent-cc-tab").forEach((tab) => {
      const id = tab.getAttribute("data-tab") as MainTab | null;
      if (!id || !availableTabs.has(id)) return;
      const badge = tab.querySelector<HTMLElement>(".ent-cc-tab-count");
      if (badge) this.updateTabCountBadge(badge, id);
    });
  }

  private renderSearch(parent: HTMLElement, mobileToolbar?: HTMLElement): void {
    const mobileBrowse = Platform.isMobile && this.isCompactInspectorLayout();
    const searchContainer = (mobileToolbar ?? parent).createDiv({ cls: mobileBrowse ? "ent-cc-mobile-search" : "ent-cc-desktop-search" });
    const searchRow = searchContainer.createDiv({ cls: "ent-cc-search-row" });
    const box = searchRow.createDiv({ cls: "ent-cc-search-box" });
    const readOnly = this.plugin.isDataReadOnly();
    let bulkButton: HTMLButtonElement | null = null;
    const searchPointerIds = new Set<number>();
    setIcon(box.createSpan({ cls: "ent-cc-search-icon" }), "search");
    const input = box.createEl("input", {
      type: "search",
      value: this.query,
      placeholder: mobileBrowse ? `Search ${this.plugin.data.settings.itemPlural.toLowerCase()}…` : this.plugin.isClinicalMode()
        ? "Search all bases…  domain:pediatric  priority:P1  type:procedure"
        : `Search all bases by title, ID, ${this.plugin.data.settings.groupLabel.toLowerCase()}, or path…`,
      attr: {
        id: `ent-cc-search-${this.viewInstanceId}`,
        "aria-label": `Search and filter ${this.plugin.data.settings.itemPlural}`,
        autocapitalize: "none",
        enterkeyhint: "search",
        spellcheck: "false",
      },
    });
    const clear = iconButton(box, "x", "Clear search", "ent-cc-search-clear");
    clear.type = "button";
    clear.hidden = !this.query;
    clear.addEventListener("pointerdown", (event) => {
      // Keep mouse/pen focus stable until click. Cancelling touch pointer-down
      // suppresses WebKit's synthesized click, so touch uses the shared
      // pointer/blur guard below and retains its native activation sequence.
      if (Platform.isMobile && event.pointerType !== "touch") event.preventDefault();
    });
    input.addEventListener("focus", () => {
      if (Platform.isMobile) {
        parent.addClass("is-search-focused");
        this.syncSearchViewportLayout();
        // Folding, unfolding or turning the device redraws the view and gives
        // the search box its focus back. That is not a new search.
        const keepScroll = this.paneLayoutRenderInProgress;
        this.timerWindow.requestAnimationFrame(() => {
          if (this.viewClosed || !this.contentEl.contains(input) || input.ownerDocument.activeElement !== input) return;
          this.syncSearchViewportLayout();
          if (!keepScroll) this.resetSearchScrollPosition();
        });
        if (!keepScroll) this.resetSearchScrollPosition();
      }
    });
    const scheduleSearchBlur = (): void => {
      this.timerWindow.setTimeout(() => {
        if (this.viewClosed || searchPointerIds.size > 0
          || !this.contentEl.contains(searchRow) || !this.contentEl.contains(parent)) return;
        if (!searchRow.contains(input.ownerDocument.activeElement)) {
          parent.removeClass("is-search-focused", "is-virtual-keyboard-open");
          parent.style.removeProperty("--ent-cc-search-visual-height");
          parent.style.removeProperty("--ent-cc-search-visual-shift");
          this.syncMobileToolbarLayout();
          const tablist = parent.querySelector<HTMLElement>(".ent-cc-tabs");
          if (tablist) this.revealActiveTab(tablist);
        }
      }, 0);
    };
    input.addEventListener("blur", scheduleSearchBlur);
    if (mobileBrowse) {
      parent.addEventListener("pointerdown", (event) => {
        if (!parent.classList.contains("is-search-focused")) return;
        searchPointerIds.add(event.pointerId);
        if (this.searchPointerCleanup) return;
        const ownerWindow = parent.ownerDocument.defaultView;
        if (!ownerWindow) return;
        // A pointer-induced input blur precedes its native click on WebKit.
        // Keep the result under the pointer until that action finishes. Do not
        // capture/prevent the pointer: native scrolling and long-press remain.
        const cleanup = (): void => {
          searchPointerIds.clear();
          ownerWindow.removeEventListener("pointerdown", trackPointer, true);
          ownerWindow.removeEventListener("pointerup", finishPointer, true);
          ownerWindow.removeEventListener("pointercancel", finishPointer, true);
          ownerWindow.removeEventListener("blur", finish);
          if (this.searchPointerCleanup === cleanup) this.searchPointerCleanup = null;
        };
        const finish = (): void => {
          cleanup();
          scheduleSearchBlur();
        };
        const trackPointer = (started: PointerEvent): void => { searchPointerIds.add(started.pointerId); };
        const finishPointer = (ended: PointerEvent): void => {
          searchPointerIds.delete(ended.pointerId);
          if (searchPointerIds.size === 0) finish();
        };
        this.searchPointerCleanup = cleanup;
        ownerWindow.addEventListener("pointerdown", trackPointer, true);
        ownerWindow.addEventListener("pointerup", finishPointer, true);
        ownerWindow.addEventListener("pointercancel", finishPointer, true);
        ownerWindow.addEventListener("blur", finish);
      });
    }
    input.addEventListener("input", () => {
      if (this.query !== input.value) this.cancelPendingGlobalSearch();
      this.query = input.value;
      // Commands available during the debounce window must observe the text the
      // user can already see, not the query from the previous render.
      this.parsedQuery = parseQuery(this.query);
      clear.hidden = !this.query;
      if (bulkButton) bulkButton.disabled = readOnly || !this.hasGlobalSearch();
      this.scheduleSearchRefresh();
    });
    input.addEventListener("keydown", (event) => {
      if (event.isComposing) return;
      if (event.key === "Escape" && this.query) {
        this.cancelPendingGlobalSearch();
        this.query = "";
        this.parsedQuery = parseQuery("");
        input.value = "";
        clear.hidden = true;
        if (bulkButton) bulkButton.disabled = readOnly || !this.hasGlobalSearch();
        this.renderTree();
        this.resetSearchScrollPosition();
        this.timerWindow.requestAnimationFrame(() => this.resetSearchScrollPosition());
      } else if (event.key === "Enter") {
        event.preventDefault();
        this.renderTree();
        this.resetSearchScrollPosition();
        input.blur();
      }
    });
    clear.addEventListener("click", () => {
      this.cancelPendingGlobalSearch();
      this.query = "";
      this.parsedQuery = parseQuery("");
      input.value = "";
      clear.hidden = true;
      if (bulkButton) bulkButton.disabled = readOnly || !this.hasGlobalSearch();
      this.renderTree();
      this.resetSearchScrollPosition();
      this.timerWindow.requestAnimationFrame(() => this.resetSearchScrollPosition());
      input.focus({ preventScroll: true });
    });
    const save = iconButton(searchRow, "bookmark-plus", "Save this search");
    disableWhenReadOnly(save, readOnly, "Save this search");
    save.addEventListener("click", () => this.saveCurrentSearch());
    bulkButton = iconButton(
      searchRow,
      "folder-plus",
      `Add current-base matches from ${this.plugin.data.settings.workspaceName} to a collection`,
    );
    bulkButton.disabled = readOnly || !this.hasGlobalSearch();
    disableWhenReadOnly(bulkButton, readOnly, "Add search results to a collection");
    bulkButton.addEventListener("click", () => this.addMatchingRecordsToCollection());
    const saved = searchRow.createEl("button", { cls: "ent-cc-button ent-cc-saved-button", type: "button" });
    setIcon(saved.createSpan(), "book-marked");
    saved.createSpan({ text: "Saved" });
    saved.addEventListener("click", (event) => this.showSavedViews(event));
    const filters = (mobileBrowse ? searchContainer : searchRow).createEl("details", { cls: "ent-cc-mobile-filters" });
    let filtersSummary: HTMLElement | null = null;
    if (filters) {
      filters.open = this.mobileFiltersOpen;
      filters.addEventListener("toggle", () => {
        if (filters.isConnected) {
          this.mobileFiltersOpen = filters.open;
          if (filters.open && !mobileBrowse) {
            const details = this.contentEl.querySelector<HTMLDetailsElement>(".ent-cc-workspace-options");
            if (details) details.open = false;
            this.workspaceOptionsOpen = false;
          }
          this.syncMobileToolbarLayout();
        }
      });
      filtersSummary = filters.createEl("summary", {
        cls: "ent-cc-button",
        text: "Filters",
        attr: { "data-kbcc-focus": "mobile-filters" },
      });
      filters.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !filters.open) return;
        event.preventDefault();
        event.stopPropagation();
        filters.open = false;
        this.mobileFiltersOpen = false;
        filtersSummary?.focus({ preventScroll: true });
      });
    }
    const filterPanel = filters?.createDiv({ cls: "ent-cc-mobile-filter-panel" });
    const options = (filterPanel ?? parent).createDiv({ cls: "ent-cc-search-options" });
    const scopeLabel = options.createEl("label", { cls: "ent-cc-search-option", text: "Search in" });
    const scope = scopeLabel.createEl("select", { cls: "ent-cc-search-scope", attr: { "aria-label": "Search scope", "data-kbcc-focus": "search-scope" } });
    for (const [value, label] of [["all", "All bases"], ["current", "This base"], ...(libraryIdForTab(this.plugin.data.activeTab) ? [["library", "This Library"]] : [])]) {
      scope.createEl("option", { value, text: label });
    }
    if (this.searchScope === "collection") scope.createEl("option", { value: "collection", text: this.collectionSearchLabel() });
    scope.value = this.searchScope;
    const availabilityLabel = options.createEl("label", { cls: "ent-cc-search-option", text: "Availability" });
    const availability = availabilityLabel.createEl("select", { cls: "ent-cc-search-availability", attr: { "aria-label": "Note availability", "data-kbcc-focus": "search-availability" } });
    for (const [value, label] of [["all", "All entries"], ["linked", "Linked notes"], ["placeholders", "No note"]]) availability.createEl("option", { value, text: label });
    availability.value = this.searchAvailability;
    const linkedLabel = options.createEl("label", { cls: "ent-cc-search-option ent-cc-linked-first" });
    const linkedFirst = linkedLabel.createEl("input", { type: "checkbox", cls: "ent-cc-search-linked-first", attr: { "aria-label": "Show linked notes first", "data-kbcc-focus": "linked-first" } });
    linkedFirst.checked = this.searchLinkedFirst;
    linkedLabel.createSpan({ text: "Linked notes first" });
    const updateFiltersSummary = (): void => {
      if (!filtersSummary) return;
      const activeCount = Number(this.searchScope !== "all") + Number(this.searchAvailability !== "all") + Number(this.searchLinkedFirst);
      filtersSummary.setText(activeCount ? `Filters (${activeCount})` : "Filters");
      const activeLabels = [
        this.searchScope === "collection" ? this.collectionSearchLabel() : this.searchScope === "library" ? "This Library" : this.searchScope === "current" ? "This base" : "",
        this.searchAvailability === "linked" ? "Linked notes" : this.searchAvailability === "placeholders" ? "No note" : "",
        this.searchLinkedFirst ? "Linked notes first" : "",
      ].filter(Boolean);
      filtersSummary.setAttribute("aria-label", activeLabels.length ? `Filters: ${activeLabels.join(", ")}` : "Filters");
      filtersSummary.toggleClass("is-active", activeCount > 0);
    };
    updateFiltersSummary();
    const updateScope = (): void => {
      this.searchScope = scope.value === "collection" ? "collection" : scope.value === "library" ? "library" : scope.value === "current" ? "current" : "all";
      this.searchAvailability = availability.value === "linked" ? "linked" : availability.value === "placeholders" ? "placeholders" : "all";
      this.searchLinkedFirst = linkedFirst.checked;
      updateFiltersSummary();
      if (bulkButton) bulkButton.disabled = readOnly || !this.hasGlobalSearch();
      this.cancelPendingGlobalSearch();
      this.renderTree();
      this.resetSearchScrollPosition();
    };
    scope.addEventListener("change", updateScope);
    availability.addEventListener("change", updateScope);
    linkedFirst.addEventListener("change", updateScope);

    const chips = (filterPanel ?? parent).createDiv({ cls: "ent-cc-filter-chips" });
    if (this.plugin.isClinicalMode()) {
      const definitions = [
        ["priority:P1", "P1"], ["source:gap", "Source gaps"], ["status:unverified", "Unverified"], ["safety:true", "Safety-critical"],
      ];
      for (const [token, label] of definitions) {
        const active = this.query.toLowerCase().split(/\s+/).includes(token.toLowerCase());
        const chip = chips.createEl("button", {
          cls: `ent-cc-filter-chip ${active ? "is-active" : ""}`,
          type: "button",
          text: label,
          attr: { "aria-pressed": String(active) },
        });
        chip.addEventListener("click", () => {
          this.toggleToken(token);
          const search = this.contentEl.querySelector<HTMLInputElement>('.ent-cc-search-box input[type="search"]');
          if (search) search.value = this.query;
          const pressed = this.query.toLowerCase().split(/\s+/).includes(token.toLowerCase());
          chip.toggleClass("is-active", pressed);
          chip.setAttribute("aria-pressed", String(pressed));
          this.renderTree();
          chip.focus();
        });
      }
      chips.createSpan({ text: "Tip: combine tokens with fuzzy text", cls: "ent-cc-filter-hint" });
    } else {
      chips.addClass("is-hint-only");
      chips.createSpan({ text: "Tip: fuzzy-search the title, path, configured ID, or group. Advanced field filters remain available.", cls: "ent-cc-filter-hint" });
    }
    if (filterPanel) {
      const searchActions = filterPanel.createDiv({ cls: "ent-cc-mobile-search-actions" });
      searchActions.append(save, bulkButton, saved);
    }
    this.countEl = (mobileBrowse ? parent : searchRow).createDiv({ cls: "ent-cc-topic-count" });
    this.searchStatusEl = parent.createDiv({ cls: "ent-cc-search-status", attr: { role: "status", "aria-live": "polite" } });
  }

  /**
   * A phone may retain the long index's scroll offset after the DOM is replaced
   * by a much shorter filtered result set. Reset both possible scroll owners so
   * iOS cannot leave the matches above the visible keyboard viewport.
   */
  private resetSearchScrollPosition(): void {
    this.contentEl.scrollTop = 0;
    if (this.workspaceEl) this.workspaceEl.scrollTop = 0;
    if (this.treeEl) this.treeEl.scrollTop = 0;
  }

  private clearSearchPointerInteraction(): void {
    this.searchPointerCleanup?.();
    this.searchPointerCleanup = null;
  }

  private readonly syncMobileToolbarLayout = (): void => {
    const workspace = this.workspaceEl;
    const toolbar = workspace?.querySelector?.<HTMLElement>(".ent-cc-mobile-toolbar");
    const ownerWindow = toolbar?.ownerDocument.defaultView;
    if (!workspace || !toolbar || !ownerWindow || this.viewClosed) return;
    const bounds = toolbar.getBoundingClientRect();
    const viewport = ownerWindow.visualViewport;
    const bottom = Math.min(
      workspace.getBoundingClientRect().bottom - (Number.parseFloat(ownerWindow.getComputedStyle(workspace).paddingBottom) || 0),
      (viewport?.offsetTop ?? 0) + (viewport?.height ?? ownerWindow.innerHeight),
    );
    workspace.style.setProperty("--ent-cc-toolbar-height", `${bounds.height}px`);
    toolbar.style.setProperty("--ent-cc-filter-height", `${Math.max(0, Math.min(320, workspace.clientHeight / 2, bottom - bounds.bottom - 8))}px`);
  };

  private bindMobileToolbarLayout(): void {
    this.unbindMobileToolbarLayout();
    const workspace = this.workspaceEl;
    const toolbar = workspace?.querySelector?.<HTMLElement>(".ent-cc-mobile-toolbar");
    const ownerWindow = toolbar?.ownerDocument.defaultView;
    if (!workspace || !toolbar || !ownerWindow || this.viewClosed) return;
    const Observer = (ownerWindow as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    let active = true;
    const sync = (): void => {
      if (active && this.workspaceEl === workspace && toolbar.ownerDocument.defaultView === ownerWindow) this.syncMobileToolbarLayout();
    };
    const observer = Observer ? new Observer(sync) : null;
    observer?.observe(toolbar);
    observer?.observe(workspace);
    workspace.addEventListener("scroll", sync, { passive: true });
    this.mobileToolbarCleanup = () => {
      active = false;
      observer?.disconnect();
      workspace.removeEventListener("scroll", sync);
      workspace.style.removeProperty("--ent-cc-toolbar-height");
      toolbar.style.removeProperty("--ent-cc-filter-height");
    };
    this.syncMobileToolbarLayout();
  }

  private unbindMobileToolbarLayout(): void {
    this.mobileToolbarCleanup?.();
    this.mobileToolbarCleanup = null;
  }

  private readonly syncSearchViewportLayout = (): void => {
    const shell = this.contentEl?.querySelector<HTMLElement>(".ent-cc-shell");
    if (!shell) return;
    if (!shell.classList.contains("is-search-focused")) {
      shell.style.removeProperty("--ent-cc-search-visual-height");
      shell.style.removeProperty("--ent-cc-search-visual-shift");
      shell.removeClass("is-virtual-keyboard-open");
      this.syncMobileToolbarLayout();
      return;
    }
    const viewWindow = this.searchViewportWindow ?? this.contentEl.ownerDocument.defaultView;
    if (!viewWindow) return;
    const viewport = viewWindow.visualViewport;
    const contentRect = this.contentEl.getBoundingClientRect();
    const shellRect = shell.getBoundingClientRect();
    const contentHeightBelowShellTop = Math.max(1, contentRect.bottom - shellRect.top);
    const layout = calculateSearchViewportLayout(
      viewWindow.innerHeight,
      Math.min(this.contentEl.clientHeight || viewWindow.innerHeight, contentHeightBelowShellTop),
      viewport?.height ?? viewWindow.innerHeight,
      viewport?.offsetTop ?? 0,
      shellRect.top,
    );
    shell.style.setProperty("--ent-cc-search-visual-height", `${layout.height}px`);
    shell.style.setProperty("--ent-cc-search-visual-shift", `${layout.shift}px`);
    shell.toggleClass("is-virtual-keyboard-open", layout.keyboardOpen);
    this.syncMobileToolbarLayout();
  };

  private bindSearchViewportLayout(): void {
    if (this.viewClosed) return;
    const viewWindow = this.contentEl.ownerDocument.defaultView;
    if (!viewWindow || this.searchViewportWindow === viewWindow) return;
    this.unbindSearchViewportLayout();
    this.searchViewportWindow = viewWindow;
    viewWindow.visualViewport?.addEventListener("resize", this.syncSearchViewportLayout);
    viewWindow.visualViewport?.addEventListener("scroll", this.syncSearchViewportLayout);
    viewWindow.addEventListener("resize", this.syncSearchViewportLayout);
  }

  private unbindSearchViewportLayout(): void {
    const viewWindow = this.searchViewportWindow;
    viewWindow?.visualViewport?.removeEventListener("resize", this.syncSearchViewportLayout);
    viewWindow?.visualViewport?.removeEventListener("scroll", this.syncSearchViewportLayout);
    viewWindow?.removeEventListener("resize", this.syncSearchViewportLayout);
    this.searchViewportWindow = null;
    const shell = this.contentEl?.querySelector<HTMLElement>(".ent-cc-shell");
    shell?.style.removeProperty("--ent-cc-search-visual-height");
    shell?.style.removeProperty("--ent-cc-search-visual-shift");
    shell?.removeClass("is-virtual-keyboard-open");
  }

  private toggleToken(token: string): void {
    const parts = this.query.split(/\s+/).filter(Boolean);
    const index = parts.findIndex((part) => part.toLowerCase() === token.toLowerCase());
    if (index >= 0) parts.splice(index, 1);
    else parts.push(token);
    const query = parts.join(" ");
    if (this.query !== query) this.cancelPendingGlobalSearch();
    this.query = query;
  }

  private recordsForActiveTab(): VaultRecord[] {
    const tab = this.plugin.data.activeTab;
    if (tab === "curriculum") {
      const topicsOnly = this.plugin.isClinicalMode();
      return this.records.filter((record) => recordBelongsToIndex(record, topicsOnly));
    }
    if (tab === "inbox") return this.records.filter((record) => record.role === "proposal");
    if (tab === "collections") return this.records;
    const libraryId = libraryIdForTab(tab);
    if (libraryId) return this.records.filter((record) => record.libraryId === libraryId);
    return this.records;
  }

  private updateCount(visible: number): void {
    if (!this.countEl) return;
    this.countEl.empty();
    if (this.hasGlobalSearch()) {
      const scopeLabel = this.searchScope === "collection" ? this.collectionSearchLabel() : this.searchScope === "library" ? "This Library" : this.searchScope === "current" ? "This base" : "All available bases";
      if (this.globalSearchErrorKey === this.globalSearchKey()) {
        this.countEl.createSpan({ text: "Search failed" });
        this.countEl.createSpan({ text: ` · ${scopeLabel}`, cls: "ent-cc-muted" });
        return;
      }
      if (this.globalSearchPendingKey === this.globalSearchKey()) {
        this.countEl.createSpan({ text: "Searching…" });
        this.countEl.createSpan({ text: ` · ${scopeLabel}`, cls: "ent-cc-muted" });
        return;
      }
      this.countEl.createSpan({ text: `${visible} ${visible === 1 ? "result" : "results"}` });
      this.countEl.createSpan({ text: ` · ${scopeLabel}`, cls: "ent-cc-muted" });
      return;
    }
    if (this.plugin.data.activeTab === "queues") {
      const uniqueVisible = uniqueRecords(queueRecords(this.smartQueues())).filter((record) => matchesParsedQuery(record, this.parsedQuery)).length;
      this.countEl.createSpan({ text: `${countLabel(visible, "queue entry", "queue entries")} · ${uniqueVisible} unique` });
    } else {
      const tab = this.plugin.data.activeTab;
      const paths = tab === "collections" ? new Set(collectionPaths(this.plugin.data.collections)) : null;
      const records = this.recordsForActiveTab().filter((record) => !paths || paths.has(record.path));
      const collectionCount = this.plugin.data.collections.length;
      this.countEl.createSpan({ text: `${paths ? `${collectionCount} ${collectionCount === 1 ? "collection" : "collections"} · ` : ""}${recordAvailabilitySummary(records)}` });
    }
    this.countEl.createSpan({ text: ` · ${titleForTab(this.plugin.data.activeTab, this.plugin.data.settings, this.records, this.plugin.getLibraries(true))}`, cls: "ent-cc-muted" });
  }

  private hasGlobalSearch(): boolean {
    return Boolean(this.query?.trim()) || (this.searchScope ?? "all") !== "all"
      || (this.searchAvailability ?? "all") !== "all" || Boolean(this.searchLinkedFirst);
  }

  private renderTree(): void {
    if (!this.treeEl) return;
    this.destroyTouchDrag();
    const focused = captureViewFocus(this.treeEl);
    const listOwner = this.paneLayout === "wide" ? this.treeEl : this.workspaceEl ?? this.treeEl;
    const listScroll = listOwner.scrollTop;
    // A drag payload belongs to the exact tree that created it. Undo, Redo,
    // Sync reloads, tab changes, and organization edits all replace this token
    // through renderTree(), so a late drop cannot mutate newer organization.
    this.libraryDragRenderToken = makeId("library-drag-render");
    // Parsed once per render; matchesParsedQuery is called O(n) times below.
    this.parsedQuery = parseQuery(this.query);
    this.visualPlacementPaths = visualPlacementPathSet(this.plugin.data.curriculumVisual, this.plugin.data.indexGroupByPath);
    this.treeEl.empty();
    this.initializeTouchDrag();
    this.treeEl.createDiv({
      cls: "ent-cc-visually-hidden",
      text: "Record shortcuts: Space selects. Enter opens a note or resolves a placeholder. When organization is writable, M adds to a collection and P pins.",
      attr: { id: `ent-cc-record-shortcuts-${this.viewInstanceId}` },
    });
    const unknownTokens = unknownQueryTokens(this.query);
    this.searchStatusEl?.setText(unknownTokens.length > 0
      ? `Unknown filter${unknownTokens.length === 1 ? "" : "s"}: ${unknownTokens.join(", ")}. Supported filters: domain, priority, kind, type, status, review, safety, source, dose, image.`
      : "");
    this.searchStatusEl?.toggleClass("is-error", unknownTokens.length > 0);
    const header = this.treeEl.createDiv({ cls: "ent-cc-tree-header" });
    header.createSpan({ text: this.treeHeaderTitle() });
    const resultCount = header.createSpan({
      text: this.plugin.data.settings.itemPlural,
      attr: { role: "status", "aria-live": "polite" },
    });
    const body = this.treeEl.createDiv({ cls: "ent-cc-tree-body" });

    let visible = 0;
    const tab = this.plugin.data.activeTab;
    const searching = this.hasGlobalSearch();
    if (!searching) {
      this.browseRowsRendered = 0;
      this.browseRowsOmitted = 0;
      this.browseStructuresRendered = 0;
      this.browseStructuresOmitted = 0;
    }
    if (searching) {
      visible = this.renderGlobalSearchResults(body);
    } else if (tab === "curriculum") {
      visible = this.renderCurriculum(body);
    } else if (tab === "inbox") {
      visible = this.renderInbox(body);
    } else if (tab === "collections") {
      const actions = body.createDiv({ cls: "ent-cc-collection-actions" });
      const create = actions.createEl("button", { text: "New collection", type: "button" });
      const add = actions.createEl("button", { text: "Add notes", type: "button" });
      disableWhenReadOnly(create, this.plugin.isDataReadOnly(), "Create a collection");
      disableWhenReadOnly(add, this.plugin.isDataReadOnly(), "Add notes to a collection");
      create.addEventListener("click", () => this.promptNewCollection());
      add.addEventListener("click", () => this.startLinkVaultNote());
      if (this.plugin.data.collections.length === 0) this.renderCollectionsEmpty(body);
      for (const heading of this.plugin.data.collections) visible += this.renderHeading(body, heading, true);
    } else if (tab === "queues") {
      visible = this.renderQueues(body);
    } else {
      visible = this.renderLibrary(body, this.recordsForActiveTab());
    }
    if (!searching && (this.browseRowsOmitted > 0 || this.browseStructuresOmitted > 0)) {
      this.renderBrowseLimit(body);
    }
    const globalSearchPending = Boolean(searching && this.globalSearchPendingKey === this.globalSearchKey());
    const globalSearchFailed = Boolean(searching && this.globalSearchErrorKey === this.globalSearchKey());
    if (visible === 0
      && !globalSearchPending
      && !globalSearchFailed
      && !(!searching && tab === "collections")
      && !(!searching && tab === "inbox")
      // Library rendering owns its empty state so it can offer a direct
      // catalog-specific Add action and explain that Markdown stays intact.
      && !(!searching && libraryIdForTab(tab))) {
      if (!searching && tab === "curriculum" && !this.plugin.isClinicalMode()) this.renderKnowledgeIndexEmpty(body);
      else body.createDiv({ cls: "ent-cc-empty", text: searching
        ? this.searchScope === "collection" && !this.plugin.data.collections.some((heading) => heading.id === this.searchCollectionId)
          ? "This collection is no longer available. Choose All bases in Search in to start a different search."
          : "No entries match these filters. Try All bases or All entries."
        : "No records in this section." });
    }
    this.updateCount(visible);
    if (searching) resultCount.setText(globalSearchPending
      ? "Searching…"
      : globalSearchFailed ? "Search failed" : `${visible} ${visible === 1 ? "result" : "results"}`);
    listOwner.scrollTop = listScroll;
    restoreViewFocus(this.treeEl, focused);
  }

  private renderBrowseLimit(parent: HTMLElement): void {
    const hiddenParts: string[] = [];
    if (this.browseRowsOmitted > 0) {
      hiddenParts.push(`${this.browseRowsOmitted.toLocaleString()} more ${this.browseRowsOmitted === 1 ? "record" : "records"}`);
    }
    if (this.browseStructuresOmitted > 0) {
      hiddenParts.push(`${this.browseStructuresOmitted.toLocaleString()} more ${this.browseStructuresOmitted === 1 ? "section" : "sections"}`);
    }
    const message = parent.createDiv({
      cls: "ent-cc-browse-limit",
      attr: { role: "status" },
    });
    message.createSpan({
      text: `Showing ${countLabel(this.browseRowsRendered, "record")} across ${countLabel(this.browseStructuresRendered, "section")}. ${hiddenParts.join(" and ")} ${this.browseRowsOmitted + this.browseStructuresOmitted === 1 ? "is" : "are"} hidden to keep this view responsive.`,
    });
    const nextRecords = Math.min(MAX_RENDERED_BROWSE_RECORDS, this.browseRowsOmitted);
    const nextStructures = Math.min(MAX_RENDERED_BROWSE_STRUCTURES, this.browseStructuresOmitted);
    const showMore = message.createEl("button", {
      cls: "ent-cc-button",
      attr: { "data-kbcc-focus": "browse-more" },
      text: nextRecords > 0
        ? `Show ${nextRecords.toLocaleString()} more`
        : `Show ${countLabel(nextStructures, "more section")}`,
    });
    showMore.addEventListener("click", () => {
      const previousRows = this.browseRowsRendered;
      this.browseRowLimit += MAX_RENDERED_BROWSE_RECORDS;
      this.browseStructureLimit += MAX_RENDERED_BROWSE_STRUCTURES;
      this.renderTree();
      if (!this.treeEl?.querySelector('[data-kbcc-focus="browse-more"]')) {
        (this.treeEl?.querySelectorAll<HTMLElement>(".ent-cc-subject-title")[previousRows] ?? this.treeEl)?.focus({ preventScroll: true });
      }
    });
  }

  /**
   * Reserve one visible heading/subheading row. Once either browse budget is
   * exhausted, skip the complete remaining section instead of rendering an
   * expanded-but-empty shell whose records cannot appear on this page.
   */
  private beginBrowseStructure(visibleRecordCount: number, visibleStructureCount = 1): boolean {
    if (this.browseStructuresRendered >= this.browseStructureLimit
      || (visibleRecordCount > 0 && this.browseRowsRendered >= this.browseRowLimit)) {
      this.browseRowsOmitted += visibleRecordCount;
      this.browseStructuresOmitted += visibleStructureCount;
      return false;
    }
    this.browseStructuresRendered += 1;
    return true;
  }

  private renderKnowledgeIndexEmpty(parent: HTMLElement): void {
    const settings = this.plugin.data.settings;
    const hidden = new Set(this.plugin.data.excludedIndexPaths);
    const availableCount = this.plugin.getIndexCandidateFiles().filter((file) => !hidden.has(file.path)).length;
    const empty = parent.createDiv({ cls: "ent-cc-empty ent-cc-empty-action" });
    setIcon(empty.createSpan(), availableCount > 0 ? "list-plus" : "file-plus-2");
    empty.createEl("strong", { text: `Start your ${settings.indexLabel.toLowerCase()}` });
    empty.createEl("p", { text: availableCount > 0
      ? `${availableCount} existing note${availableCount === 1 ? " is" : "s are"} ready to add without moving or rewriting files.`
      : `Add your first ${settings.itemSingular}, or explicitly link a folder in Settings.` });
    const button = empty.createEl("button", { cls: "ent-cc-button ent-cc-add-button" });
    setIcon(button.createSpan(), availableCount > 0 ? "list-plus" : "plus");
    button.createSpan({ text: availableCount > 0 ? `Add existing ${settings.itemPlural}` : `Create ${settings.itemSingular}` });
    button.addEventListener("click", () => availableCount > 0
      ? this.openIndexManager("available")
      : this.startCreateKnowledgeNote());
  }

  private treeHeaderTitle(): string {
    if (this.hasGlobalSearch()) return this.searchScope === "collection" ? `${this.collectionSearchLabel()} / Search results`
      : this.searchScope === "library" ? "This Library / Search results" : "Search results · List / Library / Record";
    const tab = this.plugin.data.activeTab;
    const settings = this.plugin.data.settings;
    if (tab === "curriculum") return this.curriculumArrangeMode
      ? `Visual arrangement / Drop inside or between ${settings.itemPlural}`
      : `${settings.indexLabel} / ${settings.groupLabel} / ${settings.itemSingular}`;
    if (tab === "inbox") return this.plugin.isClinicalMode() ? "Unverified topic proposals / Capture" : `${settings.inboxLabel} / ${settings.itemSingular}`;
    if (tab === "collections") return `Collection / Subheading / ${settings.itemSingular}`;
    if (tab === "queues") return "Computed review queue / Subject";
    const libraryId = libraryIdForTab(tab);
    const library = libraryId ? this.plugin.getLibrary(libraryId) : null;
    return library
      ? `${library.singularName} / Heading / Subheading / Record`
      : `${titleForTab(tab, this.plugin.data.settings, this.records, this.plugin.getLibraries(true))} / Knowledge record`;
  }

  private renderCollectionsEmpty(parent: HTMLElement): void {
    const empty = parent.createDiv({ cls: "ent-cc-empty ent-cc-empty-action" });
    setIcon(empty.createSpan(), "folders");
    empty.createEl("strong", { text: "Build your own study map" });
    empty.createEl("p", { text: `A ${this.plugin.data.settings.itemSingular} can belong to multiple collections while remaining in its original vault location.` });
    const button = empty.createEl("button", { cls: "ent-cc-button", text: "Create first collection" });
    disableWhenReadOnly(button, this.plugin.isDataReadOnly(), "Create a collection");
    button.addEventListener("click", () => this.promptNewCollection());
  }

  private renderInbox(parent: HTMLElement): number {
    const proposals = this.recordsForActiveTab().filter((record) => matchesParsedQuery(record, this.parsedQuery));
    if (proposals.length === 0 && !this.query) {
      const empty = parent.createDiv({ cls: "ent-cc-empty ent-cc-empty-action" });
      setIcon(empty.createSpan(), "inbox");
      empty.createEl("strong", { text: `No ${this.plugin.data.settings.inboxLabel.toLowerCase()} notes yet` });
      empty.createEl("p", { text: this.plugin.isClinicalMode()
        ? "Capture a safe, unverified scaffold here; promote it only after checking its curriculum ID and destination."
        : `Create an empty or template-based ${this.plugin.data.settings.itemSingular} in the configured Inbox folder.` });
      const button = empty.createEl("button", { cls: "ent-cc-button ent-cc-add-button" });
      setIcon(button.createSpan(), "plus");
      button.createSpan({ text: this.plugin.isClinicalMode() ? "Create topic proposal" : `Create ${this.plugin.data.settings.itemSingular}` });
      button.addEventListener("click", () => this.plugin.isClinicalMode()
        ? this.startCreateProposal()
        // The guarded unified form already defaults to the Inbox destination;
        // the legacy direct form here bypassed its folder validation and
        // created notes the plugin would never show.
        : this.openQuickCreateNoteForm());
      return 0;
    }
    if (!this.beginBrowseStructure(proposals.length)) return proposals.length;
    const section = parent.createDiv({ cls: "ent-cc-heading ent-cc-inbox-group" });
    const row = section.createDiv({ cls: "ent-cc-row ent-cc-heading-row" });
    row.createSpan({ cls: "ent-cc-disclosure" });
    const icon = row.createSpan({ cls: "ent-cc-leading-icon" });
    setIcon(icon, "inbox");
    row.createSpan({ cls: "ent-cc-row-title", text: this.plugin.isClinicalMode() ? "Awaiting curriculum decision" : this.plugin.data.settings.inboxLabel });
    row.createSpan({ cls: "ent-cc-row-count", text: String(proposals.length) });
    const content = section.createDiv({ cls: "ent-cc-heading-body" });
    proposals.sort((a, b) => b.mtime - a.mtime).forEach((record) => this.renderBrowseRecordRow(content, record, 1));
    return proposals.length;
  }

  private curriculumNodeMatches(node: CurriculumTreeNode): boolean {
    return matchesParsedQuery(node.record, this.parsedQuery) || node.children.some((child) => this.curriculumNodeMatches(child));
  }

  private curriculumNodeCount(node: CurriculumTreeNode): number {
    return 1 + node.children.reduce((sum, child) => sum + this.curriculumNodeCount(child), 0);
  }

  private visibleCurriculumNodeCount(node: CurriculumTreeNode): number {
    if (this.collapsedCurriculumNodes.has(node.record.path) && !this.query) return 1;
    return 1 + node.children.reduce((sum, child) => sum + this.visibleCurriculumNodeCount(child), 0);
  }

  private renderCurriculum(parent: HTMLElement): number {
    let visible = 0;
    if (this.curriculum.depthLimitedPaths.length > 0) {
      const warning = parent.createDiv({ cls: "ent-cc-arrange-hint", attr: { role: "status" } });
      setIcon(warning.createSpan(), "triangle-alert");
      const count = this.curriculum.depthLimitedPaths.length;
      warning.createSpan({ text: `${count} ${count === 1 ? "record is" : "records are"} shown at the top level because the hierarchy exceeds the rendering depth limit. Parent metadata was not changed. Review Manage index → Diagnostics.` });
    }
    if (this.curriculumArrangeMode) {
      const hint = parent.createDiv({ cls: "ent-cc-arrange-hint", attr: { role: "note" } });
      setIcon(hint.createSpan(), "move");
      hint.createSpan({ text: `Drag a row’s grip onto a ${this.plugin.data.settings.itemSingular} to nest it; drop above or below to reorder${this.plugin.canVisuallyMoveAcrossGroups() ? "; drop into another group to move it visually" : ""}. Scroll anywhere outside the grip. The … menu is also available.` });
    }
    for (const domain of this.curriculum.domains) {
      const matchingRoots = domain.roots.filter((node) => !this.query || this.curriculumNodeMatches(node));
      if (this.query && matchingRoots.length === 0) continue;
      visible += matchingRoots.reduce((sum, node) => sum + this.countCurriculumMatches(node), 0);
      this.renderCurriculumDomain(parent, domain, matchingRoots);
    }
    return visible;
  }

  private countCurriculumMatches(node: CurriculumTreeNode): number {
    return Number(!this.query || matchesParsedQuery(node.record, this.parsedQuery))
      + node.children.reduce((sum, child) => sum + this.countCurriculumMatches(child), 0);
  }

  private renderCurriculumDomain(parent: HTMLElement, domain: CurriculumDomainTree, roots: CurriculumTreeNode[]): void {
    const collapsed = this.collapsedCurriculumDomains.has(domain.domain) && !this.query;
    const visibleRecordCount = collapsed
      ? 0
      : roots.reduce((sum, node) => sum + this.visibleCurriculumNodeCount(node), 0);
    if (!this.beginBrowseStructure(visibleRecordCount)) return;
    const section = parent.createDiv({ cls: "ent-cc-heading ent-cc-curriculum-domain" });
    const row = section.createDiv({ cls: "ent-cc-row ent-cc-heading-row" });
    const disclosure = disclosureButton(row, collapsed, domain.domain);
    disclosure.addEventListener("click", () => {
      if (collapsed) this.collapsedCurriculumDomains.delete(domain.domain); else this.collapsedCurriculumDomains.add(domain.domain);
      this.persistCollapseState();
      this.renderTree();
    });
    const leading = row.createSpan({ cls: "ent-cc-leading-icon" });
    setIcon(leading, "library");
    const title = row.createEl("button", { cls: "ent-cc-row-title", text: domain.domain, attr: { dir: "auto" } });
    title.setAttribute("data-kbcc-focus", `domain:${domain.domain}`);
    title.addEventListener("click", () => {
      if (collapsed) this.collapsedCurriculumDomains.delete(domain.domain); else this.collapsedCurriculumDomains.add(domain.domain);
      this.persistCollapseState();
      this.renderTree();
    });
    row.createSpan({ text: String(domain.roots.reduce((sum, node) => sum + this.curriculumNodeCount(node), 0)), cls: "ent-cc-row-count" });
    iconButton(row, "ellipsis", `Manage ${domain.domain}`, "ent-cc-row-more ent-cc-group-more").addEventListener("click", () => this.openIndexManager("groups"));
    if (this.curriculumArrangeMode) {
      this.applyCurriculumDomainDrop(row, domain);
      this.registerTouchTarget(row, { kind: "index", group: domain.domain }, domain.domain);
    }
    if (collapsed) return;
    const content = section.createDiv({ cls: "ent-cc-heading-body ent-cc-curriculum-domain-body" });
    if (this.curriculumArrangeMode) {
      this.applyCurriculumDomainDrop(content, domain);
      this.registerTouchTarget(content, { kind: "index", group: domain.domain }, domain.domain);
    }
    for (const node of roots) this.renderCurriculumNode(content, node, 0);
  }

  private renderCurriculumNode(parent: HTMLElement, node: CurriculumTreeNode, depth: number): void {
    if (this.query && !this.curriculumNodeMatches(node)) return;
    if (this.browseRowsRendered >= this.browseRowLimit) {
      this.browseRowsOmitted += this.visibleCurriculumNodeCount(node);
      return;
    }
    this.browseRowsRendered += 1;
    const record = node.record;
    const provenance = this.membershipProvenance(record, this.plugin.data);
    const collapsed = this.collapsedCurriculumNodes.has(record.path) && !this.query;
    const selected = this.plugin.data.selectedPath === record.path;
    const section = parent.createDiv({ cls: "ent-cc-curriculum-node" });
    const row = section.createDiv({
      cls: `ent-cc-row ent-cc-subject-row ent-cc-curriculum-row ${record.isPlaceholder ? "ent-cc-placeholder-row" : ""} ${selected ? "is-selected" : ""}`,
      attr: { "data-record-path": record.path, "data-source-active": "true" },
    });
    row.addClass(`ent-cc-depth-${Math.min(depth, 12)}`);
    if (node.children.length > 0) {
      const disclosure = disclosureButton(row, collapsed, record.title, record.path);
      disclosure.addEventListener("click", () => {
        if (collapsed) this.collapsedCurriculumNodes.delete(record.path); else this.collapsedCurriculumNodes.add(record.path);
        this.persistCollapseState();
        this.renderTree();
      });
    } else {
      row.addClass("is-leaf");
      row.createSpan({ cls: "ent-cc-disclosure ent-cc-disclosure-spacer" });
    }
    if (this.touchDrag && this.curriculumArrangeMode) {
      this.renderTouchHandle(row, record, { kind: "index", path: record.path });
      this.registerTouchTarget(row, { kind: "index", group: record.domain, path: record.path }, record.title);
    } else if (this.curriculumArrangeMode && !Platform.isMobile) {
      const handle = iconButton(row, "grip-vertical", `Drag ${record.title}`, "ent-cc-drag-handle");
      handle.draggable = true;
      handle.addEventListener("dragstart", (event) => this.writeCurriculumDrag(event, { kind: "curriculum-record", path: record.path }));
      handle.addEventListener("dragend", () => row.removeClass("is-dragging"));
      handle.addEventListener("dragstart", () => row.addClass("is-dragging"));
      this.applyCurriculumRowDrop(row, record);
    } else {
      const icon = row.createSpan({ cls: "ent-cc-leading-icon ent-cc-record-icon" });
      setIcon(icon, record.isPlaceholder ? "file-question" : record.role === "supporting" ? "files" : "file-text");
    }
    const title = row.createEl("button", {
      cls: "ent-cc-subject-title",
      text: record.title,
      attr: {
        type: "button",
        dir: "auto",
        "aria-keyshortcuts": RECORD_KEYBOARD_SHORTCUTS,
        "data-kbcc-focus": `record:${record.path}`,
        "aria-label": `${record.title}, ${this.recordRoleName(record)}.${provenance ? ` ${provenance.ariaLabel}.` : ""}`,
      },
    });
    if (selected) title.setAttribute("aria-current", "true");
    title.addEventListener("click", (event) => {
      if (record.isPlaceholder) this.openPlaceholderActions(record);
      else this.selectRecord(record.path, event);
    });
    title.addEventListener("keydown", (event) => {
      if (!shouldHandleRowShortcut(true, event.key) && event.key !== " ") return;
      if (event.key === "Enter") { event.preventDefault(); this.run(() => this.openRecord(record.path)); }
      if (event.key === " ") { event.preventDefault(); this.selectRecord(record.path); }
      if (event.key.toLowerCase() === "m" && !event.metaKey && !event.ctrlKey) { event.preventDefault(); this.openCollectionPicker(record.path); }
      if (event.key.toLowerCase() === "p" && !event.metaKey && !event.ctrlKey) { event.preventDefault(); this.run(() => this.togglePin(record.path)); }
    });
    this.attachHoverPreview(title, record);
    this.renderIndexRowMetadata(
      row,
      record.isPlaceholder ? PLACEHOLDER_STATUS_LABEL : record.curriculumId || (this.plugin.isClinicalMode() ? "supporting" : this.plugin.data.settings.itemSingular),
      provenance,
    );
    const badges = row.createDiv({ cls: "ent-cc-row-badges" });
    if (record.isPlaceholder) this.renderPlaceholderBadge(badges, provenance);
    else if (provenance) this.renderCompactIndexMembershipBadge(badges, provenance);
    if (this.hasCurriculumVisualPlacement(record.path)) {
      statusIconBadge(badges, "ent-cc-visual-badge", "move", "Custom visual placement");
    }
    if (record.priority) badges.createSpan({ text: record.priority, cls: `ent-cc-priority ${record.priority === "P1" ? "is-urgent" : ""}` });
    if (this.plugin.isClinicalMode() && this.plugin.data.settings.showSafetyBadges && record.safetyCritical) {
      statusIconBadge(badges, "ent-cc-safety-badge", "shield-alert", "Safety-critical");
    }
    if (this.plugin.data.pinnedPaths.includes(record.path)) {
      statusIconBadge(badges, "ent-cc-pin-badge", "pin", "Pinned");
    }
    iconButton(row, "ellipsis", `Actions for ${record.title}`, "ent-cc-row-more").addEventListener("click", (event) => this.showRecordMenu(event, record));
    row.addEventListener("dblclick", () => this.run(() => this.openRecord(record.path)));
    if (collapsed) return;
    const children = section.createDiv({ cls: "ent-cc-curriculum-children" });
    for (const child of node.children) this.renderCurriculumNode(children, child, depth + 1);
  }

  private hasCurriculumVisualPlacement(path: string): boolean {
    return this.visualPlacementPaths.has(path);
  }

  private renderHeading(parent: HTMLElement, heading: LayoutHeading, mutable: boolean): number {
    const context: LayoutRenderContext = { kind: "collections", heading, mutable };
    const total = this.matchingLayoutRows(context, heading);
    if (this.query && total === 0) return 0;
    this.renderLayoutNode(parent, context, heading, 1);
    return total;
  }

  /** Query-matching records placed directly on one layout node, in stored order. */
  private matchingLayoutRecords(context: LayoutRenderContext, node: LayoutNode): VaultRecord[] {
    const records: VaultRecord[] = [];
    for (const key of node.subjects) {
      const record = context.kind === "collections" ? this.recordByPath.get(key) : context.bySubjectId.get(key);
      if (!record) continue;
      if (context.kind === "collections" && !matchesParsedQuery(record, this.parsedQuery)) continue;
      records.push(record);
    }
    return records;
  }

  /** Query-matching record rows anywhere in a node's subtree. */
  private matchingLayoutRows(context: LayoutRenderContext, node: LayoutNode): number {
    return this.matchingLayoutRecords(context, node).length
      + childSubheadings(node).reduce((sum, child) => sum + this.matchingLayoutRows(context, child), 0);
  }

  /** Children that render at all: every child while browsing, matching subtrees while searching. */
  private renderableLayoutChildren(context: LayoutRenderContext, node: LayoutNode): LayoutSubheading[] {
    return childSubheadings(node).filter((child) => !this.query || this.matchingLayoutRows(context, child) > 0);
  }

  /** Record rows this node's subtree would put on screen given current collapse state. */
  private visibleLayoutRows(context: LayoutRenderContext, node: LayoutNode): number {
    if (node.collapsed && !this.query) return 0;
    return this.matchingLayoutRecords(context, node).length
      + this.renderableLayoutChildren(context, node).reduce((sum, child) => sum + this.visibleLayoutRows(context, child), 0);
  }

  /** Structure rows (this node plus its expanded descendants) for browse-budget accounting. */
  private visibleLayoutStructures(context: LayoutRenderContext, node: LayoutNode): number {
    if (node.collapsed && !this.query) return 1;
    return 1 + this.renderableLayoutChildren(context, node).reduce((sum, child) => sum + this.visibleLayoutStructures(context, child), 0);
  }

  /** Subject references in the subtree that resolve to a known record. */
  private resolvedLayoutCount(context: LayoutRenderContext, node: LayoutNode): number {
    if (context.kind === "collections") {
      return layoutSubjects(node).filter((path) => this.recordByPath.has(path)).length;
    }
    return layoutSubjects(node).filter((subjectId) => context.bySubjectId.has(subjectId)).length;
  }

  /**
   * Shared recursive renderer behind the Collections and library tabs. The two
   * tabs differ only in record lookup, menus, drag payloads, and empty states;
   * structure, budgets, collapse handling, and depth styling stay identical.
   */
  private renderLayoutNode(parent: HTMLElement, context: LayoutRenderContext, node: LayoutNode, depth: number): void {
    if (!this.beginBrowseStructure(this.visibleLayoutRows(context, node), this.visibleLayoutStructures(context, node))) return;
    const isHeading = depth === 1;
    const isLibrary = context.kind === "library";
    const mutable = context.kind === "collections" ? context.mutable : true;
    const collapsed = node.collapsed && !this.query;
    const membership: Membership = isHeading
      ? { headingId: context.heading.id }
      : { headingId: context.heading.id, subheadingId: node.id };
    const section = parent.createDiv({
      cls: isHeading
        ? `ent-cc-heading${isLibrary ? " ent-cc-library-group" : ""}`
        : `ent-cc-subheading${isLibrary ? " ent-cc-library-subheading" : ""}`,
    });
    const row = section.createDiv({ cls: `ent-cc-row ${isHeading ? "ent-cc-heading-row" : "ent-cc-subheading-row"}` });
    if (!isHeading) row.addClass(`ent-cc-depth-${Math.min(depth - 2, 12)}`);
    const toggle = (): void => this.toggleLayoutNode(context, node.id);
    disclosureButton(row, collapsed, node.title, `${context.kind}:${context.heading.id}:${node.id}`).addEventListener("click", toggle);
    const leading = row.createSpan({ cls: "ent-cc-leading-icon" });
    setIcon(leading, isHeading
      ? (isLibrary ? libraryIcon(context.library) : mutable ? "folders" : "library")
      : "folder");
    const title = row.createEl("button", { cls: "ent-cc-row-title", text: node.title, attr: { dir: "auto" } });
    title.setAttribute("data-kbcc-focus", `heading:${context.kind}:${context.heading.id}:${node.id}`);
    title.addEventListener("click", toggle);
    const resolved = this.resolvedLayoutCount(context, node);
    row.createSpan({ text: String(resolved), cls: "ent-cc-row-count" });
    if (isHeading) {
      const missing = layoutSubjects(node).length - resolved;
      if (missing > 0 && (context.kind === "collections" || !this.query)) {
        row.createSpan({
          text: `${missing} missing`,
          cls: "ent-cc-row-missing",
          attr: { title: `${missing} referenced ${missing === 1 ? "note no longer exists" : "notes no longer exist"}. Open Manage index → Diagnostics to review or repair.` },
        });
      }
    }
    if (mutable) {
      iconButton(row, "ellipsis", `Actions for ${node.title}`, "ent-cc-row-more").addEventListener("click", (event) => {
        if (context.kind === "library") {
          if (isHeading) this.showLibraryHeadingMenu(event, context.library.id, context.heading);
          else this.showLibrarySubheadingMenu(event, context.library.id, context.heading, node);
        } else if (isHeading) this.showHeadingMenu(event, context.heading);
        else this.showSubheadingMenu(event, context.heading, node);
      });
    }
    const applyNodeDrop = (element: HTMLElement): void => {
      if (context.kind === "library") this.applyLibraryDrop(element, { libraryId: context.library.id, ...membership });
      else this.applyDrop(element, membership);
      this.registerTouchTarget(element, context.kind === "library"
        ? { kind: "library", libraryId: context.library.id, membership }
        : { kind: "collection", membership }, node.title);
    };
    if (mutable && this.editMode) applyNodeDrop(row);
    if (collapsed) return;
    const content = section.createDiv({ cls: isHeading ? "ent-cc-heading-body" : "ent-cc-subheading-body" });
    if (!isLibrary && layoutSubjects(node).length === 0 && childSubheadings(node).length === 0) {
      const empty = content.createDiv({ cls: "ent-cc-empty-collection" });
      empty.createSpan({ text: "No notes in this collection yet." });
      for (const [label, create] of [["Add existing note", false], ["Create note", true]] as const) {
        const add = empty.createEl("button", { cls: "ent-cc-button", text: label, type: "button" });
        disableWhenReadOnly(add, this.plugin.isDataReadOnly(), `${label} in this collection`);
        add.addEventListener("click", () => this.startCollectionNote(membership, create));
      }
    }
    if (mutable && this.editMode) applyNodeDrop(content);
    const level = Math.min(depth, MAX_LAYOUT_DEPTH);
    const records = this.matchingLayoutRecords(context, node);
    if (context.kind === "library") {
      this.renderLibraryRecords(content, records, level, context.library.id, membership);
    } else {
      for (const record of records) {
        this.renderBrowseRecordRow(content, record, level, mutable ? membership : undefined);
      }
    }
    for (const child of this.renderableLayoutChildren(context, node)) this.renderLayoutNode(content, context, child, depth + 1);
  }

  private renderQueues(parent: HTMLElement): number {
    const queues = this.smartQueues();
    const emptyCount = queues.filter((queue) => queue.records.length === 0).length;
    if (emptyCount > 0) {
      const options = parent.createDiv({ cls: "ent-cc-queue-options" });
      const toggle = options.createEl("button", {
        cls: "ent-cc-button ent-cc-queue-empty-toggle",
        text: `${this.showEmptyQueues ? "Hide" : "Show"} empty queues (${emptyCount})`,
        attr: { type: "button", "aria-pressed": String(Boolean(this.showEmptyQueues)), "data-kbcc-focus": "empty-queues" },
      });
      toggle.addEventListener("click", () => {
        this.showEmptyQueues = !this.showEmptyQueues;
        this.renderTree();
      });
    }
    let visible = 0;
    for (const queue of queues) {
      if (this.showEmptyQueues || queue.records.length > 0) visible += this.renderQueue(parent, queue);
    }
    return visible;
  }

  private renderQueue(parent: HTMLElement, queue: QueueDefinition): number {
    const records = queue.records.filter((record) => matchesParsedQuery(record, this.parsedQuery));
    if (this.query && records.length === 0) return 0;
    const collapsed = this.collapsedQueues.has(queue.id);
    if (!this.beginBrowseStructure(collapsed ? 0 : records.length)) return records.length;
    const section = parent.createDiv({ cls: "ent-cc-heading ent-cc-queue" });
    const row = section.createDiv({ cls: "ent-cc-row ent-cc-heading-row" });
    const disclosure = disclosureButton(row, collapsed, queue.title);
    disclosure.addEventListener("click", () => {
      if (collapsed) this.collapsedQueues.delete(queue.id); else this.collapsedQueues.add(queue.id);
      this.persistCollapseState();
      this.renderTree();
    });
    const leading = row.createSpan({ cls: "ent-cc-leading-icon" });
    setIcon(leading, queue.id === "next" ? "list-checks"
      : queue.id === "pinned" ? "pin"
        : queue.id === "imported-placeholders" ? "file-question"
          : "sparkles");
    const title = row.createEl("button", { cls: "ent-cc-row-title", text: queue.title, attr: { title: queue.description, dir: "auto" } });
    title.setAttribute("data-kbcc-focus", `queue:${queue.id}`);
    title.addEventListener("click", () => {
      if (collapsed) this.collapsedQueues.delete(queue.id); else this.collapsedQueues.add(queue.id);
      this.persistCollapseState();
      this.renderTree();
    });
    row.createSpan({ text: String(queue.records.length), cls: "ent-cc-row-count" });
    if (!collapsed) {
      const content = section.createDiv({ cls: "ent-cc-heading-body" });
      content.createDiv({ cls: "ent-cc-queue-description", text: queue.description });
      for (const record of records) this.renderBrowseRecordRow(content, record, 1);
    }
    return records.length;
  }

  private renderLibrary(parent: HTMLElement, input: VaultRecord[]): number {
    const records = input.filter((record) => matchesParsedQuery(record, this.parsedQuery));
    const libraryId = libraryIdForTab(this.plugin.data.activeTab);
    const library = libraryId ? this.plugin.getLibrary(libraryId) : null;
    if (!libraryId || !library) return 0;
    const layout = this.libraryLayout(libraryId);
    const bySubjectId = new Map<string, VaultRecord>();
    for (const record of records) {
      if (record.portableId) bySubjectId.set(record.portableId, record);
    }
    const placed = new Set<string>();

    if (this.editMode) {
      const hint = parent.createDiv({ cls: "ent-cc-arrange-hint", attr: { role: "note" } });
      setIcon(hint.createSpan(), "list-tree");
      const displayHint = this.libraryDisplayProfile(libraryId).layout === "cards" ? "Cards are temporarily shown as a list while arranging. Choose Done to restore Cards. " : "";
      hint.createSpan({ text: `${displayHint}Drag a row’s grip to a heading or subheading, or above/below another record. Scroll outside the grip; the … menu is also available. Markdown files stay unchanged.` });
    }

    for (const heading of layout) {
      for (const subjectId of layoutSubjects(heading)) placed.add(subjectId);
      this.renderLibraryHeading(parent, library, heading, bySubjectId);
    }

    const unplaced = records.filter((record) => !record.portableId || !placed.has(record.portableId));
    if (unplaced.length > 0 && this.beginBrowseStructure(unplaced.length)) {
      const section = parent.createDiv({ cls: "ent-cc-heading ent-cc-library-group ent-cc-library-fallback" });
      const row = section.createDiv({ cls: "ent-cc-row ent-cc-heading-row" });
      row.createSpan({ cls: "ent-cc-disclosure" });
      const icon = row.createSpan({ cls: "ent-cc-leading-icon" });
      setIcon(icon, libraryIcon(library));
      row.createSpan({ cls: "ent-cc-row-title", text: `Unplaced ${library.name}` });
      row.createSpan({ cls: "ent-cc-row-count", text: String(unplaced.length) });
      const content = section.createDiv({ cls: "ent-cc-heading-body" });
      this.renderLibraryRecords(content, unplaced.sort((a, b) => a.title.localeCompare(b.title)), 1, libraryId);
    }

    if (!this.query && input.length === 0) {
      const empty = parent.createDiv({ cls: "ent-cc-empty ent-cc-empty-action" });
      setIcon(empty.createSpan(), libraryIcon(library));
      empty.createEl("strong", { text: `No ${library.name.toLocaleLowerCase()} yet` });
      empty.createEl("p", { text: this.plugin.isClinicalMode() && library.sourceKind !== null
        ? `Records detected by the clinical profile will appear here. You can still create headings now for their visual organization.`
        : `Create a note or classify an existing Markdown note directly in ${library.name}.` });
      if (!this.plugin.isClinicalMode() || library.sourceKind === null) {
        const button = empty.createEl("button", { cls: "ent-cc-button ent-cc-add-button" });
        setIcon(button.createSpan(), "plus");
        button.createSpan({ text: `Add first ${library.singularName.toLocaleLowerCase()}` });
        button.addEventListener("click", () => this.openCatalogAddActions(libraryId));
      }
    }
    return records.length;
  }

  private libraryDisplayProfile(libraryId: string): LibraryDisplayProfile {
    return this.plugin.getLibraryDisplayProfile?.(libraryId) ?? DEFAULT_LIBRARY_DISPLAY_PROFILE;
  }

  /** Each heading's direct children have their own grid; deeper headings remain outside it. */
  private renderLibraryRecords(parent: HTMLElement, records: VaultRecord[], level: number, libraryId: string, membership?: Membership): void {
    if (records.length === 0) return;
    const profile = this.libraryDisplayProfile(libraryId);
    const cards = !this.editMode && profile.layout === "cards";
    const container = cards ? parent.createDiv({ cls: `ent-cc-library-card-grid ent-cc-library-card-size-${profile.cardSize}` }) : parent;
    for (const record of records) {
      this.renderBrowseRecordRow(container, record, level, undefined, undefined,
        membership ? { libraryId, ...membership } : undefined, cards ? profile : undefined);
    }
  }

  private libraryLayout(libraryId: string): LayoutHeading[] {
    return this.plugin.data.portableIndex.libraryLayouts[libraryId] ?? [];
  }

  private renderLibraryHeading(
    parent: HTMLElement,
    library: LibraryDefinition,
    heading: LayoutHeading,
    bySubjectId: Map<string, VaultRecord>,
  ): void {
    const context: LayoutRenderContext = { kind: "library", heading, library, bySubjectId };
    if (this.query && this.matchingLayoutRows(context, heading) === 0) return;
    this.renderLayoutNode(parent, context, heading, 1);
  }

  private renderGlobalSearchResults(parent: HTMLElement): number {
    const key = this.globalSearchKey();
    if (this.globalSearchErrorKey === key) {
      const error = parent.createDiv({ cls: "ent-cc-empty ent-cc-search-error", attr: { role: "alert" } });
      error.createEl("strong", { text: "Search could not finish" });
      error.createEl("p", { text: this.globalSearchErrorMessage || "An unexpected error interrupted this search." });
      const retry = error.createEl("button", { cls: "ent-cc-button", text: "Try again" });
      retry.addEventListener("click", () => {
        this.globalSearchErrorKey = "";
        this.globalSearchErrorMessage = "";
        this.renderTree();
      });
      return 0;
    }
    if (!this.globalSearchResult || this.globalSearchResultKey !== key) {
      this.requestGlobalSearch(key, this.query);
      if (this.globalSearchResult && this.globalSearchResultScopeKey === this.globalSearchScopeKey()) {
        parent.createDiv({
          cls: "ent-cc-search-pending ent-cc-search-updating",
          text: "Updating results…",
          attr: { role: "status", "aria-live": "polite" },
        });
        return this.renderGlobalSearchResultSet(parent, this.globalSearchResult, true);
      }
      parent.createDiv({
        cls: "ent-cc-empty ent-cc-search-pending",
        text: "Searching all available knowledge bases…",
        attr: { role: "status" },
      });
      return 0;
    }
    return this.renderGlobalSearchResultSet(parent, this.globalSearchResult, false);
  }

  private renderGlobalSearchResultSet(
    parent: HTMLElement,
    results: BoundedKnowledgeBaseSearchResultSet<KnowledgeBaseSearchSource>,
    stale: boolean,
  ): number {
    const otherBases = (results.counts ?? []).filter(({ total, source }) => total > 0
      && !results.groups.some((group) => group.source.baseId === source.baseId));
    for (const { source, total } of otherBases) {
      parent.createDiv({ cls: "ent-cc-search-other-base", text: `${source.baseName}: ${countLabel(total, "matching entry", "matching entries")} beyond this page. Switch to this base and choose This base to narrow the search.`, attr: { role: "status" } });
    }
    if (results.total > results.rendered) {
      parent.createDiv({
        cls: "ent-cc-search-limit",
        text: `Showing the first ${results.rendered.toLocaleString()} of ${results.total.toLocaleString()} results. Refine the search to see more.`,
        attr: { role: "status" },
      });
    }
    for (const baseGroup of results.groups) {
      const source = baseGroup.source;
      const baseSection = parent.createDiv({ cls: `ent-cc-heading ent-cc-search-base-group${stale ? " is-stale" : ""}` });
      const baseRow = baseSection.createDiv({ cls: "ent-cc-row ent-cc-heading-row" });
      baseRow.createSpan({ cls: "ent-cc-disclosure" });
      const baseIcon = baseRow.createSpan({ cls: "ent-cc-leading-icon" });
      setIcon(baseIcon, "library-big");
      baseRow.createSpan({ cls: "ent-cc-row-title", text: source.baseName, attr: { dir: "auto" } });
      baseRow.createSpan({ cls: "ent-cc-row-count", text: String(baseGroup.total) });
      const baseContent = baseSection.createDiv({ cls: "ent-cc-heading-body" });
      const libraryGroups: Array<{ label: string; icon: string; records: VaultRecord[]; showIndexProvenance?: boolean; libraryId?: string }> = [
        {
          label: source.data.settings.indexLabel,
          icon: "library",
          showIndexProvenance: true,
          records: baseGroup.records.filter((record) => record.role !== "proposal"
            && recordBelongsToIndex(record, source.data.settings.workspaceMode === "ent-clinical")),
        },
        {
          label: source.data.settings.inboxLabel,
          icon: "inbox",
          records: baseGroup.records.filter((record) => record.role === "proposal" || record.kind === "proposal"),
        },
        ...[...source.data.portableIndex.libraries]
          .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name))
          .map((library) => ({
            libraryId: library.id,
            label: `${library.name}${library.archivedAt === null ? "" : " (archived)"}`,
            icon: libraryIcon(library),
            records: baseGroup.records.filter((record) => record.libraryId === library.id),
          })),
      ];
      const assigned = new Set<string>();
      for (const libraryGroup of libraryGroups) {
        for (const record of libraryGroup.records) assigned.add(record.path);
      }
      libraryGroups.push({
        label: "Other notes",
        icon: "sticky-note",
        records: baseGroup.records.filter((record) => !assigned.has(record.path)),
      });
      for (const libraryGroup of libraryGroups) {
        if (libraryGroup.records.length === 0) continue;
        const section = baseContent.createDiv({ cls: "ent-cc-subheading ent-cc-search-result-group" });
        const row = section.createDiv({ cls: "ent-cc-row ent-cc-subheading-row" });
        row.createSpan({ cls: "ent-cc-disclosure" });
        const icon = row.createSpan({ cls: "ent-cc-leading-icon" });
        setIcon(icon, libraryGroup.icon);
        row.createSpan({ cls: "ent-cc-row-title", text: libraryGroup.label });
        row.createSpan({ cls: "ent-cc-row-count", text: String(libraryGroup.records.length) });
        const content = section.createDiv({ cls: "ent-cc-subheading-body" });
        const profile = this.searchScope === "library" && libraryGroup.libraryId === libraryIdForTab(this.plugin.data.activeTab)
          && source.baseId === this.plugin.getActiveKnowledgeBaseId() && libraryGroup.libraryId
          ? this.libraryDisplayProfile(libraryGroup.libraryId) : undefined;
        const cardProfile = !this.editMode && profile?.layout === "cards" ? profile : undefined;
        if (this.editMode && profile?.layout === "cards") content.createDiv({
          cls: "ent-cc-arrange-hint", text: "Cards are temporarily shown as a list while arranging. Choose Done to restore Cards.", attr: { role: "note" },
        });
        const recordContainer = cardProfile ? content.createDiv({ cls: `ent-cc-library-card-grid ent-cc-library-card-size-${cardProfile.cardSize}` }) : content;
        libraryGroup.records.forEach((record) => this.renderRecordRow(recordContainer, record, 2, undefined, {
          source,
          showIndexProvenance: libraryGroup.showIndexProvenance,
        }, undefined, cardProfile));
      }
    }
    return results.total;
  }

  private recordRoleName(record: VaultRecord, data = this.plugin.data): string {
    if (record.isPlaceholder) return PLACEHOLDER_STATUS_LABEL;
    if (record.libraryId) {
      const library = data.portableIndex.libraries.find((candidate) => candidate.id === record.libraryId);
      if (library) return `${library.singularName} in ${library.name}`;
    }
    if (data.settings.workspaceMode === "ent-clinical") return roleLabel(record);
    if (record.kind === "topic") return `Indexed ${data.settings.itemSingular}`;
    if (record.role === "proposal") return `${data.settings.inboxLabel} ${data.settings.itemSingular}`;
    return roleLabel(record);
  }

  /** Compact panes replace the hidden metadata column with one canonical state badge. */
  private renderPlaceholderBadge(parent: HTMLElement, provenance: IndexMembershipProvenance | null): void {
    const accessibleLabel = `${PLACEHOLDER_STATUS_LABEL}.${provenance ? ` ${provenance.ariaLabel}.` : ""}`;
    parent.createSpan({
      cls: "ent-cc-placeholder-badge",
      text: PLACEHOLDER_STATUS_LABEL,
      attr: { title: accessibleLabel, "aria-label": accessibleLabel },
    });
  }

  private renderCompactIndexMembershipBadge(parent: HTMLElement, provenance: IndexMembershipProvenance): void {
    parent.createSpan({
      cls: `ent-cc-membership-badge is-${provenance.kind}`,
      text: provenance.compactLabel,
      attr: {
        title: provenance.ariaLabel,
        "aria-label": provenance.ariaLabel,
        "data-membership-kind": provenance.kind,
      },
    });
  }

  private membershipProvenance(
    record: Pick<VaultRecord, "path" | "isPlaceholder" | "libraryId" | "portableId" | "portableIndexed">,
    data: PluginData,
  ): IndexMembershipProvenance | null {
    const cache = this.indexProvenanceCache
      ?? (this.indexProvenanceCache = new WeakMap<object, IndexMembershipProvenanceData>());
    let prepared = cache.get(data);
    if (!prepared) {
      const next: IndexMembershipProvenanceData = {
        ...data,
        directMembershipPathSet: new Set([...data.directIndexPaths, ...data.manualIndexPaths]),
        excludedIndexPathSet: new Set(data.excludedIndexPaths),
      };
      cache.set(data, next);
      prepared = next;
    }
    return indexMembershipProvenance(record, prepared);
  }

  private renderIndexRowMetadata(
    row: HTMLElement,
    text: string,
    provenance: IndexMembershipProvenance | null,
  ): void {
    const metadata = row.createSpan({
      cls: `ent-cc-subject-id ${provenance && provenance.kind !== "imported-placeholder" ? "has-membership-provenance" : ""}`,
      attr: { dir: "auto", ...(provenance ? { title: provenance.ariaLabel } : {}) },
    });
    metadata.createSpan({ cls: "ent-cc-subject-id-value", text });
    if (provenance && provenance.kind !== "imported-placeholder") {
      metadata.createSpan({
        cls: "ent-cc-membership-provenance",
        text: provenance.label,
        attr: { title: provenance.ariaLabel },
      });
    }
  }

  private renderBrowseRecordRow(
    parent: HTMLElement,
    record: VaultRecord,
    level: number,
    membership?: Membership,
    searchContext?: SearchRecordContext,
    libraryMembership?: LibraryMembership,
    cardProfile?: LibraryDisplayProfile,
  ): void {
    if (this.browseRowsRendered >= this.browseRowLimit) {
      this.browseRowsOmitted += 1;
      return;
    }
    this.browseRowsRendered += 1;
    this.renderRecordRow(parent, record, level, membership, searchContext, libraryMembership, cardProfile);
  }

  private renderRecordRow(
    parent: HTMLElement,
    record: VaultRecord,
    level: number,
    membership?: Membership,
    searchContext?: SearchRecordContext,
    libraryMembership?: LibraryMembership,
    cardProfile?: LibraryDisplayProfile,
  ): void {
    const source = searchContext?.source;
    const sourceData = source?.data ?? this.plugin.data;
    const sourceIsActive = !source || source.baseId === this.plugin.getActiveKnowledgeBaseId();
    const provenance = searchContext?.showIndexProvenance
      ? this.membershipProvenance(record, sourceData)
      : null;
    const selected = sourceIsActive && this.plugin.data.selectedPath === record.path;
    const row = parent.createDiv({
      cls: `ent-cc-row ent-cc-subject-row ent-cc-level-${level} ${cardProfile ? "ent-cc-library-card" : ""} ${record.isPlaceholder ? "ent-cc-placeholder-row" : ""} ${selected ? "is-selected" : ""}`,
      attr: { "data-record-path": record.path, "data-source-active": String(sourceIsActive) },
    });
    const activateRecord = (event?: MouseEvent): void => {
      if (source && !sourceIsActive) this.run(() => this.activateSearchResult(source, record, record.isPlaceholder ? "placeholder" : "select", event));
      else if (record.isPlaceholder) this.openPlaceholderActions(record);
      else this.selectRecord(record.path, event);
    };
    const handleRecordKeydown = (event: KeyboardEvent): void => {
      if (!shouldHandleRowShortcut(true, event.key) && event.key !== " ") return;
      if (event.key === "Enter") {
        event.preventDefault();
        this.run(() => source && !sourceIsActive
          ? this.activateSearchResult(source, record, record.isPlaceholder ? "placeholder" : "open")
          : this.openRecord(record.path));
      }
      if (event.key === " ") {
        event.preventDefault();
        if (source && !sourceIsActive) this.run(() => this.activateSearchResult(source, record, "select"));
        else this.selectRecord(record.path);
      }
      if (event.key.toLowerCase() === "m" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        if (source && !sourceIsActive) this.run(() => this.activateSearchResult(source, record, "collection"));
        else this.openCollectionPicker(record.path);
      }
      if (event.key.toLowerCase() === "p" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        this.run(() => source && !sourceIsActive
          ? this.activateSearchResult(source, record, "pin")
          : this.togglePin(record.path));
      }
    };
    let cardFrontmatter: Record<string, unknown> | undefined;
    if (cardProfile) {
      const file = record.isPlaceholder ? null : this.app.vault.getAbstractFileByPath(record.path);
      const noteCache = file instanceof TFile ? this.app.metadataCache.getFileCache(file) : undefined;
      cardFrontmatter = noteCache?.frontmatter;
      renderLibraryCover(row, record.isPlaceholder
        ? { state: "empty", reason: "note-unlinked" }
        : !(file instanceof TFile) ? { state: "missing", reason: "note-unavailable" }
          : !noteCache ? { state: "empty", reason: "metadata-unavailable" }
            : resolveLibraryCoverFromProperty(this.app, cardFrontmatter, cardProfile.imageProperty, record.path), cardProfile, {
        label: record.isPlaceholder ? `Create or link ${record.title}` : `Select ${record.title}`,
        onActivate: activateRecord, onKeyDown: handleRecordKeydown,
        keyShortcuts: RECORD_KEYBOARD_SHORTCUTS, current: selected,
      });
    }
    const touchLibraryId = this.touchDrag && record.portableId ? libraryIdForTab(this.plugin.data.activeTab) : null;
    if (this.touchDrag && this.editMode && sourceIsActive && touchLibraryId) {
      this.renderTouchHandle(row, record, { kind: "library", path: record.path, libraryId: touchLibraryId, membership: libraryMembership ?? null });
      if (libraryMembership) this.registerTouchTarget(row, {
        kind: "library", libraryId: touchLibraryId, membership: libraryMembership, path: record.path, subjectId: record.portableId,
      }, record.title);
    } else if (this.touchDrag && this.editMode && sourceIsActive && membership) {
      this.renderTouchHandle(row, record, { kind: "collection", path: record.path, membership });
      this.registerTouchTarget(row, { kind: "collection", membership, path: record.path }, record.title);
    } else if (libraryMembership && record.portableId && this.editMode && !Platform.isMobile) {
      const handle = iconButton(row, "grip-vertical", `Drag ${record.title}`, "ent-cc-drag-handle");
      handle.draggable = true;
      handle.addEventListener("dragstart", (event) => this.writeLibraryDrag(event, {
        kind: "library-membership",
        subjectId: record.portableId ?? "",
        ...libraryMembership,
      }));
      handle.addEventListener("dragstart", () => row.addClass("is-dragging"));
      handle.addEventListener("dragend", () => {
        this.activeLibraryDrag = null;
        row.removeClass("is-dragging", "is-drop-before", "is-drop-after");
      });
      this.applyLibraryRowDrop(row, libraryMembership, record.portableId);
    } else if (membership && this.editMode && !Platform.isMobile) {
      const handle = iconButton(row, "grip-vertical", `Drag ${record.title}`, "ent-cc-drag-handle");
      handle.draggable = true;
      handle.addEventListener("dragstart", (event) => this.writeDrag(event, { kind: "membership", path: record.path, ...membership }));
      handle.addEventListener("dragstart", () => row.addClass("is-dragging"));
      handle.addEventListener("dragend", () => row.removeClass("is-dragging", "is-drop-before", "is-drop-after"));
      this.applyRowDrop(row, membership, record.path);
    } else {
      const icon = row.createSpan({ cls: "ent-cc-leading-icon ent-cc-record-icon" });
      setIcon(icon, record.isPlaceholder ? "file-question" : record.role === "proposal" ? "inbox" : record.role === "supporting" ? "files" : record.role === "vault-note" ? "sticky-note" : record.kind === "topic" ? "file-text" : record.kind === "procedure" ? "clipboard-list" : record.kind === "medication" ? "pill" : "dna");
    }
    const title = row.createEl("button", {
      cls: "ent-cc-subject-title",
      text: record.title,
      attr: {
        type: "button",
        dir: "auto",
        "aria-keyshortcuts": RECORD_KEYBOARD_SHORTCUTS,
        "aria-label": `${record.title}, ${this.recordRoleName(record, sourceData)}${source ? ` in ${source.baseName}` : ""}.${provenance ? ` ${provenance.ariaLabel}.` : ""}`,
        "data-kbcc-focus": `record:${source?.baseId ?? this.plugin.getActiveKnowledgeBaseId()}:${record.path}`,
      },
    });
    if (selected) title.setAttribute("aria-current", "true");
    title.addEventListener("click", activateRecord);
    title.addEventListener("keydown", handleRecordKeydown);
    this.attachHoverPreview(title, record, sourceData.settings);
    this.renderIndexRowMetadata(
      row,
      record.isPlaceholder ? PLACEHOLDER_STATUS_LABEL : record.curriculumId || (sourceData.settings.workspaceMode === "ent-clinical"
        ? record.role === "supporting" ? "supporting" : record.role === "proposal" ? "proposal" : record.role === "vault-note" ? "vault note" : record.kind
        : record.role === "proposal" ? sourceData.settings.inboxLabel : record.role === "vault-note" ? "vault note" : sourceData.settings.itemSingular),
      provenance,
    );
    const badges = row.createDiv({ cls: "ent-cc-row-badges" });
    if (record.isPlaceholder) this.renderPlaceholderBadge(badges, provenance);
    else if (provenance) this.renderCompactIndexMembershipBadge(badges, provenance);
    if (record.priority) badges.createSpan({ text: record.priority, cls: `ent-cc-priority ${record.priority === "P1" ? "is-urgent" : ""}` });
    if (sourceData.settings.workspaceMode === "ent-clinical" && sourceData.settings.showSafetyBadges && record.safetyCritical) {
      statusIconBadge(badges, "ent-cc-safety-badge", "shield-alert", "Safety-critical");
    }
    if (sourceData.pinnedPaths.includes(record.path)) {
      statusIconBadge(badges, "ent-cc-pin-badge", "pin", "Pinned");
    }
    if (record.aiLock) {
      statusIconBadge(badges, "ent-cc-lock-badge", "lock", "AI locked");
    }
    if (cardProfile) {
      const properties = row.createEl("dl", { cls: "ent-cc-library-card-properties" });
      for (const property of cardProfile.visibleProperties) {
        const value = libraryPropertyText(ownLibraryProperty(cardFrontmatter, property));
        if (!value) continue;
        const field = properties.createDiv({ cls: "ent-cc-library-card-property" });
        field.createEl("dt", { text: property, attr: { dir: "auto" } });
        field.createEl("dd", { text: value, attr: { dir: "auto" } });
      }
    }
    iconButton(row, "ellipsis", `Actions for ${record.title}`, "ent-cc-row-more").addEventListener("click", (event) => {
      if (source && !sourceIsActive) this.showCrossBaseRecordMenu(event, source, record);
      else this.showRecordMenu(event, record, membership, libraryMembership);
    });
    row.addEventListener("dblclick", () => this.run(() => source && !sourceIsActive
      ? this.activateSearchResult(source, record, record.isPlaceholder ? "placeholder" : "open")
      : this.openRecord(record.path)));
  }

  private async activateSearchResult(
    source: KnowledgeBaseSearchSource,
    searchedRecord: VaultRecord,
    action: "select" | "open" | "placeholder" | "collection" | "pin",
    event?: MouseEvent,
  ): Promise<void> {
    const query = this.query;
    const filters = this.currentSearchFilters();
    if (source.baseId !== this.plugin.getActiveKnowledgeBaseId()) {
      await this.plugin.switchKnowledgeBase(source.baseId);
      // switchKnowledgeBase reloads this view and intentionally clears stale
      // base-local state. Opening a global result is not a new search: restore
      // the query and filters, including searches driven only by a filter.
      this.cancelPendingGlobalSearch();
      this.query = query;
      this.parsedQuery = parseQuery(query);
      this.restoreSearchFilters(filters, this.plugin.data.activeTab);
      this.render();
    }
    const record = this.plugin.getRecord(searchedRecord.path);
    if (!record) throw new Error(`“${searchedRecord.title}” is no longer available in ${source.baseName}.`);
    if (action === "placeholder" || (action === "open" && record.isPlaceholder)) {
      this.openPlaceholderActions(record);
      return;
    }
    if (action === "open") {
      await this.openRecord(record.path);
      return;
    }
    if (action === "collection") {
      this.openCollectionPicker(record.path);
      return;
    }
    if (action === "pin") {
      await this.togglePin(record.path);
      return;
    }
    this.selectRecord(record.path, event);
  }

  private showCrossBaseRecordMenu(event: MouseEvent, source: KnowledgeBaseSearchSource, record: VaultRecord): void {
    const menu = new Menu();
    menu.addItem((item) => item
      .setTitle(`Switch to ${source.baseName} and select`)
      .setIcon("library-big")
      .onClick(() => this.run(() => this.activateSearchResult(source, record, "select"))));
    menu.addItem((item) => item
      .setTitle(record.isPlaceholder ? "Create or link note…" : "Open note")
      .setIcon(record.isPlaceholder ? "file-question" : "external-link")
      .onClick(() => this.run(() => this.activateSearchResult(source, record, record.isPlaceholder ? "placeholder" : "open"))));
    menu.addItem((item) => item
      .setTitle("Add to a collection…")
      .setIcon("folder-plus")
      .onClick(() => this.run(() => this.activateSearchResult(source, record, "collection"))));
    menu.addItem((item) => item
      .setTitle(source.data.pinnedPaths.includes(record.path) ? "Unpin" : "Pin")
      .setIcon("pin")
      .onClick(() => this.run(() => this.activateSearchResult(source, record, "pin"))));
    menu.showAtMouseEvent(event);
  }

  private attachHoverPreview(element: HTMLElement, record: VaultRecord, settings = this.plugin.data.settings): void {
    if (!settings.enableHoverPreview || record.isPlaceholder) return;
    element.addEventListener("mouseover", (event) => {
      this.app.workspace.trigger("hover-link", {
        event,
        source: "ent-vault-command-center",
        hoverParent: this,
        targetEl: element,
        linktext: record.path,
        sourcePath: "",
      });
    });
  }

  private applyPaneLayoutClasses(): void {
    for (const layout of ["wide", "compact", "narrow"] as const) {
      this.contentEl.toggleClass(`is-pane-${layout}`, this.paneLayout === layout);
    }
    this.contentEl.setAttribute("data-pane-layout", this.paneLayout);
    this.contentEl.toggleClass("is-mobile-split", Platform.isMobile && this.paneLayout === "wide");
  }

  private measureAndApplyPaneLayout(allowRender = true): void {
    if (!this.contentEl?.getBoundingClientRect) return;
    const width = measuredPaneWidth(this.contentEl);
    if (width > 0) this.applyPaneWidth(width, allowRender);
    else this.applyPaneLayoutClasses();
  }

  private applyPaneWidth(width: number, allowRender = true): void {
    if (!Number.isFinite(width) || width <= 0) return;
    const previous = this.paneLayout;
    let next = classifyPaneWidth(width);
    // Mobile keeps the browse/detail route at every width until split view is
    // on: by choice, or by default on an open folding phone. It then applies
    // wherever both sides fit, which is below the desktop breakpoint.
    if (Platform.isMobile && next !== "narrow") {
      next = width >= MIN_SPLIT_WIDTH && this.usesSplitView() ? "wide" : "compact";
    }
    const modeChanged = next !== previous;
    const resized = width !== this.paneWidth;
    // Read the scroll places first: the new layout's styles can move them.
    const scroll = this.paneScrollPositions();
    this.paneWidth = width;
    this.paneLayout = next;
    this.applyPaneLayoutClasses();
    this.workspaceResize?.cancel();
    this.workspaceResize?.refresh();
    if (!allowRender || this.viewClosed) return;
    if (modeChanged && this.contentEl.querySelector(".ent-cc-shell")) this.renderPaneLayoutChange(previous, next, scroll);
    if (resized) this.galleryPlace?.restore(scroll.list);
  }

  private paneScrollPositions(): { list: number; detail: number } {
    const wide = this.paneLayout === "wide";
    const listOwner = wide ? this.treeEl : this.workspaceEl;
    const detailOwner = wide ? this.inspectorEl : this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-body");
    return {
      list: listOwner?.scrollTop ?? this.mobileTreeScrollTop,
      detail: detailOwner?.scrollTop ?? this.mobileInspectorScrollTop,
    };
  }

  private renderPaneLayoutChange(previous: PaneLayout, next: PaneLayout, scroll: { list: number; detail: number }): void {
    const activeElement = this.contentEl.ownerDocument.activeElement;
    const search = this.contentEl.querySelector<HTMLInputElement>('.ent-cc-search-box input[type="search"]');
    const restoreSearchFocus = Boolean(search && activeElement === search);
    const searchSelectionStart = search?.selectionStart ?? null;
    const searchSelectionEnd = search?.selectionEnd ?? null;
    const restoreTreeFocus = Boolean(this.treeEl && activeElement && this.treeEl.contains(activeElement));
    const { list: listScrollTop, detail: detailScrollTop } = scroll;

    // A selected side panel remains the same visible detail route when an
    // iPad rotates or Obsidian narrows this leaf. The inverse transition must
    // likewise retain the selected detail instead of silently closing it.
    if (previous === "wide" && next !== "wide") {
      this.mobileInspectorOpen = Boolean(this.inspectorSelectedByUser && this.recordByPath.has(this.plugin.data.selectedPath));
      this.mobileInspectorNeedsFocus = this.mobileInspectorOpen;
    } else if (previous !== "wide" && next === "wide") {
      this.inspectorSelectedByUser = this.mobileInspectorOpen;
      this.mobileInspectorOpen = false;
      this.mobileInspectorNeedsFocus = false;
    }

    this.mobileTreeScrollTop = listScrollTop;
    this.mobileInspectorScrollTop = detailScrollTop;
    this.paneLayoutRenderInProgress = true;
    try {
      this.render(true);
      const listOwner = next === "wide" ? this.treeEl : this.workspaceEl;
      if (listOwner) listOwner.scrollTop = listScrollTop;
      const replacementInspectorBody = this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-body");
      const detailOwner = next === "wide" ? this.inspectorEl : replacementInspectorBody;
      if (detailOwner) detailOwner.scrollTop = detailScrollTop;
      if (restoreSearchFocus) {
        const replacement = this.contentEl.querySelector<HTMLInputElement>('.ent-cc-search-box input[type="search"]');
        replacement?.focus({ preventScroll: true });
        if (replacement && searchSelectionStart !== null && searchSelectionEnd !== null
          && typeof replacement.setSelectionRange === "function") {
          replacement.setSelectionRange(searchSelectionStart, searchSelectionEnd);
        }
      } else if (restoreTreeFocus && !this.mobileInspectorOpen && !this.treeEl?.contains(this.contentEl.ownerDocument.activeElement)) {
        const selected = this.treeEl?.querySelector<HTMLElement>(".ent-cc-subject-row.is-selected .ent-cc-subject-title");
        (selected ?? this.treeEl)?.focus({ preventScroll: true });
      }
    } finally {
      this.paneLayoutRenderInProgress = false;
    }
  }

  private bindPaneLayout(): void {
    if (this.viewClosed) return;
    const ownerWindow = this.contentEl.ownerDocument.defaultView;
    if (!ownerWindow) return;
    if (this.paneResizeCleanup && this.paneResizeWindow === ownerWindow) return;
    this.unbindPaneLayout();
    this.paneResizeWindow = ownerWindow;
    this.galleryPlace = new GalleryPlace(
      this.contentEl,
      () => this.paneLayout === "wide" ? this.treeEl : this.workspaceEl,
      () => Math.abs(measuredPaneWidth(this.contentEl) - this.paneWidth) < 1,
      () => [this.plugin.getActiveKnowledgeBaseId(), this.plugin.data.activeTab, this.query].join("\n"),
    );
    this.paneResizeCleanup = observePaneWidth(this.contentEl, (width) => {
      if (this.viewClosed) return;
      if (this.contentEl.ownerDocument.defaultView !== this.paneResizeWindow) {
        this.bindPaneLayout();
        return;
      }
      this.applyPaneWidth(width);
      this.recheckFoldingScreen();
    });
  }

  /**
   * WebKit can report the unfolded pane width before `screen` has its new size,
   * with no later width change. Look again shortly, so the open-phone default
   * is not lost until the next resize.
   */
  private recheckFoldingScreen(): void {
    this.screenRecheckCleanup?.();
    this.screenRecheckCleanup = null;
    const ownerWindow = this.paneResizeWindow;
    const waiting = (): boolean => !this.viewClosed && this.paneLayout !== "wide" && this.paneWidth >= MIN_SPLIT_WIDTH;
    if (!ownerWindow || !Platform.isIosApp || this.splitChosen || !waiting()) return;
    const timers = SCREEN_RECHECK_DELAYS_MS.map((delay) => ownerWindow.setTimeout(() => {
      // A hidden tab measures zero; its next width report brings it here again.
      if (waiting() && this.usesSplitView() && measuredPaneWidth(this.contentEl) > 0) this.applyPaneWidth(this.paneWidth);
    }, delay));
    this.screenRecheckCleanup = () => timers.forEach((timer) => ownerWindow.clearTimeout(timer));
  }

  private unbindPaneLayout(): void {
    this.screenRecheckCleanup?.();
    this.screenRecheckCleanup = null;
    this.galleryPlace?.dispose();
    this.galleryPlace = null;
    this.paneResizeCleanup?.();
    this.paneResizeCleanup = null;
    this.paneResizeWindow = null;
  }

  private guardCompactTitleClicks(): void {
    this.compactClickGuardUntil = Date.now() + 500;
    if (this.compactClickGuardCleanup) return;
    const root = this.contentEl;
    const ignorePointer = (event: MouseEvent): void => {
      if (!this.isCompactInspectorLayout() || Date.now() >= this.compactClickGuardUntil) return;
      // A new single click or keyboard activation ends the guard: only the rest of the double-click is dropped.
      if (event.detail < 2) { this.compactClickGuardUntil = 0; return; }
      event.preventDefault();
      event.stopPropagation();
    };
    root.addEventListener("click", ignorePointer, true);
    root.addEventListener("dblclick", ignorePointer, true);
    this.compactClickGuardCleanup = () => {
      root.removeEventListener("click", ignorePointer, true);
      root.removeEventListener("dblclick", ignorePointer, true);
    };
  }

  private selectRecord(path: string, event?: MouseEvent): void {
    if (!this.guardLoadedBase()) return;
    this.plugin.data.selectedPath = path;
    this.inspectorSelectedByUser = true;
    const compact = this.isCompactInspectorLayout();
    if (compact) {
      if (event && event.detail > 0 && !this.mobileInspectorOpen) this.guardCompactTitleClicks();
      this.mobileTreeScrollTop = this.workspaceEl?.scrollTop ?? 0;
      this.mobileInspectorScrollTop = 0;
      this.mobileInspectorOpen = true;
      this.mobileInspectorNeedsFocus = true;
    } else {
      this.mobileInspectorOpen = false;
      this.mobileInspectorNeedsFocus = false;
    }
    // Selection is transient UI state; persisting it on every click rewrites the
    // whole plugin data file and drives needless vault-sync traffic.
    this.scheduleSelectionSave();
    if (compact) this.render(true);
    else {
      this.workspaceEl?.removeClass("is-inspector-collapsed");
      this.workspaceEl?.toggleClass("is-inspector-expanded", this.inspectorExpanded);
      this.workspaceResize?.refresh();
      this.syncSelectedRecordRows(path);
      this.renderInspector();
    }
  }

  /** Update transient desktop selection in place so the focused row is never detached. */
  private syncSelectedRecordRows(path: string): void {
    this.treeEl?.querySelectorAll<HTMLElement>(".ent-cc-subject-row[data-record-path]").forEach((row) => {
      const selected = row.getAttribute("data-source-active") !== "false"
        && row.getAttribute("data-record-path") === path;
      row.toggleClass("is-selected", selected);
      const title = row.querySelector<HTMLElement>(".ent-cc-subject-title");
      if (!title) return;
      if (selected) title.setAttribute("aria-current", "true");
      else title.removeAttribute("aria-current");
    });
  }

  private isCompactInspectorLayout(): boolean {
    return this.paneLayout !== "wide";
  }

  private disposeWorkspaceResize(): void {
    this.workspaceResize?.dispose();
    this.workspaceResize = null;
  }

  private getWorkspaceLayoutPreference(): WorkspaceLayoutPreference {
    return this.workspaceLayoutPreference ??= { inspectorWidth: DEFAULT_INSPECTOR_WIDTH, tabletSplit: false };
  }

  private usesSplitView(): boolean {
    return this.getWorkspaceLayoutPreference().tabletSplit
      || (!this.splitChosen && Platform.isIosApp && isOpenFoldingPhone(this.contentEl.ownerDocument.defaultView?.screen));
  }

  private saveWorkspaceLayoutPreference(): void {
    if (saveWorkspaceLayoutPreference(this.app, this.getWorkspaceLayoutPreference())) {
      this.layoutStorageWarningShown = false;
      if (this.viewFeedback?.source === "layout") this.clearViewFeedback();
      return;
    }
    if (this.layoutStorageWarningShown) return;
    this.layoutStorageWarningShown = true;
    this.setViewFeedback("The layout changed for this session, but this device could not remember it.", "error", "layout");
  }

  /** Narrow geometry alone is not modality: only an actual mobile compact inspector behaves as a dialog. */
  private isModalInspectorLayout(): boolean {
    return Platform.isMobile && this.isCompactInspectorLayout();
  }

  /** Focus that stayed in this view, or sits on nothing, may be restored; focus on another surface is never taken. */
  private focusBelongsToView(): boolean {
    const doc = this.contentEl.ownerDocument;
    const active = doc.activeElement;
    return !active || active === doc.body || this.contentEl.contains(active) || !doc.body.contains(active);
  }

  private captureAttachmentFocus(): void {
    const state = this.attachmentView;
    const inspector = this.inspectorEl;
    if (!state || !inspector) return;
    const active = inspector.ownerDocument.activeElement;
    if (!active || !inspector.contains(active)) return;
    const focused = focusedAttachmentRow(inspector);
    state.focusedPath = focused?.path ?? null;
    state.focusedIndex = focused?.index ?? 0;
  }

  /** Creates the feedback region once; it is re-attached, not rebuilt, so a refresh does not re-announce it. */
  private mountViewFeedback(parent: HTMLElement): void {
    let region = this.viewFeedbackEl;
    if (region) parent.append(region);
    else {
      region = parent.createDiv({ cls: "ent-cc-view-feedback" });
      // Existing, already-styled notice classes keep this unstyled-by-new-CSS: the arrange hint row, plus the warning treatment for errors.
      const row = region.createDiv({ cls: "ent-cc-arrange-hint ent-cc-view-feedback-row" });
      // Both live regions exist before any message so assistive technology observes the text change.
      row.createDiv({ cls: "ent-cc-view-feedback-status", attr: { role: "status", "aria-live": "polite", "aria-atomic": "true" } });
      row.createDiv({ cls: "ent-cc-view-feedback-alert", attr: { role: "alert", "aria-atomic": "true" } });
      const dismiss = row.createEl("button", {
        cls: "ent-cc-button ent-cc-view-feedback-dismiss", type: "button", text: "Dismiss",
        attr: { "aria-label": "Dismiss message", "data-kbcc-focus": "view-feedback-dismiss" },
      });
      dismiss.addEventListener("click", () => this.dismissViewFeedback());
      this.viewFeedbackEl = region;
    }
    this.paintViewFeedback();
  }

  private paintViewFeedback(): void {
    const region = this.viewFeedbackEl;
    if (!region) return;
    const feedback = this.viewFeedback;
    const status = region.querySelector<HTMLElement>('[role="status"]');
    const alert = region.querySelector<HTMLElement>('[role="alert"]');
    status?.setText(feedback?.tone === "status" ? feedback.message : "");
    alert?.setText(feedback?.tone === "error" ? feedback.message : "");
    // Only the region holding the message takes the row's free width.
    status?.toggleClass("ent-cc-legacy-index-warning-text", feedback?.tone === "status");
    alert?.toggleClass("ent-cc-legacy-index-warning-text", feedback?.tone === "error");
    region.hidden = !feedback;
    region.querySelector<HTMLElement>(".ent-cc-view-feedback-row")?.toggleClass("ent-cc-settings-warning", feedback?.tone === "error");
  }

  /** Replace the persistent view message. It stays through rerenders until replaced or dismissed. */
  private setViewFeedback(message: string, tone: "status" | "error", source: string, context?: { baseId: string; generation: number; recordPath?: string }): void {
    if (context && (this.viewClosed || context.generation !== this.feedbackGeneration || context.baseId !== this.plugin.getActiveKnowledgeBaseId()
      || (context.recordPath !== undefined && context.recordPath !== this.plugin.data.selectedPath))) return;
    const doc = this.contentEl?.ownerDocument;
    const active = doc?.activeElement as HTMLElement | null | undefined;
    this.viewFeedbackOrigin = active && this.contentEl.contains(active) && !this.viewFeedbackEl?.contains(active) ? active : this.viewFeedbackOrigin;
    this.viewFeedback = { message, tone, source };
    this.paintViewFeedback();
  }

  /** Captured when an action starts; its completion is dropped if the base or view lifetime changed. */
  private feedbackContext(): { baseId: string; generation: number; recordPath: string } {
    return { baseId: this.plugin.getActiveKnowledgeBaseId(), generation: this.feedbackGeneration, recordPath: this.plugin.data.selectedPath };
  }

  private clearViewFeedback(): void {
    this.viewFeedback = null;
    this.paintViewFeedback();
  }

  private dismissViewFeedback(): void {
    const region = this.viewFeedbackEl;
    const doc = this.contentEl.ownerDocument;
    const hadFocus = Boolean(region && doc.activeElement && region.contains(doc.activeElement));
    this.clearViewFeedback();
    if (!hadFocus) return;
    // The dismiss button is now hidden. Return to where the user was, else a stable landmark.
    const origin = this.viewFeedbackOrigin;
    const fallback = this.isCompactInspectorLayout() && this.mobileInspectorOpen
      ? this.inspectorEl?.querySelector<HTMLElement>(".ent-cc-inspector-close")
      : this.treeEl;
    const target = origin && this.contentEl.contains(origin) && doc.body.contains(origin) ? origin : fallback;
    target?.focus({ preventScroll: true });
  }

  /** Hook in More/Details: tablets retain full-width browsing unless requested. */
  private renderWorkspaceLayoutControl(parent: HTMLElement): void {
    if (!Platform.isMobile) return;
    const toggle = parent.createEl("button", {
      cls: "ent-cc-button",
      text: "Split view on wide screens",
      attr: { type: "button", "aria-pressed": String(this.usesSplitView()), "data-kbcc-focus": "tablet-split", title: `Show the index and note details side by side when this pane is at least ${MIN_SPLIT_WIDTH} pixels wide. Narrow screens always use full-width details.` },
    });
    toggle.addEventListener("click", () => {
      const preference = this.getWorkspaceLayoutPreference();
      preference.tabletSplit = !this.usesSplitView();
      this.splitChosen = true;
      this.saveWorkspaceLayoutPreference();
      toggle.setAttribute("aria-pressed", String(preference.tabletSplit));
      this.applyPaneWidth(this.paneWidth);
    });
  }

  private setInspectorExpanded(expanded: boolean): void {
    if (this.isCompactInspectorLayout()) return;
    this.workspaceResize?.cancel();
    const returnScroll = this.inspectorExpandedReturn;
    if (expanded && !this.inspectorExpanded) {
      this.inspectorExpandedReturn = { path: this.plugin.data.selectedPath, listScrollTop: this.treeEl?.scrollTop ?? 0, detailScrollTop: this.inspectorEl?.scrollTop ?? 0 };
    }
    this.inspectorExpanded = expanded;
    this.workspaceEl?.toggleClass("is-inspector-expanded", expanded);
    const button = this.inspectorEl?.querySelector<HTMLButtonElement>(".ent-cc-inspector-expand");
    if (button) {
      const label = expanded ? "Back to split view" : "Expand note details";
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
      setIcon(button, expanded ? "minimize-2" : "maximize-2");
      button.focus({ preventScroll: true });
    }
    if (!expanded) {
      this.workspaceResize?.refresh();
      this.inspectorExpandedReturn = null;
      if (returnScroll) this.restoreReturnScrollPosition(returnScroll.listScrollTop, returnScroll.path === this.plugin.data.selectedPath ? returnScroll.detailScrollTop : this.inspectorEl?.scrollTop ?? 0);
    }
  }

  private hideDesktopInspector(): void {
    this.workspaceResize?.cancel();
    const returnScroll = this.inspectorExpandedReturn;
    this.inspectorExpandedReturn = null;
    this.inspectorExpanded = false;
    this.inspectorSelectedByUser = false;
    this.workspaceEl?.removeClass("is-inspector-expanded");
    this.workspaceEl?.addClass("is-inspector-collapsed");
    if (returnScroll && this.treeEl) this.treeEl.scrollTop = returnScroll.listScrollTop;
    const selected = this.treeEl?.querySelector<HTMLElement>(".ent-cc-subject-row.is-selected .ent-cc-subject-title");
    (selected ?? this.treeEl)?.focus({ preventScroll: true });
  }

  private showInspectorWidthMenu(event: MouseEvent): void {
    const menu = new Menu();
    menu.addItem((item) => item.setTitle("Wider note details").setIcon("maximize-2").onClick(() => this.workspaceResize?.adjust(48)));
    menu.addItem((item) => item.setTitle("Narrower note details").setIcon("minimize-2").onClick(() => this.workspaceResize?.adjust(-48)));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Reset panel width").setIcon("rotate-ccw").onClick(() => this.workspaceResize?.reset()));
    menu.showAtMouseEvent(event);
  }

  private closeMobileInspector(): void {
    this.mobileInspectorOpen = false;
    this.mobileInspectorNeedsFocus = false;
    this.inspectorSelectedByUser = false;
    this.inspectorExpanded = false;
    this.inspectorExpandedReturn = null;
    this.render(true);
    const workspace = this.workspaceEl;
    this.timerWindow.setTimeout(() => {
      if (this.viewClosed || this.mobileInspectorOpen || this.workspaceEl !== workspace) return;
      if (workspace) workspace.scrollTop = this.mobileTreeScrollTop;
      const selected = this.treeEl?.querySelector<HTMLElement>(".ent-cc-subject-row.is-selected .ent-cc-subject-title");
      (selected ?? this.treeEl)?.focus({ preventScroll: true });
    }, 0);
  }

  private handleMobileInspectorKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape" && this.inspectorExpanded && !this.isCompactInspectorLayout()) {
      event.preventDefault();
      event.stopPropagation();
      this.setInspectorExpanded(false);
      return;
    }
    if (!this.mobileInspectorOpen || !this.isCompactInspectorLayout() || !this.inspectorEl) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.closeMobileInspector();
      return;
    }
    // A narrow desktop pane is an ordinary in-pane region: Tab may leave it.
    if (event.key !== "Tab" || !this.isModalInspectorLayout()) return;
    const focusable = Array.from(this.inspectorEl.querySelectorAll<HTMLElement>(
      'button:not([disabled]), summary, a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => element.offsetParent !== null);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    const active = this.inspectorEl.ownerDocument.activeElement;
    if (event.shiftKey && (active === first || !this.inspectorEl.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private renderInspector(): void {
    if (!this.inspectorEl) return;
    const currentDetails = this.inspectorEl.querySelector<HTMLDetailsElement>(".ent-cc-note-details");
    if (currentDetails) this.noteDetailsOpen = currentDetails.open;
    this.inspectorEl.empty();
    const record = this.recordByPath.get(this.plugin.data.selectedPath);
    // The selected base/record is the key to volatile attachment state. Reset it here, before any
    // early return (placeholder, no record), so every route that changes the selection is covered.
    if (this.attachmentView && this.attachmentView.key !== `${this.plugin.getActiveKnowledgeBaseId()}\u0000${record?.path ?? ""}`) this.attachmentView = null;
    const compact = this.isCompactInspectorLayout();
    const mobileOpen = compact && this.mobileInspectorOpen && Boolean(record);
    this.inspectorEl.toggleClass("is-mobile-open", mobileOpen);
    const modal = this.isModalInspectorLayout();
    this.inspectorEl.setAttribute("role", modal ? "dialog" : "complementary");
    if (modal) {
      this.inspectorEl.setAttribute("aria-modal", "true");
    } else {
      this.inspectorEl.removeAttribute("aria-modal");
    }
    const labelId = `ent-cc-inspector-label-${this.viewInstanceId}`;
    const titleId = `ent-cc-inspector-title-${this.viewInstanceId}`;
    const header = this.inspectorEl.createDiv({ cls: "ent-cc-inspector-header" });
    const headerCopy = header.createDiv({ cls: "ent-cc-inspector-header-copy" });
    headerCopy.createEl("h2", { text: "Selected knowledge record", attr: { id: labelId } });
    if (record) headerCopy.createDiv({ cls: "ent-cc-inspector-mobile-title", text: record.title, attr: { dir: "auto" } });
    const backLabel = "Back to main page";
    const close = header.createEl("button", {
      cls: "ent-cc-button ent-cc-inspector-close",
      attr: { type: "button", "aria-label": backLabel, title: backLabel },
    });
    setIcon(close.createSpan(), "arrow-left");
    close.createSpan({ text: backLabel });
    close.addEventListener("click", () => this.closeMobileInspector());
    // Inside the dialog in a modal route (outside content is hidden from assistive technology); otherwise the shell hosts it.
    if (mobileOpen) this.mountViewFeedback(this.inspectorEl);
    if (!compact) {
      const controls = header.createDiv({ cls: "ent-cc-inspector-layout-actions" });
      const expandLabel = this.inspectorExpanded ? "Back to split view" : "Expand note details";
      const expand = iconButton(controls, this.inspectorExpanded ? "minimize-2" : "maximize-2", expandLabel, "ent-cc-inspector-expand");
      expand.setAttribute("data-kbcc-focus", "inspector-expand");
      expand.addEventListener("click", () => this.setInspectorExpanded(!this.inspectorExpanded));
      const widthMenu = iconButton(controls, "sliders-horizontal", "Panel width options");
      widthMenu.setAttribute("aria-haspopup", "menu");
      widthMenu.addEventListener("click", (event) => this.showInspectorWidthMenu(event));
      iconButton(controls, "x", "Hide note details").addEventListener("click", () => this.hideDesktopInspector());
    }
    if (!record) {
      this.inspectorEl.setAttribute("aria-labelledby", labelId);
      this.inspectorEl.createDiv({ cls: "ent-cc-empty", text: "Select a record to inspect it." });
      return;
    }

    const body = this.inspectorEl.createDiv({ cls: "ent-cc-inspector-body" });
    body.createDiv({ cls: "ent-cc-inspector-kind", text: this.recordRoleName(record) });
    body.createEl("h3", { text: record.title, attr: { id: titleId, dir: "auto" } });
    if (!record.isPlaceholder) body.createDiv({ cls: "ent-cc-updated-label", text: relativeUpdatedTime(record.mtime), attr: record.mtime > 0 ? { title: new Date(record.mtime).toLocaleString() } : {} });
    this.inspectorEl.setAttribute("aria-labelledby", `${labelId} ${titleId}`);
    const readOnly = typeof this.plugin.isDataReadOnly === "function" && this.plugin.isDataReadOnly();
    if (record.isPlaceholder) {
      const statusLine = body.createDiv({ cls: "ent-cc-status-line" });
      statusLine.createSpan({ text: "No Markdown note linked", cls: "ent-cc-status-pill is-placeholder" });
      body.createEl("p", {
        cls: "ent-cc-placeholder-help",
        text: this.plugin.isClinicalMode() && record.kind !== "topic"
          ? "This subject was imported without a linked Markdown note. Link an existing eligible note, or keep it as a placeholder."
          : "This subject was imported with its name and visual placement only. Create a new note, link an existing note, or keep it as a placeholder.",
      });
      const actions = body.createDiv({ cls: "ent-cc-inspector-actions" });
      const complete = actions.createEl("button", { cls: "ent-cc-button ent-cc-primary-button" });
      setIcon(complete.createSpan(), "file-plus");
      complete.createSpan({ text: this.plugin.isClinicalMode() && record.kind !== "topic" ? "Link note…" : this.plugin.isClinicalMode() ? "Create or link…" : "Complete subject…" });
      disableWhenReadOnly(complete, readOnly, "Create or link a placeholder note");
      complete.addEventListener("click", () => this.openPlaceholderActions(record));
      const add = actions.createEl("button", { cls: "ent-cc-button" });
      setIcon(add.createSpan(), "folder-plus"); add.createSpan({ text: "Add to collection" });
      disableWhenReadOnly(add, readOnly, "Add to a collection");
      add.addEventListener("click", () => this.openCollectionPicker(record.path));
      const why = actions.createEl("button", { cls: "ent-cc-button", type: "button" });
      setIcon(why.createSpan(), "circle-help"); why.createSpan({ text: "Why this appears" });
      why.addEventListener("click", () => this.openMembershipExplanation(record));
      const pin = iconButton(actions, this.plugin.data.pinnedPaths.includes(record.path) ? "pin-off" : "pin", this.plugin.data.pinnedPaths.includes(record.path) ? "Unpin" : "Pin");
      disableWhenReadOnly(pin, readOnly, "Update pin status");
      pin.addEventListener("click", () => this.run(() => this.togglePin(record.path)));
      if (record.libraryId) this.inspectorField(body, "Library", this.plugin.getLibrary(record.libraryId)?.name || "Archived or missing library");
      this.inspectorField(body, this.plugin.data.settings.groupLabel, record.domain || "Ungrouped");
      this.inspectorField(body, "Portable subject ID", record.portableId || "—");
      this.inspectorField(body, "Note status", "Not created or linked");
      if (mobileOpen) this.restoreMobileInspectorAfterRender(body);
      return;
    }
    if (this.plugin.isClinicalMode() || record.reviewStatus || record.safetyCritical) {
      const statusLine = body.createDiv({ cls: "ent-cc-status-line" });
      if (this.plugin.isClinicalMode() || record.reviewStatus) statusLine.createSpan({
        text: record.reviewStatus ? readableStatus(record.reviewStatus) : "Review metadata missing",
        cls: `ent-cc-status-pill ${record.reviewStatus === "reviewed" ? "is-reviewed" : "is-unverified"}`,
      });
      if (record.safetyCritical) statusLine.createSpan({ text: "Safety-critical", cls: "ent-cc-status-pill is-critical" });
    }

    const actions = body.createDiv({ cls: "ent-cc-inspector-actions" });
    const open = actions.createEl("button", { cls: "ent-cc-button ent-cc-primary-button" });
    setIcon(open.createSpan(), "external-link"); open.createSpan({ text: "Open note" });
    open.addEventListener("click", () => this.run(() => this.openRecord(record.path)));
    if (!record.isPlaceholder) {
      const attach = actions.createEl("button", { cls: "ent-cc-button" });
      setIcon(attach.createSpan(), "paperclip"); attach.createSpan({ text: "Attach file…" });
      attach.disabled = record.aiLock;
      attach.addEventListener("click", () => {
        const file = this.app.vault.getAbstractFileByPath(record.path);
        if (!(file instanceof TFile)) {
          new Notice("The selected note is not currently available in the vault.", 7000);
          return;
        }
        this.plugin.openAttachmentImport(file);
      });
    }
    const add = actions.createEl("button", { cls: "ent-cc-button" });
    setIcon(add.createSpan(), "folder-plus"); add.createSpan({ text: "Add to collection" });
    disableWhenReadOnly(add, readOnly, "Add to a collection");
    add.addEventListener("click", () => this.openCollectionPicker(record.path));
    const why = actions.createEl("button", { cls: "ent-cc-button", type: "button" });
    setIcon(why.createSpan(), "circle-help"); why.createSpan({ text: "Why this appears" });
    why.addEventListener("click", () => this.openMembershipExplanation(record));
    if (canRelinkPortableRecord(record)) {
      const changeLink = actions.createEl("button", { cls: "ent-cc-button" });
      setIcon(changeLink.createSpan(), "link"); changeLink.createSpan({ text: "Change linked note…" });
      disableWhenReadOnly(changeLink, readOnly, "Change a portable note link");
      changeLink.addEventListener("click", () => this.openPortableSubjectLinkPicker(record));
      const unlink = actions.createEl("button", { cls: "ent-cc-button ent-cc-warning-button" });
      setIcon(unlink.createSpan(), "link-2-off"); unlink.createSpan({ text: "Unlink note…" });
      disableWhenReadOnly(unlink, readOnly, "Unlink a portable note");
      unlink.addEventListener("click", () => this.confirmPortableSubjectUnlink(record));
    }
    if (!record.libraryId
      && this.plugin.canVisuallyMoveAcrossGroups()
      && recordBelongsToIndex(record, this.plugin.isClinicalMode())) {
      const moveGroup = actions.createEl("button", { cls: "ent-cc-button" });
      setIcon(moveGroup.createSpan(), "folder-input"); moveGroup.createSpan({ text: `Move ${this.plugin.data.settings.groupLabel.toLowerCase()}…` });
      disableWhenReadOnly(moveGroup, readOnly, "Move visual group placement");
      moveGroup.addEventListener("click", () => this.openIndexGroupPicker(record));
    }
    const pin = iconButton(actions, this.plugin.data.pinnedPaths.includes(record.path) ? "pin-off" : "pin", this.plugin.data.pinnedPaths.includes(record.path) ? "Unpin" : "Pin");
    disableWhenReadOnly(pin, readOnly, "Update pin status");
    pin.addEventListener("click", () => this.run(() => this.togglePin(record.path)));
    if (this.plugin.isClinicalMode() && record.role === "proposal") {
      const promote = actions.createEl("button", { cls: "ent-cc-button ent-cc-promote-button" });
      setIcon(promote.createSpan(), "arrow-up-right");
      promote.createSpan({ text: "Promote…" });
      promote.disabled = record.aiLock || readOnly;
      disableWhenReadOnly(promote, readOnly, "Promote a proposal");
      promote.addEventListener("click", () => this.startPromoteProposal(record));
    }
    if (this.plugin.isClinicalMode() && record.role === "canonical" && this.plugin.data.settings.enableAdvancedCanonicalActions) {
      const placement = actions.createEl("button", { cls: "ent-cc-button" });
      setIcon(placement.createSpan(), "folder-tree");
      placement.createSpan({ text: "Edit placement…" });
      placement.disabled = record.aiLock || readOnly;
      disableWhenReadOnly(placement, readOnly, "Edit canonical placement");
      placement.addEventListener("click", () => this.startEditCanonicalPlacement(record));
    }

    this.renderInspectorAttachments(body, record);

    // Safety and lock state must remain visible even when ordinary note details are collapsed.
    if (this.plugin.isClinicalMode()) {
      this.inspectorField(body, "Priority", record.priority || "—", record.priority === "P1" ? "is-urgent" : "");
      this.inspectorField(body, "Synthesis", readableStatus(record.synthesisStatus));
      this.inspectorField(body, "Sources", String(record.sourceCount), record.sourceCount === 0 ? "is-urgent" : "");
      if (record.kind === "medication") this.inspectorField(body, "Dose status", readableStatus(record.doseStatus), record.doseStatus !== "reviewed" ? "is-urgent" : "");
      if (record.kind === "syndrome") this.inspectorField(body, "Image status", readableStatus(record.imageStatus), record.imageStatus === "absent" ? "is-urgent" : "");
    }
    if (record.aiLock) this.inspectorField(body, "AI lock", "Locked — structural editing disabled", "is-urgent");

    const details = body.createEl("details", { cls: "ent-cc-note-details" });
    details.open = this.noteDetailsOpen;
    details.createEl("summary", { text: "Note details" });
    details.addEventListener("toggle", () => { if (details.isConnected) this.noteDetailsOpen = details.open; });
    const settings = this.plugin.data.settings;
    this.inspectorField(details, this.plugin.isClinicalMode() ? "Curriculum ID" : `ID (${settings.idProperty})`, record.curriculumId || (record.role === "proposal" ? "Not assigned" : "—"));
    if (record.libraryId) this.inspectorField(details, "Library", this.plugin.getLibrary(record.libraryId)?.name || "Archived or missing library");
    this.inspectorField(details, this.plugin.isClinicalMode() ? "Domain" : settings.groupLabel, record.domain || "—");
    this.inspectorField(details, "Knowledge type", record.topicKind || record.kind);
    this.inspectorField(details, "Path", record.path, "is-path");

    if (record.role !== "vault-note") this.renderStudyActions(body, record);
    this.renderRelatedKnowledge(body, record);

    if (mobileOpen) this.restoreMobileInspectorAfterRender(body);
  }

  private renderInspectorAttachments(parent: HTMLElement, record: VaultRecord): void {
    const property = record.libraryId ? this.libraryDisplayProfile(record.libraryId).imageProperty : undefined;
    const attachments = collectNoteAttachments(this.app, record.path, property);
    // Volatile expansion/focus state is keyed by base and note; any other note or base starts clean.
    const key = `${this.plugin.getActiveKnowledgeBaseId()}\u0000${record.path}`;
    if (this.attachmentView?.key !== key) this.attachmentView = { key, revealed: ATTACHMENT_PAGE_SIZE, focusedPath: null, focusedIndex: 0 };
    const state = this.attachmentView;
    const section = renderNoteAttachments(parent, attachments, (path) => this.run(async () => {
      const name = path.split("/").pop() ?? path;
      const context = this.feedbackContext();
      // The row can outlive a sync/delete/rename. Never open an unresolved link or create a note.
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof TFile)) {
        this.setViewFeedback(`${MISSING_REFERENCE_TEXT}: ${name}`, "error", "attachment", context);
        return;
      }
      try {
        await this.plugin.openFile(file, this);
        this.setViewFeedback(`Opened ${name}.`, "status", "attachment", context);
      } catch (error) {
        this.setViewFeedback(`Could not open ${name}: ${errorMessage(error)}`, "error", "attachment", context);
      }
    }), { revealed: state.revealed, onReveal: (revealed) => { state.revealed = revealed; } });
    // Focus belonging to the inspector returns to the same path, else a live neighbour or the section; focus held elsewhere is left alone.
    const focusedPath = state.focusedPath;
    state.focusedPath = null;
    if (focusedPath !== null && this.focusBelongsToView()) focusAttachmentNear(section, focusedPath, state.focusedIndex);
  }

  /**
   * Restore the compact record route's scroll offset after its DOM was rebuilt.
   * Focus moves to the Back button only when the route was just entered
   * (selectRecord set the flag) and the active element still belongs to this
   * view — a background reload while an Obsidian modal or another leaf holds
   * focus must never steal it, mirroring renderPaneLayoutChange's check.
   */
  private restoreMobileInspectorAfterRender(body: HTMLElement): void {
    const needsFocus = this.mobileInspectorNeedsFocus;
    this.mobileInspectorNeedsFocus = false;
    this.timerWindow.setTimeout(() => {
      if (this.viewClosed || !this.mobileInspectorOpen || !this.inspectorEl?.contains(body)) return;
      body.scrollTop = this.mobileInspectorScrollTop;
      if (!needsFocus) return;
      // Focus held by another attached surface (an open modal, another leaf)
      // is never stolen. Null, body, this view, or an element this render just
      // detached all mean the focus belongs here.
      const ownerDocument = this.contentEl.ownerDocument;
      const active = ownerDocument.activeElement;
      if (active && active !== ownerDocument.body && !this.contentEl.contains(active)
        && ownerDocument.body.contains(active)) return;
      // Entry focus is queued. A user or assistive control may already have
      // chosen an action in this new inspector before the callback runs;
      // preserve that choice instead of sending focus back to Back.
      if (active && this.inspectorEl.contains(active)) return;
      this.inspectorEl.querySelector<HTMLElement>(".ent-cc-inspector-close")?.focus();
    }, 0);
  }

  private inspectorField(parent: HTMLElement, label: string, value: string, className = ""): void {
    const row = parent.createDiv({ cls: `ent-cc-inspector-field ${className}`.trim() });
    row.createDiv({ cls: "ent-cc-inspector-label", text: label });
    const field = row.createDiv({ cls: "ent-cc-inspector-value", attr: { dir: "auto" } });
    if (className === "is-path") renderPath(field, value);
    else field.setText(value);
  }

  private renderStudyActions(parent: HTMLElement, record: VaultRecord): void {
    const section = parent.createDiv({ cls: "ent-cc-inspector-section" });
    section.createEl("h4", { text: this.plugin.isClinicalMode() ? "Study actions" : "Note actions" });
    const isNext = this.plugin.data.nextStudyPaths.includes(record.path);
    const next = section.createEl("button", {
      cls: `ent-cc-study-action ${isNext ? "is-active" : ""}`,
      type: "button",
      // The action name changes with the state; a pressed state would contradict it.
      attr: { "data-kbcc-focus": "study-next" },
    });
    setIcon(next.createSpan(), isNext ? "check" : "list-plus");
    next.createSpan({ text: isNext
      ? `Remove from ${this.plugin.isClinicalMode() ? "Next to study" : "Next list"}`
      : `Add to ${this.plugin.isClinicalMode() ? "Next to study" : "Next list"}` });
    disableWhenReadOnly(next, this.plugin.isDataReadOnly(), "Update the Next list");
    next.addEventListener("click", () => this.run(() => this.toggleNext(record.path)));
    if (this.plugin.isClinicalMode()) {
      this.copyAction(section, "wand-sparkles", "Copy deep-build command", `Deep-build ${record.title}`);
      this.copyAction(section, "search-check", "Copy autoresearch command", `Autoresearch ${record.title}`);
      this.copyAction(section, "list", "Copy NotePlan bullet command", `Convert ${record.title} into high-yield NotePlan bullets, preserving every literature-review point and source link from Obsidian.`);
    } else {
      this.copyAction(section, "link", "Copy wikilink", `[[${record.path.replace(/\.md$/i, "")}]]`);
      this.copyAction(section, "copy", "Copy path", record.path);
    }
  }

  private copyAction(parent: HTMLElement, icon: string, label: string, command: string): void {
    const button = parent.createEl("button", { cls: "ent-cc-study-action" });
    setIcon(button.createSpan(), icon);
    button.createSpan({ text: label });
    button.addEventListener("click", () => this.run(() => this.copyText(command, label)));
  }

  private async copyText(text: string, label: string): Promise<void> {
    const context = this.feedbackContext();
    try {
      const clipboard = this.contentEl.ownerDocument.defaultView?.navigator.clipboard;
      if (!clipboard) throw new Error("Clipboard unavailable");
      await clipboard.writeText(text);
      this.setViewFeedback(`${label} copied.`, "status", "copy", context);
    } catch {
      this.setViewFeedback(this.plugin.isClinicalMode()
        ? "Clipboard access was unavailable. Open the note and use the command manually."
        : "Clipboard access was unavailable. Open the note and copy its wikilink or path manually.", "error", "copy", context);
    }
  }

  private renderRelatedKnowledge(parent: HTMLElement, selected: VaultRecord): void {
    const section = parent.createDiv({ cls: "ent-cc-inspector-section ent-cc-related" });
    section.createEl("h4", { text: "Related knowledge" });
    const direct = selected.relatedTopics.map((link) => this.plugin.resolveLink(link, selected.path, this.recordByPath)).filter((record): record is VaultRecord => Boolean(record));
    const reverse = this.records.filter((candidate) => candidate.path !== selected.path && candidate.relatedTopics.some((link) => this.plugin.resolveLink(link, candidate.path, this.recordByPath)?.path === selected.path));
    const backlinkPaths = this.plugin.getBacklinkPaths(selected.path);
    const backlinks = backlinkPaths.map((path) => this.recordByPath.get(path)).filter((record): record is VaultRecord => Boolean(record));
    const related = uniqueRecords([...direct, ...reverse, ...backlinks]).filter((record) => record.path !== selected.path);

    const parents: VaultRecord[] = [];
    if (selected.parentTopic) {
      const parentRecord = this.plugin.resolveLink(selected.parentTopic, selected.path, this.recordByPath);
      if (parentRecord) parents.push(parentRecord);
    }
    if (this.plugin.isClinicalMode() && selected.kind === "topic" && selected.curriculumId.includes(".")) {
      const parentId = selected.curriculumId.split(".")[0];
      const canonicalParent = this.records.find((record) => record.curriculumId === parentId);
      if (canonicalParent) parents.push(canonicalParent);
    }
    const children = this.plugin.isClinicalMode() && selected.kind === "topic" && selected.curriculumId
      ? this.records.filter((record) => record.kind === "topic" && record.curriculumId.startsWith(`${selected.curriculumId}.`))
      : [];

    this.renderRelatedGroup(section, "Parent", uniqueRecords(parents));
    this.renderRelatedGroup(section, "Children", uniqueRecords(children));
    if (this.plugin.isClinicalMode()) {
      this.renderRelatedGroup(section, "Procedures", related.filter((record) => record.kind === "procedure"));
      this.renderRelatedGroup(section, "Medications", related.filter((record) => record.kind === "medication"));
      this.renderRelatedGroup(section, "Syndromes", related.filter((record) => record.kind === "syndrome"));
      this.renderRelatedGroup(section, "Linked topics", related.filter((record) => record.kind === "topic"));
    } else {
      this.renderRelatedGroup(section, `Linked ${this.plugin.data.settings.itemPlural}`, related);
    }

    const external = backlinkPaths.filter((path) => !this.recordByPath.has(path));
    if (external.length > 0) {
      const group = section.createDiv({ cls: "ent-cc-related-group" });
      group.createDiv({ cls: "ent-cc-related-label", text: this.plugin.isClinicalMode() ? "Evidence & other backlinks" : "Other backlinks" });
      for (const path of external.slice(0, 8)) {
        const button = group.createEl("button", { cls: "ent-cc-related-record" });
        button.createSpan({ cls: "ent-cc-related-title", text: path.split("/").pop()?.replace(/\.md$/, "") ?? path, attr: { dir: "auto" } });
        button.addEventListener("click", () => this.run(() => this.openRecord(path)));
      }
    }
    if (parents.length + children.length + related.length + external.length === 0) {
      section.createDiv({ cls: "ent-cc-related-empty", text: "No resolved relationships yet." });
    }
  }

  private renderRelatedGroup(parent: HTMLElement, label: string, records: VaultRecord[]): void {
    if (records.length === 0) return;
    const group = parent.createDiv({ cls: "ent-cc-related-group" });
    group.createDiv({ cls: "ent-cc-related-label", text: label });
    for (const record of records.slice(0, 12)) {
      const button = group.createEl("button", { cls: "ent-cc-related-record" });
      button.createSpan({ text: record.title, cls: "ent-cc-related-title", attr: { dir: "auto" } });
      button.createSpan({ text: record.curriculumId || (this.plugin.isClinicalMode() ? record.kind : this.plugin.data.settings.itemSingular), cls: "ent-cc-related-meta", attr: { dir: "auto" } });
      button.addEventListener("click", () => this.selectRecord(record.path));
      this.attachHoverPreview(button, record);
    }
  }

  private unresolvedPlaceholderQueue(): {
    records: VaultRecord[];
    ordered: VaultRecord[];
    total: number;
    withCandidates: number;
  } {
    // Prototype-only unit fixtures from older boundaries may not provide the
    // eligible-file method. Production always does; retain record-only behavior
    // for those fixtures instead of weakening the runtime candidate universe.
    const boundary = this.plugin as unknown as {
      getActiveKnowledgeBaseId?: () => string;
      getVaultNoteGeneration?: () => number;
      getVaultNoteFiles?: (includeRestricted?: boolean) => TFile[];
    };
    const baseId = boundary.getActiveKnowledgeBaseId?.call(this.plugin) ?? "fixture-base";
    const candidateGeneration = boundary.getVaultNoteGeneration?.call(this.plugin) ?? -1;
    const { workspaceMode, idProperty, templatesFolder } = this.plugin.data.settings;
    const candidateSettingsKey = `${workspaceMode}\0${idProperty}\0${templatesFolder}`;
    if (this.placeholderQueueCache?.records === this.records
      && this.placeholderQueueCache.baseId === baseId
      && this.placeholderQueueCache.candidateGeneration === candidateGeneration
      && this.placeholderQueueCache.candidateSettingsKey === candidateSettingsKey) return this.placeholderQueueCache;
    // No effective unresolved subject (every subject is bound and none of the
    // bound notes projects as a placeholder, e.g. after its note was deleted)
    // means no queue item and no candidate to count, so the expensive
    // eligible-note enumeration and metadata projection are skipped entirely.
    // An empty binding count alone would miss deleted-linked placeholders.
    const subjects = this.plugin.data.portableIndex.subjects;
    if (boundary.getVaultNoteFiles && !this.hasEffectiveUnresolvedSubject(subjects)) {
      this.placeholderQueueCache = {
        records: this.records,
        baseId,
        candidateGeneration,
        candidateSettingsKey,
        ordered: [],
        total: 0,
        withCandidates: 0,
      };
      return this.placeholderQueueCache;
    }
    const files = boundary.getVaultNoteFiles ? boundary.getVaultNoteFiles.call(this.plugin, false) : null;
    const queue = buildPlaceholderResolutionQueue(
      this.plugin.data,
      files ? this.placeholderMatchNotes(files) : this.records,
      this.records,
    );
    const ordered = queue.items
      .map((item) => this.recordByPath.get(item.path))
      .filter((record): record is VaultRecord => Boolean(record));
    this.placeholderQueueCache = {
      records: this.records,
      baseId,
      candidateGeneration,
      candidateSettingsKey,
      ordered,
      total: queue.total,
      withCandidates: queue.withCandidates,
    };
    return this.placeholderQueueCache;
  }

  /** Mirrors buildPlaceholderResolutionQueue's per-subject skip rule without projecting any note. */
  private hasEffectiveUnresolvedSubject(subjects: readonly { id: string }[]): boolean {
    if (subjects.length === 0) return false;
    const resolved = this.plugin.data.portableIndex.resolvedPathBySubjectId;
    const projectedPlaceholderIds = new Set<string>();
    for (const record of this.records) {
      if (record.isPlaceholder && record.portableId) projectedPlaceholderIds.add(record.portableId);
    }
    return subjects.some((subject) => !resolved[subject.id] || projectedPlaceholderIds.has(subject.id));
  }

  /** Candidate counts and picker highlighting share this complete eligible-note projection. */
  private placeholderMatchNotes(files: readonly TFile[]): PlaceholderMatchNote[] {
    return buildEligiblePlaceholderMatchNotes(
      files,
      this.records,
      this.plugin.data.settings,
      (file) => this.app.metadataCache.getFileCache(file)?.frontmatter,
    );
  }

  private smartQueues(): QueueDefinition[] {
    const byPath = (paths: string[]) => paths.map((path) => this.recordByPath.get(path)).filter((record): record is VaultRecord => Boolean(record));
    const placeholders = this.unresolvedPlaceholderQueue();
    const placeholderQueue: QueueDefinition = {
      id: "imported-placeholders",
      title: "Imported placeholders needing notes",
      description: `${placeholders.total} unresolved subject${placeholders.total === 1 ? "" : "s"}; ${placeholders.withCandidates} ${placeholders.withCandidates === 1 ? "has an exact local title or ID candidate" : "have exact local title or ID candidates"}. Choose each subject to create or link deliberately; the plugin never links automatically.`,
      records: placeholders.ordered,
    };
    if (!this.plugin.isClinicalMode()) {
      return [
        placeholderQueue,
        { id: "next", title: "My next list", description: "Your manually curated shortlist, stored only in plugin data.", records: byPath(this.plugin.data.nextStudyPaths) },
        { id: "pinned", title: "Pinned knowledge", description: "Personal shortcuts stored only in plugin data.", records: byPath(this.plugin.data.pinnedPaths) },
        { id: "inbox", title: this.plugin.data.settings.inboxLabel, description: `Notes found in ${this.plugin.data.settings.proposalFolder || "the configured Inbox folder"}.`, records: this.records.filter((record) => record.role === "proposal") },
        { id: "ungrouped", title: `Ungrouped ${this.plugin.data.settings.itemPlural}`, description: `Indexed ${this.plugin.data.settings.itemPlural} without a configured group value or subfolder.`, records: this.records.filter((record) => record.kind === "topic" && (!record.domain || record.domain === "Unassigned")) },
        { id: "recent", title: "Recently changed", description: `The ${this.plugin.data.settings.recentLimit} most recently modified knowledge records.`, records: [...this.records].sort((a, b) => b.mtime - a.mtime).slice(0, this.plugin.data.settings.recentLimit) },
      ];
    }
    const decisions = uniqueRecords([
      ...this.records.filter((record) => record.role === "proposal"),
      ...this.records.filter((record) => record.kind === "medication" && record.doseStatus === "source_traced" && record.reviewStatus !== "reviewed"),
      ...this.records.filter((record) => record.autoresearchStatus === "drafted"),
      ...this.records.filter((record) => this.hasPlacementConflict(record)),
    ]);
    return [
      placeholderQueue,
      { id: "decisions", title: "Needs my decision", description: "Topic proposals, source-traced medication doses awaiting human review, and drafted autoresearch options. No approval is changed here.", records: decisions },
      { id: "next", title: "My next to study", description: "Your personal, manually curated study shortlist.", records: byPath(this.plugin.data.nextStudyPaths) },
      { id: "pinned", title: "Pinned knowledge", description: "Personal shortcuts kept in plugin data only.", records: byPath(this.plugin.data.pinnedPaths) },
      { id: "proposals", title: "Topic Inbox awaiting decision", description: "Unverified captures that have not entered the canonical curriculum.", records: this.records.filter((record) => record.role === "proposal") },
      { id: "p1", title: "P1 clinical topics", description: "Highest-priority canonical curriculum topics.", records: this.records.filter((record) => record.role === "canonical" && record.priority === "P1") },
      { id: "gaps", title: "Metadata & source gaps", description: "Records missing expected identifiers, priority, sources, or review metadata.", records: this.records.filter(metadataHasGap) },
      { id: "recent", title: "Recently changed", description: `The ${this.plugin.data.settings.recentLimit} most recently modified knowledge records.`, records: [...this.records].sort((a, b) => b.mtime - a.mtime).slice(0, this.plugin.data.settings.recentLimit) },
      { id: "procedure-review", title: "Procedures awaiting review", description: "Procedure drafts not marked reviewed. Review status is never changed here.", records: this.records.filter((record) => record.kind === "procedure" && record.reviewStatus !== "reviewed") },
      { id: "medication-dose-absent", title: "Medication doses absent", description: "Medication notes with no source-traced dose candidate.", records: this.records.filter((record) => record.kind === "medication" && record.doseStatus === "absent") },
      { id: "medication-source-traced", title: "Source-traced doses awaiting human review", description: "Dose candidates are source-traced but remain unverified until reconciled with current local policy.", records: this.records.filter((record) => record.kind === "medication" && record.doseStatus === "source_traced" && record.reviewStatus !== "reviewed") },
      { id: "medication-source-gaps", title: "Medication source gaps", description: "Medication notes with no traced source entries or source coverage marked none.", records: this.records.filter((record) => record.kind === "medication" && (record.sourceCount === 0 || record.sourceCoverage === "none")) },
      { id: "syndrome-image-gaps", title: "Syndrome image gaps", description: "Syndrome notes without a source-traced teaching image.", records: this.records.filter((record) => record.kind === "syndrome" && record.imageStatus === "absent") },
      { id: "syndrome-source-gaps", title: "Syndrome source gaps", description: "Syndrome notes with no traced source entries or source coverage marked none.", records: this.records.filter((record) => record.kind === "syndrome" && (record.sourceCount === 0 || record.sourceCoverage === "none")) },
    ];
  }

  private hasPlacementConflict(record: VaultRecord): boolean {
    if (!this.plugin.isClinicalMode()) return false;
    if (record.role !== "canonical" || !record.curriculumId) return false;
    const expectedId = expectedParentCurriculumId(record.curriculumId);
    const resolvedParent = record.parentTopic ? this.plugin.resolveLink(record.parentTopic, record.path, this.recordByPath) : null;
    if (isExtensionCurriculumId(record.curriculumId)) return Boolean(record.parentTopic) && (!resolvedParent || resolvedParent.domain !== record.domain);
    if (!expectedId) return Boolean(resolvedParent);
    return !resolvedParent || resolvedParent.domain !== record.domain || resolvedParent.curriculumId.trim().toUpperCase() !== expectedId;
  }

  private matchingRecordsForCurrentView(): VaultRecord[] {
    // Toolbar actions can run while the visual search refresh is debounced.
    const libraryId = this.searchScope === "library" ? libraryIdForTab(this.plugin.data.activeTab) : null;
    const collectionPaths = this.searchScope === "collection" ? collectionSearchPaths(this.plugin.data, this.searchCollectionId ?? "") : null;
    return matchingKnowledgeBaseRecords(this.records, this.query).filter((record) => (!libraryId || record.libraryId === libraryId)
      && (!collectionPaths || collectionPaths.has(record.path))
      && (this.searchAvailability !== "linked" || !record.isPlaceholder)
      && (this.searchAvailability !== "placeholders" || record.isPlaceholder));
  }

  private addMatchingRecordsToCollection(): void {
    const ownsBase = this.createOpenedBaseGuard();
    const baseName = this.plugin.data.settings.workspaceName;
    if (!this.hasGlobalSearch()) {
      new Notice("Enter a search or filter first.");
      return;
    }
    const records = this.matchingRecordsForCurrentView();
    if (records.length === 0) {
      new Notice(`No matching records in ${baseName} to add.`);
      return;
    }
    const paths = records.map((record) => record.path);
    const targets = collectionTargets(this.plugin.data.collections);
    if (targets.length === 0) {
      new TextPromptModal(this.app, {
        title: `Create collection from matches in ${baseName}`,
        placeholder: "Collection name",
        submitLabel: `Create with ${countLabel(records.length, "current-base record")}`,
        onSubmit: async (title) => {
          if (!ownsBase()) return;
          await this.plugin.mutate(`Create collection “${title}” from search`, () => {
            this.plugin.data.activeTab = "collections";
            this.plugin.data.collections.push({ id: makeId("collection"), title, collapsed: false, subjects: paths, subheadings: [] });
          });
        },
      }).open();
      return;
    }
    new CollectionPickerModal(this.app, targets, "Add", async (target) => {
      if (!ownsBase()) return;
      let placed = 0;
      await this.plugin.mutate(`Add ${countLabel(records.length, "matching record")} from ${baseName} to collection`, () => {
        for (const path of paths) placed += Number(this.addMembership(path, target));
      });
      if (!ownsBase()) return;
      new Notice(placed === 0
        ? "That collection destination no longer exists. Reopen the picker and choose again."
        : `Added ${countLabel(placed, "matching record")} from ${baseName}. Source notes stayed in place.`);
    }, `collection in ${baseName} (${countLabel(records.length, "current-base match", "current-base matches")})`, () => {
      if (ownsBase()) this.promptNewCollection(paths);
    }).open();
  }

  private promptNewCollection(addPath?: string | string[], source?: Membership, onDone?: () => void | Promise<void>): void {
    const ownsBase = this.createOpenedBaseGuard();
    let saving = false;
    let finished = false;
    const finish = async (): Promise<void> => {
      if (finished) return;
      finished = true;
      await onDone?.();
    };
    const modal = new TextPromptModal(this.app, {
      title: "New collection",
      placeholder: "e.g. Airway board review",
      submitLabel: "Create collection",
      onSubmit: async (title) => {
        saving = true;
        try {
          if (!ownsBase()) return;
          await this.plugin.mutate(`Create collection “${title}”`, () => {
            this.plugin.data.activeTab = "collections";
            const paths = typeof addPath === "string" ? [addPath] : addPath ?? [];
            this.plugin.data.collections.push({ id: makeId("collection"), title, collapsed: false, subjects: [...new Set(paths)], subheadings: [] });
            if (source) for (const path of paths) this.removeMembership(path, source);
          }, { requireUndo: true });
        } finally {
          saving = false;
          if (onDone) {
            modal.close();
            await finish();
          }
        }
      },
    });
    if (onDone) {
      const onClose = modal.onClose?.bind(modal);
      modal.onClose = () => {
        onClose?.();
        if (!saving) void finish();
      };
    }
    modal.open();
  }

  private promptNewSubheading(heading: LayoutHeading, parent: LayoutNode = heading): void {
    const ownsBase = this.createOpenedBaseGuard();
    new TextPromptModal(this.app, {
      title: `New subheading in ${parent.title}`,
      placeholder: "Subheading name",
      submitLabel: "Create subheading",
      onSubmit: async (title) => {
        if (!ownsBase()) return;
        const currentHeading = this.plugin.data.collections.find((item) => item.id === heading.id);
        if (!currentHeading) throw new Error("That collection is no longer available. Reopen the action and try again.");
        const currentParent = parent.id === heading.id
          ? currentHeading
          : subheadingChain(currentHeading, parent.id)?.node ?? null;
        if (!currentParent) throw new Error("That subheading is no longer available. Reopen the action and try again.");
        await this.plugin.mutate(`Create subheading “${title}”`, () => {
          // New nodes are canonical leaves: the nested key appears only once
          // they gain children of their own.
          ensureChildList(currentParent).push({ id: makeId("subheading"), title, collapsed: false, subjects: [] });
          currentParent.collapsed = false;
          currentHeading.collapsed = false;
        });
      },
    }).open();
  }

  private promptNewLibraryHeading(libraryId: string, addRecord?: VaultRecord): void {
    if (!this.guardLoadedBase()) return;
    const library = this.plugin.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) return;
    const ownsBase = this.createOpenedBaseGuard();
    new TextPromptModal(this.app, {
      title: `New ${library.singularName.toLocaleLowerCase()} heading`,
      placeholder: `e.g. ${library.name} — key group`,
      submitLabel: "Create heading",
      onSubmit: async (title) => {
        if (!ownsBase()) return;
        const heading: LayoutHeading = { id: makeId(`library-${libraryId}`), title, collapsed: false, subjects: [], subheadings: [] };
        await this.plugin.mutate(`Create ${library.singularName.toLocaleLowerCase()} heading “${title}”`, () => {
          this.libraryLayout(libraryId).push(heading);
        }, { includePortableIndex: true, requireUndo: true });
        if (!ownsBase()) return;
        if (addRecord) await this.plugin.assignRecordToLibrary(addRecord.path, libraryId, { headingId: heading.id });
      },
    }).open();
  }

  private promptNewLibrarySubheading(libraryId: string, heading: LayoutHeading, parent: LayoutNode = heading): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const openedLayout = this.libraryLayout(libraryId);
    const openedHeading = openedLayout.find((item) => item.id === heading.id);
    if (!openedHeading) {
      new Notice("That library heading is no longer available. Reopen the action and try again.");
      return;
    }
    const locateParent = (currentHeading: LayoutHeading): LayoutNode | null => parent.id === heading.id
      ? currentHeading
      : subheadingChain(currentHeading, parent.id)?.node ?? null;
    const openedParent = locateParent(openedHeading);
    if (!openedParent) {
      new Notice("That library subheading is no longer available. Reopen the action and try again.");
      return;
    }
    new TextPromptModal(this.app, {
      title: `New subheading in ${openedParent.title}`,
      placeholder: "Subheading name",
      submitLabel: "Create subheading",
      onSubmit: async (title) => {
        if (!ownsBase()) return;
        if (this.libraryLayout(libraryId) !== openedLayout) throw new Error("The library organization changed. Reopen the action and try again.");
        const currentHeading = openedLayout.find((item) => item.id === openedHeading.id);
        if (!currentHeading) throw new Error("That library heading is no longer available. Reopen the action and try again.");
        const currentParent = locateParent(currentHeading);
        if (!currentParent) throw new Error("That library subheading is no longer available. Reopen the action and try again.");
        await this.plugin.mutate(`Create library subheading “${title}”`, () => {
          // New nodes are canonical leaves: the nested key appears only once
          // they gain children of their own.
          ensureChildList(currentParent).push({ id: makeId(`library-${libraryId}-subheading`), title, collapsed: false, subjects: [] });
          currentParent.collapsed = false;
          currentHeading.collapsed = false;
        }, { includePortableIndex: true, requireUndo: true });
      },
    }).open();
  }

  /**
   * Flip one node's collapse state by re-finding it in the current layout, so
   * a stale render can never write into replaced organization. The write is
   * optimistic: a failed save restores every collapse flag it touched.
   */
  private toggleLayoutNode(context: LayoutRenderContext, nodeId: string): void {
    const ownsBase = this.createOpenedBaseGuard();
    this.run(async () => {
      if (!ownsBase()) return;
      const layout = context.kind === "library" ? this.libraryLayout(context.library.id) : this.plugin.data.collections;
      const heading = layout.find((item) => item.id === context.heading.id);
      if (!heading) return;
      const located = heading.id === nodeId
        ? { chain: [heading as LayoutNode], node: heading as LayoutNode }
        : subheadingChain(heading, nodeId);
      if (!located) return;
      const previous = located.chain.map((item) => item.collapsed);
      located.node.collapsed = !located.node.collapsed;
      // A toggled nested node must be reachable, so its ancestors stay open.
      for (const ancestor of located.chain.slice(0, -1)) ancestor.collapsed = false;
      if (context.kind === "library" || context.mutable) {
        try {
          await this.plugin.saveViewState();
        } catch (error) {
          located.chain.forEach((item, index) => { item.collapsed = previous[index] ?? item.collapsed; });
          throw error;
        }
      }
      if (ownsBase()) this.renderTree();
    });
  }

  private libraryMembershipList(membership: LibraryMembership): string[] {
    const heading = this.libraryLayout(membership.libraryId).find((item) => item.id === membership.headingId);
    if (!heading) return [];
    if (!membership.subheadingId) return heading.subjects;
    return subheadingChain(heading, membership.subheadingId)?.node.subjects ?? [];
  }

  private removeLibraryMembership(subjectId: string, libraryId: string): void {
    const strip = (node: LayoutNode): void => {
      node.subjects = node.subjects.filter((item) => item !== subjectId);
      for (const child of childSubheadings(node)) strip(child);
    };
    for (const heading of this.libraryLayout(libraryId)) strip(heading);
  }

  private async moveLibraryHeading(libraryId: string, from: number, to: number): Promise<void> {
    const layout = this.libraryLayout(libraryId);
    if (from < 0 || to < 0 || from >= layout.length || to >= layout.length) return;
    await this.plugin.mutate(`Reorder ${this.plugin.getLibrary(libraryId)?.singularName.toLocaleLowerCase() ?? "library"} heading`, () => {
      const [heading] = layout.splice(from, 1);
      if (heading) layout.splice(to, 0, heading);
    }, { includePortableIndex: true, requireUndo: true });
  }

  private async moveLibrarySubheading(_libraryId: string, parent: LayoutNode, from: number, to: number): Promise<void> {
    const children = childSubheadings(parent);
    if (from < 0 || to < 0 || from >= children.length || to >= children.length) return;
    await this.plugin.mutate("Reorder library subheading", () => {
      const list = ensureChildList(parent);
      const [subheading] = list.splice(from, 1);
      if (subheading) list.splice(to, 0, subheading);
    }, { includePortableIndex: true, requireUndo: true });
  }

  private async moveLibraryRecordWithin(membership: LibraryMembership, from: number, to: number): Promise<void> {
    const subjects = this.libraryMembershipList(membership);
    if (from < 0 || to < 0 || from >= subjects.length || to >= subjects.length) return;
    await this.plugin.mutate("Reorder library record", () => {
      const [subjectId] = subjects.splice(from, 1);
      if (subjectId) subjects.splice(to, 0, subjectId);
    }, { includePortableIndex: true, requireUndo: true });
  }

  private openLibraryTargetPicker(record: VaultRecord, libraryId: string): void {
    if (!this.guardLoadedBase()) return;
    const library = this.plugin.getLibrary(libraryId);
    if (!library) return;
    const targets = collectionTargets(this.libraryLayout(libraryId));
    if (targets.length === 0) {
      this.promptNewLibraryHeading(libraryId, record);
      return;
    }
    const ownsBase = this.createOpenedBaseGuard();
    new CollectionPickerModal(this.app, targets, "Move", async (target) => {
      if (!ownsBase()) return;
      await this.plugin.assignRecordToLibrary(record.path, libraryId, target);
      if (!ownsBase()) return;
      new Notice(`Moved “${record.title}” within ${library.name}. The Markdown note was not changed.`);
    }, "heading or subheading").open();
  }

  private openPlaceLibraryRecordPicker(libraryId: string, target: Membership): void {
    const ownsBase = this.createOpenedBaseGuard();
    const library = this.plugin.getLibrary(libraryId);
    if (!library) return;
    const records = this.records.filter((record) => record.libraryId === libraryId);
    if (records.length === 0) {
      new Notice(`No ${library.name.toLocaleLowerCase()} are available to place.`);
      return;
    }
    new RecordPickerModal(this.app, records, `Place ${library.singularName.toLocaleLowerCase()} in heading`, "Search title, group, ID, or path…", async (record) => {
      if (!ownsBase()) return;
      await this.plugin.assignRecordToLibrary(record.path, libraryId, target);
      if (!ownsBase()) return;
      new Notice(`Placed “${record.title}” visually. The Markdown note was not changed.`);
    }).open();
  }

  private showLibraryHeadingMenu(event: MouseEvent, libraryId: string, heading: LayoutHeading): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const library = this.plugin.getLibrary(libraryId);
    if (!library) return;
    const layout = this.libraryLayout(libraryId);
    const layoutIsCurrent = (): boolean => layout === this.libraryLayout(libraryId);
    const index = layout.findIndex((item) => item.id === heading.id);
    const readOnly = typeof this.plugin.isDataReadOnly === "function" && this.plugin.isDataReadOnly();
    const menu = new Menu();
    menu.addItem((item) => item.setTitle("Move heading up").setIcon("arrow-up").setDisabled(index <= 0).onClick(() => {
      if (!ownsBase() || !layoutIsCurrent()) return;
      const currentIndex = this.libraryLayout(libraryId).findIndex((item) => item.id === heading.id);
      if (currentIndex > 0) this.run(() => this.moveLibraryHeading(libraryId, currentIndex, currentIndex - 1));
    }));
    menu.addItem((item) => item.setTitle("Move heading down").setIcon("arrow-down").setDisabled(index < 0 || index >= layout.length - 1).onClick(() => {
      if (!ownsBase() || !layoutIsCurrent()) return;
      const currentLayout = this.libraryLayout(libraryId);
      const currentIndex = currentLayout.findIndex((item) => item.id === heading.id);
      if (currentIndex >= 0 && currentIndex < currentLayout.length - 1) this.run(() => this.moveLibraryHeading(libraryId, currentIndex, currentIndex + 1));
    }));
    menu.addSeparator();
    if (!this.plugin.isClinicalMode() || library.sourceKind === null) {
      menu.addItem((item) => item.setTitle("Create note here…").setIcon("file-plus-2").setDisabled(readOnly).onClick(() => {
        if (!ownsBase()) return;
        const currentLibrary = this.plugin.getLibrary(libraryId);
        if (!currentLibrary || currentLibrary.archivedAt !== null) {
          new Notice("That library is no longer available.");
          return;
        }
        if (!layoutIsCurrent()) return;
        const currentHeading = this.libraryLayout(libraryId).find((candidate) => candidate.id === heading.id);
        if (!currentHeading) {
          new Notice("That library heading is no longer available. Reopen the action and try again.");
          return;
        }
        this.startCreateLibraryNote(libraryId, { headingId: currentHeading.id });
      }));
    }
    menu.addItem((item) => item.setTitle("Place record here…").setIcon("file-input").onClick(() => {
      if (ownsBase() && layoutIsCurrent()) this.openPlaceLibraryRecordPicker(libraryId, { headingId: heading.id });
    }));
    menu.addItem((item) => item.setTitle("Add subheading").setIcon("folder-plus").onClick(() => {
      if (ownsBase() && layoutIsCurrent()) this.promptNewLibrarySubheading(libraryId, heading);
    }));
    menu.addItem((item) => item.setTitle("Rename heading").setIcon("pencil").onClick(() => {
      if (!ownsBase() || !layoutIsCurrent()) return;
      new TextPromptModal(this.app, {
        title: "Rename library heading", placeholder: "Heading name", initialValue: heading.title,
        onSubmit: async (title) => {
          if (!ownsBase()) return;
          if (!layoutIsCurrent()) throw new Error("The library organization changed. Reopen the action and try again.");
          const currentHeading = this.libraryLayout(libraryId).find((item) => item.id === heading.id);
          if (!currentHeading) throw new Error("That library heading is no longer available. Reopen the action and try again.");
          await this.plugin.mutate(`Rename library heading “${currentHeading.title}”`, () => { currentHeading.title = title; }, { includePortableIndex: true, requireUndo: true });
        },
      }).open();
    }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Delete heading").setIcon("trash-2").onClick(() => {
      if (!ownsBase() || !layoutIsCurrent()) return;
      new ConfirmModal(this.app, "Delete library heading?", `“${heading.title}” will be removed. Its records remain in ${library.name} as unplaced records. No Markdown note will be deleted, moved, or rewritten.`, "Delete heading", async () => {
        if (!ownsBase()) return;
        if (!layoutIsCurrent()) throw new Error("The library organization changed. Reopen the action and try again.");
        const current = this.libraryLayout(libraryId);
        const currentHeading = current.find((item) => item.id === heading.id);
        if (!currentHeading) throw new Error("That library heading is no longer available. Reopen the action and try again.");
        await this.plugin.mutate(`Delete library heading “${currentHeading.title}”`, () => {
          const currentIndex = current.findIndex((item) => item.id === currentHeading.id);
          if (currentIndex >= 0) current.splice(currentIndex, 1);
        }, { includePortableIndex: true, requireUndo: true });
      }).open();
    }));
    menu.showAtMouseEvent(event);
  }

  private showLibrarySubheadingMenu(event: MouseEvent, libraryId: string, heading: LayoutHeading, subheading: LayoutSubheading): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const openedLayout = this.libraryLayout(libraryId);
    const layoutIsCurrent = (): boolean => openedLayout === this.libraryLayout(libraryId);
    /** Re-find the node and its parent in the current layout; ids are layout-unique. */
    const locateCurrent = (): { parent: LayoutNode; node: LayoutSubheading; siblings: LayoutSubheading[] } | null => {
      const currentHeading = this.libraryLayout(libraryId).find((item) => item.id === heading.id);
      const located = currentHeading ? subheadingChain(currentHeading, subheading.id) : null;
      if (!currentHeading || !located) return null;
      const parent = located.chain[located.chain.length - 2] ?? currentHeading;
      return { parent, node: located.node, siblings: childSubheadings(parent) };
    };
    const opened = locateCurrent();
    const depth = subheadingChain(heading, subheading.id)?.chain.length ?? 2;
    const siblings = opened?.siblings ?? [];
    const index = siblings.findIndex((item) => item.id === subheading.id);
    const parentTitle = opened?.parent.title ?? heading.title;
    const library = this.plugin.getLibrary(libraryId);
    const readOnly = typeof this.plugin.isDataReadOnly === "function" && this.plugin.isDataReadOnly();
    const menu = new Menu();
    menu.addItem((item) => item.setTitle("Move subheading up").setIcon("arrow-up").setDisabled(index <= 0).onClick(() => {
      if (!ownsBase() || !layoutIsCurrent()) return;
      const current = locateCurrent();
      const currentIndex = current ? current.siblings.findIndex((item) => item.id === subheading.id) : -1;
      if (current && currentIndex > 0) this.run(() => this.moveLibrarySubheading(libraryId, current.parent, currentIndex, currentIndex - 1));
    }));
    menu.addItem((item) => item.setTitle("Move subheading down").setIcon("arrow-down").setDisabled(index < 0 || index >= siblings.length - 1).onClick(() => {
      if (!ownsBase() || !layoutIsCurrent()) return;
      const current = locateCurrent();
      const currentIndex = current ? current.siblings.findIndex((item) => item.id === subheading.id) : -1;
      if (current && currentIndex >= 0 && currentIndex < current.siblings.length - 1) {
        this.run(() => this.moveLibrarySubheading(libraryId, current.parent, currentIndex, currentIndex + 1));
      }
    }));
    menu.addItem((item) => item.setTitle("Move under…").setIcon("corner-down-right").onClick(() => {
      if (ownsBase() && layoutIsCurrent()) this.openSubheadingParentPicker(libraryId, heading.id, subheading.id);
    }));
    menu.addItem((item) => item.setTitle("Outdent one level").setIcon("indent-decrease").setDisabled(depth <= 2).onClick(() => {
      if (ownsBase() && layoutIsCurrent()) this.outdentSubheading(libraryId, heading.id, subheading.id);
    }));
    menu.addSeparator();
    if (library && (!this.plugin.isClinicalMode() || library.sourceKind === null)) {
      menu.addItem((item) => item.setTitle("Create note here…").setIcon("file-plus-2").setDisabled(readOnly).onClick(() => {
        if (!ownsBase()) return;
        const currentLibrary = this.plugin.getLibrary(libraryId);
        if (!currentLibrary || currentLibrary.archivedAt !== null) {
          new Notice("That library is no longer available.");
          return;
        }
        if (!layoutIsCurrent()) return;
        const current = locateCurrent();
        if (!current) {
          new Notice("That library subheading is no longer available. Reopen the action and try again.");
          return;
        }
        this.startCreateLibraryNote(libraryId, { headingId: heading.id, subheadingId: current.node.id });
      }));
    }
    menu.addItem((item) => item.setTitle("Place record here…").setIcon("file-input").onClick(() => {
      if (ownsBase() && layoutIsCurrent()) this.openPlaceLibraryRecordPicker(libraryId, { headingId: heading.id, subheadingId: subheading.id });
    }));
    if (depth < MAX_LAYOUT_DEPTH) {
      menu.addItem((item) => item.setTitle("Add subheading").setIcon("folder-plus").onClick(() => {
        if (ownsBase() && layoutIsCurrent()) this.promptNewLibrarySubheading(libraryId, heading, subheading);
      }));
    }
    menu.addItem((item) => item.setTitle("Rename subheading").setIcon("pencil").onClick(() => {
      if (!ownsBase() || !layoutIsCurrent()) return;
      new TextPromptModal(this.app, {
        title: "Rename library subheading", placeholder: "Subheading name", initialValue: subheading.title,
        onSubmit: async (title) => {
          if (!ownsBase()) return;
          if (!layoutIsCurrent()) throw new Error("The library organization changed. Reopen the action and try again.");
          const currentSubheading = locateCurrent()?.node;
          if (!currentSubheading) throw new Error("That library subheading is no longer available. Reopen the action and try again.");
          await this.plugin.mutate(`Rename library subheading “${currentSubheading.title}”`, () => { currentSubheading.title = title; }, { includePortableIndex: true, requireUndo: true });
        },
      }).open();
    }));
    menu.addItem((item) => item.setTitle("Remove subheading").setIcon("trash-2").onClick(() => {
      if (!ownsBase() || !layoutIsCurrent()) return;
      new ConfirmModal(this.app, "Remove library subheading?", `Its records and nested subheadings will move up under “${parentTitle}”. No Markdown note will be changed.`, "Remove subheading", async () => {
        if (!ownsBase()) return;
        if (!layoutIsCurrent()) throw new Error("The library organization changed. Reopen the action and try again.");
        const current = locateCurrent();
        if (!current) throw new Error("That library subheading is no longer available. Reopen the action and try again.");
        await this.plugin.mutate(`Remove library subheading “${current.node.title}”`, () => {
          const { parent, node } = current;
          parent.subjects.push(...node.subjects.filter((subjectId) => !parent.subjects.includes(subjectId)));
          const children = ensureChildList(parent);
          const removeIndex = children.findIndex((item) => item.id === node.id);
          // The removed node's own children take its place, keeping order.
          children.splice(removeIndex < 0 ? children.length : removeIndex, removeIndex < 0 ? 0 : 1, ...childSubheadings(node));
          dropEmptyChildList(parent, parent.id === heading.id);
        }, { includePortableIndex: true, requireUndo: true });
      }).open();
    }));
    menu.showAtMouseEvent(event);
  }

  /**
   * Re-find a subheading and its parent in the layout that is live right now.
   * Menus and pickers stay open across a Sync replacement, so every reparent
   * step resolves ids instead of trusting the nodes the menu captured.
   */
  private locateSubheading(libraryId: string | null, headingId: string, subheadingId: string): {
    heading: LayoutHeading;
    node: LayoutSubheading;
    parent: LayoutNode;
    chain: LayoutNode[];
  } | null {
    const layout = libraryId ? this.libraryLayout(libraryId) : this.plugin.data.collections;
    const heading = layout.find((item) => item.id === headingId);
    const located = heading ? subheadingChain(heading, subheadingId) : null;
    if (!heading || !located) return null;
    return { heading, node: located.node, parent: located.chain[located.chain.length - 2] ?? heading, chain: located.chain };
  }

  private subheadingNoun(libraryId: string | null): string {
    return libraryId ? "library subheading" : "subheading";
  }

  /**
   * Touch parity for the desktop drag: pick a subheading's new parent from a
   * list of full paths. Desktop keeps the item too, because the menus are the
   * accessible path and a precise move beats a fiddly drag.
   */
  private openSubheadingParentPicker(libraryId: string | null, headingId: string, subheadingId: string): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const openedLayout = libraryId ? this.libraryLayout(libraryId) : null;
    const layoutIsCurrent = (): boolean => !libraryId || this.libraryLayout(libraryId) === openedLayout;
    const located = this.locateSubheading(libraryId, headingId, subheadingId);
    if (!located) {
      new Notice(`That ${this.subheadingNoun(libraryId)} is no longer available. Reopen the action and try again.`);
      return;
    }
    const targets = subheadingReparentTargets(located.heading, subheadingId);
    if (targets.length === 0) {
      new Notice(`“${located.node.title}” has nowhere else to go: every other place sits inside it or would pass the ${MAX_LAYOUT_DEPTH}-level nesting limit.`);
      return;
    }
    new CollectionPickerModal(this.app, targets, "Move", (target) => {
      if (!ownsBase()) return;
      this.run(async () => {
        if (!layoutIsCurrent()) throw new Error("The library organization changed. Reopen the action and try again.");
        await this.reparentSubheading(libraryId, headingId, subheadingId, target.subheadingId ?? target.headingId);
      });
    }, "heading or subheading").open();
  }

  /**
   * Move one subheading's whole subtree under another node in the same
   * heading, keeping every node id. The destination is validated again here
   * rather than only when the picker opened, so organization that changed
   * behind an open dialog refuses instead of detaching a subtree, creating a
   * cycle, or breaching the depth cap.
   */
  private async reparentSubheading(libraryId: string | null, headingId: string, subheadingId: string, destinationId: string): Promise<void> {
    const noun = this.subheadingNoun(libraryId);
    const located = this.locateSubheading(libraryId, headingId, subheadingId);
    if (!located) throw new Error(`That ${noun} is no longer available. Reopen the action and try again.`);
    const { heading, node, parent } = located;
    const destination = destinationId === heading.id ? heading : subheadingChain(heading, destinationId)?.node ?? null;
    const allowed = subheadingReparentTargets(heading, subheadingId)
      .some((target) => (target.subheadingId ?? target.headingId) === destinationId);
    if (!destination || !allowed) throw new Error(`“${node.title}” can no longer move there. Reopen the action and try again.`);
    await this.plugin.mutate(`Move ${noun} “${node.title}” under “${destination.title}”`, () => {
      const siblings = ensureChildList(parent);
      const index = siblings.findIndex((item) => item.id === subheadingId);
      if (index >= 0) siblings.splice(index, 1);
      // An emptied parent returns to the canonical leaf shape.
      dropEmptyChildList(parent, parent.id === heading.id);
      // Appended last, so the destination's existing children keep their order.
      ensureChildList(destination).push(node);
      // The moved node stays reachable wherever it landed.
      for (const ancestor of subheadingChain(heading, subheadingId)?.chain ?? []) ancestor.collapsed = false;
    }, { includePortableIndex: Boolean(libraryId), requireUndo: true });
  }

  /**
   * Promote a subheading to sit beside its current parent. This is the most
   * common reparent by far, so it skips the picker; the menu disables it once
   * the node already sits directly under its heading.
   */
  private outdentSubheading(libraryId: string | null, headingId: string, subheadingId: string): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    this.run(async () => {
      if (!ownsBase()) return;
      const located = this.locateSubheading(libraryId, headingId, subheadingId);
      if (!located) throw new Error(`That ${this.subheadingNoun(libraryId)} is no longer available. Reopen the action and try again.`);
      const grandparent = located.chain[located.chain.length - 3];
      if (!grandparent) throw new Error(`“${located.node.title}” already sits directly under “${located.heading.title}”.`);
      await this.reparentSubheading(libraryId, headingId, subheadingId, grandparent.id);
    });
  }

  private openCollectionPicker(path: string, source?: Membership, move = false, onDone?: () => void | Promise<void>): void {
    if (!this.guardLoadedBase()) { void onDone?.(); return; }
    const ownsBase = this.createOpenedBaseGuard();
    const targets = collectionTargets(this.plugin.data.collections);
    if (targets.length === 0) {
      this.promptNewCollection(path, move ? source : undefined, onDone);
      return;
    }
    let handled = false;
    let finished = false;
    const finish = async (): Promise<void> => {
      if (finished) return;
      finished = true;
      await onDone?.();
    };
    const modal = new CollectionPickerModal(this.app, targets, move ? "Move" : "Add", async (target) => {
      handled = true;
      try {
        if (!ownsBase()) return;
        let placed = false;
        await this.plugin.mutate(`${move ? "Move" : "Add"} record in collection`, () => {
          // Resolve the target before touching the source: removing first and
          // then failing to add would drop the membership entirely.
          placed = this.addMembership(path, target);
          if (!placed || !move || !source) return;
          const samePlace = source.headingId === target.headingId && source.subheadingId === target.subheadingId;
          if (!samePlace) this.removeMembership(path, source);
        }, { requireUndo: true });
        if (!ownsBase()) return;
        if (!placed) {
          new Notice("That collection destination no longer exists. Reopen the picker and choose again.");
          return;
        }
        new Notice(`${move ? "Moved" : "Added"} in My Collections. The source note stayed in place.`);
      } finally { await finish(); }
    }, "collection", () => {
      handled = true;
      if (ownsBase()) this.promptNewCollection(path, move ? source : undefined, onDone ? finish : undefined);
      else void finish();
    });
    if (onDone) {
      const onClose = modal.onClose?.bind(modal);
      modal.onClose = () => {
        onClose?.();
        // Obsidian closes a suggest modal before calling its choice handler.
        queueMicrotask(() => { if (!handled) void finish(); });
      };
    }
    modal.open();
  }

  /**
   * Reports whether the target still existed. A heading or subheading can be
   * deleted by a same-epoch actor the base guard cannot see (a second window,
   * or a stale row inside the refresh debounce); callers must not tell the
   * user "Added" when nothing was.
   */
  private addMembership(path: string, target: Membership): boolean {
    const heading = this.plugin.data.collections.find((item) => item.id === target.headingId);
    if (!heading) return false;
    let list = heading.subjects;
    if (target.subheadingId) {
      // The target may sit at any depth under this heading; ids are unique.
      const located = subheadingChain(heading, target.subheadingId);
      if (!located) return false;
      list = located.node.subjects;
      for (const node of located.chain) node.collapsed = false;
    }
    if (!list.includes(path)) list.push(path);
    heading.collapsed = false;
    return true;
  }

  private removeMembership(path: string, membership: Membership): void {
    const heading = this.plugin.data.collections.find((item) => item.id === membership.headingId);
    if (!heading) return;
    if (!membership.subheadingId) heading.subjects = heading.subjects.filter((item) => item !== path);
    else {
      const subheading = subheadingChain(heading, membership.subheadingId)?.node;
      if (subheading) subheading.subjects = subheading.subjects.filter((item) => item !== path);
    }
  }

  private membershipList(membership: Membership): string[] {
    const heading = this.plugin.data.collections.find((item) => item.id === membership.headingId);
    if (!heading) return [];
    if (!membership.subheadingId) return heading.subjects;
    return subheadingChain(heading, membership.subheadingId)?.node.subjects ?? [];
  }

  private async moveCollection(from: number, to: number): Promise<void> {
    if (from < 0 || to < 0 || from >= this.plugin.data.collections.length || to >= this.plugin.data.collections.length) return;
    await this.plugin.mutate("Reorder collection", () => {
      const [item] = this.plugin.data.collections.splice(from, 1);
      if (item) this.plugin.data.collections.splice(to, 0, item);
    });
  }

  private async moveSubheading(parent: LayoutNode, from: number, to: number): Promise<void> {
    const children = childSubheadings(parent);
    if (from < 0 || to < 0 || from >= children.length || to >= children.length) return;
    await this.plugin.mutate("Reorder subheading", () => {
      const list = ensureChildList(parent);
      const [item] = list.splice(from, 1);
      if (item) list.splice(to, 0, item);
    });
  }

  private async moveRecordWithin(membership: Membership, from: number, to: number): Promise<void> {
    const list = this.membershipList(membership);
    if (from < 0 || to < 0 || from >= list.length || to >= list.length) return;
    await this.plugin.mutate("Reorder record in collection", () => {
      const [path] = list.splice(from, 1);
      if (path) list.splice(to, 0, path);
    });
  }

  private async togglePin(path: string): Promise<void> {
    if (!this.guardLoadedBase()) return;
    const pinned = this.plugin.data.pinnedPaths.includes(path);
    await this.plugin.mutate(`${pinned ? "Unpin" : "Pin"} knowledge record`, () => {
      this.plugin.data.pinnedPaths = pinned ? this.plugin.data.pinnedPaths.filter((item) => item !== path) : [...this.plugin.data.pinnedPaths, path];
    });
  }

  private async toggleNext(path: string): Promise<void> {
    if (!this.guardLoadedBase()) return;
    const present = this.plugin.data.nextStudyPaths.includes(path);
    await this.plugin.mutate(`${present ? "Remove from" : "Add to"} Next to study`, () => {
      this.plugin.data.nextStudyPaths = present ? this.plugin.data.nextStudyPaths.filter((item) => item !== path) : [...this.plugin.data.nextStudyPaths, path];
    });
  }

  private showHeadingMenu(event: MouseEvent, heading: LayoutHeading): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const menu = new Menu();
    const index = this.plugin.data.collections.findIndex((item) => item.id === heading.id);
    menu.addItem((item) => item.setTitle("Add notes here").setIcon("list-plus").onClick(() => {
      if (ownsBase()) this.startCollectionNote({ headingId: heading.id }, false);
    }));
    menu.addItem((item) => item.setTitle("Create note here").setIcon("file-plus-2").onClick(() => {
      if (ownsBase()) this.startCollectionNote({ headingId: heading.id }, true);
    }));
    menu.addItem((item) => item.setTitle("Search this collection").setIcon("search").onClick(() => {
      if (ownsBase()) this.startCollectionSearch(heading.id);
    }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Move collection up").setIcon("arrow-up").setDisabled(index <= 0).onClick(() => {
      if (!ownsBase()) return;
      const currentIndex = this.plugin.data.collections.findIndex((item) => item.id === heading.id);
      if (currentIndex > 0) this.run(() => this.moveCollection(currentIndex, currentIndex - 1));
    }));
    menu.addItem((item) => item.setTitle("Move collection down").setIcon("arrow-down").setDisabled(index < 0 || index >= this.plugin.data.collections.length - 1).onClick(() => {
      if (!ownsBase()) return;
      const collections = this.plugin.data.collections;
      const currentIndex = collections.findIndex((item) => item.id === heading.id);
      if (currentIndex >= 0 && currentIndex < collections.length - 1) this.run(() => this.moveCollection(currentIndex, currentIndex + 1));
    }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Add subheading").setIcon("folder-plus").onClick(() => {
      if (ownsBase()) this.promptNewSubheading(heading);
    }));
    menu.addItem((item) => item.setTitle("Rename collection").setIcon("pencil").onClick(() => {
      if (!ownsBase()) return;
      new TextPromptModal(this.app, {
        title: "Rename collection", placeholder: "Collection name", initialValue: heading.title,
        onSubmit: async (title) => {
          if (!ownsBase()) return;
          const currentHeading = this.plugin.data.collections.find((item) => item.id === heading.id);
          if (!currentHeading) throw new Error("That collection is no longer available. Reopen the action and try again.");
          await this.plugin.mutate(`Rename collection “${currentHeading.title}”`, () => { currentHeading.title = title; });
        },
      }).open();
    }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Delete collection").setIcon("trash-2").onClick(() => {
      if (!ownsBase()) return;
      new ConfirmModal(this.app, "Delete collection?", `“${heading.title}” and its memberships will be removed. No Markdown note will be deleted or moved.`, "Delete collection", async () => {
        if (!ownsBase()) return;
        await this.plugin.mutate(`Delete collection “${heading.title}”`, () => {
          this.plugin.data.collections = this.plugin.data.collections.filter((item) => item.id !== heading.id);
        }, { requireUndo: true });
      }).open();
    }));
    menu.showAtMouseEvent(event);
  }

  private showSubheadingMenu(event: MouseEvent, heading: LayoutHeading, subheading: LayoutSubheading): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const menu = new Menu();
    /** Re-find the node and its parent in the current layout; ids are layout-unique. */
    const locateCurrent = (): { parent: LayoutNode; node: LayoutSubheading } | null => {
      const currentHeading = this.plugin.data.collections.find((item) => item.id === heading.id);
      const currentChain = currentHeading ? subheadingChain(currentHeading, subheading.id) : null;
      if (!currentHeading || !currentChain) return null;
      return { parent: currentChain.chain[currentChain.chain.length - 2] ?? currentHeading, node: currentChain.node };
    };
    const located = subheadingChain(heading, subheading.id);
    if (!located) return;
    const depth = located.chain.length;
    const parent = located.chain[located.chain.length - 2] ?? heading;
    const siblings = childSubheadings(parent);
    const index = siblings.findIndex((item) => item.id === subheading.id);
    menu.addItem((item) => item.setTitle("Add notes here").setIcon("list-plus").onClick(() => {
      if (ownsBase()) this.startCollectionNote({ headingId: heading.id, subheadingId: subheading.id }, false);
    }));
    menu.addItem((item) => item.setTitle("Create note here").setIcon("file-plus-2").onClick(() => {
      if (ownsBase()) this.startCollectionNote({ headingId: heading.id, subheadingId: subheading.id }, true);
    }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Move subheading up").setIcon("arrow-up").setDisabled(index <= 0).onClick(() => {
      if (ownsBase()) this.run(() => this.moveSubheading(parent, index, index - 1));
    }));
    menu.addItem((item) => item.setTitle("Move subheading down").setIcon("arrow-down").setDisabled(index < 0 || index >= siblings.length - 1).onClick(() => {
      if (ownsBase()) this.run(() => this.moveSubheading(parent, index, index + 1));
    }));
    menu.addItem((item) => item.setTitle("Move under…").setIcon("corner-down-right").onClick(() => {
      if (ownsBase()) this.openSubheadingParentPicker(null, heading.id, subheading.id);
    }));
    menu.addItem((item) => item.setTitle("Outdent one level").setIcon("indent-decrease").setDisabled(depth <= 2).onClick(() => {
      if (ownsBase()) this.outdentSubheading(null, heading.id, subheading.id);
    }));
    menu.addSeparator();
    if (depth < MAX_LAYOUT_DEPTH) {
      menu.addItem((item) => item.setTitle("Add subheading").setIcon("folder-plus").onClick(() => {
        if (ownsBase()) this.promptNewSubheading(heading, subheading);
      }));
    }
    menu.addItem((item) => item.setTitle("Rename subheading").setIcon("pencil").onClick(() => {
      if (!ownsBase()) return;
      new TextPromptModal(this.app, {
        title: "Rename subheading", placeholder: "Subheading name", initialValue: subheading.title,
        onSubmit: async (title) => {
          if (!ownsBase()) return;
          const current = locateCurrent();
          if (!current) throw new Error("That subheading is no longer available. Reopen the action and try again.");
          await this.plugin.mutate(`Rename subheading “${current.node.title}”`, () => { current.node.title = title; });
        },
      }).open();
    }));
    menu.addItem((item) => item.setTitle("Remove subheading").setIcon("trash-2").onClick(() => {
      if (!ownsBase()) return;
      new ConfirmModal(this.app, "Remove subheading?", `Its ${this.plugin.data.settings.itemSingular} memberships and nested subheadings will move up under “${parent.title}”.`, "Remove subheading", async () => {
        if (!ownsBase()) return;
        const current = locateCurrent();
        if (!current) throw new Error("That subheading is no longer available. Reopen the action and try again.");
        await this.plugin.mutate(`Remove subheading “${current.node.title}”`, () => {
          const { parent: currentParent, node } = current;
          currentParent.subjects.push(...node.subjects.filter((path) => !currentParent.subjects.includes(path)));
          const children = ensureChildList(currentParent);
          const removeIndex = children.findIndex((item) => item.id === node.id);
          // The removed node's own children take its place, keeping order.
          children.splice(removeIndex < 0 ? children.length : removeIndex, removeIndex < 0 ? 0 : 1, ...childSubheadings(node));
          dropEmptyChildList(currentParent, currentParent.id === heading.id);
        }, { requireUndo: true });
      }).open();
    }));
    menu.showAtMouseEvent(event);
  }

  private curriculumChildrenPaths(path: string): string[] {
    return curriculumChildPaths(this.curriculum, path);
  }

  private async moveCurriculumRecord(record: VaultRecord, parentPath: string | null, siblingPaths: string[], index: number, label: string): Promise<void> {
    const parent = parentPath ? this.recordByPath.get(parentPath) : undefined;
    const descendants = curriculumDescendantPaths(this.curriculum, record.path);
    if (this.plugin.canVisuallyMoveAcrossGroups() && parent && parent.domain !== record.domain) {
      await this.moveIndexRecordToGroup(record, parent.domain, parentPath, siblingPaths, index, label);
      return;
    }
    if ((parentPath && (!parent || parent.domain !== record.domain)) || parentPath === record.path || (parentPath && descendants.has(parentPath))) {
      new Notice(`That visual move would create an invalid or cyclic ${this.plugin.data.settings.indexLabel.toLowerCase()} tree.`);
      return;
    }
    await this.plugin.mutate(label, () => {
      moveCurriculumVisual(this.plugin.data.curriculumVisual, record, parentPath, siblingPaths, index);
    }, { requireUndo: true });
    new Notice(`Visual ${this.plugin.data.settings.indexLabel.toLowerCase()} arrangement updated. Note paths and metadata were not changed.`);
  }

  private openCurriculumParentPicker(record: VaultRecord): void {
    const ownsBase = this.createOpenedBaseGuard();
    const excluded = curriculumDescendantPaths(this.curriculum, record.path);
    excluded.add(record.path);
    const candidates = this.records.filter((candidate) => recordBelongsToIndex(candidate, this.plugin.isClinicalMode())
      && (this.plugin.canVisuallyMoveAcrossGroups() || candidate.domain === record.domain)
      && !excluded.has(candidate.path));
    new RecordPickerModal(this.app, candidates, `Move “${record.title}” under…`, `Search a parent ${this.plugin.data.settings.itemSingular}${this.plugin.isClinicalMode() ? ` in this ${this.plugin.data.settings.groupLabel.toLowerCase()}` : ""}…`, (parent) => {
      if (!ownsBase()) return;
      const children = this.curriculumChildrenPaths(parent.path).filter((path) => path !== record.path);
      this.run(() => this.moveCurriculumRecord(record, parent.path, children, children.length, `Move “${record.title}” under “${parent.title}”`));
    }).open();
  }

  private moveCurriculumUpOrDown(record: VaultRecord, direction: -1 | 1): void {
    const parentPath = this.curriculum.parentByPath.get(record.path) ?? null;
    const siblings = curriculumSiblingPaths(this.curriculum, record);
    const index = siblings.indexOf(record.path);
    if (index < 0) return;
    const target = index + direction;
    if (target < 0 || target >= siblings.length) return;
    this.run(() => this.moveCurriculumRecord(record, parentPath, siblings, target, `${direction < 0 ? "Move up" : "Move down"} “${record.title}”`));
  }

  private indentCurriculumRecord(record: VaultRecord): void {
    const siblings = curriculumSiblingPaths(this.curriculum, record);
    const index = siblings.indexOf(record.path);
    const previousPath = index > 0 ? siblings[index - 1] : "";
    const previous = this.recordByPath.get(previousPath);
    if (!previous) return;
    const children = this.curriculumChildrenPaths(previous.path).filter((path) => path !== record.path);
    this.run(() => this.moveCurriculumRecord(record, previous.path, children, children.length, `Indent “${record.title}” under “${previous.title}”`));
  }

  private outdentCurriculumRecord(record: VaultRecord): void {
    const parentPath = this.curriculum.parentByPath.get(record.path) ?? null;
    const parent = parentPath ? this.recordByPath.get(parentPath) : undefined;
    if (!parent) return;
    const grandParentPath = this.curriculum.parentByPath.get(parent.path) ?? null;
    const parentSiblings = curriculumSiblingPaths(this.curriculum, parent).filter((path) => path !== record.path);
    const index = Math.max(0, parentSiblings.indexOf(parent.path) + 1);
    this.run(() => this.moveCurriculumRecord(record, grandParentPath, parentSiblings, index, `Outdent “${record.title}”`));
  }

  /** buildCurriculumTree merges group spellings case-insensitively; resolve labels the same way. */
  private curriculumDomainNode(domain: string): CurriculumDomainTree | undefined {
    const key = domain.trim().toLowerCase();
    return this.curriculum.domains.find((candidate) => candidate.domain.toLowerCase() === key);
  }

  private makeCurriculumTopLevel(record: VaultRecord): void {
    const roots = this.curriculumDomainNode(record.domain)?.roots.map((node) => node.record.path).filter((path) => path !== record.path) ?? [];
    this.run(() => this.moveCurriculumRecord(record, null, roots, roots.length, `Make “${record.title}” top-level`));
  }

  private resetCurriculumRecord(record: VaultRecord): void {
    this.run(() => this.plugin.mutate(`Reset visual placement for “${record.title}”`, () => {
      resetCurriculumVisualPath(this.plugin.data.curriculumVisual, record.path);
      if (this.plugin.canVisuallyMoveAcrossGroups()) delete this.plugin.data.indexGroupByPath[record.path];
    }, { requireUndo: true })
      .then(() => new Notice(`${this.plugin.isClinicalMode() ? "Canonical" : "Configured"} parent restored, and the notes beside it can return to their default order. Source notes were not changed. Undo restores the earlier organization while it is still available.`)));
  }

  private openIndexGroupPicker(record: VaultRecord): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    if (!this.plugin.canVisuallyMoveAcrossGroups()) return;
    const settings = this.plugin.data.settings;
    new IndexGroupModal(this.app, {
      title: `Move “${record.title}” to ${settings.groupLabel.toLowerCase()}`,
      groupLabel: settings.groupLabel,
      initialValue: record.domain,
      existingGroups: this.plugin.getIndexGroups(),
      submitLabel: "Move visually",
      onSubmit: async (group) => {
        if (!ownsBase()) return;
        const roots = this.curriculumDomainNode(group)?.roots.map((node) => node.record.path).filter((path) => path !== record.path) ?? [];
        await this.moveIndexRecordToGroup(record, group, null, roots, roots.length, `Move “${record.title}” to ${group}`);
      },
    }).open();
  }

  private async moveIndexRecordToGroup(
    record: VaultRecord,
    group: string,
    parentPath: string | null,
    siblingPaths: string[],
    index: number,
    label: string,
  ): Promise<void> {
    const cleanGroup = group.trim();
    const descendants = curriculumDescendantPaths(this.curriculum, record.path);
    if (!cleanGroup || parentPath === record.path || (parentPath && descendants.has(parentPath))) {
      new Notice(`That visual move would create an invalid or cyclic ${this.plugin.data.settings.indexLabel.toLowerCase()} tree.`);
      return;
    }
    const parent = parentPath ? this.recordByPath.get(parentPath) : undefined;
    if (parentPath && (!parent || parent.domain !== cleanGroup)) {
      new Notice(`Choose a parent inside ${cleanGroup}.`);
      return;
    }
    // The collapse set stores the rendered tree's label, which can differ in
    // case from the typed group name; capture it before the tree is replaced.
    const destinationLabel = this.curriculumDomainNode(cleanGroup)?.domain ?? cleanGroup;
    await this.plugin.mutate(label, () => {
      if (!this.plugin.data.indexGroupOrder.includes(cleanGroup)) this.plugin.data.indexGroupOrder.push(cleanGroup);
      for (const path of [record.path, ...descendants]) this.plugin.data.indexGroupByPath[path] = cleanGroup;
      moveCurriculumVisual(this.plugin.data.curriculumVisual, { ...record, domain: cleanGroup, folderOrder: cleanGroup }, parentPath, siblingPaths, index);
    }, { requireUndo: true });
    this.collapsedCurriculumDomains.delete(cleanGroup);
    this.collapsedCurriculumDomains.delete(destinationLabel);
    if (parentPath) this.collapsedCurriculumNodes.delete(parentPath);
    this.persistCollapseState();
    new Notice(`Moved visually to ${cleanGroup}. Note paths and metadata were not changed.`);
  }

  private removeFromIndex(record: VaultRecord): void {
    const ownsBase = this.createOpenedBaseGuard();
    if (!recordBelongsToIndex(record, this.plugin.isClinicalMode())) return;
    const settings = this.plugin.data.settings;
    const action = "Remove from this knowledge base";
    new ConfirmModal(
      this.app,
      `${action}?`,
      `“${record.title}” will leave ${settings.indexLabel} in “${settings.workspaceName}”. Its Markdown file, path, metadata, and memberships in other knowledge bases will not change. You can restore it from Manage → Available or Hidden. ${REMOVAL_PLACEMENT_AND_UNDO_NOTE}`,
      "Remove from base",
      async () => {
        if (!ownsBase()) return;
        await this.plugin.removeRecordsFromIndex([record.path], `${action} “${record.title}”`);
        if (!ownsBase()) return;
        new Notice(`${record.title} was removed from “${settings.workspaceName}”. Its note was not moved, renamed, or deleted.`);
      },
    ).open();
  }

  private openCatalogMoveActions(record: VaultRecord): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const settings = this.plugin.data.settings;
    const indexDestinationError = this.plugin.getRecordIndexDestinationError(record.path);
    const destinations: Array<{ destination: CatalogDestination; id: string; title: string; icon: string }> = [
      ...(indexDestinationError
        ? []
        : [{ destination: "topic" as const, id: "index", title: settings.indexLabel, icon: "library" }]),
      ...this.plugin.getLibraries()
        .filter((library) => library.id !== record.libraryId)
        .filter((library) => !this.plugin.isClinicalMode() || library.sourceKind === null || library.sourceKind === record.kind)
        .map((library) => ({ destination: { libraryId: library.id }, id: libraryTabId(library.id), title: library.name, icon: libraryIcon(library) })),
    ];
    const availableDestinations = destinations.filter((destination) => !(destination.destination === "topic" && !record.libraryId));
    if (availableDestinations.length === 0) {
      new Notice(indexDestinationError ?? "No other compatible section is available for this record.", 8000);
      return;
    }
    new AddActionModal(this.app, availableDestinations.map((destination) => ({
      id: destination.id,
      title: `Move to ${destination.title}`,
      description: "Change this base’s classification and visual placement only; the Markdown note stays untouched.",
      icon: destination.icon,
    })), (action) => {
      if (!ownsBase()) return;
      const choice = destinations.find((destination) => destination.id === action.id);
      if (!choice) return;
      this.run(async () => {
        if (!ownsBase()) return;
        if (choice.destination === "topic") await this.plugin.assignRecordToCatalog(record.path, "topic");
        else await this.plugin.assignRecordToLibrary(record.path, choice.destination.libraryId);
        if (!ownsBase()) return;
        new Notice(`Moved “${record.title}” to ${choice.title}. The Markdown note was not moved, renamed, or rewritten.`);
      });
    }, `Move “${record.title}”`).open();
  }

  private confirmRemoveFromCatalog(record: VaultRecord, libraryId: string): void {
    const library = this.plugin.getLibrary(libraryId);
    if (!library) return;
    const ownsBase = this.createOpenedBaseGuard();
    const fallbackLibrary = this.plugin.getRecordUnassignedLibraryFallback(record);
    const indexEligible = this.plugin.getRecordIndexDestinationError(record.path) === null;
    const outcome = fallbackLibrary
      ? `return to the protected built-in ${fallbackLibrary.name} library`
      : "become unclassified in this knowledge base";
    const laterDestination = fallbackLibrary
      ? "You can later place it in another compatible custom library."
      : `You can later place it in a compatible library${indexEligible ? ` or return it to ${this.plugin.data.settings.indexLabel}` : ""}.`;
    new ConfirmModal(
      this.app,
      `Remove from ${library.name}?`,
      `“${record.title}” will leave this base’s ${library.name} library and ${outcome}. Its Markdown file, path, contents, metadata, collections, pins, and Next status will not change. ${laterDestination} Undo remains available.`,
      "Remove from catalog",
      async () => {
        if (!ownsBase()) return;
        await this.plugin.removeRecordFromLibrary(record.path);
        if (!ownsBase()) return;
        new Notice(fallbackLibrary
          ? `Removed “${record.title}” from ${library.name}; its protected source classification returned it to ${fallbackLibrary.name}. The Markdown note was not changed.`
          : `Removed “${record.title}” from ${library.name} in this knowledge base. The Markdown note was not changed.`);
      },
    ).open();
  }

  private showRecordMenu(event: MouseEvent, record: VaultRecord, membership?: Membership, libraryMembership?: LibraryMembership): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const menu = new Menu();
    menu.addItem((item) => item
      .setTitle(record.isPlaceholder ? "Create or link note…" : "Open note")
      .setIcon(record.isPlaceholder ? "file-plus" : "external-link")
      .onClick(() => {
        if (!ownsBase()) return;
        if (record.isPlaceholder) this.openPlaceholderActions(record);
        else this.run(() => this.openRecord(record.path));
      }));
    menu.addItem((item) => item.setTitle("Why this appears…").setIcon("circle-help").onClick(() => {
      if (ownsBase()) this.openMembershipExplanation(record);
    }));
    if (canRelinkPortableRecord(record)) {
      menu.addItem((item) => item.setTitle("Change linked note…").setIcon("link").onClick(() => {
        if (ownsBase()) this.openPortableSubjectLinkPicker(record);
      }));
      menu.addItem((item) => item.setTitle("Unlink note…").setIcon("link-2-off").onClick(() => {
        if (ownsBase()) this.confirmPortableSubjectUnlink(record);
      }));
    }
    menu.addItem((item) => item.setTitle("Add to collection…").setIcon("folder-plus").onClick(() => {
      if (ownsBase()) this.openCollectionPicker(record.path);
    }));
    const recordLibrary = record.libraryId ? this.plugin.getLibrary(record.libraryId) : null;
    if (record.kind === "topic" || recordLibrary || record.portableId) {
      menu.addItem((item) => item.setTitle("Rename display label…").setIcon("pencil").onClick(() => {
        if (!ownsBase()) return;
        new TextPromptModal(this.app, {
          title: "Rename subject display label",
          placeholder: "Subject label",
          initialValue: record.title,
          submitLabel: "Rename label",
          onSubmit: async (title) => {
            if (!ownsBase()) return;
            await this.plugin.renameRecordDisplay(record.path, title);
            if (!ownsBase()) return;
            new Notice(`Display label changed to “${title.trim()}”. The Markdown note was not renamed.`);
          },
        }).open();
      }));
      if (this.plugin.data.displayNameByPath[record.path]) {
        menu.addItem((item) => item.setTitle("Restore source label").setIcon("rotate-ccw").onClick(() => {
          if (ownsBase()) this.run(() => this.plugin.resetRecordDisplay(record.path));
        }));
      }
    }
    const contextualLibraryId = libraryIdForTab(this.plugin.data.activeTab);
    const contextualLibrary = contextualLibraryId ? this.plugin.getLibrary(contextualLibraryId) : null;
    if (contextualLibrary && contextualLibrary.id !== record.libraryId
      && (!this.plugin.isClinicalMode() || contextualLibrary.sourceKind === null || contextualLibrary.sourceKind === record.kind)) {
      menu.addItem((item) => item
        .setTitle(`Move to ${contextualLibrary.name}`)
        .setIcon(libraryIcon(contextualLibrary))
        .onClick(() => {
          if (!ownsBase()) return;
          this.run(async () => {
            await this.plugin.assignRecordToLibrary(record.path, contextualLibrary.id);
            if (!ownsBase()) return;
            new Notice(`Moved “${record.title}” to ${contextualLibrary.name}. The Markdown note was not changed.`);
          });
        }));
    }
    if (recordBelongsToIndex(record, this.plugin.isClinicalMode()) && this.plugin.canVisuallyMoveAcrossGroups()) {
      menu.addItem((item) => item.setTitle(`Move to ${this.plugin.data.settings.groupLabel.toLowerCase()}…`).setIcon("folder-input").onClick(() => {
        if (ownsBase()) this.openIndexGroupPicker(record);
      }));
    }
    if (recordBelongsToIndex(record, this.plugin.isClinicalMode())) menu.addItem((item) => item.setTitle("Remove from this knowledge base…").setIcon("list-minus").onClick(() => {
      if (ownsBase()) this.removeFromIndex(record);
    }));
    if (recordLibrary) {
      menu.addItem((item) => item.setTitle(`Move within ${recordLibrary.name}…`).setIcon("folder-input").onClick(() => {
        if (ownsBase()) this.openLibraryTargetPicker(record, recordLibrary.id);
      }));
    }
    if (recordBelongsToIndex(record, this.plugin.isClinicalMode()) || recordLibrary) {
      menu.addItem((item) => item.setTitle("Move to another section…").setIcon("shuffle").onClick(() => {
        if (ownsBase()) this.openCatalogMoveActions(record);
      }));
    }
    if (recordLibrary && (!this.plugin.isClinicalMode() || recordLibrary.sourceKind === null)) {
      menu.addItem((item) => item.setTitle(`Remove from ${recordLibrary.name}…`).setIcon("list-minus").onClick(() => {
        if (ownsBase()) this.confirmRemoveFromCatalog(record, recordLibrary.id);
      }));
    }
    if (membership) {
      const list = this.membershipList(membership);
      const index = list.indexOf(record.path);
      menu.addItem((item) => item.setTitle("Move up").setIcon("arrow-up").setDisabled(index <= 0).onClick(() => {
        if (!ownsBase()) return;
        const currentIndex = this.membershipList(membership).indexOf(record.path);
        if (currentIndex > 0) this.run(() => this.moveRecordWithin(membership, currentIndex, currentIndex - 1));
      }));
      menu.addItem((item) => item.setTitle("Move down").setIcon("arrow-down").setDisabled(index < 0 || index >= list.length - 1).onClick(() => {
        if (!ownsBase()) return;
        const currentList = this.membershipList(membership);
        const currentIndex = currentList.indexOf(record.path);
        if (currentIndex >= 0 && currentIndex < currentList.length - 1) {
          this.run(() => this.moveRecordWithin(membership, currentIndex, currentIndex + 1));
        }
      }));
      menu.addItem((item) => item.setTitle("Move this membership…").setIcon("folder-input").onClick(() => {
        if (ownsBase()) this.openCollectionPicker(record.path, membership, true);
      }));
      menu.addItem((item) => item.setTitle("Remove from this collection").setIcon("folder-minus").onClick(() => {
        if (!ownsBase()) return;
        this.run(() => this.plugin.mutate(`Remove ${this.plugin.data.settings.itemSingular} membership`, () => this.removeMembership(record.path, membership), { requireUndo: true }));
      }));
    }
    if (libraryMembership && record.portableId) {
      const list = this.libraryMembershipList(libraryMembership);
      const index = list.indexOf(record.portableId);
      menu.addItem((item) => item.setTitle("Move up").setIcon("arrow-up").setDisabled(index <= 0).onClick(() => {
        if (!ownsBase()) return;
        const currentIndex = this.libraryMembershipList(libraryMembership).indexOf(record.portableId ?? "");
        if (currentIndex > 0) this.run(() => this.moveLibraryRecordWithin(libraryMembership, currentIndex, currentIndex - 1));
      }));
      menu.addItem((item) => item.setTitle("Move down").setIcon("arrow-down").setDisabled(index < 0 || index >= list.length - 1).onClick(() => {
        if (!ownsBase()) return;
        const currentList = this.libraryMembershipList(libraryMembership);
        const currentIndex = currentList.indexOf(record.portableId ?? "");
        if (currentIndex >= 0 && currentIndex < currentList.length - 1) {
          this.run(() => this.moveLibraryRecordWithin(libraryMembership, currentIndex, currentIndex + 1));
        }
      }));
    }
    if (this.plugin.data.activeTab === "curriculum"
      && this.curriculumArrangeMode
      && recordBelongsToIndex(record, this.plugin.isClinicalMode())) {
      const parentPath = this.curriculum.parentByPath.get(record.path) ?? null;
      const siblings = curriculumSiblingPaths(this.curriculum, record);
      const index = siblings.indexOf(record.path);
      menu.addSeparator();
      menu.addItem((item) => item.setTitle("Move under…").setIcon("corner-down-right").onClick(() => {
        if (ownsBase()) this.openCurriculumParentPicker(record);
      }));
      menu.addItem((item) => item.setTitle(`Indent under previous ${this.plugin.data.settings.itemSingular}`).setIcon("indent-increase").setDisabled(index <= 0).onClick(() => {
        if (ownsBase()) this.indentCurriculumRecord(record);
      }));
      menu.addItem((item) => item.setTitle("Outdent one level").setIcon("indent-decrease").setDisabled(!parentPath).onClick(() => {
        if (ownsBase()) this.outdentCurriculumRecord(record);
      }));
      menu.addItem((item) => item.setTitle(`Make top-level in ${this.plugin.data.settings.groupLabel.toLowerCase()}`).setIcon("panel-top").setDisabled(!parentPath).onClick(() => {
        if (ownsBase()) this.makeCurriculumTopLevel(record);
      }));
      menu.addItem((item) => item.setTitle("Move up").setIcon("arrow-up").setDisabled(index <= 0).onClick(() => {
        if (ownsBase()) this.moveCurriculumUpOrDown(record, -1);
      }));
      menu.addItem((item) => item.setTitle("Move down").setIcon("arrow-down").setDisabled(index < 0 || index >= siblings.length - 1).onClick(() => {
        if (ownsBase()) this.moveCurriculumUpOrDown(record, 1);
      }));
      menu.addItem((item) => item.setTitle(`Reset to ${this.plugin.isClinicalMode() ? "canonical" : "configured"} placement`).setIcon("rotate-ccw").setDisabled(!this.hasCurriculumVisualPlacement(record.path)).onClick(() => {
        if (ownsBase()) this.resetCurriculumRecord(record);
      }));
    }
    menu.addSeparator();
    const pinned = this.plugin.data.pinnedPaths.includes(record.path);
    menu.addItem((item) => item.setTitle(pinned ? "Unpin" : "Pin").setIcon(pinned ? "pin-off" : "pin").onClick(() => {
      if (ownsBase()) this.run(() => this.togglePin(record.path));
    }));
    const next = this.plugin.data.nextStudyPaths.includes(record.path);
    const nextLabel = this.plugin.isClinicalMode() ? "Next to study" : "Next list";
    menu.addItem((item) => item.setTitle(next ? `Remove from ${nextLabel}` : `Add to ${nextLabel}`).setIcon(next ? "list-x" : "list-plus").onClick(() => {
      if (ownsBase()) this.run(() => this.toggleNext(record.path));
    }));
    menu.addSeparator();
    if (this.plugin.isClinicalMode() && record.role === "proposal") menu.addItem((item) => item.setTitle("Promote proposal…").setIcon("arrow-up-right").setDisabled(record.aiLock).onClick(() => {
      if (ownsBase()) this.startPromoteProposal(record);
    }));
    if (this.plugin.isClinicalMode() && record.role === "canonical" && this.plugin.data.settings.enableAdvancedCanonicalActions) menu.addItem((item) => item.setTitle("Edit canonical placement…").setIcon("folder-tree").setDisabled(record.aiLock).onClick(() => {
      if (ownsBase()) this.startEditCanonicalPlacement(record);
    }));
    if (this.plugin.isClinicalMode() && record.role !== "vault-note" && !record.isPlaceholder) {
      menu.addItem((item) => item.setTitle("Copy deep-build command").setIcon("wand-sparkles").onClick(() => this.run(() => this.copyText(`Deep-build ${record.title}`, "Deep-build command"))));
      menu.addItem((item) => item.setTitle("Copy autoresearch command").setIcon("search-check").onClick(() => this.run(() => this.copyText(`Autoresearch ${record.title}`, "Autoresearch command"))));
    }
    menu.showAtMouseEvent(event);
  }

  private showGlobalMenu(event: MouseEvent): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const menu = new Menu();
    menu.addItem((item) => item.setTitle(`Knowledge base: ${this.plugin.data.settings.workspaceName}`).setIcon("library-big").onClick(() => this.openKnowledgeBaseManager()));
    menu.addItem((item) => item.setTitle("New knowledge base…").setIcon("plus").onClick(() => new CreateKnowledgeBaseModal(this.plugin).open()));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Add or create…").setIcon("plus").onClick(() => {
      if (ownsBase()) this.openAddActions();
    }));
    menu.addItem((item) => item.setTitle("Quick entry…").setIcon("zap").setDisabled(this.plugin.isDataReadOnly?.() ?? false).onClick(() => {
      if (ownsBase()) this.openQuickEntry(this.app.workspace.getActiveFile()?.path);
    }));
    menu.addItem((item) => item.setTitle("Organize notes…").setIcon("network").onClick(() => {
      this.plugin.openNoteOrganizer();
    }));
    menu.addItem((item) => item.setTitle(`Manage ${this.plugin.data.settings.indexLabel}`).setIcon("list-tree").onClick(() => {
      if (ownsBase()) this.openIndexManager();
    }));
    const placeholders = this.unresolvedPlaceholderQueue();
    menu.addItem((item) => item
      .setTitle(`Open placeholder queue (${placeholders.total})`)
      .setIcon("file-question")
      .onClick(() => {
        if (ownsBase()) this.openPlaceholderResolutionQueue();
      }));
    menu.addItem((item) => item
      .setTitle("Resolve next placeholder…")
      .setIcon("list-start")
      .setDisabled(placeholders.total === 0)
      .onClick(() => {
        if (ownsBase()) this.startResolveNextPlaceholder();
      }));
    menu.addItem((item) => item.setTitle("Manage libraries…").setIcon("library").onClick(() => {
      if (ownsBase()) this.openLibraryManager();
    }));
    if (!this.plugin.isClinicalMode()) menu.addItem((item) => item.setTitle(`Add existing note to ${this.plugin.data.settings.indexLabel}`).setIcon("list-plus").onClick(() => {
      if (ownsBase()) this.startAddExistingToIndex();
    }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Undo last organization change").setIcon("undo-2").setDisabled(this.plugin.data.undoStack.length === 0).onClick(() => {
      if (ownsBase()) this.run(() => this.plugin.undo());
    }));
    menu.addItem((item) => item.setTitle("Redo last organization change").setIcon("redo-2").setDisabled(this.plugin.data.redoStack.length === 0).onClick(() => {
      if (ownsBase()) this.run(() => this.plugin.redo());
    }));
    menu.addItem((item) => item
      .setTitle("Undo last multi-base note organizer change")
      .setIcon("undo-2")
      .setDisabled(typeof this.plugin.canUndoNoteOrganizerBatch !== "function"
        || !this.plugin.canUndoNoteOrganizerBatch())
      .onClick(() => {
        if (typeof this.plugin.undoNoteOrganizerBatch === "function") {
          this.run(() => this.plugin.undoNoteOrganizerBatch());
        }
      }));
    menu.addItem((item) => item
      .setTitle("Redo last multi-base note organizer change")
      .setIcon("redo-2")
      .setDisabled(typeof this.plugin.canRedoNoteOrganizerBatch !== "function"
        || !this.plugin.canRedoNoteOrganizerBatch())
      .onClick(() => {
        if (typeof this.plugin.redoNoteOrganizerBatch === "function") {
          this.run(() => this.plugin.redoNoteOrganizerBatch());
        }
      }));
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Expand all visible groups").setIcon("chevrons-down").onClick(() => this.run(async () => {
      if (!ownsBase()) return;
      this.collapsedQueues.clear();
      const activeLibraryId = libraryIdForTab(this.plugin.data.activeTab);
      if (this.plugin.data.activeTab === "curriculum") {
        this.collapsedCurriculumDomains.clear();
        this.collapsedCurriculumNodes.clear();
      } else if (this.plugin.data.activeTab === "collections") {
        visitLayoutNodes(this.plugin.data.collections, (node) => { node.collapsed = false; });
      } else if (activeLibraryId) {
        visitLayoutNodes(this.libraryLayout(activeLibraryId), (node) => { node.collapsed = false; });
      }
      if (this.plugin.data.activeTab === "collections" || activeLibraryId) await this.plugin.saveViewState();
      else this.persistCollapseState();
      if (!ownsBase()) return;
      this.renderTree();
    })));
    menu.addItem((item) => item.setTitle("Collapse all visible groups").setIcon("chevrons-up").onClick(() => this.run(async () => {
      if (!ownsBase()) return;
      this.smartQueues().forEach((queue) => this.collapsedQueues.add(queue.id));
      const activeLibraryId = libraryIdForTab(this.plugin.data.activeTab);
      if (this.plugin.data.activeTab === "curriculum") {
        this.curriculum.domains.forEach((domain) => this.collapsedCurriculumDomains.add(domain.domain));
        const visit = (node: CurriculumTreeNode): void => { if (node.children.length > 0) this.collapsedCurriculumNodes.add(node.record.path); node.children.forEach(visit); };
        this.curriculum.domains.forEach((domain) => domain.roots.forEach(visit));
      } else if (this.plugin.data.activeTab === "collections") {
        visitLayoutNodes(this.plugin.data.collections, (node) => { node.collapsed = true; });
      } else if (activeLibraryId) {
        visitLayoutNodes(this.libraryLayout(activeLibraryId), (node) => { node.collapsed = true; });
      }
      if (this.plugin.data.activeTab === "collections" || activeLibraryId) await this.plugin.saveViewState();
      else this.persistCollapseState();
      if (!ownsBase()) return;
      this.renderTree();
    })));
    if (this.plugin.isClinicalMode()) {
      menu.addSeparator();
      // Preset conveniences for the original clinical vault layout, shown only
      // when this vault actually contains the corresponding Base files.
      const reviewQueueBase = "02 Maps of Content/Clinical Review Queue.base";
      if (this.app.vault.getAbstractFileByPath(reviewQueueBase) instanceof TFile) {
        menu.addItem((item) => item.setTitle("Open clinical review queue base").setIcon("layout-list").onClick(() => this.run(() => this.openRecord(reviewQueueBase))));
      }
      const activeLibraryId = libraryIdForTab(this.plugin.data.activeTab);
      const activeSourceKind = activeLibraryId ? this.plugin.getLibrary(activeLibraryId)?.sourceKind : null;
      if (activeSourceKind && this.app.vault.getAbstractFileByPath(this.currentBasePath()) instanceof TFile) {
        menu.addItem((item) => item.setTitle("Open current library base").setIcon("database").onClick(() => this.run(() => this.openCurrentBase())));
      }
    }
    if (this.plugin.data.activeTab === "collections" && this.plugin.data.collections.length > 0) {
      menu.addSeparator();
      menu.addItem((item) => item.setTitle("Clear my collections").setIcon("rotate-ccw").onClick(() => {
        if (!ownsBase()) return;
        new ConfirmModal(this.app, "Clear my collections?", "All personal headings, subheadings, and memberships will be removed. Undo remains available. Source notes are untouched.", "Clear collections", async () => {
          if (!ownsBase()) return;
          await this.plugin.mutate("Clear my collections", () => { this.plugin.data.collections = []; }, { requireUndo: true });
        }).open();
      }));
    }
    if (this.plugin.data.activeTab === "curriculum" && (curriculumVisualHasChanges(this.plugin.data.curriculumVisual) || (this.plugin.canVisuallyMoveAcrossGroups() && Object.keys(this.plugin.data.indexGroupByPath).length > 0))) {
      menu.addSeparator();
      menu.addItem((item) => item.setTitle(`Reset all visual ${this.plugin.data.settings.indexLabel.toLowerCase()} arrangement`).setIcon("rotate-ccw").onClick(() => {
        if (!ownsBase()) return;
        new ConfirmModal(this.app, `Reset visual ${this.plugin.data.settings.indexLabel.toLowerCase()} arrangement?`, resetAllVisualArrangementMessage(this.plugin.isClinicalMode()), "Reset arrangement", async () => {
          if (!ownsBase()) return;
          await this.plugin.mutate(`Reset all visual ${this.plugin.data.settings.indexLabel.toLowerCase()} arrangement`, () => {
            this.plugin.data.curriculumVisual = { parentByPath: {}, orderByContainer: {} };
            this.plugin.data.indexGroupAliases = {};
            if (this.plugin.canVisuallyMoveAcrossGroups()) {
              this.plugin.data.indexGroupByPath = {};
              this.plugin.data.indexGroupOrder = [];
            }
          }, { requireUndo: true });
        }).open();
      }));
    }
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Save organization snapshot").setIcon("archive").setDisabled(this.plugin.isDataReadOnly()).onClick(() => {
      if (ownsBase()) this.saveOrganizationSnapshot();
    }));
    if (this.plugin.data.layoutSnapshots.length > 0) {
      menu.addItem((item) => item.setTitle("Restore organization snapshot…").setIcon("history").onClick(() => {
        if (ownsBase()) this.showOrganizationSnapshots(event);
      }));
    }
    menu.addSeparator();
    menu.addItem((item) => item.setTitle("Export / import center…").setIcon("arrow-left-right").onClick(() => {
      if (ownsBase()) this.openPortabilityCenter();
    }));
    menu.addItem((item) => item.setTitle("Multi-base portfolio transfer…").setIcon("package-open").onClick(() => {
      if (ownsBase()) this.openPortfolioTransfer();
    }));
    menu.showAtMouseEvent(event);
  }

  private saveOrganizationSnapshot(): void {
    const ownsBase = this.createOpenedBaseGuard();
    new TextPromptModal(this.app, {
      title: "Save organization snapshot",
      placeholder: this.plugin.isClinicalMode() ? "e.g. Before airway exam block" : "e.g. Before reorganizing projects",
      submitLabel: "Save snapshot",
      onSubmit: async (name) => {
        if (!ownsBase()) return;
        this.plugin.assertDataWritable();
        const snapshot = snapshotPersonal(this.plugin.data, name, false, true);
        const candidates = [...this.plugin.data.layoutSnapshots, snapshot];
        const next = limitSnapshotStack(candidates, 10);
        if (!next.includes(snapshot)) {
          new Notice("This organization is too large for an in-plugin snapshot. Export an organization backup instead.", 8000);
          return;
        }
        if (snapshotStackDepthIsTruncated(candidates, next, 10)) {
          new Notice(`Only the ${next.length} most recent snapshot${next.length === 1 ? "" : "s"} fit in the plugin data budget. Export an organization backup to keep older ones.`, 8000);
        }
        this.plugin.data.layoutSnapshots = next;
        await this.plugin.savePluginData();
        if (!ownsBase()) return;
        new Notice(`Saved organization snapshot “${name}”.`);
      },
    }).open();
  }

  private showOrganizationSnapshots(event: MouseEvent): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const menu = new Menu();
    for (const snapshot of [...this.plugin.data.layoutSnapshots].reverse()) {
      menu.addItem((item) => item
        .setTitle(`${snapshot.label} · ${new Date(snapshot.at).toLocaleDateString()}`)
        .setIcon("history")
        .onClick(() => this.run(async () => {
          if (!ownsBase()) return;
          await this.plugin.mutate(
            `Restore snapshot “${snapshot.label}”`,
            () => restoreSnapshot(this.plugin.data, snapshot),
            {
              includeSettings: Boolean(snapshot.settings),
              includePortableIndex: Boolean(snapshot.portableIndex),
              includeLayoutSnapshots: Boolean(snapshot.layoutSnapshots),
              includeActiveTab: snapshot.activeTab !== undefined,
              requireUndo: true,
              normalizeAfterRestore: true,
            },
          );
          if (!ownsBase()) return;
          new Notice(`Restored organization snapshot “${snapshot.label}”.`);
        })));
    }
    menu.showAtMouseEvent(event);
  }

  private saveCurrentSearch(): void {
    const ownsBase = this.createOpenedBaseGuard();
    new TextPromptModal(this.app, {
      title: "Save current view", placeholder: this.plugin.isClinicalMode() ? "e.g. Pediatric P1 source gaps" : "e.g. Active research projects", submitLabel: "Save view",
      onSubmit: async (name) => {
        if (!ownsBase()) return;
        await this.plugin.mutate(`Save view “${name}”`, () => {
          this.plugin.data.savedViews.push({ id: makeId("view"), name, tab: this.plugin.data.activeTab, query: this.query, ...this.currentSearchFilters() });
        });
      },
    }).open();
  }

  private showSavedViews(event: MouseEvent): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const menu = new Menu();
    if (this.plugin.data.savedViews.length === 0) menu.addItem((item) => item.setTitle("No saved views yet").setDisabled(true));
    for (const view of this.plugin.data.savedViews) {
      menu.addItem((item) => item.setTitle(view.name).setIcon("bookmark").onClick(() => this.run(async () => {
        if (!ownsBase()) return;
        this.cancelPendingGlobalSearch();
        this.query = view.query;
        const libraryId = libraryIdForTab(view.tab);
        const library = libraryId ? this.plugin.getLibrary(libraryId) : null;
        this.plugin.data.activeTab = libraryId && library?.archivedAt !== null ? "curriculum" : view.tab;
        this.restoreSearchFilters(view, this.plugin.data.activeTab);
        if (libraryId && (!library || library.archivedAt !== null)) {
          new Notice("That saved view points to an archived or removed library. Opened the knowledge index instead; the saved search text was preserved.");
        }
        await this.plugin.saveViewState();
        if (!ownsBase()) return;
        this.render();
      })));
    }
    if (this.plugin.data.savedViews.length > 0) {
      menu.addSeparator();
      menu.addItem((item) => item.setTitle("Manage saved views").setIcon("list-x").onClick(() => {
        if (ownsBase()) this.showDeleteSavedViews(event);
      }));
    }
    menu.showAtMouseEvent(event);
  }

  private showDeleteSavedViews(event: MouseEvent): void {
    if (!this.guardLoadedBase()) return;
    const ownsBase = this.createOpenedBaseGuard();
    const menu = new Menu();
    for (const view of this.plugin.data.savedViews) {
      menu.addItem((item) => item.setTitle(`Delete “${view.name}”`).setIcon("trash-2").onClick(() => this.run(async () => {
        if (!ownsBase()) return;
        await this.plugin.mutate(`Delete saved view “${view.name}”`, () => {
          this.plugin.data.savedViews = this.plugin.data.savedViews.filter((item) => item.id !== view.id);
        });
      })));
    }
    menu.showAtMouseEvent(event);
  }

  private destroyTouchDrag(): void {
    this.touchDrag?.destroy();
    this.touchDrag = null;
    this.touchTargets?.clear();
  }

  private initializeTouchDrag(): void {
    if (!Platform.isMobile || this.viewClosed || this.plugin.isDataReadOnly() || this.hasGlobalSearch()
      || !(this.plugin.data.activeTab === "curriculum" ? this.curriculumArrangeMode : this.editMode)
      || !this.contentEl.ownerDocument?.defaultView) return;
    this.touchTargets = new Map();
    this.touchDrag = new TouchDragController({
      root: this.contentEl,
      getScrollContainer: () => this.paneLayout === "wide" ? this.treeEl : this.workspaceEl ?? this.treeEl,
      getScrollBounds: (container) => {
        const rect = container.getBoundingClientRect();
        const toolbar = container.querySelector<HTMLElement>(".ent-cc-mobile-toolbar")?.getBoundingClientRect();
        return { top: Math.max(rect.top, toolbar?.bottom ?? rect.top), bottom: rect.bottom };
      },
      isCurrent: (source) => this.touchSourceIsCurrent(source),
      resolveTarget: (source, x, y) => this.resolveTouchTarget(source, x, y),
      onDrop: (source, destination) => this.runTouchDrop(source, destination),
      onCancelled: (wasActive) => {
        if (wasActive) this.setViewFeedback("Move cancelled. Nothing was changed.", "status", "touch-move", this.touchFeedbackContext());
        this.settleTouchRefresh();
      },
    });
  }

  private touchGestureBusy(): boolean {
    return (this.touchDropsInFlight ?? 0) > 0 || Boolean(this.touchDrag?.hasGesture());
  }

  private touchFeedbackContext(): { baseId: string; generation: number } {
    return { baseId: this.plugin.getActiveKnowledgeBaseId(), generation: this.feedbackGeneration };
  }

  /**
   * The drop callback owns the whole commit: the gesture is already cleared when it is
   * called, so a deferred refresh may only run after this promise settles, success or failure.
   */
  private runTouchDrop(source: TouchMoveSource, destination: TouchMoveDestination): Promise<void> {
    const context = this.touchFeedbackContext();
    const title = this.plugin.getRecord(source.origin.path)?.title ?? "note";
    this.touchDropsInFlight = (this.touchDropsInFlight ?? 0) + 1;
    const previous = this.viewFeedback;
    this.setViewFeedback(`Moving “${title}”…`, "status", "touch-move", context);
    const requested = this.viewFeedback !== previous ? this.viewFeedback : null;
    return this.commitTouchMove(source, destination)
      .then(() => {
        // An early no-op return reported nothing; do not leave the request message standing.
        if (requested && this.viewFeedback === requested) this.clearViewFeedback();
      })
      .catch((error) => this.setViewFeedback(errorMessage(error), "error", "touch-move", context))
      .finally(() => {
        this.touchDropsInFlight -= 1;
        this.settleTouchRefresh();
      });
  }

  /**
   * A route or tab render replaces the touch controller and silently abandons any held gesture, so the
   * owner settles the deferred refresh after that render has finished. Deliberately not called from
   * destroyTouchDrag, which must never re-enter rendering.
   */
  private scheduleTouchRefreshSettle(): void {
    if (!this.touchRefreshDirty || this.viewClosed) return;
    this.timerWindow.setTimeout(() => this.settleTouchRefresh(), 0);
  }

  /** One follow-up refresh once no gesture and no commit is pending; never for a closed view. */
  private settleTouchRefresh(): void {
    if (this.viewClosed || !this.touchRefreshDirty || this.touchGestureBusy()) return;
    this.touchRefreshDirty = false;
    this.run(() => this.reload());
  }

  /** Tree-shaping projection of every record: unrelated metadata (status, priority, mtime) is excluded. */
  private touchStructureSnapshot(): readonly VaultRecord[] {
    // The plugin publishes a new array when records change (it never edits one in place), so holding the
    // reference is a coherent snapshot and costs nothing at gesture start.
    return this.plugin.getRecords();
  }

  /** Plain loop, first difference wins; no per-record string building on a large vault. */
  private touchStructureUnchanged(before: readonly VaultRecord[]): boolean {
    const after = this.plugin.getRecords();
    if (after === before) return true;
    if (after.length !== before.length) return false;
    for (let index = 0; index < after.length; index += 1) {
      const a = before[index];
      const b = after[index];
      if (a === b) continue;
      if (a.path !== b.path || a.title !== b.title || a.domain !== b.domain || a.folderOrder !== b.folderOrder
        || a.parentTopic !== b.parentTopic || a.kind !== b.kind || a.role !== b.role
        || (a.libraryId ?? "") !== (b.libraryId ?? "") || (a.portableId ?? "") !== (b.portableId ?? "")
        || (a.isPlaceholder ?? false) !== (b.isPlaceholder ?? false) || a.curriculumId !== b.curriculumId
        || a.topicKind !== b.topicKind || a.aliases.length !== b.aliases.length) return false;
      for (let alias = 0; alias < a.aliases.length; alias += 1) if (a.aliases[alias] !== b.aliases[alias]) return false;
    }
    return true;
  }

  /** Organization only: mutate() updates Undo before invoking its guarded action. */
  private touchOrganizationFingerprint(): string {
    const data = this.plugin.data;
    return JSON.stringify([
      data.curriculumVisual, data.indexGroupByPath, data.indexGroupOrder, data.indexGroupAliases,
      data.collections, data.portableIndex, data.directIndexPaths, data.indexFolderSources,
      data.excludedIndexPaths, data.displayNameByPath, data.settings,
    ]);
  }

  private touchSourceIsCurrent(source: TouchMoveSource): boolean {
    return !this.viewClosed && !this.plugin.isDataReadOnly() && !this.hasGlobalSearch()
      && !this.plugin.isExternalReloadInProgress?.()
      && this.plugin.data === source.data
      && this.plugin.getActiveKnowledgeBaseId() === source.baseId && this.loadedBaseId === source.baseId
      && this.currentDataEpoch() === source.epoch && this.loadedDataEpoch === source.epoch
      && this.touchGenerationStillValid(source)
      && (this.plugin.getExternalChangeGeneration?.() ?? 0) === source.externalGeneration
      && this.libraryDragRenderToken === source.renderToken
      && this.plugin.data.activeTab === source.tab
      && (source.origin.kind === "index" ? this.curriculumArrangeMode : this.editMode);
  }

  /**
   * The search generation advances for any metadata change. A move stays valid across an advance only
   * when the hierarchy-relevant projection of every record is unchanged (proven once per generation);
   * organization data, the source record, base, epoch, tab and render token are still checked separately.
   */
  private touchGenerationStillValid(source: TouchMoveSource): boolean {
    const generation = this.currentSearchGeneration();
    if (generation === source.generation || generation === source.provenGeneration) return true;
    if (!this.touchStructureUnchanged(source.structure)) return false;
    source.provenGeneration = generation;
    return true;
  }

  private renderTouchHandle(row: HTMLElement, record: VaultRecord, origin: TouchOrigin): void {
    row.addClass("has-touch-drag-handle");
    const handle = iconButton(row, "grip-vertical", `Drag ${record.title}`, "ent-cc-drag-handle ent-cc-touch-drag-handle");
    handle.setAttribute("data-kbcc-focus", `drag:${origin.kind}:${origin.path}`);
    handle.setAttribute("aria-description", "Drag to move. Use the row’s actions menu for keyboard or assistive access.");
    this.touchDrag?.registerHandle(handle, row, record.title, () => {
      if (!this.guardLoadedBase()) return null;
      const current = this.plugin.getRecord(record.path);
      if (!current || JSON.stringify(current) !== JSON.stringify(record)) return null;
      return {
        origin, data: this.plugin.data, baseId: this.loadedBaseId, epoch: this.currentDataEpoch(),
        generation: this.currentSearchGeneration(), externalGeneration: this.plugin.getExternalChangeGeneration?.() ?? 0,
        renderToken: this.libraryDragRenderToken, tab: this.plugin.data.activeTab,
        fingerprint: this.touchOrganizationFingerprint(), recordFingerprint: JSON.stringify(current),
        structure: this.touchStructureSnapshot(),
        descendants: origin.kind === "index" ? curriculumDescendantPaths(this.curriculum, record.path) : new Set(),
      };
    });
  }

  private registerTouchTarget(element: HTMLElement, node: TouchDestinationNode, label: string): void {
    if (this.touchDrag) this.touchTargets.set(element, { node, label });
  }

  private resolveTouchTarget(source: TouchMoveSource, x: number, y: number): TouchDragTarget<TouchMoveDestination> | null {
    let element = this.contentEl.ownerDocument.elementFromPoint(x, y) as HTMLElement | null;
    while (element && this.treeEl?.contains(element)) {
      const target = this.touchTargets.get(element);
      if (target) {
        const { node, label } = target;
        // Never fall through an invalid row to its enclosing heading: dropping
        // onto one's own child must not accidentally re-root the whole subtree.
        if (node.kind !== source.origin.kind || node.path === source.origin.path) return null;
        if (node.kind === "index") {
          const record = this.recordByPath.get(source.origin.path);
          if (!record || (node.path && source.descendants.has(node.path))
            || (record.domain.toLowerCase() !== node.group.toLowerCase() && !this.plugin.canVisuallyMoveAcrossGroups())) return null;
        }
        if (node.kind === "library" && (source.origin.kind !== "library" || node.libraryId !== source.origin.libraryId)) return null;
        const rect = element.getBoundingClientRect();
        const fraction = (y - rect.top) / Math.max(1, rect.height);
        const position = !node.path ? "inside"
          : node.kind === "index" ? (fraction < 0.3 ? "before" : fraction > 0.7 ? "after" : "inside")
            : fraction < 0.5 ? "before" : "after";
        return {
          element, position, label: `${position === "inside" ? "under" : position === "before" ? "before" : "after"} ${label}`,
          destination: { node, position },
        };
      }
      element = element.parentElement;
    }
    return null;
  }

  private async commitTouchMove(source: TouchMoveSource, destination: TouchMoveDestination): Promise<void> {
    const assertCurrent = (): void => {
      if (!this.touchSourceIsCurrent(source) || this.touchOrganizationFingerprint() !== source.fingerprint
        || JSON.stringify(this.plugin.getRecord(source.origin.path)) !== source.recordFingerprint) {
        throw new Error("The organization changed during the drag. Nothing was moved; try again.");
      }
    };
    assertCurrent();
    const { origin } = source;
    const { node, position } = destination;
    if (origin.kind !== node.kind || origin.path === node.path) return;
    const record = this.plugin.getRecord(origin.path);
    if (!record) return;
    let expandedParent: string | null = null;
    let expandedGroup: string | null = null;
    if (origin.kind === "library" && node.kind === "library") {
      if (origin.libraryId !== node.libraryId) return;
      await this.plugin.moveLibraryRecordVisually(origin.path, origin.libraryId, origin.membership,
        node.membership, node.subjectId ?? null, position, assertCurrent);
    } else {
      await this.plugin.mutate(`Move “${record.title}”`, () => {
        assertCurrent();
        if (origin.kind === "index" && node.kind === "index") {
          const tree = buildCurriculumTree(this.plugin.getRecords(), this.plugin.data.curriculumVisual, this.plugin.isClinicalMode());
          const current = tree.nodeByPath.get(origin.path)?.record;
          const target = node.path ? tree.nodeByPath.get(node.path)?.record : null;
          const group = tree.domains.find((domain) => domain.domain.toLowerCase() === node.group.toLowerCase());
          if (!current || !group || (node.path && !target)) throw new Error("That index destination is no longer available.");
          const descendants = curriculumDescendantPaths(tree, origin.path);
          const parentPath = target ? (position === "inside" ? target.path : tree.parentByPath.get(target.path) ?? null) : null;
          if ((target && descendants.has(target.path)) || parentPath === origin.path || (parentPath && descendants.has(parentPath))) {
            throw new Error("A subject cannot be moved under itself or one of its children.");
          }
          const crossingGroups = current.domain.toLowerCase() !== group.domain.toLowerCase();
          if (crossingGroups && !this.plugin.canVisuallyMoveAcrossGroups()) throw new Error("This move must stay inside the same group.");
          // Headings merge case-insensitively, but parent placement compares
          // exact group labels. Carry the target spelling through the subtree.
          const destinationGroup = target?.domain ?? group.domain;
          const siblings = (target
            ? position === "inside" ? curriculumChildPaths(tree, target.path) : curriculumSiblingPaths(tree, target)
            : group.roots.map((root) => root.record.path)).filter((path) => path !== origin.path);
          const anchor = target && position !== "inside" ? siblings.indexOf(target.path) : siblings.length;
          if (anchor < 0) throw new Error("That index destination changed. Try again.");
          if (current.domain !== destinationGroup) {
            if (!this.plugin.data.indexGroupOrder.includes(destinationGroup)) this.plugin.data.indexGroupOrder.push(destinationGroup);
            for (const path of [origin.path, ...descendants]) this.plugin.data.indexGroupByPath[path] = destinationGroup;
          }
          moveCurriculumVisual(this.plugin.data.curriculumVisual, { ...current, domain: destinationGroup, folderOrder: destinationGroup },
            parentPath, siblings, anchor + (target && position === "after" ? 1 : 0));
          expandedParent = parentPath;
          expandedGroup = group.domain;
        } else if (origin.kind === "collection" && node.kind === "collection") {
          const resolve = (membership: Membership): { node: LayoutNode; chain: LayoutNode[] } | null => {
            const heading = this.plugin.data.collections.find((item) => item.id === membership.headingId);
            if (!heading) return null;
            return membership.subheadingId ? subheadingChain(heading, membership.subheadingId) : { node: heading, chain: [heading] };
          };
          const from = resolve(origin.membership);
          const to = resolve(node.membership);
          if (!from || !to || !from.node.subjects.includes(origin.path)
            || (node.path && !to.node.subjects.includes(node.path))) throw new Error("That collection placement changed. Try again.");
          // Resolve every identity before removing anything. Only the dragged
          // occurrence moves; references in other collections remain intact.
          const next = to.node.subjects.filter((path) => path !== origin.path);
          const anchor = node.path ? next.indexOf(node.path) : next.length;
          if (anchor < 0) throw new Error("That collection destination is no longer available.");
          next.splice(anchor + (node.path && position === "after" ? 1 : 0), 0, origin.path);
          from.node.subjects = from.node.subjects.filter((path) => path !== origin.path);
          to.node.subjects = next;
          for (const ancestor of to.chain) ancestor.collapsed = false;
        }
      }, { requireUndo: true });
    }
    if (origin.kind === "index" && node.kind === "index" && this.plugin.getActiveKnowledgeBaseId() === source.baseId
      && this.currentDataEpoch() === source.epoch && !this.viewClosed) {
      this.collapsedCurriculumDomains.delete(expandedGroup ?? node.group);
      if (expandedParent) this.collapsedCurriculumNodes.delete(expandedParent);
      this.persistCollapseState();
      this.renderTree();
    }
    // Reached only after the guarded, persisted mutation resolved; never before.
    this.setViewFeedback(`Moved “${record.title}”. Use Undo to restore its previous position.`, "status", "touch-move",
      { baseId: source.baseId, generation: this.feedbackGeneration });
  }

  private writeCurriculumDrag(event: DragEvent, payload: CurriculumDrag): void {
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-ent-command-center-curriculum", JSON.stringify(payload));
  }

  private readCurriculumDrag(event: DragEvent): CurriculumDrag | null {
    const raw = event.dataTransfer?.getData("application/x-ent-command-center-curriculum");
    if (!raw) return null;
    try {
      const value = JSON.parse(raw) as CurriculumDrag;
      return value.kind === "curriculum-record" && typeof value.path === "string" ? value : null;
    } catch { return null; }
  }

  private applyCurriculumDomainDrop(element: HTMLElement, domain: CurriculumDomainTree): void {
    element.addEventListener("dragover", (event) => {
      event.preventDefault();
      element.addClass("is-drop-target");
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });
    element.addEventListener("dragleave", (event) => {
      if (!element.contains(event.relatedTarget as Node | null)) element.removeClass("is-drop-target");
    });
    element.addEventListener("drop", (event) => {
      event.preventDefault();
      element.removeClass("is-drop-target");
      const payload = this.readCurriculumDrag(event);
      const record = payload ? this.recordByPath.get(payload.path) : undefined;
      if (!record) return;
      if (record.domain !== domain.domain && !this.plugin.canVisuallyMoveAcrossGroups()) {
        new Notice(`Visual moves must stay inside the same ${this.plugin.data.settings.groupLabel.toLowerCase()}.`);
        return;
      }
      const roots = domain.roots.map((node) => node.record.path).filter((path) => path !== record.path);
      if (record.domain !== domain.domain) {
        this.run(() => this.moveIndexRecordToGroup(record, domain.domain, null, roots, roots.length, `Move “${record.title}” to ${domain.domain} top level`));
      } else {
        this.run(() => this.moveCurriculumRecord(record, null, roots, roots.length, `Move “${record.title}” to ${domain.domain} top level`));
      }
    });
  }

  private applyCurriculumRowDrop(row: HTMLElement, target: VaultRecord): void {
    row.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const rect = row.getBoundingClientRect();
      const position = (event.clientY - rect.top) / Math.max(rect.height, 1);
      row.toggleClass("is-drop-before", position < 0.3);
      row.toggleClass("is-drop-inside", position >= 0.3 && position <= 0.7);
      row.toggleClass("is-drop-after", position > 0.7);
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });
    row.addEventListener("dragleave", (event) => {
      if (!row.contains(event.relatedTarget as Node | null)) row.removeClass("is-drop-before", "is-drop-inside", "is-drop-after");
    });
    row.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const inside = row.hasClass("is-drop-inside");
      const after = row.hasClass("is-drop-after");
      row.removeClass("is-drop-before", "is-drop-inside", "is-drop-after");
      const payload = this.readCurriculumDrag(event);
      const record = payload ? this.recordByPath.get(payload.path) : undefined;
      if (!record || record.path === target.path) return;
      if (inside) {
        const children = this.curriculumChildrenPaths(target.path).filter((path) => path !== record.path);
        this.collapsedCurriculumNodes.delete(target.path);
        this.persistCollapseState();
        if (this.plugin.canVisuallyMoveAcrossGroups() && record.domain !== target.domain) {
          this.run(() => this.moveIndexRecordToGroup(record, target.domain, target.path, children, children.length, `Nest “${record.title}” under “${target.title}”`));
        } else {
          this.run(() => this.moveCurriculumRecord(record, target.path, children, children.length, `Nest “${record.title}” under “${target.title}”`));
        }
        return;
      }
      const parentPath = this.curriculum.parentByPath.get(target.path) ?? null;
      const siblings = curriculumSiblingPaths(this.curriculum, target).filter((path) => path !== record.path);
      const targetIndex = siblings.indexOf(target.path);
      if (this.plugin.canVisuallyMoveAcrossGroups() && record.domain !== target.domain) {
        this.run(() => this.moveIndexRecordToGroup(record, target.domain, parentPath, siblings, Math.max(0, targetIndex + (after ? 1 : 0)), `Move and reorder “${record.title}”`));
      } else {
        this.run(() => this.moveCurriculumRecord(record, parentPath, siblings, Math.max(0, targetIndex + (after ? 1 : 0)), `Reorder “${record.title}”`));
      }
    });
  }

  private writeDrag(event: DragEvent, payload: DragMembership): void {
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-ent-command-center-membership", JSON.stringify(payload));
  }

  private readDrag(event: DragEvent): DragMembership | null {
    const raw = event.dataTransfer?.getData("application/x-ent-command-center-membership");
    if (!raw) return null;
    try {
      const value = JSON.parse(raw) as DragMembership;
      return value.kind === "membership" && typeof value.path === "string" && typeof value.headingId === "string" ? value : null;
    } catch { return null; }
  }

  private writeLibraryDrag(event: DragEvent, payload: NewLibraryDragMembership): void {
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = "move";
    const guardedPayload: LibraryDragMembership = {
      ...payload,
      ownerViewId: this.viewInstanceId,
      renderToken: this.libraryDragRenderToken,
      baseId: this.plugin.getActiveKnowledgeBaseId(),
      dataEpoch: this.currentDataEpoch(),
    };
    event.dataTransfer.setData("application/x-ent-command-center-library-membership", JSON.stringify(guardedPayload));
    this.activeLibraryDrag = guardedPayload;
  }

  private readLibraryDrag(event: DragEvent): LibraryDragMembership | null {
    const raw = event.dataTransfer?.getData("application/x-ent-command-center-library-membership");
    if (!raw) return null;
    try {
      const value = JSON.parse(raw) as LibraryDragMembership;
      return value.kind === "library-membership"
        && typeof value.libraryId === "string"
        && this.plugin.getLibrary(value.libraryId) !== null
        && typeof value.subjectId === "string"
        && typeof value.headingId === "string"
        && typeof value.ownerViewId === "string"
        && typeof value.renderToken === "string"
        && typeof value.baseId === "string"
        && typeof value.dataEpoch === "number"
        ? value
        : null;
    } catch { return null; }
  }

  private libraryDragIsCurrent(payload: LibraryDragMembership): boolean {
    return payload.ownerViewId === this.viewInstanceId
      && payload.renderToken === this.libraryDragRenderToken
      && payload.baseId === this.plugin.getActiveKnowledgeBaseId()
      && payload.dataEpoch === this.currentDataEpoch()
      && this.guardLoadedBase();
  }

  private applyLibraryDrop(element: HTMLElement, target: LibraryMembership): void {
    element.addEventListener("dragover", (event) => {
      // dataTransfer data is unreadable during dragover, so validate from the
      // tracked in-flight payload instead of readLibraryDrag(event).
      const payload = this.activeLibraryDrag;
      if (!payload || payload.libraryId !== target.libraryId || !this.libraryDragIsCurrent(payload)) return;
      event.preventDefault();
      event.stopPropagation();
      element.addClass("is-drop-target");
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });
    element.addEventListener("dragleave", (event) => {
      if (!element.contains(event.relatedTarget as Node | null)) element.removeClass("is-drop-target");
    });
    element.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      element.removeClass("is-drop-target");
      const payload = this.readLibraryDrag(event) ?? this.activeLibraryDrag;
      this.activeLibraryDrag = null;
      if (!payload || payload.libraryId !== target.libraryId || !this.libraryDragIsCurrent(payload)) return;
      const record = this.records.find((candidate) => candidate.portableId === payload.subjectId);
      if (!record) return;
      this.run(() => this.plugin.assignRecordToLibrary(record.path, target.libraryId, target));
    });
  }

  private applyLibraryRowDrop(row: HTMLElement, target: LibraryMembership, targetSubjectId: string): void {
    row.addEventListener("dragover", (event) => {
      const payload = this.activeLibraryDrag;
      if (!payload || payload.libraryId !== target.libraryId || payload.subjectId === targetSubjectId || !this.libraryDragIsCurrent(payload)) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = row.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      row.toggleClass("is-drop-before", !after);
      row.toggleClass("is-drop-after", after);
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });
    row.addEventListener("dragleave", (event) => {
      if (!row.contains(event.relatedTarget as Node | null)) row.removeClass("is-drop-before", "is-drop-after");
    });
    row.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const after = row.hasClass("is-drop-after");
      row.removeClass("is-drop-before", "is-drop-after");
      const payload = this.readLibraryDrag(event) ?? this.activeLibraryDrag;
      this.activeLibraryDrag = null;
      if (!payload || payload.libraryId !== target.libraryId || payload.subjectId === targetSubjectId || !this.libraryDragIsCurrent(payload)) return;
      this.run(() => this.plugin.mutate("Place record in library order", () => {
        this.removeLibraryMembership(payload.subjectId, target.libraryId);
        const subjects = this.libraryMembershipList(target);
        const targetIndex = subjects.indexOf(targetSubjectId);
        subjects.splice(Math.max(0, targetIndex + (after ? 1 : 0)), 0, payload.subjectId);
      }, { includePortableIndex: true, requireUndo: true }));
    });
  }

  private applyDrop(element: HTMLElement, target: Membership): void {
    element.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.stopPropagation();
      element.addClass("is-drop-target");
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });
    element.addEventListener("dragleave", (event) => {
      if (!element.contains(event.relatedTarget as Node | null)) element.removeClass("is-drop-target");
    });
    element.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      element.removeClass("is-drop-target");
      const payload = this.readDrag(event);
      if (!payload) return;
      this.run(() => this.plugin.mutate("Move record membership", () => {
        // Resolve the drop target before touching the source; a vanished
        // target must not turn a move into a silent removal.
        const samePlace = payload.headingId === target.headingId && payload.subheadingId === target.subheadingId;
        if (!this.addMembership(payload.path, target)) return;
        if (!samePlace) this.removeMembership(payload.path, payload);
      }, { requireUndo: true }));
    });
  }

  private applyRowDrop(row: HTMLElement, target: Membership, targetPath: string): void {
    row.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const rect = row.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      row.toggleClass("is-drop-before", !after);
      row.toggleClass("is-drop-after", after);
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });
    row.addEventListener("dragleave", (event) => {
      if (!row.contains(event.relatedTarget as Node | null)) row.removeClass("is-drop-before", "is-drop-after");
    });
    row.addEventListener("drop", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const after = row.hasClass("is-drop-after");
      row.removeClass("is-drop-before", "is-drop-after");
      const payload = this.readDrag(event);
      if (!payload || payload.path === targetPath) return;
      this.run(() => this.plugin.mutate("Place record in collection order", () => {
        if (!this.membershipList(target).includes(targetPath)) {
          throw new Error("That collection destination changed. Reopen the collection and try again.");
        }
        this.removeMembership(payload.path, payload);
        const list = this.membershipList(target);
        const existing = list.indexOf(payload.path);
        if (existing >= 0) list.splice(existing, 1);
        const targetIndex = list.indexOf(targetPath);
        list.splice(Math.max(0, targetIndex + (after ? 1 : 0)), 0, payload.path);
      }, { requireUndo: true }));
    });
  }

  private async openRecord(path: string): Promise<void> {
    const record = this.recordByPath.get(path) ?? this.plugin.getRecord(path);
    if (record?.isPlaceholder) {
      this.openPlaceholderActions(record);
      return;
    }
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) {
      new Notice("The note could not be found.");
      return;
    }
    await this.plugin.openFile(file, this);
  }

  private async openCurrentBase(): Promise<void> {
    await this.openRecord(this.currentBasePath());
  }

  private currentBasePath(): string {
    const libraryId = libraryIdForTab(this.plugin.data.activeTab);
    const sourceKind = libraryId ? this.plugin.getLibrary(libraryId)?.sourceKind : null;
    if (sourceKind === "procedure") return "04 Procedures/Procedures.base";
    if (sourceKind === "medication") return "06 Clinical Tools/Medications/Medications.base";
    if (sourceKind === "syndrome") return "06 Clinical Tools/Syndromes/Syndromes.base";
    return "02 Maps of Content/Clinical Topics.base";
  }
}
