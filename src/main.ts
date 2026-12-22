import { NewTabButtons } from "./new-tab-buttons";
import { MarkdownView, normalizePath, Notice, parseYaml, Platform, Plugin, setIcon, TFile, TFolder, type Command, type Menu, type TAbstractFile, type WorkspaceLeaf } from "obsidian";
import {
  attachmentCollisionKey,
  attachmentFileName,
  AttachmentLinkInsertionError,
  attachmentPathCandidate,
  attachmentReference,
  canonicalAttachmentFolder,
  insertAttachmentReferences,
  isAttachmentExistsError,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_CREATE_ATTEMPTS,
  MAX_ATTACHMENT_FILES,
  noteAttachmentFolder,
} from "./attachment";
import {
  AttachmentImportModal,
  type AttachmentBatchValue,
  type AttachmentImportValue,
  type AttachmentOperationPolicy,
} from "./attachment-modal";
import { ENT_HIERARCHY_BASES_VIEW_TYPE, EntHierarchyBasesView, hierarchyBasesViewOptions } from "./bases-view";
import { applyLibraryVisualMove, ensureLibraryCatalogGroup, type LibraryVisualMembership } from "./library-visual-move";
import {
  applyPluginViewState,
  boundedSemanticLineage,
  asUnknownRecord,
  asStringList,
  asText,
  applyCanonicalFrontmatter,
  buildCanonicalMarkdown,
  buildIndexDiagnostics,
  buildCurriculumTree,
  buildProposalMarkdown,
  BUILTIN_LIBRARY_DEFINITIONS,
  BUILTIN_LIBRARY_IDS,
  applyTemplateTokens,
  canonicalIdIsValid,
  canonicalJsonString,
  canonicalHierarchyIssue,
  canonicalPath,
  cloneJsonValue,
  codeUnitCompare,
  canonicalPathInputsUnchanged,
  capturePluginViewState,
  cleanDomainFolder,
  configuredGroupFromPath,
  configuredGroupFromIndexRoot,
  curriculumContainerKey,
  createDefaultStore,
  createDeletedBaseCausality,
  createDeviceHistoryBinding,
  createDeviceLocalPluginStateWithReport,
  DeviceHistoryBinding,
  DeviceLocalFutureVersionError,
  DeviceLocalKnowledgeBaseState,
  deviceHistoryBindingMatchesEntry,
  deviceHistoryStackFingerprint,
  deterministicSemanticHead,
  createKnowledgeBaseEntry,
  DATA_VERSION,
  DEFAULT_DATA,
  DEFAULT_EXPORTS_FOLDER,
  DEFAULT_SETTINGS,
  ENT_CLINICAL_SETTINGS,
  enforceStoredTextBounds,
  errorMessage,
  genericNotePath,
  GenericNoteFormValue,
  freshStoreHasOnlyBootstrapChanges,
  fingerprintText,
  isImmutableSourcePath,
  isFreshVaultId,
  provisionalMigratedVaultFingerprint,
  isLibraryKind,
  isPortablePlaceholderPath,
  isLegacyDeterministicMigratedVaultId,
  isRecognizedPluginData,
  isRecognizedPluginStore,
  isRestrictedVaultPath,
  INDEX_FOLDER_VAULT_ROOT,
  LibraryDefinition,
  LibraryNoteProfile,
  LibraryKind,
  libraryIdFromTab,
  libraryTabId,
  subjectLibraryId,
  childSubheadings,
  LayoutHeading,
  LayoutSubheading,
  limitSnapshotStack,
  makeId,
  MAX_LAYOUT_DEPTH,
  MAX_INDEX_FOLDER_SOURCES,
  MAX_DELETED_KNOWLEDGE_BASE_IDS,
  MAX_KNOWLEDGE_BASES,
  MAX_LIBRARIES,
  MEDICATION_ROOT,
  migrateLegacyDeviceViewFolderSources,
  migrateData,
  migrateStore,
  normalizeKnowledgeBaseLibrariesAndNavigation,
  normalizeWikiLink,
  parseQuery,
  pathIsInsideFolder,
  pathIsInIndexFolderSources,
  pluginDataSemanticallyEqual,
  projectPendingHistoryTransition,
  portablePlaceholderPath,
  portableSubjectIdFromPath,
  pluginStoreNeedsNormalization,
  PortableSubjectDefinition,
  PluginData,
  DeviceLocalPluginState,
  PluginStore,
  KnowledgeBaseEntry,
  PROCEDURE_ROOT,
  proposalPath,
  reconcileCurriculumVisual,
  reconcilePortableLibraryLayouts,
  rebaseProvisionalVaultIdAfterDeterministicRepair,
  recordBelongsToIndex,
  RecordKind,
  RecordRole,
  replacePathPrefix,
  resetCurriculumVisualPath,
  resetPluginViewState,
  restoreSnapshot,
  rewriteTopLevelHeading,
  rewriteActivePluginDataPathPrefix,
  rewritePluginDataFolderRename,
  rewritePluginDataPathPrefix,
  rewritePluginDataTemplatePathRename,
  newNoteBasenameError,
  semanticEntryFingerprint,
  semanticPluginDataProjection,
  nextSemanticHead,
  normalizedNameKey,
  parseDeviceLocalPluginState,
  cleanLibraryNoteProfiles,
  resolveLibraryNoteProfile,
  snapshotPersonal,
  storedDataVersion,
  STORE_VERSION,
  SYNDROME_ROOT,
  TopicFormValue,
  TemplateTokenContext,
  EffectiveLibraryNoteProfile,
  validateLibraryNoteProfile,
  validateProposalFolderPath,
  validateTemplateFilePath,
  validateWritableFolderPath,
  VaultRecord,
  WorkspaceMode,
  type IndexFolderSource,
  type CurriculumTreeResult,
  type PendingRequiredUndoCommit,
  type PendingRequiredUndoBatchCommit,
  type PendingRequiredUndoBatchEntry,
  type PendingHistoryTransitionCommit,
  type PersonalSnapshot,
} from "./model";
import {
  MAX_PORTABLE_PACKAGE_BYTES,
  portableSubjectPath,
  registerPortableGroup,
  synchronizePortableRegistry,
  type PortableExportSelection,
} from "./portability";
import {
  applyPortfolioImportPlan,
  createPortfolioExport,
  createPortfolioImportPlan,
  MAX_PORTFOLIO_BUNDLE_BYTES,
  selectionUsesSubjects,
  type PortfolioExportV1,
  type PortfolioImportMapping,
  type PortfolioImportPlan,
} from "./portfolio";
import {
  appendFollowUpEntry,
  assertMarkdownAiLockWritable,
  assertFollowUpNoteWritable,
  cleanFollowUpCategoryDefinitions,
  reverseFollowUpAppend,
  type FollowUpCategoryDefinition,
  type FollowUpUndoMetadata,
} from "./follow-up";
import { QuickAppendModal } from "./follow-up-modal";
import { createOpenedBaseGuard, SetupReviewOutdatedError, VaultFilePickerModal, type SetupInboxEffects, type WorkspaceSetupValue } from "./modals";
import {
  ATTACHMENT_PROTOCOL_ACTIONS,
  MAIN_PAGE_PROTOCOL_ACTIONS,
  createQuickEntryCommands,
  privacySafeFixedActionRequest,
  privacySafeQuickEntryRequest,
  QUICK_APPEND_PROTOCOL_ACTIONS,
  QUICK_ENTRY_FOCUSED_PROTOCOL_ACTIONS,
  QUICK_ENTRY_PROTOCOL_ACTIONS,
  runQuickEntryFocusedProtocolAction,
} from "./quick-entry";
import {
  BoundedKnowledgeBaseSearchCollector,
  collectionSearchPaths,
  DEFAULT_CROSS_BASE_SEARCH_LIMIT,
  type KnowledgeBaseSearchResultSet,
  type KnowledgeBaseSearchSource,
} from "./search";
import { createSearchCheckpoint, sortSearchInventory } from "./search-inventory";
import { queueAppAdapterWrite, queueAppLogicalOperation } from "./app-operation-queue";
import { EntCommandCenterSettingsTab } from "./settings";
import { EntVaultCommandCenterView, VIEW_TYPE } from "./view";
import {
  kbccReturnRouteForNote,
  rememberKbccReturnRoute,
  parseKbccReturnNavigationState,
  rebuildBoundedKbccReturnNavigationState,
  type KbccReturnNavigationState,
  type KbccReturnRoute,
} from "./kbcc-return-navigation";
import { CreateKnowledgeBaseModal, deriveNewBaseFolders, ManageKnowledgeBasesModal } from "./knowledge-base-modal";
import { LIBRARY_ICON_IDS } from "./library-icons";
import { ManageLibrariesModal } from "./library-modal";
import { LibrarySettingsModal } from "./library-settings-modal";
import { normalizeLibraryDisplayProfile, validateLibraryDisplayProfile, type LibraryDisplayProfile } from "./library-display-profile";
import { mergeKnowledgeBaseStores, storeBackupIsCoveredBy, type StoreMergeResult } from "./store-merge";
import {
  applyTaxonomyRepairToData,
  buildTaxonomyHealthFindings,
  type TaxonomyRepairPlan,
} from "./taxonomy-health";
import { TaxonomyHealthModal } from "./taxonomy-health-modal";
import { PortfolioTransferModal } from "./portfolio-modal";
import {
  acceptLegacyIndexSourceToData,
  applyLegacyIndexReviewToData,
  buildLegacyIndexReviewPlan,
  withLegacyIndexReviewSelection,
  type LegacyIndexReviewPlan,
} from "./legacy-index-review";
import { LegacyIndexReviewModal } from "./legacy-index-review-modal";
import {
  buildNoteOrganizerContextMenuDescriptor,
  MAX_NOTE_ORGANIZER_SELECTION_CANDIDATES,
  normalizeNoteOrganizerSelection,
  parseNoteOrganizerDrop,
  summarizeNoteOrganizerMembership,
  type NoteOrganizerBaseProjection,
  type NoteOrganizerMembershipSummary,
  type NoteOrganizerSelectedVaultItem,
  type NoteOrganizerSelectionSnapshot,
} from "./note-organizer-surfaces";
import { NoteMembershipModal } from "./note-membership-modal";
import {
  applyNoteOrganizerPlan,
  createNoteOrganizerPlan,
  MAX_NOTE_ORGANIZER_COLLECTION_TARGETS,
  MAX_NOTE_ORGANIZER_DIRECTIVES,
  MAX_NOTE_ORGANIZER_NOTES,
  type NoteOrganizerCollectionsDirective,
  type NoteOrganizerDirective,
  type NoteOrganizerFileFact,
  type NoteOrganizerPlan,
  type NoteOrganizerPrimaryDirective,
} from "./note-organizer";
import { organizerIndexPlacement, organizerIndexTrail } from "./note-organizer-index";
import { stageOrganizerCollectionCreations, validateOrganizerCollectionCreations, type OrganizerCollectionCreation } from "./note-organizer-collections";
import {
  createNoteOrganizerBatchHistoryToken,
  projectNoteOrganizerBatchTransition,
  type NoteOrganizerBatchHistoryDirection,
  type NoteOrganizerBatchHistoryToken,
} from "./note-organizer-history";
import {
  NoteOrganizerModal,
  type NoteOrganizerDraft,
  type NoteOrganizerSource,
  type OrganizerApplyResult,
  type OrganizerBaseOption,
  type OrganizerDestinationDraft,
  type OrganizerHeadingOption,
  type OrganizerPreparedPlan,
  type OrganizerPrimaryDraft,
  type OrganizerReviewRow,
  type OrganizerVaultNode,
} from "./note-organizer-modal";
import {
  createDefaultSyncRecoveryLocalState,
  describeConfigProfile,
  describePlatform,
  MAX_SYNC_RECOVERY_ARTIFACT_ENTRIES,
  parseSyncRecoveryLocalState,
  privacySafeBaseName,
  privacySafeReadOnlyReason,
  summarizeRecoveryArtifacts,
  summarizeSemanticHead,
  SYNC_RECOVERY_EXPORT_FOLDER,
  type ExternalReloadOutcome,
  type SyncRecoveryCenterSnapshot,
  type SyncRecoveryLocalState,
} from "./sync-recovery";
import { ClearDeviceLocalDataModal, SyncRecoveryCenterModal } from "./sync-recovery-modal";
import { renameCommandPrefix, SHORT_COMMAND_NAMES_KEY } from "./short-command-names";
import type { RecoveryRestoreIntent } from "./recovery-copy";
import { RecoveryCopyModal, pickRecoveryFile, type RecoveryApplyResult, type RecoveryDestination } from "./recovery-copy-modal";
import { discoverRecoveryCopies, loadRecoveryCopy, recoverySourceUnchanged, type RecoveryCandidate, type RecoveryHost } from "./recovery-discovery";
import {
  planUpdateAnnouncement,
  updateAnnouncementForVersion,
  type UpdateAnnouncement,
} from "./update-announcement";
import { UpdateAnnouncementModal } from "./update-announcement-modal";
import {
  boundVaultIdOf,
  createVaultRenameJournalForScope,
  parseVaultRenameJournal,
  vaultRenameAppendFits,
  type PendingVaultRename,
  type VaultRenameBlockedReason,
  type VaultRenameJournal,
  type VaultRenameScope,
} from "./vault-rename-journal";

/** A rename repair that must wait (identity, authority or path doubt): evidence stays, nothing retries. */
class VaultRenameReplayWaiting extends Error {}

/** Bound stable inactive projections by records, not an arbitrary base count. */
const MAX_INACTIVE_SEARCH_CACHED_RECORDS = 50_000;
const MAX_NOTE_ORGANIZER_MEMBERSHIP_CACHE_ENTRIES = 32;
const NOTE_ORGANIZER_INDICATOR_DEBOUNCE_MS = 100;
export const DEVICE_LOCAL_STATE_KEY = "ent-vault-command-center.device-state.v1";
export const SYNC_RECOVERY_LOCAL_STATE_KEY = "ent-vault-command-center.sync-recovery-state.v1";
/** Hoisted: sentence-case lint would lowercase these official names. The route is the real entry in the Sync & recovery center. */
export const REVIEW_KEPT_COPIES_ROUTE = "To review it, open Sync & recovery center and choose “Review kept copies…”. Keep the file; it is private and can hold exact paths.";
export const VAULT_RENAME_OVERFLOW_NOTICE = "Many notes were renamed while organization was still loading, more than this plugin can safely track. Automatic link repair for those renames is paused. Your notes were not changed. Before restarting Obsidian, run “Back up, export, or import…” and export “Same-vault recovery”.";
export const VAULT_RENAME_AMBIGUOUS_NOTICE = "A note was renamed while organization was still loading, and this plugin cannot tell for certain which note the old link meant (another note may now have its old name, or the renamed item is missing or is a different kind of item). To avoid linking the wrong note, it did not repair that rename. Your notes were not changed. Check that note's place in your organization.";
export const VAULT_RENAME_JOURNAL_KEY ="ent-vault-command-center.vault-rename-journal.v1";
export const KBCC_RETURN_NAVIGATION_STATE_KEY = "ent-vault-command-center.return-navigation.v1";
/** Inert key from an unreleased experiment; only explicit local-data cleanup may touch it. */
export const LEGACY_LIBRARY_IMAGE_PERMISSION_KEY = "ent-vault-command-center.library-images.v1";
const FOLLOW_UP_UNDO_WINDOW_MS = 5 * 60 * 1000;
const QUICK_APPEND_BASE_CHANGED_MESSAGE = "The active knowledge base changed. Reopen Quick Append before continuing.";
const QUICK_APPEND_SYNC_PENDING_MESSAGE = "Checking a synced update. Your text is still open; try again when the check finishes.";

/**
 * The single (root, filename prefix, kind) table for native clinical Library
 * sources. Live record identity and the deterministic startup repair pass must
 * agree here: two parallel if-chains that drift would make every startup
 * "repair" what the live scan had just classified, churning synced data.
 * Each caller keeps its own containment predicate — the live scan compares the
 * physical vault path, while repair normalizes a persisted path first.
 */
const CLINICAL_LIBRARY_SOURCES: ReadonlyArray<{ root: string; prefix: string; kind: RecordKind }> = [
  { root: PROCEDURE_ROOT, prefix: "Procedure - ", kind: "procedure" },
  { root: MEDICATION_ROOT, prefix: "Drug - ", kind: "medication" },
  { root: SYNDROME_ROOT, prefix: "Syndrome - ", kind: "syndrome" },
];

/**
 * Total order over a base's cached records. The first three keys are the
 * user-visible ordering; `path` is unique within a base and breaks every
 * remaining tie so a single-record incremental splice lands in exactly the
 * position a full rebuild-and-sort would have produced.
 */
function compareVaultRecords(left: VaultRecord, right: VaultRecord): number {
  return left.role.localeCompare(right.role)
    || (left.curriculumId || "ZZZ").localeCompare(right.curriculumId || "ZZZ", undefined, { numeric: true })
    || left.title.localeCompare(right.title)
    || (left.path < right.path ? -1 : left.path > right.path ? 1 : 0);
}

/** Nearest linked-folder ancestor, found by path depth rather than source count. */
function nearestLinkedIndexFolder(path: string, roots: ReadonlySet<string>): string {
  let candidate = normalizePath(path).replace(/^\/+|\/+$/gu, "");
  while (candidate.includes("/")) {
    candidate = candidate.slice(0, candidate.lastIndexOf("/"));
    if (roots.has(candidate)) return candidate;
  }
  return roots.has(INDEX_FOLDER_VAULT_ROOT) ? INDEX_FOLDER_VAULT_ROOT : "";
}

/** First index whose record does not sort before `record`. */
function recordInsertionIndex(records: readonly VaultRecord[], record: VaultRecord): number {
  let low = 0;
  let high = records.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    const candidate = records[middle];
    if (candidate && compareVaultRecords(candidate, record) < 0) low = middle + 1;
    else high = middle;
  }
  return low;
}

interface MarkdownOperationState {
  frontmatter: Record<string, unknown>;
  /** Newline-normalized body used only as a concurrent-edit guard. */
  body: string;
}

/**
 * Read the exact semantic frontmatter/body boundary used by a note transaction.
 * `processFrontMatter` does not return the text it wrote, so callers accept its
 * subsequent read as a rollback token only when the complete parsed mapping is
 * exactly the mapping produced by their callback and the body is unchanged.
 */
function markdownOperationState(content: string): MarkdownOperationState {
  const normalized = content.startsWith("\uFEFF") ? content.slice(1) : content;
  const lines = normalized.split(/\r\n|\n|\r/u);
  if (!/^---[ \t]*$/u.test(lines[0] ?? "")) {
    return { frontmatter: {}, body: lines.join("\n") };
  }
  const closingIndex = lines.findIndex((line, index) => index > 0 && /^(?:---|\.\.\.)[ \t]*$/u.test(line));
  if (closingIndex < 0) throw new Error("This note has malformed YAML frontmatter because the block is not closed.");
  let parsed: unknown;
  try {
    parsed = parseYaml(lines.slice(1, closingIndex).join("\n")) as unknown;
  } catch {
    throw new Error("This note has malformed YAML frontmatter that could not be parsed safely.");
  }
  if (parsed !== null && parsed !== undefined
    && (typeof parsed !== "object" || Array.isArray(parsed))) {
    throw new Error("This note has malformed YAML frontmatter that is not a property mapping.");
  }
  return {
    frontmatter: (parsed ?? {}) as Record<string, unknown>,
    body: lines.slice(closingIndex + 1).join("\n"),
  };
}

interface PluginDataLoadResult {
  recognizedStore: boolean;
  hasVaultId: boolean;
  identityNeedsWriteback: boolean;
  structuralRepairNeedsWriteback: boolean;
  remediationNeedsWriteback: boolean;
  /** True only when no persisted plugin payload existed at read time. */
  sourceWasMissing: boolean;
  sourceVersion: number;
  compatible: boolean;
  /** Validated pre-v14 view/history awaiting acceptance of an external store. */
  legacyDeviceState?: DeviceLocalPluginState;
  legacyDeviceStateHistoryTruncated?: boolean;
  legacyDeviceStateViewTruncated?: boolean;
}

type PluginDataRead = { value: unknown } | { error: unknown };

interface ExternalPluginDataCapture {
  /** Read by the pre-write check, not by Obsidian's own callback. */
  handed?: true;
  read: PluginDataRead;
  adapterWriteGeneration: number;
}

interface CorruptPrimaryGuard {
  path: string;
  /** `null` means data.json was absent when recovery inspected it. */
  expectedRaw: string | null;
}

type CorruptPrimaryInspection =
  | { kind: "preserved"; guard: CorruptPrimaryGuard }
  | { kind: "readable-replacement"; value: unknown }
  | { kind: "failed" };

/** Confidence in the envelope an external reload has accumulated so far. */
type ExternalReloadBaselineTrust = "none" | "fresh" | "legacy-provisional" | "identified";

/**
 * The complete result of resolving one drained capture.
 *
 * Every field is required and every branch of `resolveExternalCaptureOutcome`
 * returns a whole record, so a new branch cannot silently leave one unset. The
 * two shipped data-loss bugs on this path were both a branch that forgot to
 * assign one of these when they were mutable variables scoped outside the loop.
 */
interface ExternalCaptureOutcome {
  /** Always the resolved capture, whichever branch ran. */
  capture: ExternalPluginDataCapture;
  /** Accumulates across the batch; the object `this.store` now aliases. */
  workingStore: PluginStore;
  /** Accumulates across the batch. */
  baselineTrust: ExternalReloadBaselineTrust;
  /** Never true at the same time as a non-empty `blockingWarning`. */
  compatible: boolean;
  needsWriteback: boolean;
  blockingWarning: string;
  /** Last compatible accumulated state still owed a rescue write, else null. */
  rescueStore: PluginStore | null;
  /** "continue" skips this capture's record-cache invalidation. */
  control: "continue" | "proceed";
}

/** Which envelope survived a capture that parsed cleanly, and at what trust. */
interface ExternalStoreAdoption {
  workingStore: PluginStore;
  baselineTrust: ExternalReloadBaselineTrust;
  needsWriteback: boolean;
}

interface RejectedSemanticAttempt {
  revision: number;
  head: string;
  hash: string;
  lineage: string[];
}

interface SemanticRevisionPlan {
  semanticHash: string;
  rejected: RejectedSemanticAttempt[];
  nextRevision: number;
  parentHead: string;
}

interface PreparedNoteOrganizerCommit {
  readonly kind: "knowledge-base-command-center-prepared-note-organizer";
  readonly plan: Readonly<NoteOrganizerPlan>;
  readonly fileIdentities: ReadonlyArray<{ readonly path: string; readonly file: TFile }>;
  readonly indexFileIdentities: ReadonlyArray<{ path: string; file: TFile; mtime: number; size: number }>;
  consumed: boolean;
}

type RequiredUndoBatchOperationLabel = "Note Organizer" | "portfolio import" | "multi-base change";

function requiredUndoBatchSubject(operationLabel: RequiredUndoBatchOperationLabel): string {
  if (operationLabel === "Note Organizer") return "The Note Organizer change";
  if (operationLabel === "portfolio import") return "The portfolio import";
  return "The multi-base change";
}

function requiredUndoBatchUndoLabel(operationLabel: RequiredUndoBatchOperationLabel): string {
  if (operationLabel === "portfolio import") return "Portfolio";
  if (operationLabel === "Note Organizer") return operationLabel;
  return "Multi-base change";
}

interface NoteOrganizerFileFactContext {
  readonly ownerIdsByPath: ReadonlyMap<string, readonly string[]>;
  readonly subjectById: ReadonlyMap<string, PortableSubjectDefinition>;
  readonly groupTitleById: ReadonlyMap<string, string>;
  readonly directPaths: Set<string>;
  readonly excludedPaths: Set<string>;
}

class ExternalSettingsSupersededError extends Error {}
class CorruptPrimarySupersededError extends Error {}
class StartupPrimarySupersededError extends Error {}
class SemanticConflictRescueError extends Error {}

/** Refused writes in one Sync reload before KBCC stops writing over a file that something keeps replacing. */
const UNREAD_PRIMARY_LIMIT = 3;

/** data.json could not be read, or a damaged one could not be copied: nothing was written. */
class UncheckedPrimaryError extends Error {}

/**
 * Preserve the original error type while recording that saveData was never
 * entered. Callers that own a wider transaction can then restore memory
 * without publishing a false compensating write or poisoning the App-wide
 * persistence barrier. A WeakSet avoids changing externally observed errors.
 */
const primaryStoreWriteNotAttemptedErrors = new WeakSet<object>();

function markPrimaryStoreWriteNotAttempted(error: unknown): unknown {
  const marked = error !== null && (typeof error === "object" || typeof error === "function")
    ? error
    : new Error(errorMessage(error));
  primaryStoreWriteNotAttemptedErrors.add(marked);
  return marked;
}

function primaryStoreWriteWasNotAttempted(error: unknown): boolean {
  return error !== null
    && (typeof error === "object" || typeof error === "function")
    && primaryStoreWriteNotAttemptedErrors.has(error);
}

const APP_WRITE_BARRIER_KEY = Symbol.for("knowledge-base-command-center.adapter-write-barrier.v1");

interface AppWriteBarrier {
  generation: number;
  /** Adapter writes from every live/replaced instance. */
  tail: Promise<void>;
  /** Complete logical transactions, including any compensating write. */
  logicalTail: Promise<void>;
  /** Sticky for the App lifetime; only a full Obsidian restart clears it. */
  uncertainty: { message: string; at: number } | null;
  /** Synchronous, App-lifetime claims prevent replacement instances racing. */
  updateAnnouncementClaims: Set<string>;
  activeUpdateAnnouncementVersion: string | null;
  /** Active-base IDs already offered legacy membership review in this App session. */
  legacyIndexReviewClaims: Set<string>;
  /** Prevent replacement instances from opening two review modals at once. */
  activeLegacyIndexReviewBaseId: string | null;
  /** Generation of the plugin instance that owns the App-wide Note Organizer. */
  activeNoteOrganizerGeneration: number | null;
}

export type { KnowledgeBaseSearchSource } from "./search";

export interface KnowledgeBaseSearchOptions {
  isCancelled?: () => boolean;
  limit?: number;
  yieldEvery?: number;
  baseIds?: readonly string[];
  libraryId?: string;
  collectionId?: string;
  availability?: "all" | "linked" | "placeholders";
  linkedFirst?: boolean;
}

export interface CatalogPlacementTarget {
  headingId?: string;
  /**
   * Layout-global unique node id of a subheading at any depth under the
   * heading. Deep targets keep the same flat shape: the owning top-level
   * heading is resolved by recursive containment when headingId is absent.
   */
  subheadingId?: string;
  headingTitle?: string;
}

/**
 * Identity fence captured when a fixed Library creation form opens. Local
 * label edits may keep using the form, but a base/data/Sync replacement may
 * not create a Markdown file against a different organization authority.
 */
export interface LibraryKnowledgeNoteCreationPolicy {
  openedData: PluginData;
  openedBaseId: string;
  openedDataEpoch: number;
  openedExternalChangeGeneration: number;
}

/** Exact dry-run token required before Index diagnostics may repair live data. */
export interface IndexRepairPreview {
  prunedPaths: string[];
  otherFixCount: number;
  fingerprint: string;
}

/** Visit every layout node — headings and nested subheadings at all depths. */
function forEachLayoutNode(
  headings: readonly LayoutHeading[],
  visit: (node: LayoutHeading | LayoutSubheading) => void,
): void {
  const visitNode = (node: LayoutHeading | LayoutSubheading): void => {
    visit(node);
    for (const child of childSubheadings(node)) visitNode(child);
  };
  for (const heading of headings) visitNode(heading);
}

/** Depth-first lookup of a nested subheading; node ids are layout-global unique. */
function findSubheadingAtAnyDepth(nodes: readonly LayoutSubheading[], id: string): LayoutSubheading | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const nested = findSubheadingAtAnyDepth(childSubheadings(node), id);
    if (nested) return nested;
  }
  return undefined;
}

/**
 * Ancestor chain (outermost first, target last) of a nested subheading, or
 * null when the id is not present at any depth.
 */
function findSubheadingChain(nodes: readonly LayoutSubheading[], id: string): LayoutSubheading[] | null {
  for (const node of nodes) {
    if (node.id === id) return [node];
    const nested = findSubheadingChain(childSubheadings(node), id);
    if (nested) return [node, ...nested];
  }
  return null;
}

/** Whether any node at any depth of the layout carries the given id. */
function layoutNodeIdExists(headings: readonly LayoutHeading[], id: string): boolean {
  let exists = false;
  forEachLayoutNode(headings, (node) => { exists ||= node.id === id; });
  return exists;
}

export interface QuickEntryPlaceholderInput {
  title: string;
  group: string;
  parentPath?: string;
}

export interface LibraryDefinitionInput {
  name: string;
  singularName: string;
  icon: string;
}

export type LibraryRemovalDestination = "unassigned" | "index" | { libraryId: string };

export { LIBRARY_ICON_IDS } from "./library-icons";

interface KnowledgeBaseSearchVaultSnapshot {
  files: readonly TFile[];
  filesByPath: ReadonlyMap<string, TFile>;
  clinicalProposalFiles: readonly TFile[];
  frontmatterByPath: ReadonlyMap<string, Record<string, unknown>>;
  generation: number;
}

export default class EntVaultCommandCenterPlugin extends Plugin {
  data: PluginData = cloneJsonValue(DEFAULT_DATA);
  private store: PluginStore = createDefaultStore(this.data);
  private committedStoreSnapshot: PluginStore | null = null;
  /** Safe in-memory rollback point even while a missing data.json is uncommitted. */
  private rollbackStoreSnapshot: PluginStore | null = null;
  private saveQueue: Promise<void> = Promise.resolve();
  private directSaveTransactionQueue: Promise<void> = Promise.resolve();
  private appWriteBarrier: AppWriteBarrier | null = null;
  private appReadBarrier: Promise<void> = Promise.resolve();
  private appWriteGeneration = 0;
  private activeLogicalOperationDepth = 0;
  private unloaded = false;
  private adapterWriteGeneration = 0;
  private externalChangeGeneration = 0;
  private baseOperationBusy = false;
  private dataTransactionBusy = false;
  private directSaveBusyCount = 0;
  private externalReloadBusy = false;
  private externalReloadPending = false;
  private externalReloadPromise: Promise<void> | null = null;
  private externalReloadCaptures: Array<Promise<ExternalPluginDataCapture>> = [];
  private retainedExternalSettingsPayload: unknown = null;
  /** Sticky until restart: an unrescued semantic conflict must never auto-resume adoption. */
  private semanticConflictRescueFailed = false;
  /** Sticky until restart: data.json may contain a write whose compensation is unproven. */
  private persistenceUncertain = false;
  /** A save was recorded as rejected because its read-back failed; no compensating write may follow until a save is confirmed. */
  private unconfirmedSaveRecorded = false;
  /** Canonical text of the data.json KBCC last took in, or wrote and read back; null when there was none. */
  private knownPrimary: string | null = null;
  /** The store last handed to saveData. It may be on disk even when that save could not be confirmed. */
  private attemptedPrimary: unknown = null;
  /** Exact text of an unreadable data.json that is KBCC's own cut-short write or already has a kept copy. */
  private tornPrimary: string | null = null;
  /** Another device's file that the startup write replaced; merged once startup has a baseline. */
  private replacedAtStartup: { value: unknown } | null = null;
  /** Unread files found by the current Sync reload's own writes. */
  private previousPrimary: string | null = null;
  private deferredReloadCount = 0;
  // A newer-version or unreadable file still to be put back; outlives the reload that found it.
  private owedRestore: { outcome: ExternalCaptureOutcome; own: Set<string> } | null = null;
  private unreadRefusalCount = 0;
  private unreadPrimaryRounds = 0;
  /** Obsidian is quitting or hidden, so a refusal message may never be seen. */
  private leaving = false;
  /** Exact .bak text this instance last wrote and the Sync generation it was written under; never proof that a kept copy exists. */
  private ownBackupWrite: { text: string; generation: number } | null = null;
  private lastConflictRescueStore = "";
  private lastConflictRescueContent = "";
  private lastConflictRescuePath = "";
  private deviceLocalState: DeviceLocalPluginState | null = null;
  private deviceLocalStateLoaded = false;
  /**
   * True when the stored device-local value was written by a newer envelope or
   * binding version. The raw value stays untouched, history runs empty, and no
   * device-local write may replace it until the explicit Clear command.
   */
  private deviceLocalFutureVersionRetained = false;
  /**
   * Semantic fingerprint each base's live Undo/Redo pair was last verified or
   * built against. Set by the verified attach and by the local-state builder;
   * applyHistory compares the live payload with it before touching any stack.
   */
  private historyBindingByBase = new Map<string, string>();
  /** Exact causal identity reserved by a required-Undo preflight for the next semantic write. */
  private preparedRequiredUndoCommit: PendingRequiredUndoCommit | null = null;
  /** Exact causal identity reserved by an Undo/Redo transition preflight. */
  private preparedHistoryTransitionCommit: PendingHistoryTransitionCommit | null = null;
  /** Keeps generic post-commit local persistence from erasing a staged multi-base batch. */
  private stagedRequiredUndoBatchCommit: PendingRequiredUndoBatchCommit | null = null;
  /** User-facing owner of the staged batch; restart recovery intentionally falls back to a generic label. */
  private stagedRequiredUndoBatchOperationLabel: RequiredUndoBatchOperationLabel = "multi-base change";
  /** Sticky until restart after the explicit privacy reset. */
  private deviceLocalPersistenceSuppressed = false;
  private syncRecoveryLocalState: SyncRecoveryLocalState = createDefaultSyncRecoveryLocalState();
  private syncRecoveryLocalStateLoaded = false;
  /** Saves that may have reached data.json before their promise rejected. */
  private rejectedSemanticAttemptsByBase = new Map<string, RejectedSemanticAttempt[]>();
  private dataEpoch = 0;
  /** UI ownership: local object replacements and meaningful settled external changes. */
  private surfaceEpoch = 0;
  /** Only settled semantic reloads invalidate an already prepared Organizer review. */
  private organizerReviewGeneration = 0;
  private operationIdleResolvers: Array<() => void> = [];
  private refreshTimer: number | null = null;
  /** Window that created the pending refresh timer; timer IDs are per-window. */
  private refreshTimerWindow: Window | null = null;
  private searchGeneration = 0;
  /** Candidate-projection token; search restarts and note-candidate freshness are separate duties. */
  private vaultNoteGeneration = 0;
  private knowledgeBaseSearchVaultSnapshot: KnowledgeBaseSearchVaultSnapshot | null = null;
  private recordsCacheByBase = new Map<string, VaultRecord[]>();
  /** Stable search-only projections are bounded by retained records across bases. */
  private inactiveSearchRecordsCache = new Map<string, VaultRecord[]>();
  private inactiveSearchCachedRecordCount = 0;
  /**
   * Path → record for the same projection held in `recordsCacheByBase` (or the
   * retained inactive-search projection). Bulk operations look up hundreds of
   * paths in one synchronous transaction, so the membership test and the
   * record itself must both be O(1); a linear `getRecords().find` per item made
   * those loops quadratic.
   */
  private recordsByPathCacheByBase = new Map<string, Map<string, VaultRecord>>();
  private librarySubjectCountsCacheByBase = new Map<string, ReadonlyMap<string, number>>();
  private referencedPathsCacheByBase = new Map<string, Set<string>>();
  private excludedPathsCacheByBase = new Map<string, Set<string>>();
  private legacyIndexReviewPlanCache: {
    baseId: string;
    records: VaultRecord[];
    plans: LegacyIndexReviewPlan[];
  } | null = null;
  /** Small per-path LRU of active-note/all-base projections for one data generation. */
  private readonly noteOrganizerMembershipSummaryCache = new Map<string, {
    activeBaseId: string;
    generation: number;
    summary: NoteOrganizerMembershipSummary;
  }>();
  private readonly noteOrganizerIndicators = new Map<MarkdownView, {
    membershipElement: HTMLElement;
    returnElement: HTMLElement;
  }>();
  private noteOrganizerIndicatorTimer: number | null = null;
  private noteOrganizerIndicatorTimerWindow: Window | null = null;
  private kbccReturnNavigationState: KbccReturnNavigationState | null = null;
  private kbccReturnNavigationStateLoaded = false;
  private kbccReturnPersistenceWarningShown = false;
  private activeNoteOrganizerModal: NoteOrganizerModal | null = null;
  private readonly preparedNoteOrganizerCommits = new WeakSet<PreparedNoteOrganizerCommit>();
  private noteOrganizerBatchHistory: NoteOrganizerBatchHistoryToken | null = null;
  private recordLinkIndex = new Map<string, VaultRecord>();
  private recordLinkIndexBaseId = "";
  /** Reverse edges (target to sources), built lazily and then patched per source. */
  private backlinkIndex: Map<string, string[]> | null = null;
  /** Forward edges (source to targets) used to patch one source without a graph rescan. */
  private backlinkForward = new Map<string, string[]>();
  /** Sources whose edges may have changed since their last patch. */
  private backlinkDirty = new Set<string>();
  /** The resolvedLinks object the index was built from; a different object forces a rebuild. */
  private backlinkGraph: object | null = null;
  /** Per-file resolves applied since the last global `resolved` (an "accounted" cycle). */
  private backlinkResolvesSinceResolved = 0;
  private refreshShouldInvalidateRecords = false;
  /**
   * Session overlay applied only to persisted path references while the durable
   * all-base rename repair waits behind Sync or another operation. Failed
   * repairs intentionally retain their overlay so search never resurrects the
   * old path from stale plugin data.
   */
  private pendingVaultRenames: PendingVaultRename[] = [];
  /** Parsed journal may belong to an established identity still arriving through Sync. */
  private retainedVaultRenameJournal: VaultRenameJournal | null = null;
  private vaultRenameJournalLoaded = false;
  /** A missing-primary start (or a persisted bootstrap journal) is still waiting for final authority. */
  private renameBootstrapEpisode = false;
  /** Vault identity of the device profile present at startup: a constraint on rename binding. */
  private retainedProfileVaultId: string | null = null;
  /** Identity of the compatible primary loaded from disk at startup (persisted, not merely arrived). */
  private startupPersistedVaultId: string | null = null;
  /** Foreign/read-only/blocked state hit the bound: further events are refused, not stored. */
  private vaultRenameSessionOverflow = false;
  /** Entries restored from a journal rather than observed against the current capture. */
  private readonly journalOriginRenames = new WeakSet<PendingVaultRename>();
  /** Number of pending-prefix entries known to be present in localStorage. */
  private journaledVaultRenameCount = 0;
  /** Malformed recovery authority is never discarded or silently reopened writable. */
  private vaultRenameJournalWarning = "";
  private vaultRenameRepairQueue: Promise<void> = Promise.resolve();
  private lastFollowUpUndo: { expiresAt: number; file: TFile; undo: FollowUpUndoMetadata } | null = null;
  private readonly libraryCommandNames = new Map<string, string>();
  private settingsTab: EntCommandCenterSettingsTab | null = null;
  /** KBCC's own command objects as the host returned them, by id (T33). */
  private readonly ownCommands = new Map<string, Command>();
  private shortCommandNames = false;
  private updateAnnouncementHandled = false;
  private activeUpdateAnnouncementModal: UpdateAnnouncementModal | null = null;
  private activeLegacyIndexReviewModal: LegacyIndexReviewModal | null = null;
  private activeLegacyIndexReviewBaseId = "";
  dataCompatibilityWarning = "";

  override addCommand(command: Command): Command {
    const added = super.addCommand(command);
    this.ownCommands.set(added?.id, added);
    renameCommandPrefix(added, this.manifest.name, this.shortCommandNames);
    return added;
  }

  getShortCommandNames(): boolean { return this.shortCommandNames; }

  /** Show "KBCC: …" instead of the long public name in the command list, on this device. */
  setShortCommandNames(on: boolean): void {
    this.shortCommandNames = on;
    for (const command of this.ownCommands.values()) renameCommandPrefix(command, this.manifest.name, on);
    try {
      this.app.saveLocalStorage?.(SHORT_COMMAND_NAMES_KEY, on || null);
    } catch {
      // Still applied for this session; only the next start falls back to off.
      console.warn("KBCC could not save Short command names on this device");
    }
  }

  newTabButtons!: NewTabButtons;

  async onload(): Promise<void> {
    try {
      this.shortCommandNames = this.app.loadLocalStorage?.(SHORT_COMMAND_NAMES_KEY) === true;
    } catch {
      this.shortCommandNames = false;
    }
    this.activateAppWriteBarrier();
    this.loadSyncRecoveryLocalState();
    this.loadVaultRenameJournal();
    const initialLoad = await this.loadPluginData();
    this.newTabButtons = new NewTabButtons(this.app, {
      openMain: () => this.run(() => this.activateView()),
      openQuickEntry: () => {
        const currentPath = this.app.workspace.getActiveFile()?.path;
        void this.withView((view) => view.openQuickEntry(currentPath));
      },
    });
    this.newTabButtons.load();
    this.register(() => this.newTabButtons.stop());
    if (this.activateVaultRenameJournalForCurrentStore()) this.schedulePendingVaultRenameRepairs();
    this.registerView(VIEW_TYPE, (leaf) => new EntVaultCommandCenterView(leaf, this));
    this.registerHoverLinkSource("ent-vault-command-center", {
      display: "Knowledge Base Command Center",
      defaultMod: false,
    });

    this.addRibbonIcon("library-big", "Open knowledge base command center", () => this.run(() => this.activateView()));
    this.addRibbonIcon("zap", "Open quick entry", () => {
      const currentPath = this.app.workspace.getActiveFile()?.path;
      void this.withView((view) => view.openQuickEntry(currentPath));
    });
    this.addCommand({ id: "open-workspace", name: "Open main page", icon: "library-big", callback: () => this.run(() => this.activateView()) });
    this.addCommand({ id: "open-inbox", name: "Open inbox", icon: "inbox", callback: () => void this.withView((view) => view.openMainTab("inbox")) });
    this.addCommand({ id: "open-index", name: "Open index", icon: "library", callback: () => void this.withView((view) => view.openMainTab("curriculum")) });
    this.addCommand({ id: "run-setup-again", name: "Run setup again…", icon: "settings-2", callback: () => this.runSetupAgain() });
    this.addCommand({ id: "add-or-create", name: "Add or create…", icon: "circle-plus", callback: () => void this.withView((view) => view.openAddActions()) });
    this.addCommand({ id: "manage-knowledge-index", name: "Manage index…", icon: "library", callback: () => void this.withView((view) => view.openIndexManager()) });
    this.addCommand({
      id: "organize-vault-notes",
      name: "Organize notes…",
      icon: "network",
      callback: () => this.openNoteOrganizer(),
    });
    this.addCommand({
      id: "organize-current-note",
      name: "Organize this note…",
      icon: "network",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!this.noteOrganizerFileIsSelectable(file)) return false;
        if (!checking && file) this.openNoteOrganizer([file.path], "command");
        return true;
      },
    });
    this.addCommand({
      id: "show-current-note-memberships",
      name: "Where is this note organized?",
      icon: "list-tree",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!this.noteOrganizerFileIsSelectable(file)) return false;
        if (!checking && file) this.openNoteOrganizerMembership(file.path);
        return true;
      },
    });
    this.addCommand({
      id: "undo-last-note-organizer-batch",
      name: "Undo last organizer batch (all affected bases)",
      icon: "undo-2",
      checkCallback: (checking) => {
        if (!this.canUndoNoteOrganizerBatch()) return false;
        if (!checking) this.run(() => this.undoNoteOrganizerBatch());
        return true;
      },
    });
    this.addCommand({
      id: "redo-last-note-organizer-batch",
      name: "Redo last organizer change",
      icon: "redo-2",
      checkCallback: (checking) => {
        if (!this.canRedoNoteOrganizerBatch()) return false;
        if (!checking) this.run(() => this.redoNoteOrganizerBatch());
        return true;
      },
    });
    this.registerNoteOrganizerContextMenus();
    this.addCommand({ id: "open-placeholder-resolution-queue", name: "Show imported topics without notes", icon: "file-question", callback: () => this.openPlaceholderResolutionQueue() });
    this.addCommand({ id: "resolve-next-imported-placeholder", name: "Create or link the next imported topic…", icon: "list-start", callback: () => void this.withView((view) => view.startResolveNextPlaceholder()) });
    this.addCommand({
      id: "review-legacy-index-source",
      name: "Review folder that adds notes automatically…",
      icon: "folder-sync",
      checkCallback: (checking) => {
        if (!this.hasLegacyIndexSource()) return false;
        if (!checking) this.openLegacyIndexReview();
        return true;
      },
    });
    this.addCommand({ id: "open-taxonomy-health", name: "Check names and structure for problems", icon: "search-check", callback: () => new TaxonomyHealthModal(this).open() });
    this.addCommand({ id: "open-sync-recovery-center", name: "Check sync and backup status", icon: "shield-check", callback: () => new SyncRecoveryCenterModal(this).open() });
    const currentUpdateAnnouncement = updateAnnouncementForVersion(this.manifest.version);
    if (currentUpdateAnnouncement) {
      this.addCommand({
        id: "open-whats-new",
        name: "Open what’s new",
        icon: "sparkles",
        callback: () => this.openCurrentUpdateAnnouncement(currentUpdateAnnouncement),
      });
    }
    this.addCommand({
      id: "clear-device-local-data",
      name: "Clear device-local data…",
      icon: "trash-2",
      callback: () => new ClearDeviceLocalDataModal(this).open(),
    });
    this.addCommand({ id: "new-knowledge-base", name: "New knowledge base…", icon: "book-plus", callback: () => new CreateKnowledgeBaseModal(this).open() });
    this.addCommand({ id: "switch-knowledge-base", name: "Switch knowledge base…", icon: "arrow-left-right", callback: () => new ManageKnowledgeBasesModal(this).open() });
    this.addCommand({ id: "manage-knowledge-bases", name: "Manage knowledge bases…", icon: "book-copy", callback: () => new ManageKnowledgeBasesModal(this).open() });
    this.addCommand({ id: "manage-libraries", name: "Manage libraries…", icon: "book-open", callback: () => new ManageLibrariesModal(this, () => void this.refreshViews()).open() });
    this.addCommand({ id: "export-import-center", name: "Back up, export, or import…", icon: "archive", callback: () => void this.withView((view) => view.openPortabilityCenter()) });
    this.addCommand({ id: "portfolio-transfer-center", name: "Export or import several knowledge bases…", icon: "package", callback: () => new PortfolioTransferModal(this).open() });
    this.addCommand({ id: "create-knowledge-note", name: "Create note…", icon: "file-plus-2", callback: () => void this.withView((view) => {
      if (this.isClinicalMode()) view.startCreateKnowledgeNote();
      else view.openQuickCreateNoteForm();
    }) });
    this.addCommand({
      id: "attach-file-to-current-note",
      name: "Attach file to current note…",
      icon: "paperclip",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!(file instanceof TFile)
          || file.extension.toLocaleLowerCase() !== "md"
          || isImmutableSourcePath(file.path)
          || this.app.vault.getAbstractFileByPath(file.path) !== file
          || this.isDataReadOnly()) return false;
        if (!checking) this.openAttachmentImport(file);
        return true;
      },
    });
    const quickEntryHandlers = {
      openHub: () => {
        const currentPath = this.app.workspace.getActiveFile()?.path;
        void this.withView((view) => view.openQuickEntry(currentPath));
      },
      createSubject: () => void this.withView((view) => view.startQuickCreatePlaceholder()),
      createHeading: () => void this.withView((view) => view.startQuickCreateHeading()),
      createSubheading: () => void this.withView((view) => view.startQuickCreateSubheading()),
      createNote: () => void this.withView((view) => view.startQuickCreateNote()),
      addCurrentNote: () => {
        const currentPath = this.app.workspace.getActiveFile()?.path;
        void this.withView((view) => view.startQuickAddCurrentNote(currentPath));
      },
      addExistingNote: () => void this.withView((view) => view.startQuickAddExistingNote()),
      appendCurrentNote: () => this.openQuickAppendCurrentNote(),
      appendExistingNote: () => this.openQuickAppendExistingNote(),
    };
    for (const command of createQuickEntryCommands(quickEntryHandlers)) this.addCommand(command);

    for (const action of MAIN_PAGE_PROTOCOL_ACTIONS) {
      this.registerObsidianProtocolHandler(action, (parameters) => {
        if (!privacySafeFixedActionRequest(parameters, action)) return;
        this.run(() => this.activateView());
      });
    }
    for (const action of QUICK_ENTRY_PROTOCOL_ACTIONS) {
      this.registerObsidianProtocolHandler(action, (parameters) => {
        // Only Obsidian's intrinsic action field is accepted. Any query field
        // fails closed, so URLs cannot prefill or execute an entry.
        if (!privacySafeQuickEntryRequest(parameters).openHub) return;
        const currentPath = this.app.workspace.getActiveFile()?.path;
        void this.withView((view) => view.openQuickEntry(currentPath));
      });
    }
    for (const action of QUICK_ENTRY_FOCUSED_PROTOCOL_ACTIONS) {
      this.registerObsidianProtocolHandler(action, (parameters) => {
        if (!privacySafeFixedActionRequest(parameters, action)) return;
        runQuickEntryFocusedProtocolAction(action, quickEntryHandlers);
      });
    }
    for (const action of QUICK_APPEND_PROTOCOL_ACTIONS) {
      this.registerObsidianProtocolHandler(action, (parameters) => {
        if (!privacySafeFixedActionRequest(parameters, action)) return;
        if (action === "kbcc-quick-append-current") this.openQuickAppendCurrentNote();
        else this.openQuickAppendExistingNote();
      });
    }
    for (const action of ATTACHMENT_PROTOCOL_ACTIONS) {
      this.registerObsidianProtocolHandler(action, (parameters) => {
        if (!privacySafeFixedActionRequest(parameters, action)) return;
        this.openPrivacySafeAttachmentImportCurrentNote();
      });
    }
    this.addCommand({
      id: "undo-last-quick-append",
      name: "Quick append: Undo last note append",
      icon: "undo-2",
      checkCallback: (checking) => {
        if (!this.canUndoLastFollowUpAppend()) return false;
        if (!checking) this.run(() => this.undoLastFollowUpAppend());
        return true;
      },
    });
    this.addCommand({
      id: "create-topic-proposal",
      name: "Create topic proposal in inbox",
      icon: "inbox",
      checkCallback: (checking) => {
        if (!this.isClinicalMode()) return false;
        if (!checking) void this.withView((view) => view.startCreateProposal());
        return true;
      },
    });
    this.addCommand({
      id: "add-current-note-to-collection",
      name: "Add current note to a collection",
      icon: "folder-input",
      callback: () => {
        const path = this.app.workspace.getActiveFile()?.path;
        void this.withView((view) => view.startAddCurrentNote(path));
      },
    });
    this.addCommand({
      id: "promote-active-topic-proposal",
      name: "Promote active topic proposal…",
      icon: "arrow-big-up",
      checkCallback: (checking) => {
        if (!this.isClinicalMode()) return false;
        const file = this.app.workspace.getActiveFile();
        const proposal = file ? this.getRecord(file.path) : null;
        if (proposal?.role !== "proposal") return false;
        if (!checking) void this.withView((view) => view.startPromoteProposal(proposal));
        return true;
      },
    });
    this.addCommand({
      id: "edit-active-canonical-placement",
      name: "Edit active canonical topic placement…",
      icon: "move",
      checkCallback: (checking) => {
        if (!this.isClinicalMode() || !this.data.settings.enableAdvancedCanonicalActions) return false;
        const file = this.app.workspace.getActiveFile();
        const topic = file ? this.getRecord(file.path) : null;
        if (topic?.role !== "canonical") return false;
        if (!checking) void this.withView((view) => view.startEditCanonicalPlacement(topic));
        return true;
      },
    });
    this.addCommand({
      id: "create-canonical-topic-advanced",
      name: "Create canonical topic (advanced)…",
      icon: "badge-plus",
      checkCallback: (checking) => {
        if (!this.isClinicalMode() || !this.data.settings.enableAdvancedCanonicalActions) return false;
        if (!checking) void this.withView((view) => view.startCreateCanonical());
        return true;
      },
    });
    this.addCommand({
      id: "undo-personal-organization",
      name: "Undo last organization change in this base",
      icon: "undo-2",
      checkCallback: (checking) => {
        if (this.data.undoStack.length === 0) return false;
        if (!checking) this.run(() => this.undo());
        return true;
      },
    });
    this.addCommand({
      id: "redo-personal-organization",
      name: "Redo last organization change",
      icon: "redo-2",
      checkCallback: (checking) => {
        if (this.data.redoStack.length === 0) return false;
        if (!checking) this.run(() => this.redo());
        return true;
      },
    });
    this.syncLibraryCommands();

    this.settingsTab = new EntCommandCenterSettingsTab(this.app, this);
    this.addSettingTab(this.settingsTab);
    // Registration happens once at plugin load, while the active index profile
    // can later change between generic and ENT presets. The view itself also
    // works for generic notes by falling back to their folder grouping.
    try {
      this.registerBasesView(ENT_HIERARCHY_BASES_VIEW_TYPE, {
        name: "Knowledge hierarchy",
        icon: "folder-tree",
        factory: (controller, containerEl) => new EntHierarchyBasesView(
          controller,
          containerEl,
          (file) => this.openFile(file),
        ),
        options: () => hierarchyBasesViewOptions(),
      });
    } catch (error) {
      console.warn("Knowledge Base Command Center: custom Bases view unavailable", error);
    }

    let layoutReadyHandled = false;
    this.app.workspace.onLayoutReady(() => {
      // Obsidian can finish layout after a plugin replacement has already
      // unloaded this instance. Do not attach listeners that the old instance
      // can no longer own or dispose.
      if (this.unloaded || layoutReadyHandled) return;
      layoutReadyHandled = true;
      const refreshVaultProjectionAfterReadinessBoundary = (): void => {
        // A restored Command Center view can build its record projection while
        // Obsidian is still populating the vault. Drop that startup snapshot at
        // both readiness boundaries, then reload a restored hub if one is open.
        this.invalidateRecordCache();
        if (this.app.workspace.getLeavesOfType(VIEW_TYPE).length > 0) this.scheduleRefresh(false);
        this.syncNoteOrganizerIndicators();
      };
      this.registerEvent(this.app.metadataCache.on("changed", (file) => {
        // Backlinks include the whole vault, including notes outside the configured
        // index. Only this source's edges can have changed, and Obsidian may update
        // resolvedLinks after this event, so the source is re-read lazily and again
        // by the per-file `resolve` event below.
        this.markBacklinkSourceDirty(file.path);
        // A title or ID edit changes placeholder candidates without adding a file,
        // so the candidate token advances for every metadata change.
        this.vaultNoteGeneration += 1;
        const relevantToABase = this.invalidateRecordCachesForPath(file.path, { file });
        // Global search restarts only when the edit can change a result. A clinical
        // base discovers topic proposals anywhere, so irrelevance cannot be proved there.
        if (relevantToABase || this.getKnowledgeBases().some((entry) => entry.data.settings.workspaceMode === "ent-clinical")) {
          this.invalidateKnowledgeBaseSearchSnapshot();
        }
        if (relevantToABase) this.scheduleRefresh(false);
        // Outside notes can still change the inspector's external backlinks and
        // placeholder candidates, so the open view refreshes.
        else if (this.app.workspace.getLeavesOfType(VIEW_TYPE).length > 0) {
          this.scheduleRefresh(false);
        }
      }));
      // Initial vault discovery does not have to emit a normal create/change
      // event for every file. `resolved` is the final metadata-inventory fence
      // and repairs a projection built from any earlier partial inventory.
      this.registerEvent(this.app.metadataCache.on("resolve", (file) => {
        // The per-file link resolution can follow `changed`; apply its final edges.
        this.backlinkResolvesSinceResolved += 1;
        if (this.patchBacklinkSource(file.path)
          && this.app.workspace.getLeavesOfType(VIEW_TYPE).length > 0) this.scheduleRefresh(false);
      }));
      let initialMetadataResolutionHandled = false;
      this.registerEvent(this.app.metadataCache.on("resolved", () => {
        if (initialMetadataResolutionHandled) {
          // Obsidian fires `resolved` again after later modifications. When the
          // per-file resolves of this cycle were already applied, keep the targeted
          // cache and settle any remaining dirty sources; otherwise this is a coarse
          // fallback and the visible backlinks must consume a rebuilt graph.
          const hadIndex = this.backlinkIndex !== null;
          const accounted = hadIndex
            && (this.backlinkResolvesSinceResolved > 0 || this.backlinkDirty.size > 0)
            && this.backlinkGraph === this.app.metadataCache.resolvedLinks;
          this.backlinkResolvesSinceResolved = 0;
          if (accounted) {
            // `changed` and `resolve` already scheduled the redraw for these sources.
            for (const source of [...this.backlinkDirty]) {
              this.backlinkDirty.delete(source);
              this.patchBacklinkSource(source);
            }
            return;
          }
          this.backlinkIndex = null;
          if (hadIndex && this.app.workspace.getLeavesOfType(VIEW_TYPE).length > 0) this.scheduleRefresh(false);
          return;
        }
        initialMetadataResolutionHandled = true;
        this.backlinkResolvesSinceResolved = 0;
        refreshVaultProjectionAfterReadinessBoundary();
      }));
      this.registerEvent(this.app.vault.on("create", (file) => {
        if (file instanceof TFolder) {
          this.legacyIndexReviewPlanCache = null;
          if (this.hasLegacyIndexSource()) this.scheduleRefresh(false);
          return;
        }
        if (!(file instanceof TFile)) return;
        this.backlinkIndex = null;
        this.invalidateKnowledgeBaseSearchSnapshot();
        if (this.invalidateRecordCachesForPath(file.path, { file })) this.scheduleRefresh(false);
        else if (this.app.workspace.getLeavesOfType(VIEW_TYPE).length > 0) this.scheduleRefresh(false);
        const legacySources = this.data.indexFolderSources
          .filter((source) => source.origin === "legacy-primary-folder");
        if (pathIsInIndexFolderSources(file.path, legacySources)) this.maybeShowLegacyIndexReview();
      }));
      this.registerEvent(this.app.vault.on("delete", (file) => {
        if (file instanceof TFile || file instanceof TFolder) {
          this.pruneKbccReturnNavigationPaths(file.path, file instanceof TFolder);
        }
        if (file instanceof TFolder) {
          this.legacyIndexReviewPlanCache = null;
          if (this.hasLegacyIndexSource()) this.scheduleRefresh(false);
          return;
        }
        if (!(file instanceof TFile)) return;
        this.backlinkIndex = null;
        this.invalidateKnowledgeBaseSearchSnapshot();
        // The file is already gone; project the path as absent rather than
        // asking the vault for an abstract file that no longer resolves.
        if (this.invalidateRecordCachesForPath(file.path, { file: null })) this.scheduleRefresh(false);
        else if (this.app.workspace.getLeavesOfType(VIEW_TYPE).length > 0) this.scheduleRefresh(false);
      }));
      this.registerEvent(this.app.vault.on("rename", (file, oldPath) => this.handleVaultRenameEvent(file, oldPath)));
      // A few supported non-DOM test and recovery hosts intentionally expose
      // only the leaf/query subset of Workspace. Keep the editor affordance
      // progressive instead of making plugin startup depend on event support.
      if (typeof this.app.workspace.on === "function") {
        this.registerEvent(this.app.workspace.on("file-open", () => this.scheduleNoteOrganizerIndicatorSync()));
        this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.scheduleNoteOrganizerIndicatorSync()));
        this.registerEvent(this.app.workspace.on("layout-change", () => this.scheduleNoteOrganizerIndicatorSync()));
        // T27: Obsidian quits without onunload and may suspend a hidden phone
        // app, so save a typed Settings draft now. At quit, Obsidian waits for
        // running saves, at most 3 s.
        this.registerEvent(this.app.workspace.on("quit", (tasks) => {
          this.leaving = true;
          this.settingsTab?.flushTextDraftBeforeUnload();
          const barrier = this.appWriteBarrier;
          tasks.addPromise(Promise.race([
            // A save can hand another device's file to a reload; wait for that too.
            Promise.all([this.saveQueue, barrier?.tail, barrier?.logicalTail]).then(() => this.externalReloadPromise).catch(() => undefined),
            new Promise((resolve) => window.setTimeout(resolve, 3000)),
          ]));
        }));
        this.registerDomEvent(document, "visibilitychange", () => {
          this.leaving = document.hidden;
          if (document.hidden) this.settingsTab?.flushTextDraftBeforeUnload();
        });
      }
      // File events that precede listener ownership are repaired immediately;
      // the metadata `resolved` fence above repeats this after final discovery.
      refreshVaultProjectionAfterReadinessBoundary();
      this.maybeShowUpdateAnnouncement(initialLoad);
      this.maybeShowLegacyIndexReview();
    });
  }

  onunload(): void {
    // Obsidian removes the Settings tab just before onunload. On iPhone its
    // hide(), which flushes a typed draft, waits for a close animation and
    // would run after this point, so queue that one flush while saves are
    // still accepted. Everything requested after this line is refused.
    this.settingsTab?.flushTextDraftBeforeUnload();
    this.unloaded = true;
    for (const command of this.ownCommands.values()) renameCommandPrefix(command, this.manifest.name, false);
    this.dismissActiveNoteOrganizer();
    const hadActiveUpdateAnnouncement = this.activeUpdateAnnouncementModal !== null;
    this.activeUpdateAnnouncementModal?.close();
    this.activeUpdateAnnouncementModal = null;
    if (hadActiveUpdateAnnouncement && this.appWriteBarrier) {
      this.appWriteBarrier.activeUpdateAnnouncementVersion = null;
    }
    const legacyReviewBaseId = this.activeLegacyIndexReviewBaseId;
    this.activeLegacyIndexReviewModal?.dismissImmediately();
    this.activeLegacyIndexReviewModal = null;
    this.activeLegacyIndexReviewBaseId = "";
    if (legacyReviewBaseId && this.appWriteBarrier?.activeLegacyIndexReviewBaseId === legacyReviewBaseId) {
      this.appWriteBarrier.activeLegacyIndexReviewBaseId = null;
    }
    if (this.refreshTimer !== null) this.refreshTimerWindow?.clearTimeout(this.refreshTimer);
    this.refreshTimer = null;
    this.refreshTimerWindow = null;
    if (this.noteOrganizerIndicatorTimer !== null) {
      this.noteOrganizerIndicatorTimerWindow?.clearTimeout(this.noteOrganizerIndicatorTimer);
    }
    this.noteOrganizerIndicatorTimer = null;
    this.noteOrganizerIndicatorTimerWindow = null;
    for (const commandId of this.libraryCommandNames.keys()) this.removeCommand(commandId);
    this.libraryCommandNames.clear();
    for (const binding of this.noteOrganizerIndicators.values()) {
      binding.membershipElement.remove();
      binding.returnElement.remove();
    }
    this.noteOrganizerIndicators.clear();
  }

  async activateView(): Promise<EntVaultCommandCenterView> {
    let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    await this.app.workspace.revealLeaf(leaf);
    // Reveal only selects the tab; make it the active leaf so later opens see it.
    this.app.workspace.setActiveLeaf(leaf, { focus: true });
    if (!(leaf.view instanceof EntVaultCommandCenterView)) throw new Error(`${this.data.settings.workspaceName} could not be opened.`);
    return leaf.view;
  }

  openPlaceholderResolutionQueue(): void {
    void this.withView((view) => view.openPlaceholderResolutionQueue());
  }

  private async withView(action: (view: EntVaultCommandCenterView) => void | Promise<void>): Promise<void> {
    try {
      await action(await this.activateView());
    } catch (error) {
      new Notice(errorMessage(error));
    }
  }

  /**
   * Active Libraries receive stable global commands so users can place them on
   * Obsidian's mobile toolbar or assign their own hotkeys. Command callbacks
   * carry only the stable Library ID and revalidate the current base at use.
   */
  private syncLibraryCommands(): void {
    // In-flight logical transactions deliberately survive onunload to finish
    // their data compensation; their refreshViews call must not re-register
    // the per-library commands the unload just removed.
    if (this.unloaded) return;
    const desired = new Map<string, string>(
      this.getLibraries().map((library) => [`open-library-${library.id}`, library.name] as const),
    );
    for (const [commandId, priorName] of [...this.libraryCommandNames]) {
      const nextName = desired.get(commandId);
      if (nextName === priorName) continue;
      this.removeCommand(commandId);
      this.libraryCommandNames.delete(commandId);
    }
    for (const [commandId, libraryName] of desired) {
      if (this.libraryCommandNames.has(commandId)) continue;
      const libraryId = commandId.slice("open-library-".length);
      this.addCommand({
        id: commandId,
        name: `Open Library: ${libraryName}`,
        icon: "library",
        callback: () => this.run(() => this.openLibrary(libraryId)),
      });
      this.libraryCommandNames.set(commandId, libraryName);
    }
  }

  private async openLibrary(libraryId: string): Promise<void> {
    const library = this.getLibrary(libraryId);
    if (!library || library.archivedAt !== null) {
      throw new Error("That Library is no longer available in the active knowledge base.");
    }
    const view = await this.activateView();
    await view.openLibrary(libraryId);
  }

  private run(action: () => Promise<unknown>): void {
    void action().catch((error) => new Notice(errorMessage(error)));
  }

  private requireActiveBase(store = this.store): KnowledgeBaseEntry {
    const active = store.bases.find((entry) => entry.id === store.activeBaseId && entry.archivedAt === null);
    if (!active) throw new Error("The active knowledge base is unavailable.");
    return active;
  }

  private replaceActiveData(
    next: PluginData,
    restored?: Pick<KnowledgeBaseEntry, "updatedAt" | "semanticRevision" | "semanticHead" | "semanticHash" | "semanticLineage">,
  ): void {
    const active = this.requireActiveBase();
    const preserveNewerCompensation = restored !== undefined
      && active.semanticRevision > restored.semanticRevision
      && semanticEntryFingerprint({ createdAt: active.createdAt, archivedAt: active.archivedAt, data: next }) === active.semanticHash;
    active.data = next;
    if (restored === undefined) this.bumpEntrySemanticRevision(active);
    else if (!preserveNewerCompensation) {
      active.updatedAt = restored.updatedAt;
      active.semanticRevision = restored.semanticRevision;
      active.semanticHead = restored.semanticHead;
      active.semanticHash = restored.semanticHash;
      active.semanticLineage = [...restored.semanticLineage];
    }
    this.useActiveData(next);
  }

  private preserveNewerCausalMetadata(target: PluginStore, source = this.store): void {
    for (const targetEntry of target.bases) {
      const sourceEntry = source.bases.find((candidate) => candidate.id === targetEntry.id);
      if (!sourceEntry
        || sourceEntry.semanticRevision <= targetEntry.semanticRevision
        || semanticEntryFingerprint(targetEntry) !== sourceEntry.semanticHash) continue;
      targetEntry.updatedAt = sourceEntry.updatedAt;
      targetEntry.semanticRevision = sourceEntry.semanticRevision;
      targetEntry.semanticHead = sourceEntry.semanticHead;
      targetEntry.semanticHash = sourceEntry.semanticHash;
      targetEntry.semanticLineage = [...sourceEntry.semanticLineage];
    }
  }

  private useActiveData(next: PluginData): void {
    if (this.data !== next) {
      this.data = next;
      this.dataEpoch += 1;
      if (!this.externalReloadBusy) this.surfaceEpoch += 1;
    }
  }

  private rejectedAttempts(entryId: string): RejectedSemanticAttempt[] {
    return this.rejectedSemanticAttemptsByBase.get(entryId) ?? [];
  }

  private unsupersededRejectedAttempts(entry: KnowledgeBaseEntry): RejectedSemanticAttempt[] {
    return this.rejectedAttempts(entry.id).filter((attempt) => (
      attempt.head !== entry.semanticHead && !entry.semanticLineage.includes(attempt.head)
    ));
  }

  private planEntrySemanticRevision(entry: KnowledgeBaseEntry): SemanticRevisionPlan | null {
    const semanticHash = semanticEntryFingerprint(entry);
    const rejected = this.unsupersededRejectedAttempts(entry);
    if (semanticHash === entry.semanticHash && rejected.length === 0) return null;
    if (!Number.isSafeInteger(entry.semanticRevision) || entry.semanticRevision < 0
      || entry.semanticRevision >= Number.MAX_SAFE_INTEGER) {
      throw new Error("This change could not be saved safely. Back up this knowledge base (Back up, export, or import…) before repairing plugin data.");
    }
    const highestRejectedRevision = rejected.reduce((highest, attempt) => Math.max(highest, attempt.revision), -1);
    const nextRevision = Math.max(entry.semanticRevision, highestRejectedRevision) + 1;
    if (!Number.isSafeInteger(nextRevision)) {
      throw new Error("This change could not be saved safely. Back up this knowledge base (Back up, export, or import…) before repairing plugin data.");
    }
    return {
      semanticHash,
      rejected,
      nextRevision,
      parentHead: entry.semanticHead,
    };
  }

  private prepareRequiredUndoCommit(
    entry: KnowledgeBaseEntry,
    snapshot: PersonalSnapshot,
  ): PendingRequiredUndoCommit | null {
    const plan = this.planEntrySemanticRevision(entry);
    if (!plan) return null;
    if (!Number.isSafeInteger(snapshot.at) || snapshot.at <= 0) {
      throw new Error("The required Undo snapshot timestamp is invalid.");
    }
    return {
      baseId: entry.id,
      parentSemanticHead: plan.parentHead,
      candidateSemanticRevision: plan.nextRevision,
      candidateSemanticHead: nextSemanticHead(plan.parentHead, plan.semanticHash),
      candidateSemanticHash: plan.semanticHash,
      undoSnapshotAt: snapshot.at,
      undoSnapshotFingerprint: fingerprintText(canonicalJsonString(snapshot)),
    };
  }

  private prepareRequiredUndoBatchCommit(
    beforeStore: PluginStore,
    baseIds: readonly string[],
    operationLabel: RequiredUndoBatchOperationLabel,
  ): PendingRequiredUndoBatchCommit {
    if (baseIds.length < 1 || baseIds.length > MAX_KNOWLEDGE_BASES) {
      throw new Error(`A required Undo batch must identify between 1 and ${MAX_KNOWLEDGE_BASES} knowledge bases.`);
    }
    const sortedBaseIds = [...baseIds].sort(codeUnitCompare);
    if (new Set(sortedBaseIds).size !== sortedBaseIds.length) {
      throw new Error("A required Undo batch cannot identify the same knowledge base twice.");
    }
    const beforeById = new Map(beforeStore.bases.map((entry) => [entry.id, entry]));
    const entries: PendingRequiredUndoBatchEntry[] = sortedBaseIds.map((baseId) => {
      const candidate = this.store.bases.find((entry) => entry.id === baseId);
      if (!candidate) throw new Error(`A destination for ${operationLabel} is unavailable after applying its reviewed plan.`);
      const before = beforeById.get(baseId);
      if (before) {
        if (!Number.isSafeInteger(before.semanticRevision)
          || before.semanticRevision < 0
          || before.semanticRevision >= Number.MAX_SAFE_INTEGER
          || candidate.semanticRevision !== before.semanticRevision + 1) {
          throw new Error(`The ${operationLabel} candidate for “${candidate.data.settings.workspaceName}” did not advance its semantic revision exactly once.`);
        }
      } else if (candidate.semanticRevision !== 0
        || candidate.semanticHead !== candidate.semanticHash) {
        throw new Error(`The new ${operationLabel} candidate for “${candidate.data.settings.workspaceName}” has invalid initial semantic authority.`);
      }
      if (candidate.semanticHash !== semanticEntryFingerprint(candidate)) {
        throw new Error(`The ${operationLabel} candidate for “${candidate.data.settings.workspaceName}” has stale semantic authority.`);
      }
      if (candidate.data.redoStack.length !== 0) {
        throw new Error(`The ${operationLabel} candidate for “${candidate.data.settings.workspaceName}” did not clear Redo history.`);
      }
      const requiredUndo = candidate.data.undoStack[candidate.data.undoStack.length - 1];
      if (!requiredUndo || !Number.isSafeInteger(requiredUndo.at) || requiredUndo.at <= 0) {
        throw new Error(`The ${operationLabel} candidate for “${candidate.data.settings.workspaceName}” is missing its required Undo snapshot.`);
      }
      if (!before && candidate.data.undoStack.length !== 1) {
        throw new Error(`The new ${operationLabel} candidate for “${candidate.data.settings.workspaceName}” has invalid staged history.`);
      }
      return {
        baseId,
        baseExistedBefore: Boolean(before),
        candidateSemanticRevision: candidate.semanticRevision,
        candidateSemanticHead: candidate.semanticHead,
        candidateSemanticHash: candidate.semanticHash,
        undoSnapshotAt: requiredUndo.at,
        undoSnapshotFingerprint: fingerprintText(canonicalJsonString(requiredUndo)),
      };
    });
    return { entries };
  }

  private prepareHistoryTransitionCommit(
    entry: KnowledgeBaseEntry,
    direction: "undo" | "redo",
    sourceSnapshot: PersonalSnapshot,
    inverseSnapshot: PersonalSnapshot,
    priorUndoStack: PersonalSnapshot[],
    priorRedoStack: PersonalSnapshot[],
  ): PendingHistoryTransitionCommit | null {
    const plan = this.planEntrySemanticRevision(entry);
    if (!plan) return null;
    if (!Number.isSafeInteger(sourceSnapshot.at) || sourceSnapshot.at <= 0) {
      throw new Error(`The ${direction} source snapshot timestamp is invalid.`);
    }
    const pending: PendingHistoryTransitionCommit = {
      baseId: entry.id,
      direction,
      parentSemanticHead: plan.parentHead,
      candidateSemanticRevision: plan.nextRevision,
      candidateSemanticHead: nextSemanticHead(plan.parentHead, plan.semanticHash),
      candidateSemanticHash: plan.semanticHash,
      sourceSnapshotAt: sourceSnapshot.at,
      sourceSnapshotFingerprint: fingerprintText(canonicalJsonString(sourceSnapshot)),
      inverseSnapshot: cloneJsonValue(inverseSnapshot),
      inverseSnapshotFingerprint: fingerprintText(canonicalJsonString(inverseSnapshot)),
      priorUndoStackFingerprint: deviceHistoryStackFingerprint(priorUndoStack),
      priorRedoStackFingerprint: deviceHistoryStackFingerprint(priorRedoStack),
      postUndoStackFingerprint: deviceHistoryStackFingerprint(entry.data.undoStack),
      postRedoStackFingerprint: deviceHistoryStackFingerprint(entry.data.redoStack),
    };
    // Prove immediately that the compact inverse delta reconstructs the exact
    // live post-transition stacks before either localStorage or data.json sees it.
    projectPendingHistoryTransition(priorUndoStack, priorRedoStack, pending);
    return pending;
  }

  private bumpEntrySemanticRevision(entry: KnowledgeBaseEntry, timestamp = Date.now()): boolean {
    const plan = this.planEntrySemanticRevision(entry);
    if (!plan) return false;
    const prepared = this.preparedRequiredUndoCommit ?? this.preparedHistoryTransitionCommit;
    const usesPreparedHead = prepared?.baseId === entry.id
      && prepared.parentSemanticHead === plan.parentHead
      && prepared.candidateSemanticRevision === plan.nextRevision
      && prepared.candidateSemanticHash === plan.semanticHash;
    const parentHead = entry.semanticHead;
    const rejectedAncestry: string[] = [];
    for (const attempt of plan.rejected) rejectedAncestry.push(attempt.head, ...attempt.lineage);
    entry.semanticRevision = plan.nextRevision;
    entry.semanticHash = plan.semanticHash;
    entry.semanticHead = usesPreparedHead
      ? prepared.candidateSemanticHead
      : nextSemanticHead(parentHead, plan.semanticHash);
    if (usesPreparedHead) {
      if (prepared === this.preparedRequiredUndoCommit) this.preparedRequiredUndoCommit = null;
      if (prepared === this.preparedHistoryTransitionCommit) this.preparedHistoryTransitionCommit = null;
    }
    entry.semanticLineage = boundedSemanticLineage([
      ...rejectedAncestry,
      parentHead,
      ...entry.semanticLineage,
    ], entry.semanticHead);
    entry.updatedAt = Math.max(timestamp, entry.updatedAt + 1);
    return true;
  }

  private advanceRejectedSemanticAttempts(): boolean {
    let changed = false;
    for (const entry of this.store.bases) {
      if (this.unsupersededRejectedAttempts(entry).length === 0) continue;
      changed = this.bumpEntrySemanticRevision(entry) || changed;
    }
    return changed;
  }

  private recordRejectedSemanticAttempts(snapshot: PluginStore): void {
    const committed = this.committedStoreSnapshot;
    for (const entry of snapshot.bases) {
      const prior = committed?.bases.find((candidate) => candidate.id === entry.id);
      if (prior && prior.semanticHead === entry.semanticHead && prior.semanticHash === entry.semanticHash) continue;
      const attempts = this.rejectedAttempts(entry.id);
      if (attempts.some((attempt) => attempt.head === entry.semanticHead)) continue;
      attempts.unshift({
        revision: entry.semanticRevision,
        head: entry.semanticHead,
        hash: entry.semanticHash,
        lineage: [...entry.semanticLineage],
      });
      this.rejectedSemanticAttemptsByBase.set(entry.id, attempts.slice(0, 64));
    }
  }

  private clearSupersededRejectedAttempts(snapshot: PluginStore): void {
    for (const entry of snapshot.bases) {
      const retained = this.rejectedAttempts(entry.id).filter((attempt) => (
        attempt.head !== entry.semanticHead && !entry.semanticLineage.includes(attempt.head)
      ));
      if (retained.length > 0) this.rejectedSemanticAttemptsByBase.set(entry.id, retained);
      else this.rejectedSemanticAttemptsByBase.delete(entry.id);
    }
    for (const id of Object.keys(snapshot.deletedBaseIds)) {
      this.rejectedSemanticAttemptsByBase.delete(id);
    }
  }

  /**
   * Reconcile envelope-level effects of a rejected base operation after memory
   * has been restored to `baseline`. A created/duplicated base can be safely
   * cancelled with a deletion tombstone for its never-committed stable ID.
   * Removing a base or publishing a permanent-deletion tombstone is not
   * reversible under the store's monotonic tombstone model and must fail closed.
   */
  private prepareRejectedEnvelopeRollback(
    baseline: PluginStore,
    attempted: PluginStore,
  ): { changed: boolean; unsafeReason: string } {
    const baselineById = new Map(baseline.bases.map((entry) => [entry.id, entry]));
    const attemptedById = new Map(attempted.bases.map((entry) => [entry.id, entry]));
    const removedBaseIds = [...baselineById.keys()].filter((id) => !attemptedById.has(id));
    const tombstoneIds = new Set([
      ...Object.keys(baseline.deletedBaseIds),
      ...Object.keys(attempted.deletedBaseIds),
    ]);
    const changedTombstoneIds = [...tombstoneIds].filter((id) => (
      baseline.deletedBaseIds[id] !== attempted.deletedBaseIds[id]
      || canonicalJsonString(baseline.deletedBaseCausality?.[id] ?? null)
        !== canonicalJsonString(attempted.deletedBaseCausality?.[id] ?? null)
    ));
    if (removedBaseIds.length > 0 || changedTombstoneIds.length > 0) {
      return {
        changed: false,
        unsafeReason: "A rejected permanent knowledge-base deletion or tombstone update may already have reached Sync. That monotonic deletion cannot be safely undone automatically.",
      };
    }

    const createdEntries = attempted.bases.filter((entry) => !baselineById.has(entry.id));
    if (createdEntries.length === 0) return { changed: false, unsafeReason: "" };
    const existingTombstones = Object.keys(this.store.deletedBaseIds).length;
    if (existingTombstones + createdEntries.length > MAX_DELETED_KNOWLEDGE_BASE_IDS) {
      return {
        changed: false,
        unsafeReason: "A rejected knowledge-base creation may already have reached Sync, but its stable ID cannot be cancelled because the deletion-tombstone safety limit is full.",
      };
    }
    for (const entry of createdEntries) {
      const deletedAt = Math.max(Date.now(), entry.updatedAt + 1);
      this.store.deletedBaseIds[entry.id] = deletedAt;
      const proof = createDeletedBaseCausality(entry, deletedAt);
      if (proof) (this.store.deletedBaseCausality ??= {})[entry.id] = proof;
    }
    return { changed: true, unsafeReason: "" };
  }

  private neutralSyncedStore(source: PluginStore): PluginStore {
    const snapshot = cloneJsonValue(source);
    for (const entry of snapshot.bases) resetPluginViewState(entry.data);
    const available = snapshot.bases
      .filter((entry) => entry.archivedAt === null)
      .sort((left, right) => left.createdAt - right.createdAt || left.id.localeCompare(right.id));
    snapshot.activeBaseId = available[0]?.id ?? snapshot.bases[0]?.id ?? snapshot.activeBaseId;
    return snapshot;
  }

  /**
   * Build the bounded device-local profile from `this.store` and remember which
   * semantic state each base's history is bound to. The memory is what the
   * Undo/Redo gate compares against; it is recorded before any write attempt.
   */
  private buildDeviceLocalState(
    pendingRequiredUndoCommit?: PendingRequiredUndoCommit,
    pendingHistoryTransitionCommit?: PendingHistoryTransitionCommit,
    pendingRequiredUndoBatchCommit?: PendingRequiredUndoBatchCommit,
    historyBindings?: ReadonlyMap<string, DeviceHistoryBinding | null>,
  ): ReturnType<typeof createDeviceLocalPluginStateWithReport> {
    const built = createDeviceLocalPluginStateWithReport(
      this.store,
      pendingRequiredUndoCommit,
      pendingHistoryTransitionCommit,
      pendingRequiredUndoBatchCommit,
      historyBindings ? { historyBindings } : {},
    );
    this.rememberHistoryBindings(built.state);
    return built;
  }

  private rememberHistoryBindings(state: DeviceLocalPluginState): void {
    for (const base of state.bases) {
      if (base.historyBinding) this.historyBindingByBase.set(base.baseId, base.historyBinding.fingerprint);
      else this.historyBindingByBase.delete(base.baseId);
    }
  }

  /**
   * The binding of a base's current history, captured before an action changes
   * anything. Present only when the live pair is known to be bound to the live
   * payload; otherwise the prior is unverified and journals record none.
   */
  private priorHistoryBindingFor(entry: KnowledgeBaseEntry): DeviceHistoryBinding | undefined {
    if (entry.data.undoStack.length === 0 && entry.data.redoStack.length === 0) return undefined;
    const recorded = this.historyBindingByBase.get(entry.id);
    if (recorded === undefined || this.historyBindingIsStale(entry)) return undefined;
    return { v: 1, fingerprint: recorded };
  }

  /**
   * Second gate: history whose recorded binding no longer names the payload it
   * would act on is not executable. The comparison uses the load-normalized
   * fingerprint of the live payload or, failing that, of the last committed one.
   * Bases with no recorded binding (history created in a session that never
   * persisted it) are not blocked.
   */
  private historyBindingIsStale(entry: KnowledgeBaseEntry): boolean {
    if (entry.data.undoStack.length === 0 && entry.data.redoStack.length === 0) return false;
    const recorded = this.historyBindingByBase.get(entry.id);
    if (recorded === undefined) return false;
    if (createDeviceHistoryBinding(entry).fingerprint === recorded) return false;
    // The view layer may normalize the live payload in memory after the last
    // persisted save; the last committed payload is the other legitimate
    // witness. A stale pair matches neither.
    const committed = this.committedStoreSnapshot?.bases.find((candidate) => candidate.id === entry.id);
    return !committed || createDeviceHistoryBinding(committed).fingerprint !== recorded;
  }

  private historyResetNotice(names: readonly string[]): void {
    const shown = names.slice(0, 5).map((name) => `“${name}”`);
    const rest = names.length - shown.length;
    new Notice(
      `Undo history was reset for ${shown.join(", ")}${rest > 0 ? ` and ${rest} more` : ""}. It could not be matched to the organization now on this device (for example after an update or a change from another device). Your notes and organization are unchanged.`,
      12000,
    );
  }

  /**
   * Attach the device-local view to a store. Unless `verifyHistory` is false,
   * every base's nonempty Undo/Redo pair must be bound to the semantic state
   * loaded for that base (recomputed, never an advertised hash); a missing or
   * mismatched binding resets only that base's history. Navigation and
   * collapse state, other bases and empty stacks are untouched.
   */
  private applyDeviceLocalState(
    store: PluginStore,
    state = this.deviceLocalState,
    options: { verifyHistory?: boolean } = {},
  ): void {
    const verifyHistory = options.verifyHistory !== false;
    for (const entry of store.bases) resetPluginViewState(entry.data);
    const resetBaseIds: string[] = [];
    if (state?.vaultId === store.vaultId) {
      for (const local of state.bases) {
        const entry = store.bases.find((candidate) => candidate.id === local.baseId);
        if (entry) {
          let view = state.historyIndexFolderSourcesIncluded
            ? local.view
            : migrateLegacyDeviceViewFolderSources(
              local.view,
              entry.data.indexFolderSources,
              entry.data.settings.workspaceMode,
            );
          if (verifyHistory) {
            if (local.view.undoStack.length === 0 && local.view.redoStack.length === 0) {
              this.historyBindingByBase.delete(entry.id);
            } else if (deviceHistoryBindingMatchesEntry(local.historyBinding, entry)) {
              this.historyBindingByBase.set(entry.id, local.historyBinding?.fingerprint ?? "");
            } else {
              view = { ...view, undoStack: [], redoStack: [] };
              this.historyBindingByBase.delete(entry.id);
              resetBaseIds.push(entry.id);
            }
          }
          applyPluginViewState(entry.data, view, true);
        }
      }
    }
    const requested = state?.vaultId === store.vaultId ? state.activeBaseId : "";
    const active = store.bases.find((entry) => entry.id === requested && entry.archivedAt === null)
      ?? store.bases.find((entry) => entry.archivedAt === null);
    if (active) store.activeBaseId = active.id;
    if (resetBaseIds.length > 0 && state) this.recordHistoryReset(store, state, resetBaseIds);
  }

  /**
   * The accepted merged store is authoritative. A base whose live history was
   * recorded but whose merged stacks are empty lost its history to a remote
   * winner with different semantics; report that once, now, and not before.
   */
  private noticeHistoryClearedByMerge(store: PluginStore): void {
    const names: string[] = [];
    for (const entry of store.bases) {
      if (!this.historyBindingByBase.has(entry.id)) continue;
      if (entry.data.undoStack.length > 0 || entry.data.redoStack.length > 0) continue;
      this.historyBindingByBase.delete(entry.id);
      names.push(privacySafeBaseName(entry.data.settings.workspaceName));
    }
    if (names.length > 0) this.historyResetNotice(names);
  }

  private recordHistoryReset(store: PluginStore, state: DeviceLocalPluginState, baseIds: readonly string[]): void {
    this.historyResetNotice(baseIds.map((id) => {
      const entry = store.bases.find((candidate) => candidate.id === id);
      return privacySafeBaseName(entry?.data.settings.workspaceName ?? "");
    }));
    // Persist the reset so a restart is stable and the base is reported once.
    // Never touch a profile that still carries a journal: its stacks are the
    // journal's proof. Only localStorage is written, never data.json.
    if (state !== this.deviceLocalState
      || state.pendingRequiredUndoCommit
      || state.pendingRequiredUndoBatchCommit
      || state.pendingHistoryTransitionCommit) return;
    const reset = cloneJsonValue(state);
    // A pre-v3 profile never carried the linked-folder marker. Its histories
    // are all unbound, so every one is emptied and the marker can be true.
    const legacyProfile = !reset.historyIndexFolderSourcesIncluded;
    reset.historyIndexFolderSourcesIncluded = true;
    for (const base of reset.bases) {
      if (!legacyProfile && !baseIds.includes(base.baseId)) continue;
      base.view.undoStack = [];
      base.view.redoStack = [];
      delete base.historyBinding;
    }
    this.deviceLocalState = reset;
    try {
      this.storeDeviceLocalState(reset);
    } catch (error) {
      console.error("Knowledge Base Command Center could not save its reset Undo history", error);
    }
  }

  /**
   * Obsidian 1.15.1's saveLocalStorage swallows a full-storage error and
   * loadLocalStorage then gives null. Used only where the write must be
   * crash-safe: read it back and throw when it did not stay.
   */
  private saveLocalStorageConfirmed(key: string, value: unknown): void {
    this.app.saveLocalStorage(key, value);
    if (typeof this.app.loadLocalStorage !== "function") return;
    if (canonicalJsonString(this.app.loadLocalStorage(key)) !== canonicalJsonString(value)) {
      throw new Error("This device's storage is full, so the change could not be made safely. Nothing was changed. Free some space and try again.");
    }
  }

  private storeDeviceLocalState(
    state: DeviceLocalPluginState,
    requireStorage = false,
    allowPendingBatchResolution = false,
  ): void {
    if (this.deviceLocalPersistenceSuppressed) {
      if (requireStorage) throw new Error("Device-local storage is unavailable while local persistence is suppressed.");
      return;
    }
    // A value written by a newer build is kept byte-for-byte: no ordinary
    // route, history or journal write may replace it. Only the explicit Clear
    // command (which suppresses further writes) discards it.
    if (this.deviceLocalFutureVersionRetained) {
      if (requireStorage) {
        throw new Error("Undo data on this device was saved by a newer version of this plugin and is kept untouched. Update the plugin, or run Clear device-local data, before making changes that need Undo.");
      }
      return;
    }
    // Defense in depth for direct local-state writers (legacy migration,
    // semantic no-op history, and external projection paths): only the batch
    // reconciler/finalizer may replace a staged journal.
    if (this.stagedRequiredUndoBatchCommit && !allowPendingBatchResolution) return;
    if (typeof this.app.saveLocalStorage === "function") {
      if (requireStorage) this.saveLocalStorageConfirmed(DEVICE_LOCAL_STATE_KEY, state);
      else this.app.saveLocalStorage(DEVICE_LOCAL_STATE_KEY, state);
    } else if (requireStorage) {
      throw new Error("Device-local storage is unavailable.");
    }
    this.deviceLocalState = state;
    this.deviceLocalStateLoaded = true;
  }

  private noticeLegacyDeviceStateTruncation(historyTruncated: boolean, viewStateTruncated: boolean): void {
    if (!historyTruncated && !viewStateTruncated) return;
    new Notice(
      viewStateTruncated
        ? "Older view settings on this device were too large and were trimmed. The current knowledge base and the newest history were kept. Keep a pre-upgrade copy of the plugin data if you may need the older settings."
        : "Older Undo or Redo history on this device was too large and was trimmed. The newest entries were kept. Keep a pre-upgrade copy of the plugin data if you may need the older history.",
      12000,
    );
  }

  private loadDeviceLocalState(): void {
    if (this.deviceLocalPersistenceSuppressed) {
      this.deviceLocalState = null;
      this.deviceLocalStateLoaded = true;
      return;
    }
    if (this.deviceLocalStateLoaded) return;
    this.deviceLocalStateLoaded = true;
    try {
      if (typeof this.app.loadLocalStorage !== "function") {
        this.deviceLocalState = null;
        return;
      }
      const loaded = this.app.loadLocalStorage(DEVICE_LOCAL_STATE_KEY) as unknown;
      const parsed = loaded === null || loaded === undefined
        ? null
        : parseDeviceLocalPluginState(loaded);
      // A missing data.json creates an intentionally untrusted random fallback
      // while Sync may still be delivering this vault's established store.
      // Retain a valid foreign-ID profile but apply it only after an exact
      // vault-ID match; erasing it here would destroy the established vault's
      // route/history during that transient startup window.
      this.deviceLocalState = parsed;
      // Only a profile that passed the supported-profile parser constrains
      // rename binding; a cleared or malformed one yields no identity.
      if (parsed && this.retainedProfileVaultId === null) this.retainedProfileVaultId = parsed.vaultId;
    } catch (error) {
      this.deviceLocalState = null;
      if (error instanceof DeviceLocalFutureVersionError) {
        // Newer content is not corruption. Leave the raw value untouched,
        // run with empty history, and block writes that would replace it.
        this.deviceLocalFutureVersionRetained = true;
        new Notice("This device holds navigation and undo data saved by a newer version of this plugin. It was left untouched, and undo history is unavailable until you update the plugin or clear device-local data. Your notes and organization are unchanged.", 12000);
        return;
      }
      try {
        if (typeof this.app.saveLocalStorage === "function") this.app.saveLocalStorage(DEVICE_LOCAL_STATE_KEY, null);
      } catch (clearError) {
        console.error("Knowledge Base Command Center could not clear malformed device-local state", clearError);
      }
      console.warn("Knowledge Base Command Center ignored malformed device-local state", error);
    }
  }

  /** Load without attaching: a retained journal is authoritative only for its exact vault ID. */
  private loadVaultRenameJournal(): void {
    if (this.vaultRenameJournalLoaded || this.deviceLocalPersistenceSuppressed) return;
    this.vaultRenameJournalLoaded = true;
    if (typeof this.app.loadLocalStorage !== "function") return;
    try {
      const loaded = this.app.loadLocalStorage(VAULT_RENAME_JOURNAL_KEY) as unknown;
      this.retainedVaultRenameJournal = loaded === null || loaded === undefined
        ? null
        : parseVaultRenameJournal(loaded);
      // A persisted bootstrap journal proves a missing-primary episode is
      // still open, whatever fallback identity this start generated.
      if (this.retainedVaultRenameJournal?.scope.kind === "bootstrap") this.renameBootstrapEpisode = true;
    } catch (error) {
      // Unlike disposable UI state, this value may be the only surviving map
      // from physically renamed notes to stale synced membership paths. Keep
      // the original local value for recovery and prevent unrelated writes.
      this.retainedVaultRenameJournal = null;
      this.vaultRenameJournalWarning = "The device-local vault-rename recovery journal is damaged or too large. Knowledge-base organization is read-only so pending note-path repairs are not lost. Preserve plugin data and clear device-local data only after the affected paths are repaired.";
      this.dataCompatibilityWarning = this.vaultRenameJournalWarning;
      new Notice(this.vaultRenameJournalWarning, 15000);
      console.warn("Knowledge Base Command Center could not parse its vault-rename recovery journal", error);
    }
  }

  /** Activate a retained journal only after the synced store proves the exact vault identity. */
  private activateVaultRenameJournalForCurrentStore(): boolean {
    // A bootstrap journal waits for an accepted established identity; it binds
    // durably first and only then becomes an ordinary exact-ID journal.
    if (this.retainedVaultRenameJournal?.scope.kind === "bootstrap") this.bindBootstrapVaultRenameJournal();
    // The episode ends only once a final, accepted, established identity is in
    // place and no bootstrap journal still waits for it.
    if (this.renameBootstrapEpisode
      && this.retainedVaultRenameJournal?.scope.kind !== "bootstrap"
      && this.storeIsFinalEstablishedAuthority()) {
      this.renameBootstrapEpisode = false;
    }
    const journal = this.retainedVaultRenameJournal;
    if (!journal || boundVaultIdOf(journal) !== this.store.vaultId) return this.vaultRenameReplayAllowed() && this.pendingVaultRenames.length > 0;
    // A retained profile for a different identity is a constraint: preserve
    // both pieces of evidence instead of replaying either.
    const profile = this.knownEstablishedVaultId();
    if (profile !== null && profile !== this.store.vaultId) return false;
    if (this.pendingVaultRenames.length === 0) {
      this.pendingVaultRenames = journal.renames.map((entry) => ({ ...entry }));
      for (const entry of this.pendingVaultRenames) this.journalOriginRenames.add(entry);
      this.journaledVaultRenameCount = this.pendingVaultRenames.length;
      // Search and active-note summaries must project the restored overlay in
      // the same turn in which it becomes visible.
      this.invalidateRecordCache();
    } else if (this.journaledVaultRenameCount === 0) {
      // A physical rename can arrive while a previously retained established
      // identity is still being delivered by Sync. Its session-only entries
      // happened after the durable journal, so append them to that exact order,
      // keeping the aggregate within the journal bounds.
      const scope = { kind: "bound", vaultId: this.store.vaultId } as const;
      const restored = journal.renames.map((entry) => ({ ...entry }));
      for (const entry of restored) this.journalOriginRenames.add(entry);
      const merged: PendingVaultRename[] = [...restored];
      let overflowed = false;
      for (const sessionEntry of this.pendingVaultRenames) {
        if (!vaultRenameAppendFits(scope, merged, sessionEntry)) { overflowed = true; break; }
        merged.push(sessionEntry);
      }
      this.pendingVaultRenames = merged;
      this.journaledVaultRenameCount = journal.renames.length;
      if (overflowed && journal.blocked === null) this.blockVaultRenameJournal("overflow", scope, restored);
      this.invalidateRecordCache();
    }
    return this.vaultRenameReplayAllowed() && this.pendingVaultRenames.length > 0;
  }

  /** The current store is an accepted, established identity: not a provisional fresh or migrated one. */
  private storeIsFinalEstablishedAuthority(): boolean {
    const id = this.store.vaultId;
    const provisionalMigrated = provisionalMigratedVaultFingerprint(id) !== null || isLegacyDeterministicMigratedVaultId(id);
    return !isFreshVaultId(id)
      && (!provisionalMigrated || id === this.startupPersistedVaultId)
      && !this.isDataReadOnly()
      && !this.deviceLocalPersistenceSuppressed;
  }

  /**
   * Whether replay may run now: the retained journal (if any) is bound to
   * exactly this identity and not blocked, and no bootstrap episode or
   * session-level overflow is still open. A false result retains all evidence.
   */
  private vaultRenameReplayAllowed(): boolean {
    if (this.vaultRenameSessionOverflow) return false;
    const journal = this.retainedVaultRenameJournal;
    if (!journal) return !this.renameBootstrapEpisode;
    if (boundVaultIdOf(journal) !== this.store.vaultId || journal.blocked !== null) return false;
    const profile = this.knownEstablishedVaultId();
    return profile === null || profile === this.store.vaultId;
  }

  /** Only entries that belong to this identity may influence projections. */
  private applicableVaultRenames(): readonly PendingVaultRename[] {
    const journal = this.retainedVaultRenameJournal;
    if (journal && boundVaultIdOf(journal) !== this.store.vaultId) return [];
    return this.pendingVaultRenames;
  }

  /**
   * KBCC's own note moves cannot be undone by KBCC once Obsidian has renamed
   * the file, and the repair journal is written only after that. Before such a
   * move, check that device storage can hold a few more kilobytes; refuse the
   * move if it cannot. The probe key is removed again.
   */
  private assertRenameJournalRoom(): void {
    if (this.deviceLocalPersistenceSuppressed) throw new Error("Device-local persistence is suppressed for this session, so the note was not moved.");
    if (typeof this.app.saveLocalStorage !== "function") return;
    const key = `${VAULT_RENAME_JOURNAL_KEY}.room-check`;
    try {
      this.saveLocalStorageConfirmed(key, "x".repeat(8192));
    } finally {
      this.app.saveLocalStorage(key, null);
    }
  }

  private writeVaultRenameJournal(renames: readonly PendingVaultRename[]): void {
    if (this.deviceLocalPersistenceSuppressed) {
      throw new Error("Device-local persistence is suppressed for this session.");
    }
    if (this.vaultRenameJournalWarning) throw new Error(this.vaultRenameJournalWarning);
    const retained = this.retainedVaultRenameJournal;
    if (retained && boundVaultIdOf(retained) !== this.store.vaultId) {
      throw new Error("A vault-rename journal for a different vault identity is already retained.");
    }
    if (typeof this.app.saveLocalStorage !== "function") {
      throw new Error("Obsidian's device-local storage API is unavailable.");
    }
    // A blocked marker is never cleared by draining a recorded prefix.
    const blocked = retained?.blocked ?? null;
    if (renames.length === 0 && blocked === null) {
      this.app.saveLocalStorage(VAULT_RENAME_JOURNAL_KEY, null);
      this.retainedVaultRenameJournal = null;
      return;
    }
    const journal = createVaultRenameJournalForScope({ kind: "bound", vaultId: this.store.vaultId }, renames, blocked);
    // App.saveLocalStorage is synchronous. The physical rename is never sent
    // to the async repair queue until this call has returned successfully (or
    // the user has been explicitly warned that restart safety is unavailable).
    this.saveLocalStorageConfirmed(VAULT_RENAME_JOURNAL_KEY, journal);
    this.retainedVaultRenameJournal = journal;
  }

  /** Persist a whole journal. The in-memory copy is kept even when the write fails. */
  private persistVaultRenameJournalObject(journal: VaultRenameJournal): boolean {
    this.retainedVaultRenameJournal = journal;
    try {
      if (this.deviceLocalPersistenceSuppressed) throw new Error("Device-local persistence is suppressed for this session.");
      if (typeof this.app.saveLocalStorage !== "function") throw new Error("Obsidian's device-local storage API is unavailable.");
      this.saveLocalStorageConfirmed(VAULT_RENAME_JOURNAL_KEY, journal);
      return true;
    } catch (error) {
      console.error("Knowledge Base Command Center could not persist a vault-rename repair journal", error);
      this.noticeVaultRenameJournalWriteFailure();
      return false;
    }
  }

  private noticeVaultRenameBlocked(reason: VaultRenameBlockedReason): void {
    new Notice(reason === "overflow" ? VAULT_RENAME_OVERFLOW_NOTICE : VAULT_RENAME_AMBIGUOUS_NOTICE, 15000);
  }

  /** Mark the retained journal blocked, keeping its recorded prefix and scope. */
  private blockVaultRenameJournal(reason: VaultRenameBlockedReason, scope: VaultRenameScope, renames: readonly PendingVaultRename[]): void {
    this.persistVaultRenameJournalObject(createVaultRenameJournalForScope(scope, renames, reason));
    this.noticeVaultRenameBlocked(reason);
  }

  /** An established identity this device already knows, if any (a constraint, never permission). */
  private knownEstablishedVaultId(): string | null {
    // The profile identity seen at startup, before any adoption can replace it.
    const known = this.retainedProfileVaultId ?? this.deviceLocalState?.vaultId ?? "";
    return known && !isFreshVaultId(known) ? known : null;
  }

  /**
   * While primary authority is missing (the store is still a provisional fresh
   * identity) a physical rename is journaled and nothing else: no repair runs
   * against the empty fallback and the event is never consumed by a no-op.
   */
  private recordWaitingVaultRename(entry: PendingVaultRename): boolean {
    const retained = this.retainedVaultRenameJournal;
    // An outstanding bootstrap journal keeps capturing durably until a binding
    // actually succeeds, whatever the current store's identity looks like.
    const bootstrapOutstanding = retained?.scope.kind === "bootstrap";
    if (!bootstrapOutstanding && (!this.renameBootstrapEpisode || this.storeIsFinalEstablishedAuthority())) return false;
    if (this.vaultRenameJournalWarning) return true;
    if (retained?.blocked) return true;
    const scope: VaultRenameScope = retained?.scope ?? {
      kind: "bootstrap",
      bootstrapId: makeId("bootstrap"),
      expectedVaultId: this.knownEstablishedVaultId(),
    };
    const renames = retained?.renames ?? [];
    if (!vaultRenameAppendFits(scope, renames, entry)) {
      this.blockVaultRenameJournal("overflow", scope, renames);
      return true;
    }
    this.persistVaultRenameJournalObject(createVaultRenameJournalForScope(scope, [...renames, entry]));
    return true;
  }

  /**
   * True when replaying these never-causally-anchored events could relink the
   * wrong file: a source name is occupied again, the composed terminal path is
   * missing, or the chain is a cycle. Nothing is guessed from titles.
   */
  private vaultRenameReplayIsAmbiguous(renames: readonly PendingVaultRename[]): boolean {
    return renames.some((_, index) => this.vaultRenameEntryIsAmbiguous(renames, index));
  }

  /** One entry of the check above: the composed terminal must exist as the right kind of item. */
  private vaultRenameEntryIsAmbiguous(renames: readonly PendingVaultRename[], index: number): boolean {
    const rename = renames[index];
    if (!rename) return false;
    const lookup = (path: string): TAbstractFile | null => this.app.vault.getAbstractFileByPath(path);
    let terminal = rename.newPath;
    let reoccupiedByLater = false;
    for (const later of renames.slice(index + 1)) {
      terminal = replacePathPrefix(terminal, later.oldPath, later.newPath);
      if (later.newPath === rename.oldPath || later.newPath.startsWith(`${rename.oldPath}/`)) reoccupiedByLater = true;
    }
    if (terminal === rename.oldPath) return true;
    const target = lookup(terminal);
    // A missing terminal, or a file where a folder was renamed (or the reverse), is never accepted.
    if (!target || (target instanceof TFolder) !== rename.folderRename) return true;
    return lookup(rename.oldPath) !== null && !reoccupiedByLater;
  }

  /**
   * Revalidate a journal-origin entry at the guarded repair boundary. Entries
   * observed live against the current capture keep the ordinary path.
   */
  private vaultRenameHeadNeedsHold(head: PendingVaultRename): boolean {
    if (!this.vaultRenameReplayAllowed()) return true;
    if (!this.journalOriginRenames.has(head)) return false;
    const index = this.pendingVaultRenames.indexOf(head);
    if (index < 0 || !this.vaultRenameEntryIsAmbiguous(this.pendingVaultRenames, index)) return false;
    const journal = this.retainedVaultRenameJournal;
    const scope: VaultRenameScope = journal?.scope ?? { kind: "bound", vaultId: this.store.vaultId };
    this.blockVaultRenameJournal("ambiguous-path", scope, this.pendingVaultRenames);
    return true;
  }

  /**
   * Bind a bootstrap journal to the accepted established identity: durable
   * first, then repair. Returns whether it is now bound to the current store.
   */
  private bindBootstrapVaultRenameJournal(): boolean {
    const journal = this.retainedVaultRenameJournal;
    if (!journal || journal.scope.kind !== "bootstrap" || journal.blocked !== null) return false;
    const vaultId = this.store.vaultId;
    // A provisional identity, a read-only state or suppressed persistence is
    // never authority to bind or rewrite anything.
    if (!this.storeIsFinalEstablishedAuthority()) return false;
    const expected = journal.scope.expectedVaultId;
    if (expected !== null && expected !== vaultId) return false;
    const profile = this.knownEstablishedVaultId();
    if (profile !== null && profile !== vaultId) return false;
    if (this.vaultRenameReplayIsAmbiguous(journal.renames)) {
      this.blockVaultRenameJournal("ambiguous-path", journal.scope, journal.renames);
      return false;
    }
    const bound = createVaultRenameJournalForScope({ kind: "bound", vaultId }, journal.renames);
    try {
      if (typeof this.app.saveLocalStorage !== "function") throw new Error("Obsidian's device-local storage API is unavailable.");
      this.saveLocalStorageConfirmed(VAULT_RENAME_JOURNAL_KEY, bound);
    } catch (error) {
      // Keep bootstrap scope and defer repair; a crash now cannot claim completion.
      console.error("Knowledge Base Command Center could not bind its vault-rename repair journal", error);
      this.noticeVaultRenameJournalWriteFailure();
      return false;
    }
    this.retainedVaultRenameJournal = bound;
    return true;
  }

  private noticeVaultRenameJournalWriteFailure(): void {
    new Notice("Your vault was renamed, but the plugin could not save its repair notes on this device. Keep Obsidian open until your organization finishes updating. If editing stays paused, back up the plugin data before restarting.", 15000);
  }

  private captureLiveDeviceLocalState(): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    // Inspection-only data must not replace the retained profile, even when
    // the Recovery Center has read that profile for read-only diagnostics.
    if (!this.deviceLocalStateLoaded || this.dataCompatibilityWarning) return;
    // A committed multi-base operation can remain protected only by its durable batch
    // journal when the marker-free finalizer is rejected. Generic view-state
    // capture must not replace that sole recovery authority in memory; doing
    // so would also let a later save erase it from localStorage.
    if (this.stagedRequiredUndoBatchCommit) return;
    if (!this.committedStoreSnapshot
      && this.deviceLocalState
      && this.deviceLocalState.vaultId !== this.store.vaultId) {
      // Startup may currently expose only a random missing-data fallback. A
      // retained profile for another identity may be the exact established
      // vault Sync is about to deliver, so never replace it with this
      // uncommitted bootstrap's empty route/history.
      return;
    }
    try {
      this.deviceLocalState = this.buildDeviceLocalState().state;
      this.deviceLocalStateLoaded = true;
    } catch (error) {
      console.error("Knowledge Base Command Center could not capture device-local state", error);
    }
  }

  private persistDeviceLocalState(): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    // Only the protected batch finalizer or explicit reconciliation may remove
    // a staged multi-base journal. Route/view saves are intentionally deferred
    // until restart if that finalization could not be made durable.
    if (this.stagedRequiredUndoBatchCommit) return;
    if (!this.committedStoreSnapshot
      && this.deviceLocalState
      && this.deviceLocalState.vaultId !== this.store.vaultId) {
      // Do not let a selection/onClose save from the uncommitted random
      // missing-data fallback replace a retained established-vault profile.
      return;
    }
    const state = this.buildDeviceLocalState().state;
    this.storeDeviceLocalState(state);
  }

  private persistDeviceLocalStateSafely(): void {
    try {
      this.persistDeviceLocalState();
    } catch (error) {
      console.error("Knowledge Base Command Center could not persist device-local state", error);
      new Notice("The knowledge base was saved, but this device's current route or undo history could not be remembered.", 8000);
    }
  }

  private localStateRetainsPendingUndo(
    state: DeviceLocalPluginState,
    pending: PendingRequiredUndoCommit,
  ): boolean {
    const undoStack = state.bases
      .find((base) => base.baseId === pending.baseId)
      ?.view.undoStack ?? [];
    const newestUndo = undoStack[undoStack.length - 1];
    return newestUndo?.at === pending.undoSnapshotAt
      && fingerprintText(canonicalJsonString(newestUndo)) === pending.undoSnapshotFingerprint;
  }

  private committedAuthorityMatchesPendingUndo(
    store: PluginStore,
    pending: PendingRequiredUndoCommit | PendingRequiredUndoBatchEntry | PendingHistoryTransitionCommit,
  ): boolean {
    const entry = store.bases.find((candidate) => candidate.id === pending.baseId);
    return entry?.semanticRevision === pending.candidateSemanticRevision
      && entry.semanticHead === pending.candidateSemanticHead
      && entry.semanticHash === pending.candidateSemanticHash;
  }

  /** The prior binding recorded for a journaled base, if the envelope extension survived. */
  private journaledPriorBinding(state: DeviceLocalPluginState, baseId: string): DeviceHistoryBinding | undefined {
    return state.pendingPriorHistoryBinding?.bindings[baseId];
  }

  /**
   * True only when the envelope recorded a prior binding and the staged base
   * still carries that same one. This is a consistency check between two
   * values written together before the action, not a recomputation: the
   * pre-action payload cannot be rebuilt from a loaded candidate.
   */
  private priorHistoryBindingIsProven(
    local: DeviceLocalKnowledgeBaseState,
    prior: DeviceHistoryBinding | undefined,
  ): boolean {
    return Boolean(prior && local.historyBinding && local.historyBinding.fingerprint === prior.fingerprint);
  }

  /**
   * Exact candidate loaded: keep the newly proven required-Undo step. Entries
   * beneath it survive only with a proven prior binding; an unverified older
   * tail is reset rather than blessed by this one proof.
   */
  private promoteExactCandidateHistory(
    local: DeviceLocalKnowledgeBaseState,
    prior: DeviceHistoryBinding | undefined,
    candidateFingerprint: string,
  ): void {
    if (!this.priorHistoryBindingIsProven(local, prior)) {
      local.view.undoStack = local.view.undoStack.slice(-1);
    }
    local.historyBinding = { v: 1, fingerprint: candidateFingerprint };
  }

  /**
   * Parent or noncandidate loaded: the prior history returns with the binding
   * it had before the action (none for a legacy journal). The ordinary
   * per-base comparison against the loaded payload then decides its fate.
   */
  private restorePriorHistoryBinding(
    local: DeviceLocalKnowledgeBaseState,
    prior: DeviceHistoryBinding | undefined,
  ): void {
    if (prior) local.historyBinding = { ...prior };
    else delete local.historyBinding;
  }

  /**
   * Resolve a pre-commit local journal only against an accepted store identity.
   * A matching causal head promotes Undo and clears pre-transaction Redo; any
   * other head removes the staged Undo and restores the retained Redo stack.
   */
  private reconcilePendingRequiredUndoCommit(store: PluginStore): boolean {
    const state = this.deviceLocalState;
    const pending = state?.pendingRequiredUndoCommit;
    if (!state || !pending || state.vaultId !== store.vaultId) return false;
    if (!this.localStateRetainsPendingUndo(state, pending)) {
      throw new Error("The pending required Undo journal no longer identifies its staged snapshot.");
    }
    const resolved = cloneJsonValue(state);
    const local = resolved.bases.find((base) => base.baseId === pending.baseId);
    if (!local) throw new Error("The pending required Undo journal refers to an unavailable knowledge base.");
    if (this.committedAuthorityMatchesPendingUndo(store, pending)) {
      local.view.redoStack = [];
      this.promoteExactCandidateHistory(local, this.journaledPriorBinding(state, pending.baseId), pending.candidateSemanticHash);
    } else {
      local.view.undoStack = local.view.undoStack.slice(0, -1);
      this.restorePriorHistoryBinding(local, this.journaledPriorBinding(state, pending.baseId));
    }
    delete resolved.pendingRequiredUndoCommit;
    delete resolved.pendingPriorHistoryBinding;
    // Apply the resolved state in memory even if the cleanup write fails. The
    // durable marker remains safe and will be resolved again on next startup.
    this.deviceLocalState = resolved;
    this.deviceLocalStateLoaded = true;
    try {
      this.storeDeviceLocalState(resolved, true);
    } catch (error) {
      console.error("Knowledge Base Command Center could not finalize its pending required Undo journal", error);
      new Notice("Required undo history was recovered safely, but its local journal could not be finalized. Obsidian will retry on restart.", 10000);
    }
    return true;
  }

  private localStateRetainsPendingUndoBatchEntry(
    state: DeviceLocalPluginState,
    pending: PendingRequiredUndoBatchEntry,
  ): boolean {
    const local = state.bases.find((base) => base.baseId === pending.baseId);
    const undoStack = local?.view.undoStack ?? [];
    const newestUndo = undoStack[undoStack.length - 1];
    return Boolean(local
      && newestUndo?.at === pending.undoSnapshotAt
      && fingerprintText(canonicalJsonString(newestUndo)) === pending.undoSnapshotFingerprint
      && (pending.baseExistedBefore
        || (undoStack.length === 1 && local.view.redoStack.length === 0)));
  }

  /** Resolve every destination in an atomic multi-base journal independently. */
  private reconcilePendingRequiredUndoBatchCommit(store: PluginStore): boolean {
    const state = this.deviceLocalState;
    const pending = state?.pendingRequiredUndoBatchCommit;
    if (!state || !pending || state.vaultId !== store.vaultId) return false;
    // Retain the synchronous write barrier until the marker-free cleanup is
    // itself durable. If that write fails, view saves and later semantic
    // operations cannot overwrite the still-durable pending journal.
    this.stagedRequiredUndoBatchCommit = pending;
    this.stagedRequiredUndoBatchOperationLabel = "multi-base change";
    const resolved = cloneJsonValue(state);
    for (const entry of pending.entries) {
      const localIndex = resolved.bases.findIndex((base) => base.baseId === entry.baseId);
      const local = localIndex >= 0 ? resolved.bases[localIndex] : undefined;
      if (!local || !this.localStateRetainsPendingUndoBatchEntry(resolved, entry)) {
        throw new Error("The pending required Undo batch no longer identifies every staged snapshot exactly.");
      }
      if (this.committedAuthorityMatchesPendingUndo(store, entry)) {
        local.view.redoStack = [];
        this.promoteExactCandidateHistory(local, this.journaledPriorBinding(state, entry.baseId), entry.candidateSemanticHash);
      } else if (entry.baseExistedBefore) {
        local.view.undoStack = local.view.undoStack.slice(0, -1);
        this.restorePriorHistoryBinding(local, this.journaledPriorBinding(state, entry.baseId));
      } else {
        // A staged local profile for a new destination must never attach to a
        // missing, rejected, or different same-ID semantic authority.
        resolved.bases.splice(localIndex, 1);
      }
    }
    delete resolved.pendingRequiredUndoBatchCommit;
    delete resolved.pendingPriorHistoryBinding;
    if (!resolved.bases.some((base) => base.baseId === resolved.activeBaseId)) {
      resolved.activeBaseId = resolved.bases.some((base) => base.baseId === store.activeBaseId)
        ? store.activeBaseId
        : resolved.bases[0]?.baseId ?? store.activeBaseId;
    }
    this.deviceLocalState = resolved;
    this.deviceLocalStateLoaded = true;
    try {
      this.storeDeviceLocalState(resolved, true, true);
      this.stagedRequiredUndoBatchCommit = null;
      this.stagedRequiredUndoBatchOperationLabel = "multi-base change";
    } catch (error) {
      console.error("Knowledge Base Command Center could not finalize its pending required Undo batch", error);
      new Notice("Multi-base undo history was recovered safely, but its local journal could not be finalized. Obsidian will retry on restart.", 10000);
    }
    return true;
  }

  /** Resolve a staged Undo/Redo transition only against its exact candidate. */
  private reconcilePendingHistoryTransitionCommit(store: PluginStore): boolean {
    const state = this.deviceLocalState;
    const pending = state?.pendingHistoryTransitionCommit;
    if (!state || !pending || state.vaultId !== store.vaultId) return false;
    const resolved = cloneJsonValue(state);
    const local = resolved.bases.find((base) => base.baseId === pending.baseId);
    if (!local) throw new Error("The pending history transition refers to an unavailable knowledge base.");
    if (this.committedAuthorityMatchesPendingUndo(store, pending)) {
      const olderIsBound = this.priorHistoryBindingIsProven(local, this.journaledPriorBinding(state, pending.baseId));
      const post = projectPendingHistoryTransition(
        local.view.undoStack,
        local.view.redoStack,
        pending,
      );
      // The inverse snapshot is the one step this journal proves exactly.
      // Entries beneath it come from the prior stacks and are kept only when
      // their prior binding is present and was the staged one.
      let undoStack = post.undoStack;
      let redoStack = post.redoStack;
      if (!olderIsBound) {
        if (pending.direction === "undo") {
          undoStack = [];
          redoStack = post.redoStack.slice(-1);
        } else {
          redoStack = [];
          undoStack = post.undoStack.slice(-1);
        }
      }
      local.view.undoStack = undoStack;
      local.view.redoStack = redoStack;
      local.historyBinding = { v: 1, fingerprint: pending.candidateSemanticHash };
    } else {
      // The local base already carries the exact pre-transition stacks. A
      // rejected, compensated, or newer synced head must never receive the
      // candidate's history transition.
      projectPendingHistoryTransition(
        local.view.undoStack,
        local.view.redoStack,
        pending,
      );
      this.restorePriorHistoryBinding(local, this.journaledPriorBinding(state, pending.baseId));
    }
    delete resolved.pendingHistoryTransitionCommit;
    delete resolved.pendingPriorHistoryBinding;
    this.deviceLocalState = resolved;
    this.deviceLocalStateLoaded = true;
    try {
      this.storeDeviceLocalState(resolved, true);
    } catch (error) {
      console.error("Knowledge Base Command Center could not finalize its pending history transition", error);
      new Notice("Undo or redo history was recovered safely, but its local journal could not be finalized. Obsidian will retry on restart.", 10000);
    }
    return true;
  }

  /**
   * Persist and verify the exact Undo snapshot required by a destructive
   * organization transaction before its synced semantic payload may commit.
   * The ordinary local-state builder is allowed to discard old history to
   * stay inside the 4 MiB device budget; this boundary additionally proves
   * that the new transaction snapshot itself survived that reduction.
   */
  private persistRequiredUndoState(
    baseId: string,
    snapshot: PersonalSnapshot,
    pending: PendingRequiredUndoCommit | null,
    previousRedoStack: PersonalSnapshot[],
    priorHistoryBinding: DeviceHistoryBinding | undefined,
  ): boolean {
    const entry = this.store.bases.find((candidate) => candidate.id === baseId);
    if (!entry) throw new Error("The knowledge base requiring Undo is unavailable.");
    const liveRedoStack = entry.data.redoStack;
    if (pending) entry.data.redoStack = previousRedoStack;
    let built: ReturnType<typeof createDeviceLocalPluginStateWithReport>;
    try {
      // While the journal is staged, the older stacks are still bound to the
      // pre-action state (the live payload is already the candidate), so the
      // profile carries the prior binding the journal recorded, never a
      // fingerprint inferred from the candidate.
      built = this.buildDeviceLocalState(
        pending ?? undefined,
        undefined,
        undefined,
        pending ? new Map([[baseId, priorHistoryBinding ?? null]]) : undefined,
      );
    } catch (error) {
      if (pending && /could not be bounded safely/i.test(errorMessage(error))) {
        throw new Error("This change cannot keep its required Undo snapshot within the 4 MiB device-local limit. Export a same-vault recovery backup, then reduce the operation size.");
      }
      throw error;
    } finally {
      entry.data.redoStack = liveRedoStack;
    }
    const required = canonicalJsonString(snapshot);
    const retained = pending
      ? this.localStateRetainsPendingUndo(built.state, pending)
      : built.state.bases
        .find((base) => base.baseId === baseId)
        ?.view.undoStack.some((candidate) => canonicalJsonString(candidate) === required) ?? false;
    if (!retained) {
      throw new Error("This change cannot keep its required Undo snapshot within the 4 MiB device-local limit. Export a same-vault recovery backup, then reduce the operation size.");
    }
    this.storeDeviceLocalState(built.state, true);
    if (built.historyTruncated) {
      const localByBaseId = new Map(built.state.bases.map((base) => [base.baseId, base.view]));
      for (const candidate of this.store.bases) {
        const local = localByBaseId.get(candidate.id);
        candidate.data.undoStack = cloneJsonValue(local?.undoStack ?? []);
        candidate.data.redoStack = candidate.id === baseId && pending
          ? []
          : cloneJsonValue(local?.redoStack ?? []);
      }
      this.useActiveData(this.requireActiveBase().data);
    }
    return built.historyTruncated;
  }

  /** Retry the marker-free post-commit write and make any remaining failure explicit. */
  private finalizeRequiredUndoCommit(pending: PendingRequiredUndoCommit): void {
    if (!this.committedAuthorityMatchesPendingUndo(this.store, pending)) {
      console.error("Knowledge Base Command Center did not finalize required Undo because committed authority did not match its pending journal");
      new Notice("The change was saved. Its undo will be confirmed the next time Obsidian starts.", 10000);
      return;
    }
    const current = this.deviceLocalState;
    if (current
      && current.vaultId === this.store.vaultId
      && !current.pendingRequiredUndoCommit
      && this.localStateRetainsPendingUndo(current, pending)) {
      return;
    }
    try {
      const built = this.buildDeviceLocalState();
      if (!this.localStateRetainsPendingUndo(built.state, pending)) {
        throw new Error("The committed change's required Undo snapshot was not retained.");
      }
      this.storeDeviceLocalState(built.state, true);
    } catch (error) {
      console.error("Knowledge Base Command Center could not promote its committed required Undo journal", error);
      new Notice("The change was saved and its undo is protected, but the last undo setup step did not finish (finalization failed). It will finish the next time Obsidian starts.", 12000);
    }
  }

  /** Stage every affected base's required Undo before an atomic multi-base write. */
  private persistRequiredUndoBatchState(
    beforeStore: PluginStore,
    pending: PendingRequiredUndoBatchCommit,
    operationLabel: RequiredUndoBatchOperationLabel,
  ): { historyTruncated: boolean; viewStateTruncated: boolean } {
    const beforeById = new Map(beforeStore.bases.map((entry) => [entry.id, entry]));
    const batchBaseIds = new Set(pending.entries.map((entry) => entry.baseId));
    const liveRedoByBaseId = new Map<string, PersonalSnapshot[]>();
    for (const pendingEntry of pending.entries) {
      const candidate = this.store.bases.find((entry) => entry.id === pendingEntry.baseId);
      if (!candidate) throw new Error(`A destination for ${operationLabel} is unavailable while staging its required Undo.`);
      liveRedoByBaseId.set(candidate.id, candidate.data.redoStack);
      const before = beforeById.get(candidate.id);
      candidate.data.redoStack = before ? before.data.redoStack : [];
    }
    let built: ReturnType<typeof createDeviceLocalPluginStateWithReport>;
    try {
      built = this.buildDeviceLocalState(
        undefined,
        undefined,
        pending,
        // Captured from the pre-operation clone, never from the mutated candidate.
        new Map(pending.entries.map((entry) => {
          const before = beforeById.get(entry.baseId);
          return [entry.baseId, (before ? this.priorHistoryBindingFor(before) : undefined) ?? null];
        })),
      );
    } catch (error) {
      if (/could not be bounded safely/i.test(errorMessage(error))) {
        if (operationLabel === "portfolio import") {
          throw new Error("This portfolio import cannot keep every mapped base's required Undo within the 4 MiB device-local limit. Keep the recovery files, then import fewer or smaller bases.");
        }
        throw new Error(`${requiredUndoBatchSubject(operationLabel)} cannot keep every affected base's required Undo within the 4 MiB device-local limit. Organize fewer notes or knowledge bases, then try again.`);
      }
      throw error;
    } finally {
      for (const [baseId, redoStack] of liveRedoByBaseId) {
        const candidate = this.store.bases.find((entry) => entry.id === baseId);
        if (candidate) candidate.data.redoStack = redoStack;
      }
    }
    if (!pending.entries.every((entry) => this.localStateRetainsPendingUndoBatchEntry(built.state, entry))) {
      if (operationLabel === "portfolio import") {
        throw new Error("This portfolio import cannot keep every mapped base's required Undo within the 4 MiB device-local limit. Keep the recovery files, then import fewer or smaller bases.");
      }
      throw new Error(`${requiredUndoBatchSubject(operationLabel)} cannot keep every affected base's required Undo within the 4 MiB device-local limit. Organize fewer notes or knowledge bases, then try again.`);
    }
    let boundedHistoryByBaseId: Map<string, {
      undoStack: PersonalSnapshot[];
      redoStack: PersonalSnapshot[];
    }> | null = null;
    if (built.historyTruncated) {
      const localByBaseId = new Map(built.state.bases.map((base) => [base.baseId, base.view]));
      boundedHistoryByBaseId = new Map(this.store.bases.map((candidate) => {
        const local = localByBaseId.get(candidate.id);
        return [candidate.id, {
          undoStack: cloneJsonValue(local?.undoStack ?? []),
          redoStack: batchBaseIds.has(candidate.id)
            ? []
            : cloneJsonValue(local?.redoStack ?? []),
        }];
      }));
    }
    // The durable journal is deliberately the final fallible preparation.
    // Everything below it is reference assignment only, so a failure cannot
    // strand a pending marker before the caller installs its write barrier.
    this.storeDeviceLocalState(built.state, true);
    if (boundedHistoryByBaseId) {
      for (const candidate of this.store.bases) {
        const history = boundedHistoryByBaseId.get(candidate.id);
        if (!history) continue;
        candidate.data.undoStack = history.undoStack;
        candidate.data.redoStack = history.redoStack;
      }
    }
    return {
      historyTruncated: built.historyTruncated,
      viewStateTruncated: built.viewStateTruncated,
    };
  }

  /** Write marker-free local state only after protecting and proving every mapped Undo. */
  private finalizeRequiredUndoBatchCommit(
    pending: PendingRequiredUndoBatchCommit,
    operationLabel: RequiredUndoBatchOperationLabel,
  ): { finalized: boolean; historyTruncated: boolean; viewStateTruncated: boolean } {
    const operationSubject = requiredUndoBatchSubject(operationLabel);
    let markerFreeWasStored = false;
    try {
      if (!pending.entries.every((entry) => this.committedAuthorityMatchesPendingUndo(this.store, entry))) {
        console.error(`Knowledge Base Command Center did not finalize ${operationLabel} Undo because committed authority did not match its pending batch`);
        new Notice(`${operationSubject} was saved. Its undo will be confirmed the next time Obsidian starts.`, 10000);
        return { finalized: false, historyTruncated: false, viewStateTruncated: false };
      }
      const current = this.deviceLocalState;
      if (current
        && current.vaultId === this.store.vaultId
        && !current.pendingRequiredUndoBatchCommit
        && pending.entries.every((entry) => this.localStateRetainsPendingUndoBatchEntry(current, entry))) {
        this.applyDeviceLocalState(this.store, current, { verifyHistory: false });
        this.useActiveData(this.requireActiveBase().data);
        this.invalidateRecordCache();
        return { finalized: true, historyTruncated: false, viewStateTruncated: false };
      }
      const built = this.buildDeviceLocalState(undefined, undefined, pending);
      if (!pending.entries.every((entry) => this.localStateRetainsPendingUndoBatchEntry(built.state, entry))) {
        throw new Error(`One or more committed ${operationLabel} Undo snapshots were not retained.`);
      }
      const markerFree = cloneJsonValue(built.state);
      delete markerFree.pendingRequiredUndoBatchCommit;
      if (!pending.entries.every((entry) => this.localStateRetainsPendingUndoBatchEntry(markerFree, entry))) {
        throw new Error(`One or more committed ${operationLabel} Undo snapshots changed during finalization.`);
      }
      this.storeDeviceLocalState(markerFree, true, true);
      markerFreeWasStored = true;
      // Conform the live projection to the exact bounded state before the
      // caller lowers the write barrier. Otherwise an immediate ordinary view
      // save could rebuild from pressure that the protected finalizer removed
      // and discard a non-active mapped base's required Undo.
      this.applyDeviceLocalState(this.store, markerFree, { verifyHistory: false });
      this.useActiveData(this.requireActiveBase().data);
      this.invalidateRecordCache();
      return {
        finalized: true,
        historyTruncated: built.historyTruncated,
        viewStateTruncated: built.viewStateTruncated,
      };
    } catch (error) {
      console.error("Knowledge Base Command Center could not promote its committed required Undo batch", error);
      new Notice(
        markerFreeWasStored
          ? `${operationSubject} was saved and its undo is safe, but the view could not refresh. Editing is paused until you restart Obsidian.`
          : `${operationSubject} was saved and its undo is protected, but the last undo setup step did not finish (finalization failed). It will finish the next time Obsidian starts.`,
        12000,
      );
      return { finalized: false, historyTruncated: false, viewStateTruncated: false };
    }
  }

  private noticeRequiredUndoBatchReduction(
    historyTruncated: boolean,
    viewStateTruncated: boolean,
    operationLabel: RequiredUndoBatchOperationLabel,
  ): void {
    if (!historyTruncated && !viewStateTruncated) return;
    const affectedBases = operationLabel === "portfolio import"
      ? "every imported base"
      : `every base affected by ${requiredUndoBatchSubject(operationLabel).toLocaleLowerCase()}`;
    new Notice(
      viewStateTruncated
        ? `To keep undo available for ${affectedBases}, older history and inactive view settings on this device were removed to stay within the 4-megabyte undo storage limit.`
        : `To keep undo available for ${affectedBases}, older undo or redo steps on this device were removed to stay within the 4-megabyte undo storage limit.`,
      10000,
    );
  }

  private localStateMatchesHistoryTransitionPost(
    state: DeviceLocalPluginState,
    pending: PendingHistoryTransitionCommit,
  ): boolean {
    const local = state.bases.find((base) => base.baseId === pending.baseId);
    return Boolean(local
      && deviceHistoryStackFingerprint(local.view.undoStack) === pending.postUndoStackFingerprint
      && deviceHistoryStackFingerprint(local.view.redoStack) === pending.postRedoStackFingerprint);
  }

  /** Persist the exact pre-transition stacks plus their bounded causal delta. */
  private persistHistoryTransitionState(
    baseId: string,
    pending: PendingHistoryTransitionCommit,
    priorUndoStack: PersonalSnapshot[],
    priorRedoStack: PersonalSnapshot[],
    priorHistoryBinding: DeviceHistoryBinding | undefined,
  ): boolean {
    const entry = this.store.bases.find((candidate) => candidate.id === baseId);
    if (!entry) throw new Error("The knowledge base using history is unavailable.");
    const postUndoStack = entry.data.undoStack;
    const postRedoStack = entry.data.redoStack;
    let built: ReturnType<typeof createDeviceLocalPluginStateWithReport>;
    entry.data.undoStack = priorUndoStack;
    entry.data.redoStack = priorRedoStack;
    try {
      built = this.buildDeviceLocalState(
        undefined,
        pending,
        undefined,
        new Map([[baseId, priorHistoryBinding ?? null]]),
      );
    } catch (error) {
      if (/could not be bounded safely/i.test(errorMessage(error))) {
        throw new Error(`This ${pending.direction} cannot keep its exact crash-safe history transition within the 4 MiB device-local limit. Export a same-vault recovery backup, then reduce local history size.`);
      }
      throw error;
    } finally {
      entry.data.undoStack = postUndoStack;
      entry.data.redoStack = postRedoStack;
    }
    const staged = built.state.bases.find((base) => base.baseId === baseId);
    if (!staged
      || deviceHistoryStackFingerprint(staged.view.undoStack) !== pending.priorUndoStackFingerprint
      || deviceHistoryStackFingerprint(staged.view.redoStack) !== pending.priorRedoStackFingerprint) {
      throw new Error(`This ${pending.direction} cannot keep its exact crash-safe history transition within the 4 MiB device-local limit. Export a same-vault recovery backup, then reduce local history size.`);
    }
    projectPendingHistoryTransition(staged.view.undoStack, staged.view.redoStack, pending);
    this.storeDeviceLocalState(built.state, true);
    if (built.historyTruncated) {
      const localByBaseId = new Map(built.state.bases.map((base) => [base.baseId, base.view]));
      for (const candidate of this.store.bases) {
        if (candidate.id === baseId) continue;
        const local = localByBaseId.get(candidate.id);
        candidate.data.undoStack = cloneJsonValue(local?.undoStack ?? []);
        candidate.data.redoStack = cloneJsonValue(local?.redoStack ?? []);
      }
      this.useActiveData(this.requireActiveBase().data);
    }
    return built.historyTruncated;
  }

  /** Promote the marker-free post-transition stacks after semantic commit. */
  private finalizeHistoryTransitionCommit(pending: PendingHistoryTransitionCommit): void {
    if (!this.committedAuthorityMatchesPendingUndo(this.store, pending)) {
      console.error("Knowledge Base Command Center did not finalize history because committed authority did not match its pending transition");
      new Notice(`The ${pending.direction} was saved. Its history will be confirmed the next time Obsidian starts.`, 10000);
      return;
    }
    const current = this.deviceLocalState;
    if (current
      && current.vaultId === this.store.vaultId
      && !current.pendingHistoryTransitionCommit
      && this.localStateMatchesHistoryTransitionPost(current, pending)) return;
    try {
      const built = this.buildDeviceLocalState();
      if (!this.localStateMatchesHistoryTransitionPost(built.state, pending)) {
        throw new Error("The committed history transition was not retained exactly.");
      }
      this.storeDeviceLocalState(built.state, true);
    } catch (error) {
      console.error("Knowledge Base Command Center could not promote its committed history transition", error);
      new Notice(`The ${pending.direction} was saved and its history is protected, but the last setup step did not finish (finalization failed). It will finish the next time Obsidian starts.`, 12000);
    }
  }

  private loadSyncRecoveryLocalState(): void {
    if (this.deviceLocalPersistenceSuppressed) {
      this.syncRecoveryLocalState = createDefaultSyncRecoveryLocalState();
      this.syncRecoveryLocalStateLoaded = true;
      return;
    }
    if (this.syncRecoveryLocalStateLoaded) return;
    this.syncRecoveryLocalStateLoaded = true;
    try {
      if (typeof this.app.loadLocalStorage !== "function") return;
      const loaded = this.app.loadLocalStorage(SYNC_RECOVERY_LOCAL_STATE_KEY) as unknown;
      if (loaded !== null && loaded !== undefined) {
        this.syncRecoveryLocalState = parseSyncRecoveryLocalState(loaded);
      }
    } catch {
      this.syncRecoveryLocalState = createDefaultSyncRecoveryLocalState();
      console.warn("Knowledge Base Command Center ignored malformed device-local Sync and Recovery state.");
    }
  }

  private persistSyncRecoveryLocalState(): boolean {
    if (this.deviceLocalPersistenceSuppressed) return false;
    this.loadSyncRecoveryLocalState();
    try {
      if (typeof this.app.saveLocalStorage === "function") {
        this.app.saveLocalStorage(SYNC_RECOVERY_LOCAL_STATE_KEY, this.syncRecoveryLocalState);
        return true;
      }
    } catch {
      // Diagnostics must never turn a successful organization write into a
      // failure or echo a storage error that may contain a private identifier.
      console.warn("Knowledge Base Command Center could not persist device-local Sync and Recovery state.");
    }
    return false;
  }

  private recordLocalSuccessfulSave(at = Date.now()): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    this.loadSyncRecoveryLocalState();
    this.syncRecoveryLocalState.lastLocalSaveAt = at;
    this.persistSyncRecoveryLocalState();
  }

  private recordExternalReload(outcome: ExternalReloadOutcome, at = Date.now()): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    this.loadSyncRecoveryLocalState();
    this.syncRecoveryLocalState.lastExternalReloadAt = at;
    this.syncRecoveryLocalState.lastExternalReloadOutcome = outcome;
    this.persistSyncRecoveryLocalState();
  }

  private recordSemanticConflicts(conflicts: readonly { baseId: string }[], at = Date.now()): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    if (conflicts.length === 0) return;
    this.loadSyncRecoveryLocalState();
    const counts = new Map<string, number>();
    for (const conflict of conflicts) counts.set(conflict.baseId, (counts.get(conflict.baseId) ?? 0) + 1);
    const replaced = new Set(counts.keys());
    this.syncRecoveryLocalState.semanticConflicts = [
      ...[...counts].map(([baseId, count]) => ({ baseId, at, count })),
      ...this.syncRecoveryLocalState.semanticConflicts.filter((entry) => !replaced.has(entry.baseId)),
    ].slice(0, MAX_KNOWLEDGE_BASES);
    this.persistSyncRecoveryLocalState();
  }

  /** Record an explicitly created same-vault recovery without retaining its path. */
  recordRecoveryExport(at = Date.now()): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    this.loadSyncRecoveryLocalState();
    this.syncRecoveryLocalState.lastRecoveryExportAt = at;
    this.persistSyncRecoveryLocalState();
  }

  getSyncRecoveryCenterSnapshot(): SyncRecoveryCenterSnapshot {
    this.loadSyncRecoveryLocalState();
    if (!this.deviceLocalStateLoaded) this.loadDeviceLocalState();
    const active = this.requireActiveBase();
    const committed = this.committedStoreSnapshot?.bases.find((entry) => entry.id === active.id);
    const semanticCommitState = !committed
      ? "unavailable"
      : committed.semanticRevision === active.semanticRevision
        && committed.semanticHead === active.semanticHead
        && committed.semanticHash === active.semanticHash
        ? "committed"
        : "pending";

    let artifactInspectionAvailable = true;
    const artifacts: Array<{ path: string; mtime: number }> = [];
    // Settings are bounded by the store's base limit. Include archived bases
    // and the historical default, without walking the vault or reading JSON.
    const configuredExportFolders = new Set(this.store.bases.map((base) =>
      normalizePath(base.data.settings.exportsFolder || SYNC_RECOVERY_EXPORT_FOLDER)));
    const exportFolders = [...new Set([...configuredExportFolders, SYNC_RECOVERY_EXPORT_FOLDER])];
    for (const path of exportFolders) {
      try {
        const folder = this.app.vault.getAbstractFileByPath(path);
        if (!(folder instanceof TFolder)) {
          // A missing folder may simply not have synced to this device yet.
          // The optional historical default need never have existed. Missing
          // configured folders, however, cannot establish a complete count.
          if (configuredExportFolders.has(path) || folder) artifactInspectionAvailable = false;
          continue;
        }
        const remaining = MAX_SYNC_RECOVERY_ARTIFACT_ENTRIES + 1 - artifacts.length;
        for (const entry of folder.children.slice(0, remaining)) {
          artifacts.push(entry instanceof TFile ? { path: entry.path, mtime: entry.stat.mtime } : { path: "", mtime: 0 });
        }
        if (artifacts.length > MAX_SYNC_RECOVERY_ARTIFACT_ENTRIES) break;
      } catch {
        artifactInspectionAvailable = false;
      }
    }
    const artifactSummary = summarizeRecoveryArtifacts(artifacts, MAX_SYNC_RECOVERY_ARTIFACT_ENTRIES, exportFolders);
    const localConflict = this.syncRecoveryLocalState.semanticConflicts.find((entry) => entry.baseId === active.id);
    const localStateApiAvailable = typeof this.app.loadLocalStorage === "function"
      && typeof this.app.saveLocalStorage === "function";
    const activeHasDeviceProfile = this.deviceLocalState?.bases.some((entry) => entry.baseId === active.id) ?? false;
    const deviceLocalStateProfile = !localStateApiAvailable
      ? "Device-local profile API unavailable"
      : this.deviceLocalFutureVersionRetained
        ? "Newer-version profile kept untouched on this device"
      : activeHasDeviceProfile
        ? "Active-base view profile stored on this device"
        : this.deviceLocalState?.bases.length
          ? "Other base view profiles stored on this device"
          : "No saved view profile on this device";
    const readOnly = this.isDataReadOnly();
    const requiredUndoBatchFinalizationPending = Boolean(this.stagedRequiredUndoBatchCommit);
    return {
      activeBaseName: privacySafeBaseName(active.data.settings.workspaceName),
      workspaceProfile: active.data.settings.workspaceMode === "ent-clinical" ? "ENT clinical preset" : "Generic knowledge base",
      semanticRevision: active.semanticRevision,
      semanticHeadSummary: summarizeSemanticHead(active.semanticHead),
      semanticCommitState,
      lastLocalSaveAt: this.syncRecoveryLocalState.lastLocalSaveAt,
      lastExternalReloadAt: this.syncRecoveryLocalState.lastExternalReloadAt,
      lastExternalReloadOutcome: this.syncRecoveryLocalState.lastExternalReloadOutcome,
      conflictRescueCount: artifactSummary.conflictRescueCount,
      conflictRescueCountIsLowerBound: artifactSummary.scanTruncated,
      artifactInspectionAvailable,
      newestConflictRescueAt: artifactSummary.newestConflictRescueAt,
      newestRecoveryExportAt: Math.max(
        this.syncRecoveryLocalState.lastRecoveryExportAt ?? 0,
        artifactSummary.newestNamedRecoveryAt ?? 0,
      ) || null,
      readOnly,
      readOnlyReason: requiredUndoBatchFinalizationPending
        ? `A committed ${requiredUndoBatchSubject(this.stagedRequiredUndoBatchOperationLabel).replace(/^The /u, "")} is waiting for protected local undo finalization. Organization remains protected until restart.`
        : privacySafeReadOnlyReason(this.dataCompatibilityWarning, {
          persistenceUncertain: this.persistenceUncertain,
          semanticConflictRescueFailed: this.semanticConflictRescueFailed,
        }),
      stickyUntilRestart: this.persistenceUncertain
        || this.semanticConflictRescueFailed
        || requiredUndoBatchFinalizationPending,
      activeBaseConcurrentEditAt: localConflict?.at ?? null,
      activeBaseConcurrentEditCount: localConflict?.count ?? 0,
      deviceProfile: describePlatform(Platform),
      configProfile: describeConfigProfile(this.app.vault.configDir),
      deviceLocalStateProfile,
    };
  }

  /**
   * Remove only this plugin's App-local state. This intentionally does not use
   * saveData/saveStoreSnapshot and therefore cannot rewrite synced data.json.
   */
  async clearDeviceLocalData(): Promise<void> {
    if (this.unloaded) throw new Error("The plugin is unloading.");
    if (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0 || this.externalReloadBusy) {
      throw new Error("Finish the current knowledge-base operation before clearing device-local data.");
    }
    if (typeof this.app.saveLocalStorage !== "function") {
      throw new Error("Obsidian's device-local storage API is unavailable.");
    }
    let clearFailed = false;
    for (const key of [
      DEVICE_LOCAL_STATE_KEY,
      SYNC_RECOVERY_LOCAL_STATE_KEY,
      VAULT_RENAME_JOURNAL_KEY,
      KBCC_RETURN_NAVIGATION_STATE_KEY,
      LEGACY_LIBRARY_IMAGE_PERMISSION_KEY,
    ]) {
      try {
        this.app.saveLocalStorage(key, null);
      } catch {
        clearFailed = true;
      }
    }
    if (clearFailed) throw new Error("One or more device-local values could not be cleared.");

    // A privacy reset suppresses every future device-local Organizer write in
    // this session. Close an already-open review before changing that policy so
    // it cannot continue to look writable against a now-invalid local journal.
    this.dismissActiveNoteOrganizer();

    // Keep every plugin-owned local value absent for the rest of this session. Pending
    // selection timers, view onClose hooks, successful saves, or Sync reloads
    // must not silently recreate privacy-reset state before uninstall/restart.
    this.deviceLocalPersistenceSuppressed = true;
    const neutral = this.neutralSyncedStore(this.store);
    this.store = neutral;
    this.useActiveData(this.requireActiveBase().data);
    this.deviceLocalState = null;
    this.deviceLocalStateLoaded = true;
    this.deviceLocalFutureVersionRetained = false;
    this.historyBindingByBase.clear();
    this.pendingVaultRenames = [];
    this.retainedVaultRenameJournal = null;
    this.journaledVaultRenameCount = 0;
    this.renameBootstrapEpisode = false;
    this.retainedProfileVaultId = null;
    this.vaultRenameSessionOverflow = false;
    this.vaultRenameJournalLoaded = true;
    if (this.dataCompatibilityWarning === this.vaultRenameJournalWarning) this.dataCompatibilityWarning = "";
    this.vaultRenameJournalWarning = "";
    // Explicit privacy reset is the one operation allowed to discard a
    // pending multi-base journal without reconciliation.
    this.stagedRequiredUndoBatchCommit = null;
    this.stagedRequiredUndoBatchOperationLabel = "multi-base change";
    this.syncRecoveryLocalState = createDefaultSyncRecoveryLocalState();
    this.syncRecoveryLocalStateLoaded = true;
    this.kbccReturnNavigationState = null;
    this.kbccReturnNavigationStateLoaded = true;
    this.kbccReturnPersistenceWarningShown = false;
    this.lastFollowUpUndo = null;
    this.noteOrganizerBatchHistory = null;
    try {
      await this.refreshViews(false);
    } catch {
      // The local values are already cleared. Reopening the view is sufficient
      // if an unrelated leaf failed to refresh; never turn this into a data
      // write or expose a potentially private view error in the confirmation.
      console.error("Knowledge Base Command Center cleared device-local data but could not refresh every open view.");
    }
  }

  private maybeShowLegacyIndexReview(): void {
    if (this.unloaded || this.deviceLocalPersistenceSuppressed) return;
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    if (this.activeUpdateAnnouncementModal
      || this.appWriteBarrier?.activeUpdateAnnouncementVersion !== null
      || this.activeLegacyIndexReviewModal
      || this.appWriteBarrier?.activeNoteOrganizerGeneration !== null
      || this.isDataReadOnly()
      || !this.hasLegacyIndexSource()) return;
    const baseId = this.getActiveKnowledgeBaseId();
    const claims = this.appWriteBarrier?.legacyIndexReviewClaims;
    if (!claims || claims.has(baseId)) return;
    claims.add(baseId);
    this.openLegacyIndexReview();
  }

  /** Open the exact active-base review from startup, Settings, or the Index. */
  openLegacyIndexReview(sourceId?: string): void {
    if (this.unloaded || this.deviceLocalPersistenceSuppressed) return;
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    if (this.isDataReadOnly()) {
      new Notice("Knowledge-base organization is read-only. Resolve the protection state before reviewing this legacy index source.", 8000);
      return;
    }
    if (this.activeUpdateAnnouncementModal
      || this.appWriteBarrier?.activeUpdateAnnouncementVersion !== null) {
      new Notice("Close what’s new before reviewing the legacy index source.");
      return;
    }
    if (this.appWriteBarrier?.activeNoteOrganizerGeneration !== null) {
      new Notice("Close the note organizer before reviewing the legacy index source.");
      return;
    }
    if (this.activeLegacyIndexReviewModal) {
      new Notice("A legacy index review is already open.");
      return;
    }
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    if (this.appWriteBarrier?.activeLegacyIndexReviewBaseId !== null) {
      new Notice("A legacy index review is already open in another Obsidian window.");
      return;
    }

    let plan: LegacyIndexReviewPlan | undefined;
    try {
      const plans = this.getLegacyIndexReviewPlans();
      plan = sourceId
        ? plans.find((candidate) => candidate.source.id === sourceId)
        : plans.find((candidate) => candidate.sourceFolderAvailable) ?? plans[0];
    } catch (error) {
      new Notice(errorMessage(error, "The legacy Index source could not be reviewed."), 8000);
      return;
    }
    if (!plan) {
      new Notice("No unreviewed legacy index source remains in this knowledge base.");
      return;
    }

    const baseId = this.getActiveKnowledgeBaseId();
    let modal: LegacyIndexReviewModal;
    const clearActiveModal = (): void => {
      if (this.activeLegacyIndexReviewModal === modal) this.activeLegacyIndexReviewModal = null;
      if (this.activeLegacyIndexReviewBaseId === baseId) this.activeLegacyIndexReviewBaseId = "";
      if (this.appWriteBarrier?.activeLegacyIndexReviewBaseId === baseId) {
        this.appWriteBarrier.activeLegacyIndexReviewBaseId = null;
      }
    };
    modal = new LegacyIndexReviewModal(
      this,
      plan,
      () => this.settingsTab?.update(),
      clearActiveModal,
    );
    this.activeLegacyIndexReviewModal = modal;
    this.activeLegacyIndexReviewBaseId = baseId;
    if (this.appWriteBarrier) this.appWriteBarrier.activeLegacyIndexReviewBaseId = baseId;
    try {
      modal.open();
    } catch {
      clearActiveModal();
      console.warn("Knowledge Base Command Center could not open the legacy Index review.");
    }
  }

  /**
   * Announcements are App-local and are marked before opening. That ordering
   * makes an update window one-time even if another live plugin instance or a
   * quick reload follows immediately. Failure to persist fails closed instead
   * of showing the same announcement after every restart.
   */
  private maybeShowUpdateAnnouncement(
    initialLoad: Pick<PluginDataLoadResult, "compatible" | "sourceWasMissing">,
  ): void {
    if (this.updateAnnouncementHandled || this.unloaded || this.deviceLocalPersistenceSuppressed) return;
    this.updateAnnouncementHandled = true;
    if (!this.claimUpdateAnnouncementSession(this.manifest.version)) return;
    this.loadSyncRecoveryLocalState();
    const plan = planUpdateAnnouncement(
      this.manifest.version,
      this.syncRecoveryLocalState.highestPluginVersionSeen,
      initialLoad.compatible && !initialLoad.sourceWasMissing,
    );
    if (plan.shouldPersist && plan.nextHighestObservedVersion) {
      this.syncRecoveryLocalState.highestPluginVersionSeen = plan.nextHighestObservedVersion;
      if (!this.persistSyncRecoveryLocalState()) return;
    }
    if (!plan.announcement || this.unloaded || this.deviceLocalPersistenceSuppressed) return;
    this.openUpdateAnnouncement(plan.announcement);
  }

  private openCurrentUpdateAnnouncement(announcement: UpdateAnnouncement): void {
    if (this.unloaded || this.deviceLocalPersistenceSuppressed) return;
    this.claimUpdateAnnouncementSession(this.manifest.version);
    this.loadSyncRecoveryLocalState();
    const plan = planUpdateAnnouncement(
      this.manifest.version,
      this.syncRecoveryLocalState.highestPluginVersionSeen,
      false,
    );
    if (plan.shouldPersist && plan.nextHighestObservedVersion) {
      this.syncRecoveryLocalState.highestPluginVersionSeen = plan.nextHighestObservedVersion;
      this.persistSyncRecoveryLocalState();
    }
    this.updateAnnouncementHandled = true;
    this.openUpdateAnnouncement(announcement);
  }

  private openUpdateAnnouncement(announcement: UpdateAnnouncement): void {
    if (this.unloaded || this.deviceLocalPersistenceSuppressed || this.activeUpdateAnnouncementModal) return;
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    if (this.appWriteBarrier?.activeUpdateAnnouncementVersion !== null) return;
    if (this.appWriteBarrier?.activeNoteOrganizerGeneration !== null) {
      new Notice("Close the note organizer before opening what’s new.");
      return;
    }
    if (this.activeLegacyIndexReviewModal || this.appWriteBarrier?.activeLegacyIndexReviewBaseId !== null) {
      new Notice("Close the legacy index review before opening what’s new.");
      return;
    }
    const modal = new UpdateAnnouncementModal(this.app, announcement, () => {
      if (this.activeUpdateAnnouncementModal === modal) this.activeUpdateAnnouncementModal = null;
      if (this.appWriteBarrier?.activeUpdateAnnouncementVersion === announcement.version) {
        this.appWriteBarrier.activeUpdateAnnouncementVersion = null;
      }
      this.maybeShowLegacyIndexReview();
    });
    this.activeUpdateAnnouncementModal = modal;
    if (this.appWriteBarrier) this.appWriteBarrier.activeUpdateAnnouncementVersion = announcement.version;
    try {
      modal.open();
    } catch {
      if (this.activeUpdateAnnouncementModal === modal) this.activeUpdateAnnouncementModal = null;
      if (this.appWriteBarrier?.activeUpdateAnnouncementVersion === announcement.version) {
        this.appWriteBarrier.activeUpdateAnnouncementVersion = null;
      }
      // The release was already marked before presentation. Keep this generic:
      // modal failures must not reveal vault, device, or plugin-data details.
      console.warn("Knowledge Base Command Center could not open the update announcement.");
      this.maybeShowLegacyIndexReview();
    }
  }

  private claimUpdateAnnouncementSession(version: string): boolean {
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    const claims = this.appWriteBarrier?.updateAnnouncementClaims;
    if (!claims || claims.has(version)) return false;
    claims.add(version);
    return true;
  }

  /**
   * Enter the one conservative state used whenever a write may have reached
   * data.json but its compensating write could not be proven. The marker lives
   * on the shared App object so a replacement plugin instance cannot silently
   * reopen the uncertain file as writable.
   */
  markPersistenceUncertain(message: string): void {
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    const barrier = this.appWriteBarrier;
    const firstLocalWarning = !this.persistenceUncertain;
    if (barrier && !barrier.uncertainty) {
      barrier.uncertainty = { message, at: Date.now() };
    }
    this.persistenceUncertain = true;
    this.dataCompatibilityWarning = barrier?.uncertainty?.message ?? message;
    if (firstLocalWarning) new Notice(this.dataCompatibilityWarning, 15000);
  }

  private adoptSharedPersistenceUncertainty(): boolean {
    const uncertainty = this.appWriteBarrier?.uncertainty;
    if (!uncertainty) return false;
    this.persistenceUncertain = true;
    this.dataCompatibilityWarning = uncertainty.message;
    return true;
  }

  async loadPluginData(persistMigration = true, capturedRead?: PluginDataRead): Promise<PluginDataLoadResult> {
    if (capturedRead === undefined) {
      if (!this.appWriteBarrier) this.activateAppWriteBarrier();
      // A replacement instance must not read data.json while the instance it
      // replaced is still finishing an adapter write. Ordering only the later
      // writes would let this instance snapshot stale data and overwrite that
      // final old-instance edit with its first save.
      await this.appReadBarrier;
      if (this.unloaded) throw new Error("This plugin instance was unloaded before its data could be read.");
      this.adoptSharedPersistenceUncertainty();
    }
    let loaded: unknown = null;
    let restoredFromBackup = false;
    let corruptStorePreservationFailed = false;
    let corruptPrimaryGuard: CorruptPrimaryGuard | null = null;
    if (!this.persistenceUncertain) this.dataCompatibilityWarning = this.vaultRenameJournalWarning;
    try {
      if (capturedRead && "error" in capturedRead) throw capturedRead.error;
      loaded = capturedRead ? capturedRead.value : await this.loadData() as unknown;
      // The host returns undefined, with no error, for a data.json it cannot parse; null means missing.
      if (loaded === undefined && capturedRead === undefined && this.manifest.dir
        && await this.app.vault.adapter.exists(normalizePath(`${this.manifest.dir}/data.json`))) throw new Error("the file is unreadable");
    } catch (error) {
      // Every store save writes a parseable twin first, so a data.json torn by
      // a crash mid-write can be recovered without losing any base. External
      // captures never adopt this device's backup; only the startup read does.
      const recovered = capturedRead === undefined ? await this.readStoreBackup() : null;
      // The recovery writeback below replaces data.json; keep the unreadable
      // original as a forensic copy first so manual repair stays possible.
      const inspection: CorruptPrimaryInspection = recovered !== null || capturedRead === undefined
        ? await this.preserveCorruptStoreFile()
        : { kind: "failed" };
      if (recovered === null && inspection.kind !== "readable-replacement") {
        // A syntactically invalid data.json must not stop the plugin from loading.
        // Start from defaults and refuse to save so the original file survives.
        this.useActiveData(cloneJsonValue(DEFAULT_DATA));
        this.store = createDefaultStore(this.data);
        this.dataCompatibilityWarning = `Plugin data could not be parsed (${errorMessage(error)}). Personal organization is read-only so the existing data.json is not overwritten; repair or remove that file to continue.`;
        new Notice(this.dataCompatibilityWarning, 10000);
        return { recognizedStore: false, hasVaultId: false, identityNeedsWriteback: false, structuralRepairNeedsWriteback: false, remediationNeedsWriteback: false, sourceWasMissing: false, sourceVersion: 0, compatible: false };
      }
      if (inspection.kind === "readable-replacement") {
        // Sync can replace a torn file after loadData rejects but before backup
        // recovery begins. The newly readable primary is authoritative; never
        // relabel it as corrupt or overwrite it with the older backup.
        loaded = inspection.value;
        new Notice("Plugin data changed while a parse failure was being recovered. The newly readable data.json was opened and the older backup was not restored.", 12000);
      } else {
        loaded = recovered;
        restoredFromBackup = inspection.kind === "preserved";
        corruptPrimaryGuard = inspection.kind === "preserved" ? inspection.guard : null;
        corruptStorePreservationFailed = inspection.kind === "failed";
        new Notice(inspection.kind === "preserved"
          ? "Plugin data could not be parsed, so the automatic same-device backup was restored. The unreadable file was kept beside it. Verify your knowledge bases and recent changes."
          : "Plugin data could not be parsed. The automatic same-device backup was opened read-only because the unreadable data.json could not be preserved; copy both files manually before repairing anything.", 12000);
      }
    }
    if (capturedRead === undefined) {
      // Before migration, so this is what is on disk. After a backup restore
      // nothing was read: only the exact unreadable text is known.
      if (!restoredFromBackup && !corruptStorePreservationFailed) this.rememberPrimary(loaded);
      this.tornPrimary = corruptPrimaryGuard?.expectedRaw ?? null;
    }
    const sourceWasMissing = loaded === null
      || loaded === undefined
      || (typeof loaded === "object" && !Array.isArray(loaded) && Object.keys(loaded).length === 0);
    // A real missing-primary start opens a rename-bootstrap episode that ends
    // only when a final established identity is accepted (never inferred from
    // the shape of a vault ID).
    if (capturedRead === undefined && sourceWasMissing && !restoredFromBackup) this.renameBootstrapEpisode = true;
    // A missing data.json starts an empty bootstrap whose first save would
    // overwrite the last committed .bak. Keep that backup aside first.
    if (capturedRead === undefined && sourceWasMissing && !restoredFromBackup) await this.keepBackupBesideMissingPrimary();
    else if (capturedRead === undefined && !sourceWasMissing && !restoredFromBackup) {
      // A readable primary can be older than, or unrelated to, the .bak beside it.
      try {
        await this.keepBackupUnlessCovered(loaded);
      } catch (error) {
        console.error("Knowledge Base Command Center could not keep the data.json backup", error);
        this.markPersistenceUncertain(`The data.json backup could not be inspected or kept (${errorMessage(error)}). Organization stays read-only so that backup is not overwritten; restart Obsidian once storage is available.`);
      }
    }
    const sourceVersion = storedDataVersion(loaded);
    const loadedRecord = asUnknownRecord(loaded);
    const recognizedStore = isRecognizedPluginStore(loaded);
    const rawVaultId = typeof loadedRecord.vaultId === "string" ? loadedRecord.vaultId.trim() : "";
    const hadFinalVaultId = recognizedStore && Boolean(rawVaultId) && !isLegacyDeterministicMigratedVaultId(rawVaultId);
    // migrateStore below is the authoritative validation boundary. Retain the
    // earliest supported envelope so a still-pristine provisional identity can
    // be rebased if schema migration or deterministic repair changes its
    // fingerprint. The snapshot is used only after migrateStore has validated
    // the complete envelope successfully.
    const preMigrationStore = recognizedStore && sourceVersion <= STORE_VERSION && rawVaultId
      ? loaded as PluginStore
      : null;
    const unrecognizedPayloadIsPresent = loaded !== null
      && loaded !== undefined
      && (typeof loaded !== "object" || Array.isArray(loaded) || Object.keys(loadedRecord).length > 0);
    if (sourceVersion === 0 && unrecognizedPayloadIsPresent && !isRecognizedPluginData(loaded) && !recognizedStore) {
      this.useActiveData(cloneJsonValue(DEFAULT_DATA));
      this.store = createDefaultStore(this.data);
      this.dataCompatibilityWarning = "Plugin data has an unrecognized shape. Personal organization is read-only so the original data is not overwritten; export or repair data.json before continuing.";
      new Notice(this.dataCompatibilityWarning, 10000);
      return { recognizedStore: false, hasVaultId: false, identityNeedsWriteback: false, structuralRepairNeedsWriteback: false, remediationNeedsWriteback: false, sourceWasMissing, sourceVersion, compatible: false };
    }
    if (!recognizedStore && sourceVersion > DATA_VERSION && isRecognizedPluginData(loaded)) {
      try {
        this.useActiveData(migrateData(loaded));
        this.store = createDefaultStore(this.data);
        this.dataCompatibilityWarning = `Plugin data version ${sourceVersion} is newer than this build (v${DATA_VERSION}). Personal organization is read-only to prevent data loss.`;
      } catch (error) {
        this.useActiveData(cloneJsonValue(DEFAULT_DATA));
        this.store = createDefaultStore(this.data);
        this.dataCompatibilityWarning = `Newer plugin data could not be safely inspected (${errorMessage(error)}). Personal organization is read-only and the existing data.json was not overwritten.`;
      }
      new Notice(this.dataCompatibilityWarning, 10000);
      return { recognizedStore: false, hasVaultId: false, identityNeedsWriteback: false, structuralRepairNeedsWriteback: false, remediationNeedsWriteback: false, sourceWasMissing, sourceVersion, compatible: false };
    }
    let structuralRepairNeedsWriteback = false;
    /**
     * The bootstrap rollback snapshot, retained while it still describes the
     * live store. The commit block near the end of this method needs the very
     * same neutral projection; reusing this one drops a whole redundant clone
     * from the startup path and is discarded the moment repair edits the store.
     */
    let neutralBootstrapSnapshot: PluginStore | null = null;
    let legacyDeviceStateMigrationBlocked = false;
    let pendingLegacyDeviceState: DeviceLocalPluginState | undefined;
    let pendingLegacyHistoryTruncated = false;
    let pendingLegacyViewTruncated = false;
    try {
      this.store = migrateStore(loaded);
      if (recognizedStore && sourceVersion > STORE_VERSION) {
        // A readable future envelope is not authority for this build to reset
        // device-local history or finalize its pending recovery journals.
        this.useActiveData(this.requireActiveBase().data);
        this.dataCompatibilityWarning = `Plugin data version ${sourceVersion} is newer than this build (v${STORE_VERSION}). All knowledge bases are read-only to prevent data loss.`;
        new Notice(this.dataCompatibilityWarning, 10000);
        return { recognizedStore, hasVaultId: hadFinalVaultId, identityNeedsWriteback: false, structuralRepairNeedsWriteback: false, remediationNeedsWriteback: false, sourceWasMissing, sourceVersion, compatible: false };
      }
      structuralRepairNeedsWriteback = recognizedStore
        && sourceVersion === STORE_VERSION
        && pluginStoreNeedsNormalization(loaded, this.store);
      // The first supported authority can arrive through Sync after startup
      // refused a future envelope. Only now may its retained profile be read.
      this.loadDeviceLocalState();
      if (capturedRead === undefined) {
        this.reconcilePendingRequiredUndoCommit(this.store);
        this.reconcilePendingRequiredUndoBatchCommit(this.store);
        this.reconcilePendingHistoryTransitionCommit(this.store);
        const needsLegacyDeviceStateMigration = !this.deviceLocalPersistenceSuppressed
          && recognizedStore
          && sourceVersion < STORE_VERSION
          && this.deviceLocalState?.vaultId !== this.store.vaultId;
        if (needsLegacyDeviceStateMigration) {
          try {
            const built = createDeviceLocalPluginStateWithReport(this.store);
            this.storeDeviceLocalState(built.state, true);
            this.noticeLegacyDeviceStateTruncation(built.historyTruncated, built.viewStateTruncated);
          } catch {
            legacyDeviceStateMigrationBlocked = true;
          }
        }
      } else if (!this.deviceLocalPersistenceSuppressed
        && recognizedStore
        && sourceVersion < STORE_VERSION
        && this.deviceLocalState?.vaultId !== this.store.vaultId) {
        // An established pre-v14 store can first arrive through a Sync callback
        // after startup observed a transient missing data.json. Preserve its
        // embedded local route/history, but do not write or adopt the profile
        // until the external merge accepts this exact vault identity.
        const built = createDeviceLocalPluginStateWithReport(this.store);
        pendingLegacyDeviceState = built.state;
        pendingLegacyHistoryTruncated = built.historyTruncated;
        pendingLegacyViewTruncated = built.viewStateTruncated;
      }
      if (!legacyDeviceStateMigrationBlocked) {
        // A captured (external) payload is not yet authoritative: its binding
        // check, reset, notice and local save wait for the accepted merged
        // store (see the adoption path), so a losing arrival never resets or
        // saves empty history.
        this.applyDeviceLocalState(this.store, pendingLegacyDeviceState ?? this.deviceLocalState, {
          // With no committed local store (a missing-primary bootstrap) the
          // arriving store is the first authority this profile can attach to,
          // so it is verified as it attaches.
          verifyHistory: capturedRead === undefined || !this.committedStoreSnapshot,
        });
      }
      this.useActiveData(this.requireActiveBase().data);
      if (capturedRead === undefined) {
        neutralBootstrapSnapshot = this.neutralSyncedStore(this.store);
        this.rollbackStoreSnapshot = neutralBootstrapSnapshot;
      }
    } catch (error) {
      this.useActiveData(cloneJsonValue(DEFAULT_DATA));
      this.store = createDefaultStore(this.data);
      this.dataCompatibilityWarning = `Knowledge-base data could not be migrated (${errorMessage(error)}). The existing data.json remains read-only and was not overwritten.`;
      new Notice(this.dataCompatibilityWarning, 10000);
      return { recognizedStore, hasVaultId: hadFinalVaultId, identityNeedsWriteback: false, structuralRepairNeedsWriteback: false, remediationNeedsWriteback: false, sourceWasMissing, sourceVersion, compatible: false };
    }
    if (legacyDeviceStateMigrationBlocked) {
      this.dataCompatibilityWarning = "Legacy route and Undo history could not be moved into protected device-local storage. Knowledge-base organization remains read-only and the existing data.json was not overwritten.";
      new Notice(this.dataCompatibilityWarning, 12000);
      return {
        recognizedStore,
        hasVaultId: hadFinalVaultId,
        identityNeedsWriteback: false,
        structuralRepairNeedsWriteback: false,
        remediationNeedsWriteback: false,
        sourceWasMissing,
        sourceVersion,
        compatible: false,
      };
    }
    if (corruptStorePreservationFailed) {
      this.dataCompatibilityWarning = "The automatic backup is open read-only because the unreadable data.json could not be preserved. Copy data.json and data.json.bak manually, then repair or restore before enabling writes.";
      return { recognizedStore, hasVaultId: Boolean(this.store.vaultId), identityNeedsWriteback: false, structuralRepairNeedsWriteback: false, remediationNeedsWriteback: false, sourceWasMissing, sourceVersion, compatible: false };
    }
    if (this.persistenceUncertain) {
      new Notice(this.dataCompatibilityWarning, 15000);
      return {
        recognizedStore,
        hasVaultId: hadFinalVaultId,
        identityNeedsWriteback: false,
        structuralRepairNeedsWriteback: false,
        remediationNeedsWriteback: false,
        sourceWasMissing,
        sourceVersion,
        compatible: false,
      };
    }
    // The pre-repair envelope is consumed only by the writeback paths below,
    // all of which are inert on a steady-state startup. Cloning the whole
    // multi-base store unconditionally made every launch pay for a repair that
    // almost never runs, synchronously, before the plugin finished loading.
    // Capture it at the instant repair first mutates anything instead.
    let capturedPreRemediationStore: PluginStore | null = null;
    const capturePreRemediationStore = (): void => {
      capturedPreRemediationStore ??= cloneJsonValue(this.store);
      // The bootstrap projection is about to stop describing the live store.
      neutralBootstrapSnapshot = null;
    };
    const remediationNeedsWriteback = this.remediateInvalidClinicalIndexes(this.store.bases, capturePreRemediationStore);
    // With no repair mutation the live store still *is* its own pre-repair
    // envelope, so a clone taken here is identical to one taken above.
    const preRemediationStore = (): PluginStore => {
      capturePreRemediationStore();
      return capturedPreRemediationStore as PluginStore;
    };
    if (remediationNeedsWriteback) {
      const beforeRepair = preRemediationStore();
      // Migration identities fingerprint their pristine payload so two
      // devices upgrading the same old data can converge. ENT invariant
      // repair is deterministic and happens in the same atomic write, so
      // rebase any still-pristine provisional identity to the repaired payload
      // while retaining the device's random nonce. The helper rejects normal
      // identities and any provisional store edited after migration.
      for (const entry of this.store.bases) {
        const before = beforeRepair.bases.find((candidate) => candidate.id === entry.id);
        const semanticHash = semanticEntryFingerprint(entry);
        if (before && semanticHash === before.semanticHash) continue;
        // Deterministic migration repair is a causal child of the parsed
        // payload, not an unrelated user edit. Every device derives the same
        // child for the same parent and repaired payload.
        const parentHead = entry.semanticHead;
        entry.semanticRevision += 1;
        entry.semanticHash = semanticHash;
        entry.semanticHead = deterministicSemanticHead(parentHead, semanticHash, "clinical-index-remediation");
        entry.semanticLineage = boundedSemanticLineage([parentHead, ...entry.semanticLineage], entry.semanticHead);
      }
      this.useActiveData(this.requireActiveBase().data);
      this.invalidateRecordCache();
    }
    const schemaMigrationNeedsWriteback = recognizedStore && sourceVersion < STORE_VERSION;
    if (schemaMigrationNeedsWriteback || structuralRepairNeedsWriteback || remediationNeedsWriteback) {
      // Migration identities fingerprint their pristine payload so two
      // devices upgrading the same old data can converge. Rebase once from
      // the earliest pre-repair envelope to the final deterministically
      // repaired payload, retaining the random nonce. The helper rejects
      // normal identities and any provisional store edited after migration.
      try {
        const parentStore = preRemediationStore();
        rebaseProvisionalVaultIdAfterDeterministicRepair(
          preMigrationStore ?? parentStore,
          this.store,
          {
            parentStore,
            reason: remediationNeedsWriteback ? "clinical-index-remediation" : undefined,
          },
        );
      } catch (error) {
        // preMigrationStore is the raw pre-validation payload; a hand-repaired
        // envelope that satisfied migrateStore can still crash the fingerprint
        // helpers. A skipped rebase merely keeps the provisional identity — a
        // designed-for state — while a thrown one would abort onload entirely.
        console.error("Knowledge Base Command Center skipped rebasing a provisional vault identity after deterministic repair", error);
      }
    }
    try {
      if (persistMigration && !sourceWasMissing
        && (!recognizedStore || !hadFinalVaultId || sourceVersion !== STORE_VERSION
          || structuralRepairNeedsWriteback || remediationNeedsWriteback || restoredFromBackup)) {
        // Migration and every-base clinical remediation share one atomic store
        // write. A large vault therefore never receives one save per base.
        await this.saveStoreSnapshot(
          false,
          undefined,
          corruptPrimaryGuard
            ? () => this.assertCorruptPrimaryUnchanged(corruptPrimaryGuard)
            : undefined,
          loaded,
        );
      }
    } catch (error) {
      // Degrade to the designed read-only state instead of rethrowing: a
      // rejected startup writeback must not abort onload, or the view, every
      // command, and the settings tab never register and the user cannot even
      // reach the recovery guidance this warning gives them.
      if (error instanceof CorruptPrimarySupersededError || error instanceof StartupPrimarySupersededError) {
        this.dataCompatibilityWarning = error instanceof StartupPrimarySupersededError
          ? error.message
          : "data.json changed through Sync while automatic corrupt-file recovery was being prepared. The newer primary was not overwritten; restart Obsidian to load it. The recovered backup remains open read-only until then.";
        new Notice(this.dataCompatibilityWarning, 15000);
        console.warn("Knowledge Base Command Center cancelled its startup write because data.json changed", error);
        return {
          recognizedStore,
          hasVaultId: Boolean(this.store.vaultId),
          identityNeedsWriteback: false,
          structuralRepairNeedsWriteback: false,
          remediationNeedsWriteback: false,
          sourceWasMissing,
          sourceVersion,
          compatible: false,
        };
      }
      if (remediationNeedsWriteback) {
        this.store = preRemediationStore();
        this.useActiveData(this.requireActiveBase().data);
        this.invalidateRecordCache();
        this.markPersistenceUncertain("Automatic startup repair was rejected while saving and may already have reached data.json. The pre-repair organization remains available in memory, but knowledge bases stay read-only until Obsidian is restarted after data.json and a same-vault recovery are preserved.");
      } else {
        this.markPersistenceUncertain(`Migrated knowledge-base data could not be written back (${errorMessage(error)}). The migrated organization remains available in memory, but knowledge bases stay read-only until Obsidian is restarted after data.json and a same-vault recovery are preserved.`);
      }
      console.error("Knowledge Base Command Center could not persist the startup migration writeback", error);
    }
    // A missing data.json is an untrusted bootstrap state, not an authoritative
    // empty store. Do not persist or commit it merely because this device
    // enabled the plugin before Obsidian Sync delivered the existing payload.
    if (capturedRead === undefined && !sourceWasMissing) {
      this.committedStoreSnapshot = neutralBootstrapSnapshot ?? this.neutralSyncedStore(this.store);
      this.rollbackStoreSnapshot = cloneJsonValue(this.committedStoreSnapshot);
    }
    // A recognized interim deterministic identity is usable after migrateStore
    // rotates it in memory. External Sync can therefore reconcile it with a
    // concurrently rotated pristine copy instead of misclassifying it as flat
    // identity-less data.
    // The identity of a compatible primary loaded from disk at startup is a
    // persisted identity (a vault-migrated-… ID is written back and kept, see
    // model.ts migrateStore), so it is authoritative for rename binding. A
    // provisional ID that merely arrives through Sync in this session is not.
    if (capturedRead === undefined && !sourceWasMissing) this.startupPersistedVaultId = this.store.vaultId;
    if (this.replacedAtStartup) {
      const replaced = this.replacedAtStartup;
      this.replacedAtStartup = null;
      void this.reloadExternalSettings({ read: replaced, adapterWriteGeneration: -1 });
    }
    return {
      recognizedStore,
      hasVaultId: recognizedStore && Boolean(this.store.vaultId),
      identityNeedsWriteback: recognizedStore && !hadFinalVaultId,
      structuralRepairNeedsWriteback,
      remediationNeedsWriteback,
      sourceWasMissing,
      sourceVersion,
      compatible: true,
      ...(pendingLegacyDeviceState ? { legacyDeviceState: pendingLegacyDeviceState } : {}),
      ...(pendingLegacyHistoryTruncated ? { legacyDeviceStateHistoryTruncated: true } : {}),
      ...(pendingLegacyViewTruncated ? { legacyDeviceStateViewTruncated: true } : {}),
    };
  }

  async savePluginData(options: { finishAfterUnload?: boolean } = {}): Promise<void> {
    // A reload worker is itself queued on the shared logical barrier and waits
    // for every already-started local transaction to become idle. Registering
    // a new busy direct save behind that worker would deadlock: the worker
    // waits for the save, while the save cannot start until the worker exits.
    // Reject the late edit synchronously through the normal rollback guard,
    // without advertising an operation that can never begin. The promise owns
    // the queue even while presentation temporarily lowers the busy flag.
    if (this.isExternalReloadInProgress()) return this.savePluginDataOperation();
    this.directSaveBusyCount += 1;
    // enqueueAppLogicalOperation refuses work once unloaded, so the flag below
    // only reaches a Settings draft flush that was queued while still loaded.
    const finishAfterUnload = options.finishAfterUnload === true;
    const operation = this.enqueueAppLogicalOperation(() => this.savePluginDataOperation(false, finishAfterUnload));
    this.directSaveTransactionQueue = operation.then(() => undefined, () => undefined);
    try {
      await operation;
    } finally {
      this.directSaveBusyCount -= 1;
      this.announceOperationsIdle();
    }
  }

  private async savePluginDataOperation(withinExternalReload = false, finishAfterUnload = false): Promise<void> {
    // A Settings draft flush accepted before onunload may finish, like other
    // in-flight logical transactions: a replacement instance waits for this
    // logical tail before reading, and Sync and read-only checks still apply.
    if (this.unloaded && !finishAfterUnload) throw new Error("This plugin instance was unloaded before the change could be saved.");
    if (this.persistenceUncertain) throw new Error(this.dataCompatibilityWarning);
    if (this.dataCompatibilityWarning) return;
    // Resolve the owning base before the external-reload guard. A direct save
    // that was queued behind an adapter write can discover the Sync callback
    // only when its turn begins; its already-mutated live data must then be
    // restored to the last trusted snapshot instead of leaking into the merge
    // worker as if it had committed.
    const baseId = this.store.activeBaseId;
    const entry = this.store.bases.find((candidate) => candidate.id === baseId);
    if (!entry) throw new Error("The knowledge base being saved is unavailable.");
    if (this.stagedRequiredUndoBatchCommit) {
      // Direct/settings writers receive a live PluginData object and can
      // mutate it before requesting persistence. Restore the last committed
      // semantic authority while retaining this device's protected view and
      // history, then fail closed without moving any candidate head.
      const rollbackEntry = (this.committedStoreSnapshot ?? this.rollbackStoreSnapshot)
        ?.bases.find((candidate) => candidate.id === baseId);
      if (rollbackEntry) {
        const localView = capturePluginViewState(entry.data);
        const restoredData = cloneJsonValue(rollbackEntry.data);
        applyPluginViewState(restoredData, localView, true);
        entry.data = restoredData;
        entry.updatedAt = rollbackEntry.updatedAt;
        entry.semanticRevision = rollbackEntry.semanticRevision;
        entry.semanticHead = rollbackEntry.semanticHead;
        entry.semanticHash = rollbackEntry.semanticHash;
        entry.semanticLineage = [...rollbackEntry.semanticLineage];
        if (this.store.activeBaseId === baseId) this.useActiveData(restoredData);
        this.invalidateRecordCache();
      }
      throw new Error(`${requiredUndoBatchUndoLabel(this.stagedRequiredUndoBatchOperationLabel)} Undo finalization is pending. Restart Obsidian so the protected local journal can be reconciled before changing knowledge-base data.`);
    }
    if (this.externalReloadBusy || (!withinExternalReload && this.externalReloadPromise !== null)) {
      // An opaque PluginData snapshot cannot be safely merged with a synced
      // update to the same base: even a selection-only save could resurrect
      // stale collections or settings. Let the external file win atomically
      // and ask the user to repeat the overlapping local action instead.
      const rollbackEntry = (this.committedStoreSnapshot ?? this.rollbackStoreSnapshot)
        ?.bases.find((candidate) => candidate.id === baseId);
      if (rollbackEntry) {
        const localView = capturePluginViewState(entry.data);
        const restoredData = cloneJsonValue(rollbackEntry.data);
        applyPluginViewState(restoredData, localView, true);
        entry.data = restoredData;
        entry.updatedAt = rollbackEntry.updatedAt;
        entry.semanticRevision = rollbackEntry.semanticRevision;
        entry.semanticHead = rollbackEntry.semanticHead;
        entry.semanticHash = rollbackEntry.semanticHash;
        entry.semanticLineage = [...rollbackEntry.semanticLineage];
        if (this.store.activeBaseId === baseId) this.useActiveData(restoredData);
      }
      throw new Error("Knowledge-base data is reloading after a synced change. This overlapping edit was not saved; try it again now.");
    }
    // Bind the save to the base that owns `this.data` at call time. A user can
    // switch bases while a previous adapter write is still pending; resolving
    // the active base later inside the queue could otherwise attach one base's
    // data object to another base.
    enforceStoredTextBounds(this.data);
    entry.data = this.data;
    const attemptedSemanticData = JSON.stringify(semanticPluginDataProjection(this.data));
    // Organization/Undo transactions own a richer rollback boundary (including
    // transient history). Direct/settings saves need the committed or bootstrap
    // fallback here because no outer transaction will restore them.
    const rollbackEntryBeforeAttempt = this.dataTransactionBusy
      ? undefined
      : (this.committedStoreSnapshot ?? this.rollbackStoreSnapshot)
        ?.bases.find((candidate) => candidate.id === baseId);
    const previousUpdatedAt = entry.updatedAt;
    const previousSemanticRevision = entry.semanticRevision;
    const previousSemanticHead = entry.semanticHead;
    const previousSemanticHash = entry.semanticHash;
    const previousSemanticLineage = [...entry.semanticLineage];
    const semanticChanged = this.bumpEntrySemanticRevision(entry);
    if (!semanticChanged) {
      this.persistDeviceLocalState();
      return;
    }
    const attemptedUpdatedAt = entry.updatedAt;
    const attemptedSemanticRevision = entry.semanticRevision;
    const attemptedSemanticHead = entry.semanticHead;
    try {
      await this.saveStoreSnapshot();
    } catch (error) {
      const unseenDraft = error instanceof ExternalSettingsSupersededError && (this.leaving || this.unloaded)
        ? this.neutralSyncedStore(this.store)
        : null;
      // Direct settings controls can fail before any higher-level transaction
      // owns rollback. Do not leave a rejected save looking newer than the
      // committed base; a later overlapping call owns a different timestamp
      // and must not be clobbered here.
      const ownsLiveCausality = entry.updatedAt === attemptedUpdatedAt
        && entry.semanticRevision === attemptedSemanticRevision
        && entry.semanticHead === attemptedSemanticHead;
      if (ownsLiveCausality) {
        entry.updatedAt = previousUpdatedAt;
        entry.semanticRevision = previousSemanticRevision;
        entry.semanticHead = previousSemanticHead;
        entry.semanticHash = previousSemanticHash;
        entry.semanticLineage = previousSemanticLineage;
      }
      const liveEntry = this.store.bases.find((candidate) => candidate.id === baseId);
      if (rollbackEntryBeforeAttempt
        && liveEntry
        && ownsLiveCausality
        && JSON.stringify(semanticPluginDataProjection(liveEntry.data)) === attemptedSemanticData) {
        const localView = capturePluginViewState(liveEntry.data);
        const restoredData = cloneJsonValue(rollbackEntryBeforeAttempt.data);
        applyPluginViewState(restoredData, localView, true);
        liveEntry.data = restoredData;
        // The rejected queued attempt may have been based on an earlier
        // attempted head that did reach the adapter. Restore the trusted
        // committed causal endpoint before publishing the rollback, otherwise
        // matching that rejected head would incorrectly make the rollback look
        // already superseded while its semantic payload has changed.
        liveEntry.updatedAt = rollbackEntryBeforeAttempt.updatedAt;
        liveEntry.semanticRevision = rollbackEntryBeforeAttempt.semanticRevision;
        liveEntry.semanticHead = rollbackEntryBeforeAttempt.semanticHead;
        liveEntry.semanticHash = rollbackEntryBeforeAttempt.semanticHash;
        liveEntry.semanticLineage = [...rollbackEntryBeforeAttempt.semanticLineage];
        if (this.store.activeBaseId === baseId) this.useActiveData(restoredData);
        // A save that never reached data.json, or whose read-back failed, is
        // never compensated: the file on disk may be one KBCC did not read.
        const compensationNeeded = !primaryStoreWriteWasNotAttempted(error)
          && this.advanceRejectedSemanticAttempts();
        if (!this.externalReloadBusy) {
          if (compensationNeeded) {
            try {
              await this.saveStoreSnapshot();
            } catch (rollbackError) {
              console.error("Knowledge Base Command Center could not persist a rejected direct-save rollback", rollbackError);
              this.markPersistenceUncertain("A rejected knowledge-base edit may have reached Sync, and its compensating rollback could not be saved. Knowledge bases remain read-only until Obsidian is restarted after the plugin data.json is copied or a same-vault recovery is exported.");
              throw new Error(`${errorMessage(error)} The compensating rollback also failed; organization is now read-only.`);
            }
          } else {
            // A prerequisite backup/fence can fail before saveData is called.
            // No rejected causal head exists in that case, so the restored
            // committed state needs only its device-local view/history—not a
            // second primary attempt that could falsely poison read-only mode.
            this.persistDeviceLocalStateSafely();
          }
        }
      }
      if (unseenDraft) await this.rescueUnseen(unseenDraft, "A setting typed just before Obsidian closed was not saved, because a change from another device had arrived. This copy holds that setting.");
      throw error;
    }
  }

  /** Publish an in-memory rollback after a rejected write as its causal child. */
  async saveCompensatingRollback(): Promise<void> {
    // savePluginDataOperation normally publishes its own causal compensation.
    // Settings keeps this fallback for hosts that do not, but a second request
    // from an old unloaded tab must be a proven no-op once no rejected head is
    // left. Treating that redundant request as a failure would incorrectly
    // poison the shared App barrier after compensation already succeeded.
    if (this.rejectedSemanticAttemptsByBase.size === 0) return;
    // The external worker owns rejected-attempt advancement and authoritative
    // writeback while Sync is being reconciled. Waiting for that worker does
    // not register another busy operation behind it, so both transactions can
    // make progress. Any unexpected worker rejection still propagates to the
    // settings safety fallback.
    if (this.externalReloadPromise) {
      await this.externalReloadPromise;
      return;
    }
    this.directSaveBusyCount += 1;
    const operation = this.enqueueAppLogicalOperation(() => this.saveCompensatingRollbackOperation());
    this.directSaveTransactionQueue = operation.then(() => undefined, () => undefined);
    try {
      await operation;
    } finally {
      this.directSaveBusyCount -= 1;
      this.announceOperationsIdle();
    }
  }

  private async saveCompensatingRollbackOperation(): Promise<void> {
    if (this.rejectedSemanticAttemptsByBase.size === 0) return;
    if (this.unloaded) throw new Error("This plugin instance was unloaded before its rollback could be saved.");
    if (this.dataCompatibilityWarning) throw new Error(this.dataCompatibilityWarning);
    if (this.unconfirmedSaveRecorded) {
      // The file on disk may be one KBCC did not read: record only, never write.
      this.persistDeviceLocalStateSafely();
      return;
    }
    const changed = this.advanceRejectedSemanticAttempts();
    if (this.externalReloadBusy) return;
    if (!changed) {
      this.persistDeviceLocalState();
      return;
    }
    try {
      await this.saveStoreSnapshot();
    } catch (error) {
      this.markPersistenceUncertain("A rejected edit may have reached Sync, and its requested compensating rollback could not be saved. Knowledge bases remain read-only until Obsidian is restarted after the plugin data.json and a same-vault recovery are preserved.");
      throw error;
    }
  }

  /**
   * Persist only the explicit per-device view-state whitelist. Live semantic
   * fields are compared once, in place, with the committed entry before the
   * bounded local-state builder captures route/collapse/history. A selection
   * save therefore cannot smuggle organization or advance conflict resolution,
   * and it does not clone/project a very large semantic graph three times.
   */
  async saveViewState(
    withinOperation = false,
    onDeviceLocalPersistenceFailure?: (error: unknown) => void,
  ): Promise<void> {
    if (this.unloaded) throw new Error("This plugin instance was unloaded before the view state could be saved.");
    if (this.dataCompatibilityWarning) return;
    const baseId = this.store.activeBaseId;
    const sourceEntry = this.store.bases.find((entry) => entry.id === baseId && entry.archivedAt === null);
    if (!sourceEntry) throw new Error("The knowledge base view being saved is unavailable.");
    const externalGeneration = this.externalChangeGeneration;

    // A refresh that runs inside a base/organization operation already holds
    // the exclusivity these flags advertise; waiting for the caller's own
    // flags to clear would deadlock the operation barrier.
    while (!withinOperation && (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0)) {
      await this.waitForOperationsIdle();
      if (this.store.activeBaseId !== baseId) {
        throw new Error("The active knowledge base changed before its view state could be saved.");
      }
    }
    await this.saveQueue;
    if (this.externalReloadBusy || externalGeneration !== this.externalChangeGeneration) {
      throw new Error("Knowledge-base data is reloading after a synced change. This view state was not saved; try it again now.");
    }
    if (this.store.activeBaseId !== baseId) {
      throw new Error("The active knowledge base changed before its view state could be saved.");
    }

    // A missing data.json intentionally has no committed semantic authority,
    // but localStorage is precisely where harmless first-open route state may
    // live without publishing an empty bootstrap envelope through Sync.
    if (!this.committedStoreSnapshot) {
      try {
        this.persistDeviceLocalState();
      } catch (error) {
        if (!onDeviceLocalPersistenceFailure) throw error;
        onDeviceLocalPersistenceFailure(error);
      }
      return;
    }
    const committedEntry = this.committedStoreSnapshot.bases.find((entry) => entry.id === baseId && entry.archivedAt === null);
    const liveEntry = this.store.bases.find((entry) => entry.id === baseId && entry.archivedAt === null);
    if (!committedEntry || !liveEntry) {
      throw new Error("The committed knowledge base changed before its view state could be saved.");
    }
    if (liveEntry.semanticRevision !== committedEntry.semanticRevision
      || !pluginDataSemanticallyEqual(liveEntry.data, committedEntry.data)) {
      throw new Error("An unsaved organization change is still pending. Its view state was not saved separately.");
    }
    try {
      this.persistDeviceLocalState();
    } catch (error) {
      if (!onDeviceLocalPersistenceFailure) throw error;
      onDeviceLocalPersistenceFailure(error);
    }
  }

  private async saveStoreSnapshot(
    allowDuringExternalReload = false,
    expectedExternalGeneration?: number,
    primaryStoreGuard?: () => Promise<void>,
    backupAuthority?: unknown,
  ): Promise<void> {
    await this.saveExplicitStoreSnapshot(
      this.store,
      allowDuringExternalReload,
      expectedExternalGeneration,
      primaryStoreGuard,
      backupAuthority,
    );
  }

  private storeBackupPath(): string | null {
    const dir = this.manifest.dir;
    return dir ? normalizePath(`${dir}/data.json.bak`) : null;
  }

  /**
   * Obsidian's adapter rewrites data.json in place (no temp-file rename), so a
   * crash mid-write would otherwise truncate the only durable copy of every
   * knowledge base. Before a primary write this receives only the last
   * committed authority, never the candidate about to be attempted. A
   * rejected or fenced candidate therefore cannot be revived on restart.
   */
  private async writeStoreBackup(snapshot: unknown, prerequisite = true): Promise<void> {
    const path = this.storeBackupPath();
    if (!path) return;
    try {
      // A .bak that arrived since startup (or was never covered) is kept first.
      await this.keepBackupUnlessCovered(snapshot);
      const text = JSON.stringify(snapshot);
      await this.app.vault.adapter.write(path, text);
      this.ownBackupWrite = { text, generation: this.externalChangeGeneration };
    } catch (error) {
      console.error("Knowledge Base Command Center could not refresh the data.json backup", error);
      throw new Error(prerequisite
        ? `The data.json backup could not be refreshed (${errorMessage(error)}). The primary store was not written.`
        : `The primary store was saved, but its data.json backup could not be refreshed (${errorMessage(error)}).`);
    }
  }

  /**
   * Preserve the exact unparseable primary and return a CAS token for recovery.
   * A readable file observed here replaced the one for which loadData threw;
   * it must be loaded as the new primary, never copied aside and overwritten.
   */
  private async preserveCorruptStoreFile(): Promise<CorruptPrimaryInspection> {
    const dir = this.manifest.dir;
    if (!dir) return { kind: "failed" };
    try {
      const adapter = this.app.vault.adapter;
      const source = normalizePath(`${dir}/data.json`);
      if (!(await adapter.exists(source))) {
        return { kind: "preserved", guard: { path: source, expectedRaw: null } };
      }
      const raw = await adapter.read(source);
      try {
        return { kind: "readable-replacement", value: JSON.parse(raw) as unknown };
      } catch {
        // This is still the unreadable primary. Preserve these exact bytes and
        // retain them as the compare token for the queued recovery write.
      }
      await this.keepExactBackupCopy(raw, "data.json.corrupt-");
      return { kind: "preserved", guard: { path: source, expectedRaw: raw } };
    } catch (error) {
      console.error("Knowledge Base Command Center could not preserve the unreadable data.json", error);
      return { kind: "failed" };
    }
  }

  /** Last-moment compare guard before a backup recovery may replace data.json. */
  private async assertCorruptPrimaryUnchanged(guard: CorruptPrimaryGuard): Promise<void> {
    const adapter = this.app.vault.adapter;
    const exists = await adapter.exists(guard.path);
    if (guard.expectedRaw === null) {
      if (!exists) return;
      throw new CorruptPrimarySupersededError("data.json appeared after corrupt-file recovery inspected the primary.");
    }
    if (!exists) {
      throw new CorruptPrimarySupersededError("data.json disappeared after corrupt-file recovery preserved it.");
    }
    const currentRaw = await adapter.read(guard.path);
    if (currentRaw !== guard.expectedRaw) {
      throw new CorruptPrimarySupersededError("data.json changed after corrupt-file recovery preserved it.");
    }
  }

  /**
   * Startup found no data.json but a recognized same-device .bak. Copy its exact
   * text to a new data.json.bak-kept-<time> file (never overwriting) before any
   * save can replace .bak. If the copy fails, saving stays blocked. The backup
   * is never loaded as authority here.
   */
  private async keepBackupBesideMissingPrimary(): Promise<void> {
    const backupPath = this.storeBackupPath();
    const dir = this.manifest.dir;
    if (!backupPath || !dir) return;
    const adapter = this.app.vault.adapter;
    let raw: string;
    try {
      if (!(await adapter.exists(backupPath))) return;
      raw = await adapter.read(backupPath);
    } catch (error) {
      console.error("Knowledge Base Command Center could not inspect the data.json backup", error);
      this.markPersistenceUncertain(`data.json is missing and its last automatic backup could not be inspected (${errorMessage(error)}). Organization stays read-only so that backup is not overwritten; restart Obsidian once storage is available.`);
      return;
    }
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!isRecognizedPluginStore(parsed) && !isRecognizedPluginData(parsed)) return;
    } catch {
      return;
    }
    try {
      const kept = await this.keepExactBackupCopy(raw);
      if (kept.created) new Notice(`data.json is missing, so your last automatic backup was kept as ${kept.path}. Organization starts empty until data.json arrives. ${REVIEW_KEPT_COPIES_ROUTE}`, 15000);
    } catch (error) {
      console.error("Knowledge Base Command Center could not keep the data.json backup", error);
      this.markPersistenceUncertain(`data.json is missing and its last automatic backup could not be kept (${errorMessage(error)}). Organization stays read-only so that backup is not overwritten; restart Obsidian after data.json is restored or the backup is copied.`);
    }
  }

  /** An existing data.json.bak-kept-* file (newest 50 names) whose bytes equal `raw`, or null. */
  private async findKeptBackupCopy(raw: string, prefix: string): Promise<string | null> {
    const adapter = this.app.vault.adapter;
    const listed = await adapter.list(normalizePath(`${this.manifest.dir}`));
    const candidates = listed.files
      .filter((path) => path.slice(path.lastIndexOf("/") + 1).startsWith(prefix))
      .sort()
      .slice(-50);
    const rawBytes = new TextEncoder().encode(raw).length;
    for (const path of candidates) {
      let text: string;
      try {
        // Read a candidate only when its reported size matches; any doubt skips it,
        // which makes the caller write a new verified copy (the safe direction).
        const stat = await adapter.stat(path);
        if (!stat || stat.size !== rawBytes) continue;
        text = await adapter.read(path);
      } catch {
        continue;
      }
      if (text === raw) return path;
    }
    return null;
  }

  /**
   * Make sure the exact `raw` backup text exists in a kept file: reuse a verified
   * identical one, else write a new one (never overwriting) and verify it by
   * reading it back. Throws if preservation cannot be established.
   */
  private async keepExactBackupCopy(raw: string, prefix = "data.json.bak-kept-"): Promise<{ path: string; created: boolean }> {
    const existing = await this.findKeptBackupCopy(raw, prefix);
    if (existing) return { path: existing, created: false };
    const adapter = this.app.vault.adapter;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    let keptPath = normalizePath(`${this.manifest.dir}/${prefix}${stamp}`);
    for (let n = 2; await adapter.exists(keptPath); n += 1) {
      if (n > 1000) throw new Error("no unused kept-backup file name was available");
      keptPath = normalizePath(`${this.manifest.dir}/${prefix}${stamp}-${n}`);
    }
    await adapter.write(keptPath, raw);
    if (await adapter.read(keptPath) !== raw) throw new Error("the kept copy could not be verified");
    return { path: keptPath, created: true };
  }

  /** True when `raw` (the current .bak text) is safe to overwrite without a kept copy. */
  private backupIsCoveredBy(raw: string, authority: unknown): boolean {
    // Bytes this instance wrote itself, under the Sync generation still in force.
    // This never stands in for a kept copy existing.
    const own = this.ownBackupWrite;
    if (own && own.generation === this.externalChangeGeneration && own.text === raw) return true;
    if (raw === JSON.stringify(authority)) return true;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!isRecognizedPluginStore(parsed) || !isRecognizedPluginStore(authority)) return false;
      const backupVersion = storedDataVersion(parsed);
      const authorityVersion = storedDataVersion(authority);
      if (backupVersion > STORE_VERSION || authorityVersion > STORE_VERSION) return false;
      return storeBackupIsCoveredBy(migrateStore(parsed), migrateStore(authority), backupVersion >= 14 && authorityVersion >= 14);
    } catch {
      return false;
    }
  }

  private async readBackupSample(path: string): Promise<string | null> {
    const adapter = this.app.vault.adapter;
    if (!(await adapter.exists(path))) return null;
    return adapter.read(path);
  }

  /**
   * Before .bak is replaced: unless its text is provably covered by `authority`
   * (equal semantics or a validated causal ancestor with matching deletion
   * authority), make sure its exact bytes exist in a kept file and show one
   * notice for a new copy. .bak is re-read after every preservation; a changed
   * sample is preserved too, at most twice more, then this throws so the caller
   * writes nothing. The backup is never loaded as authority.
   */
  private async keepBackupUnlessCovered(authority: unknown): Promise<void> {
    const backupPath = this.storeBackupPath();
    if (!backupPath || !this.manifest.dir) return;
    let current = await this.readBackupSample(backupPath);
    for (let round = 0; ; round += 1) {
      if (current === null || this.backupIsCoveredBy(current, authority)) return;
      const kept = await this.keepExactBackupCopy(current);
      if (kept.created) {
        new Notice(`Your automatic backup differs from data.json and may hold newer changes, so it was kept as ${kept.path}. Nothing was restored automatically. ${REVIEW_KEPT_COPIES_ROUTE}`, 15000);
      }
      const recheck = await this.readBackupSample(backupPath);
      if (recheck === null || recheck === current) return;
      if (round >= 2) throw new Error("data.json.bak kept changing while it was being preserved");
      current = recheck;
    }
  }

  private async readStoreBackup(): Promise<unknown> {
    const path = this.storeBackupPath();
    if (!path) return null;
    try {
      const adapter = this.app.vault.adapter;
      if (!(await adapter.exists(path))) return null;
      const parsed = JSON.parse(await adapter.read(path)) as unknown;
      return isRecognizedPluginStore(parsed) || isRecognizedPluginData(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  private rememberPrimary(value: unknown): void {
    const before = this.knownPrimary;
    try {
      this.knownPrimary = value === null || value === undefined ? null : canonicalJsonString(value);
    } catch {
      // Too deeply nested to compare: it stays unread, so it is never replaced.
      this.knownPrimary = null;
    }
    if (before !== this.knownPrimary) this.previousPrimary = before;
  }

  /** KBCC's own content as it stands now: the last attempted save and the last two known files. */
  private ownPrimaries(): Set<string> {
    const own = new Set<string>();
    if (this.knownPrimary !== null) own.add(this.knownPrimary);
    if (this.previousPrimary !== null) own.add(this.previousPrimary);
    try {
      if (this.attemptedPrimary) own.add(canonicalJsonString(this.attemptedPrimary));
    } catch {
      // Too deeply nested to compare: it is then treated as another device's file.
    }
    return own;
  }

  private isOneOf(contents: Set<string>, value: unknown): boolean {
    try {
      return contents.has(canonicalJsonString(value));
    } catch {
      return false;
    }
  }

  /**
   * The content of data.json when KBCC has not taken it in, else null. Reads in
   * the calling turn. `replacing` is the read queued with the write itself: too
   * late to refuse, so it only reports. An unreadable file is kept as an exact
   * copy first, unless it is KBCC's own cut-short write.
   */
  private async findUnreadPrimary(replacing = false): Promise<{ value: unknown; raw: string } | null> {
    const dir = this.manifest.dir;
    if (!dir) return null;
    const path = normalizePath(`${dir}/data.json`);
    let raw: string;
    try {
      raw = await this.app.vault.adapter.read(path);
    } catch (error) {
      if (replacing) {
        // No file is expected before the first save; a failed read of a known one is worth a trace.
        if (this.knownPrimary !== null) console.error("Knowledge Base Command Center could not read data.json as it saved, so a change from another device may have been replaced without a copy", error);
        return null;
      }
      if (!(await this.app.vault.adapter.exists(path))) return null;
      console.error("Knowledge Base Command Center could not read data.json before saving", error);
      throw new UncheckedPrimaryError("The plugin's data file could not be read, so your last change was not saved. Try again in a moment.");
    }
    let value: unknown;
    try {
      value = JSON.parse(raw) as unknown;
    } catch {
      if (raw === this.tornPrimary) return null;
      if (!this.attemptedPrimary || !JSON.stringify(this.attemptedPrimary, undefined, 2).startsWith(raw)) {
        try {
          await this.keepExactBackupCopy(raw, "data.json.corrupt-");
        } catch (error) {
          console.error("Knowledge Base Command Center could not keep an unreadable data.json", error);
          const text = "The plugin's data file is damaged and a copy of it could not be kept";
          if (!replacing) throw new UncheckedPrimaryError(`${text}, so your last change was not saved. Check that the device has free space, then try again.`);
          new Notice(`${text}. Your last change replaced it.`, 15000);
          return null;
        }
      }
      this.tornPrimary = raw;
      return null;
    }
    if (value === null || (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0)) return null;
    const text = canonicalJsonString(value);
    if (text !== this.knownPrimary && (!this.attemptedPrimary || text !== canonicalJsonString(this.attemptedPrimary))) return { value, raw };
    this.knownPrimary = text;
    return null;
  }

  /** Hand an unread data.json to the Sync reload (never awaited here) and refuse the write that would replace it. */
  private refuseUnreadPrimary(unread: { value: unknown }): never {
    this.unreadRefusalCount += 1;
    void this.reloadExternalSettings({ read: unread, adapterWriteGeneration: this.adapterWriteGeneration });
    throw new ExternalSettingsSupersededError("A change from another device arrived just before this edit was saved. Your edit was not saved, so that change is not lost. Try your edit again.");
  }

  /**
   * The only place that replaces data.json. One more read is queued in the same
   * turn as the write; Obsidian runs both in order, so its own Sync cannot get
   * between them. An unread file seen there was just replaced, but its content
   * is still held: it goes to the reload, which merges or restores it.
   */
  private async replacePrimary(snapshot: unknown, atStartup = false): Promise<void> {
    const replacing = this.findUnreadPrimary(true);
    this.attemptedPrimary = snapshot;
    try {
      await this.saveData(snapshot);
    } finally {
      // Count settled adapter writes even when the adapter reports failure:
      // a partially completed write can still have replaced data.json.
      this.adapterWriteGeneration += 1;
      const replaced = await replacing;
      // On disk first: the app can be closed, or the reload can stop, before it is merged.
      if (replaced) await this.keepReplacedPrimary(replaced.raw);
      if (replaced && this.unloaded) await this.rescueUnseen(replaced.value as PluginStore, "A change from another device was replaced while the plugin was closing. This copy holds that change.");
      else if (replaced && atStartup) this.replacedAtStartup = replaced;
      else if (replaced) void this.reloadExternalSettings({ read: replaced, adapterWriteGeneration: -1 });
    }
  }

  private async keepReplacedPrimary(raw: string): Promise<void> {
    try {
      await this.keepExactBackupCopy(raw);
    } catch (error) {
      console.error("Knowledge Base Command Center could not keep a replaced data.json", error);
      new Notice("A change from another device was replaced just before it could be read, and a copy of it could not be kept. Check that the device has free space.", 15000);
    }
  }

  private async rescueUnseen(store: PluginStore, reason: string): Promise<void> {
    const path = await this.writeConflictRescueStore(store, reason);
    new Notice(path ? `${reason} It was kept at ${path}.` : `${reason} It could not be written.`, 15000);
  }

  /**
   * Obsidian 1.15.1 swallows data.json write errors, so saveData always
   * resolves. Read the file back and say what is on disk: "ok" (our snapshot),
   * "unchanged" (exactly the last committed authority: our write never
   * landed), "differs" (some other readable file, e.g. from Sync) or
   * "unreadable" (missing, cut short or unreadable).
   */
  private async readBackPrimary(expected: unknown, committed: unknown): Promise<"ok" | "unchanged" | "differs" | "unreadable"> {
    const dir = this.manifest.dir;
    if (!dir) return "ok";
    let found: unknown;
    try {
      found = JSON.parse(await this.app.vault.adapter.read(normalizePath(`${dir}/data.json`))) as unknown;
    } catch {
      return "unreadable";
    }
    const text = canonicalJsonString(found);
    if (text === canonicalJsonString(expected)) {
      this.knownPrimary = text;
      return "ok";
    }
    return committed && text === canonicalJsonString(committed) ? "unchanged" : "differs";
  }

  /**
   * Throws unless data.json now holds `snapshot`. Never writes. A failed
   * confirmation never triggers a compensating write: the file on disk is
   * either still the last committed one, unreadable, or one KBCC has not
   * parsed (Sync, possibly newer data), and none of those may be replaced.
   */
  private async confirmPrimaryWrite(snapshot: PluginStore, startReload: boolean): Promise<void> {
    const committed = this.committedStoreSnapshot;
    const state = await this.readBackPrimary(snapshot, committed);
    if (state === "ok") return;
    const text = "Your last change could not be confirmed as saved, so it was undone on screen. Check that the device has free space and that Sync has finished, then try again.";
    // Our write may have reached Sync before the file changed or became
    // unreadable: keep its record so that edit cannot come back through a
    // merge. Recording never writes. The callers' compensating write is
    // skipped for "unchanged" and "unreadable" (marked below), and for
    // "differs" a reload is running or editing is stopped.
    this.recordRejectedSemanticAttempts(snapshot);
    this.unconfirmedSaveRecorded = true;
    if (state !== "differs") throw markPrimaryStoreWriteNotAttempted(new Error(text));
    // Another file arrived. The host may not tell us (it just stamped its own
    // write time), so start the Sync reload ourselves, never awaited here.
    // Without a baseline to merge against, or inside a reload, nothing can
    // safely continue: the plain error makes the callers go read-only.
    if (!startReload || !committed) {
      const stopped = `${text} A different data.json arrived while saving, so knowledge bases stay read-only until Obsidian is restarted.`;
      this.markPersistenceUncertain(stopped);
      throw new Error(stopped);
    }
    void this.onExternalSettingsChange();
    throw markPrimaryStoreWriteNotAttempted(new ExternalSettingsSupersededError(text));
  }

  private async saveExplicitStoreSnapshot(
    sourceStore: PluginStore,
    allowDuringExternalReload = false,
    expectedExternalGeneration?: number,
    primaryStoreGuard?: () => Promise<void>,
    explicitBackupAuthority?: unknown,
  ): Promise<void> {
    let primaryStoreWriteEntered = false;
    try {
    this.adoptSharedPersistenceUncertainty();
    if (this.persistenceUncertain) throw new Error(this.dataCompatibilityWarning);
    if (this.dataCompatibilityWarning) return;
    if (this.externalReloadBusy && !allowDuringExternalReload) {
      throw new Error("Knowledge-base data is reloading after a synced change. This overlapping edit was not saved; try it again now.");
    }
    const snapshot = this.neutralSyncedStore(sourceStore);
    const externalGeneration = expectedExternalGeneration ?? this.externalChangeGeneration;
    const guardExternalGeneration = !allowDuringExternalReload || expectedExternalGeneration !== undefined;
    const save = async (): Promise<void> => {
      if (primaryStoreGuard) await primaryStoreGuard();
      if (guardExternalGeneration && externalGeneration !== this.externalChangeGeneration) {
        throw new ExternalSettingsSupersededError("Knowledge-base data changed through Sync before this edit could be saved. The synced copy is being reloaded; try the local edit again afterward.");
      }
      // A twin written with the candidate before saveData settles can revive
      // an edit that the adapter rejected after a torn or partial primary
      // write. Preserve only the last authority known to have committed.
      const backupAuthority = explicitBackupAuthority
        ?? this.committedStoreSnapshot
        ?? this.rollbackStoreSnapshot;
      if (backupAuthority) await this.writeStoreBackup(backupAuthority);
      if (guardExternalGeneration && externalGeneration !== this.externalChangeGeneration) {
        throw new ExternalSettingsSupersededError("Knowledge-base data changed through Sync while the backup was being refreshed. The primary store was not written; try the local edit again after the synced copy reloads.");
      }
      // Only the startup write names its own backup authority.
      const atStartup = explicitBackupAuthority !== undefined;
      let unread: { value: unknown } | null = null;
      // The corrupt-file guard compares the exact bytes itself.
      if (primaryStoreGuard) await primaryStoreGuard();
      else unread = await this.findUnreadPrimary();
      // The check above awaits adapter I/O, so sample Sync generation again at
      // the final no-await boundary immediately before invoking saveData.
      if (guardExternalGeneration && externalGeneration !== this.externalChangeGeneration) {
        throw new ExternalSettingsSupersededError("Knowledge-base data changed through Sync before the primary store write. The primary store was not written; try the local edit again after the synced copy reloads.");
      }
      // Startup has no baseline to merge with, so it stops read-only instead.
      if (unread && atStartup) throw new StartupPrimarySupersededError("A change from another device arrived while Knowledge Base Command Center was starting. That change was not overwritten. Restart Obsidian to load it; organization is read-only until then.");
      if (unread) this.refuseUnreadPrimary(unread);
      primaryStoreWriteEntered = true;
      try {
        await this.replacePrimary(snapshot, atStartup);
      } catch (error) {
        this.recordRejectedSemanticAttempts(snapshot);
        throw error;
      }
      await this.confirmPrimaryWrite(snapshot, !allowDuringExternalReload);
      // A confirmed save with a committed baseline stays: the waiting reload
      // merges it. The reload's own write and a first save start over instead.
      if (guardExternalGeneration && externalGeneration !== this.externalChangeGeneration
        && (allowDuringExternalReload || !this.committedStoreSnapshot)) {
        this.recordRejectedSemanticAttempts(snapshot);
        throw new ExternalSettingsSupersededError("Knowledge-base data changed through Sync while this edit was saving. The local edit was rolled back; try it again after the synced copy reloads.");
      }
      this.committedStoreSnapshot = cloneJsonValue(snapshot);
      this.rollbackStoreSnapshot = cloneJsonValue(snapshot);
      this.unconfirmedSaveRecorded = false;
      this.clearSupersededRejectedAttempts(snapshot);
      if (!allowDuringExternalReload) this.recordLocalSuccessfulSave();
      // A multi-base batch preflight already wrote the only crash-safe local
      // authority. Its protected finalizer—not the generic builder—must be the
      // first code allowed to remove that marker after primary commit.
      if (!this.stagedRequiredUndoBatchCommit) this.persistDeviceLocalStateSafely();
      // Once the primary has passed every save/fence check, advance the twin
      // to that newly committed authority. Failure here cannot reject the
      // already-committed primary; the next save will first restore this twin
      // from committedStoreSnapshot before touching data.json.
      try {
        await this.writeStoreBackup(snapshot, false);
      } catch (error) {
        console.error("Knowledge Base Command Center saved data.json but could not advance its committed backup", error);
        new Notice("Knowledge-base data was saved, but its automatic backup could not be refreshed. Fix storage access before the next change.", 10000);
      }
    };
    const operation = this.saveQueue.then(
      () => this.enqueueAppAdapterWrite(save),
      () => this.enqueueAppAdapterWrite(save),
    );
    this.saveQueue = operation.then(() => undefined, () => undefined);
    await operation;
    } catch (error) {
      if (!primaryStoreWriteEntered) throw markPrimaryStoreWriteNotAttempted(error);
      throw error;
    }
  }

  private waitForOperationsIdle(): Promise<void> {
    if (!this.baseOperationBusy && !this.dataTransactionBusy && this.directSaveBusyCount === 0) return Promise.resolve();
    return new Promise((resolve) => this.operationIdleResolvers.push(resolve));
  }

  /**
   * Obsidian can construct a replacement plugin instance while an adapter save
   * from the old instance is still running. A Symbol.for barrier stored on the
   * shared App object orders writes across both bundles; the replacement waits
   * for the old write, then becomes the final writer.
   */
  private activateAppWriteBarrier(): void {
    if (this.appWriteBarrier) return;
    const host = this.app as unknown as Record<PropertyKey, unknown>;
    const existing = host[APP_WRITE_BARRIER_KEY];
    const barrier: AppWriteBarrier = existing
      && typeof existing === "object"
      && "generation" in existing
      && "tail" in existing
      ? existing as AppWriteBarrier
      : {
        generation: 0,
        tail: Promise.resolve(),
        logicalTail: Promise.resolve(),
        uncertainty: null,
        updateAnnouncementClaims: new Set<string>(),
        activeUpdateAnnouncementVersion: null,
        legacyIndexReviewClaims: new Set<string>(),
        activeLegacyIndexReviewBaseId: null,
        activeNoteOrganizerGeneration: null,
      };
    const runtimeBarrier = barrier as unknown as Record<string, unknown>;
    const logicalTail = runtimeBarrier.logicalTail;
    const hasLogicalThen = (typeof logicalTail === "object" && logicalTail !== null)
      || typeof logicalTail === "function"
      ? "then" in logicalTail && typeof logicalTail.then === "function"
      : false;
    if (!hasLogicalThen) {
      barrier.logicalTail = barrier.tail;
    }
    if (!("uncertainty" in runtimeBarrier)) barrier.uncertainty = null;
    if (!(runtimeBarrier.updateAnnouncementClaims instanceof Set)) {
      barrier.updateAnnouncementClaims = new Set<string>();
    }
    if (typeof runtimeBarrier.activeUpdateAnnouncementVersion !== "string") {
      barrier.activeUpdateAnnouncementVersion = null;
    }
    if (!(runtimeBarrier.legacyIndexReviewClaims instanceof Set)) {
      barrier.legacyIndexReviewClaims = new Set<string>();
    }
    if (typeof runtimeBarrier.activeLegacyIndexReviewBaseId !== "string") {
      barrier.activeLegacyIndexReviewBaseId = null;
    }
    if (!Number.isSafeInteger(runtimeBarrier.activeNoteOrganizerGeneration)) {
      barrier.activeNoteOrganizerGeneration = null;
    }
    const priorTail = barrier.tail;
    const priorLogicalTail = barrier.logicalTail;
    barrier.generation += 1;
    host[APP_WRITE_BARRIER_KEY] = barrier;
    this.appWriteBarrier = barrier;
    this.appReadBarrier = Promise.all([
      priorTail.then(() => undefined, () => undefined),
      priorLogicalTail.then(() => undefined, () => undefined),
    ]).then(() => undefined);
    this.appWriteGeneration = barrier.generation;
    this.unloaded = false;
  }

  private enqueueAppLogicalOperation<T>(
    operation: () => Promise<T>,
    allowReadOnlyDrain = false,
  ): Promise<T> {
    if (this.unloaded) return Promise.reject(new Error("This plugin instance was unloaded before its operation could start."));
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    const barrier = this.appWriteBarrier;
    if (!barrier) return Promise.reject(new Error("The cross-instance logical-operation barrier is unavailable."));
    return queueAppLogicalOperation(barrier, operation, {
      allowReadOnlyDrain,
      adoptUncertainty: () => { this.adoptSharedPersistenceUncertainty(); },
      enter: () => { this.activeLogicalOperationDepth += 1; },
      leave: () => { this.activeLogicalOperationDepth -= 1; },
    });
  }

  private enqueueAppAdapterWrite(write: () => Promise<void>): Promise<void> {
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    const barrier = this.appWriteBarrier;
    if (!barrier) throw new Error("The cross-instance adapter-write barrier is unavailable.");
    return queueAppAdapterWrite(barrier, write, {
      generation: this.appWriteGeneration,
      isUnloaded: () => this.unloaded,
      hasActiveLogicalOperation: () => this.activeLogicalOperationDepth !== 0,
      adoptUncertainty: () => { this.adoptSharedPersistenceUncertainty(); },
    });
  }

  private announceOperationsIdle(): void {
    if (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0) return;
    const resolvers = this.operationIdleResolvers.splice(0);
    for (const resolve of resolvers) resolve();
  }

  private captureExternalPluginData(adapterWriteGeneration: number): Promise<ExternalPluginDataCapture> {
    return (async (): Promise<ExternalPluginDataCapture> => {
      try {
        const value = await this.loadData() as unknown;
        return { read: { value: cloneJsonValue(value) }, adapterWriteGeneration };
      } catch (error) {
        return { read: { error }, adapterWriteGeneration };
      }
    })();
  }

  private async drainExternalPluginDataCaptures(): Promise<ExternalPluginDataCapture[]> {
    const captures: ExternalPluginDataCapture[] = [];
    while (this.externalReloadCaptures.length > 0) {
      const pending = this.externalReloadCaptures.splice(0);
      captures.push(...await Promise.all(pending));
    }
    return captures;
  }

  private async restoreCapturedPluginData(
    capture: ExternalPluginDataCapture,
    expectedExternalGeneration: number,
  ): Promise<void> {
    let primaryStoreWriteEntered = false;
    try {
    if ("error" in capture.read) throw capture.read.error;
    const snapshot = cloneJsonValue(capture.read.value);
    const save = async (): Promise<void> => {
      if (expectedExternalGeneration !== this.externalChangeGeneration) {
        throw new ExternalSettingsSupersededError("A newer synced settings file arrived before the captured file could be restored.");
      }
      await this.writeStoreBackup(snapshot);
      const unread = await this.findUnreadPrimary();
      if (expectedExternalGeneration !== this.externalChangeGeneration) {
        throw new ExternalSettingsSupersededError("A newer synced settings file arrived while the recovery backup was being refreshed. The primary store was not written.");
      }
      if (unread) this.refuseUnreadPrimary(unread);
      primaryStoreWriteEntered = true;
      await this.replacePrimary(snapshot);
      if (await this.readBackPrimary(snapshot, null) !== "ok" && expectedExternalGeneration === this.externalChangeGeneration) {
        throw new Error("The captured data.json could not be confirmed after it was restored.");
      }
      if (expectedExternalGeneration !== this.externalChangeGeneration) {
        throw new ExternalSettingsSupersededError("A newer synced settings file arrived while the captured file was being restored.");
      }
    };
    const operation = this.saveQueue.then(
      () => this.enqueueAppAdapterWrite(save),
      () => this.enqueueAppAdapterWrite(save),
    );
    this.saveQueue = operation.then(() => undefined, () => undefined);
    await operation;
    } catch (error) {
      if (!primaryStoreWriteEntered) throw markPrimaryStoreWriteNotAttempted(error);
      throw error;
    }
  }

  /**
   * Semantic payloads without proven causal ancestry are concurrent edits,
   * regardless of scalar revision. Preserve every losing complete
   * envelope before the deterministic winner can be adopted or written back.
   */
  private async mergeStoresWithSemanticRescue(
    local: PluginStore,
    incoming: PluginStore,
    preferredActiveId: string,
  ): Promise<StoreMergeResult> {
    const merged = mergeKnowledgeBaseStores(local, incoming, preferredActiveId);
    if (merged.semanticConflicts.length === 0) return merged;
    this.recordSemanticConflicts(merged.semanticConflicts);

    const localLoses = merged.semanticConflicts.some((conflict) => conflict.winner === "incoming");
    const incomingLoses = merged.semanticConflicts.some((conflict) => conflict.winner === "local");
    if (localLoses) {
      const path = await this.writeConflictRescueStore(
        local,
        "Concurrent semantic edits without proven causal ancestry were detected; this is the non-authoritative local envelope.",
      );
      if (!path) throw new SemanticConflictRescueError("The losing local semantic edit could not be rescued before conflict resolution.");
    }
    if (incomingLoses) {
      const path = await this.writeConflictRescueStore(
        incoming,
        "Concurrent semantic edits without proven causal ancestry were detected; this is the non-authoritative incoming envelope.",
      );
      if (!path) throw new SemanticConflictRescueError("The losing incoming semantic edit could not be rescued before conflict resolution.");
    }
    new Notice(
      `${merged.semanticConflicts.length === 1 ? "An edit" : `${merged.semanticConflicts.length} edits`} from another device overlapped with this one. One version was kept, and the other was saved first as a private conflict backup in your vault.`,
      12000,
    );
    return merged;
  }

  /**
   * Reconcile an incoming envelope against a local baseline that is still a
   * pre-Sync fresh identity. Two fresh devices must converge symmetrically, and
   * any losing envelope must reach disk before it is discarded.
   *
   * Throws when a losing envelope could not be rescued; the caller's catch owns
   * the rollback.
   */
  private async adoptExternalStoreAgainstFreshBaseline(
    loaded: PluginDataLoadResult,
    incomingStore: PluginStore,
    workingStore: PluginStore,
    preferredActiveId: string,
    recoverableLegacyCapture: boolean,
  ): Promise<ExternalStoreAdoption> {
    const localBootstrapOnly = freshStoreHasOnlyBootstrapChanges(workingStore);
    if (!isFreshVaultId(incomingStore.vaultId)) {
      // A fresh identity means this device started before Sync supplied the
      // vault's established store. The identified envelope is authoritative.
      // Preserve any real local work first; view-only bootstrap state can be
      // discarded.
      if (!localBootstrapOnly) {
        const rescuePath = await this.writeConflictRescueStore(
          workingStore,
          "This device was edited before the established synced knowledge-base store arrived.",
        );
        if (!rescuePath) throw new Error("Fresh-device changes could not be preserved before adopting synced data.");
        new Notice(`Fresh-device changes were preserved at ${rescuePath} before the established synced store was adopted.`, 12000);
      }
      return {
        workingStore: cloneJsonValue(incomingStore),
        baselineTrust: recoverableLegacyCapture || loaded.identityNeedsWriteback
          ? "legacy-provisional"
          : "identified",
        needsWriteback: recoverableLegacyCapture
          || loaded.sourceVersion !== STORE_VERSION
          || loaded.identityNeedsWriteback
          || loaded.structuralRepairNeedsWriteback
          || loaded.remediationNeedsWriteback,
      };
    }
    const incomingBootstrapOnly = freshStoreHasOnlyBootstrapChanges(incomingStore);
    // Sampled before any envelope is replaced so both devices compute the same
    // tiebreak from the same two identities.
    // Code-unit comparison: both devices must pick the same winner regardless
    // of their system locales, or each side keeps preferring its own store.
    const localWins = workingStore.vaultId <= incomingStore.vaultId;
    if (workingStore.vaultId === incomingStore.vaultId) {
      const merged = await this.mergeStoresWithSemanticRescue(workingStore, incomingStore, preferredActiveId);
      // The schema-upgrade term is deliberately absent here; the caller applies
      // it to every arm.
      return {
        workingStore: merged.store,
        baselineTrust: "fresh",
        needsWriteback: merged.incomingNeedsWriteback
          || loaded.structuralRepairNeedsWriteback
          || loaded.remediationNeedsWriteback,
      };
    }
    if (localBootstrapOnly && !incomingBootstrapOnly) {
      return { workingStore: cloneJsonValue(incomingStore), baselineTrust: "fresh", needsWriteback: false };
    }
    if (!localBootstrapOnly && incomingBootstrapOnly) {
      // Local work is the only meaningful fresh-device payload. Keep it and
      // overwrite the empty incoming bootstrap.
      return { workingStore, baselineTrust: "fresh", needsWriteback: true };
    }
    if (localBootstrapOnly && incomingBootstrapOnly) {
      // Two empty devices converge symmetrically on one provisional identity;
      // their view-only differences are deliberately disposable.
      const converged = cloneJsonValue(localWins ? workingStore : incomingStore);
      return {
        workingStore: converged,
        baselineTrust: "fresh",
        needsWriteback: converged.vaultId !== incomingStore.vaultId,
      };
    }
    if (localWins) {
      const rescuePath = await this.writeConflictRescueStore(
        incomingStore,
        "Two fresh devices contained independent changes before Sync converged; this is the non-authoritative incoming copy.",
      );
      if (!rescuePath) throw new Error("Independent fresh-device changes could not be preserved before convergence.");
      new Notice(`Independent changes from another fresh device were preserved at ${rescuePath}. The local fresh copy remains active.`, 12000);
      return { workingStore, baselineTrust: "fresh", needsWriteback: true };
    }
    const rescuePath = await this.writeConflictRescueStore(
      workingStore,
      "Two fresh devices contained independent changes before Sync converged; this is the non-authoritative local copy.",
    );
    if (!rescuePath) throw new Error("Independent fresh-device changes could not be preserved before convergence.");
    const adopted = cloneJsonValue(incomingStore);
    new Notice(`Independent local changes were preserved at ${rescuePath} before the other fresh device became active.`, 12000);
    return { workingStore: adopted, baselineTrust: "fresh", needsWriteback: false };
  }

  /**
   * Decide which envelope survives a capture that parsed cleanly and is free of
   * compatibility warnings, and whether the winner must be forced back to disk.
   *
   * Throws when a losing envelope could not be rescued first; the caller's catch
   * owns the rollback of both the store and the baseline trust.
   */
  private async adoptCompatibleExternalStore(
    loaded: PluginDataLoadResult,
    incomingStore: PluginStore,
    workingStore: PluginStore,
    baselineTrust: ExternalReloadBaselineTrust,
    preferredActiveId: string,
    recoverableLegacyCapture: boolean,
  ): Promise<ExternalStoreAdoption> {
    if (baselineTrust === "none") {
      // Startup can observe a transient partial data.json. Once a complete
      // identified store or substantial recognized legacy payload arrives,
      // adopt its migrated store directly instead of comparing it with the
      // random fallback identity.
      return {
        workingStore: cloneJsonValue(incomingStore),
        baselineTrust: isFreshVaultId(incomingStore.vaultId)
          ? "fresh"
          : recoverableLegacyCapture || loaded.identityNeedsWriteback
            ? "legacy-provisional"
            : "identified",
        needsWriteback: recoverableLegacyCapture
          || loaded.sourceVersion !== STORE_VERSION
          || loaded.identityNeedsWriteback
          || loaded.structuralRepairNeedsWriteback
          || loaded.remediationNeedsWriteback,
      };
    }
    if (baselineTrust === "fresh") {
      return this.adoptExternalStoreAgainstFreshBaseline(
        loaded,
        incomingStore,
        workingStore,
        preferredActiveId,
        recoverableLegacyCapture,
      );
    }
    // Only "identified" and "legacy-provisional" remain.
    if (isFreshVaultId(incomingStore.vaultId)) {
      // This is the mirror of fresh-local adoption above. A device that already
      // has identified (or recovered legacy) vault organization remains
      // authoritative when another device briefly publishes its pre-Sync fresh
      // identity. Empty bootstrap state is disposable; meaningful offline work
      // is rescued before the authoritative envelope is written back. A
      // provisional baseline deliberately stays provisional.
      if (!freshStoreHasOnlyBootstrapChanges(incomingStore)) {
        const rescuePath = await this.writeConflictRescueStore(
          incomingStore,
          "A fresh device contained offline changes before it received this vault's established knowledge-base identity.",
        );
        if (!rescuePath) throw new Error("Incoming fresh-device changes could not be preserved before restoring established synced data.");
        new Notice(`Incoming fresh-device changes were preserved at ${rescuePath}. The established synced store remains active.`, 12000);
      }
      return { workingStore, baselineTrust, needsWriteback: true };
    }
    if (baselineTrust === "legacy-provisional"
      && loaded.recognizedStore
      && loaded.hasVaultId
      && !loaded.identityNeedsWriteback) {
      // A migrated flat payload is only provisional recovery state. If Sync
      // subsequently supplies a complete envelope, it is the first
      // authoritative baseline and must supersede the provisional copy rather
      // than fail a cross-vault merge.
      return {
        workingStore: cloneJsonValue(incomingStore),
        baselineTrust: "identified",
        needsWriteback: loaded.sourceVersion !== STORE_VERSION
          || loaded.identityNeedsWriteback
          || loaded.structuralRepairNeedsWriteback
          || loaded.remediationNeedsWriteback,
      };
    }
    const merged = await this.mergeStoresWithSemanticRescue(workingStore, incomingStore, preferredActiveId);
    return {
      workingStore: merged.store,
      baselineTrust,
      needsWriteback: merged.incomingNeedsWriteback
        || loaded.sourceVersion !== STORE_VERSION
        || loaded.structuralRepairNeedsWriteback
        || loaded.remediationNeedsWriteback
        || recoverableLegacyCapture,
    };
  }

  /**
   * Resolve one drained capture into a complete outcome record.
   *
   * `workingStore` and `baselineTrust` are threaded through the return value
   * because they accumulate across the whole batch; the remaining fields
   * describe only this capture, and the caller keeps the last one. Every exit
   * builds the whole record, which is what makes "a branch forgot to set one
   * flag" a compile error rather than a data-loss bug.
   */
  private async resolveExternalCaptureOutcome(
    capture: ExternalPluginDataCapture,
    workingStore: PluginStore,
    baselineTrust: ExternalReloadBaselineTrust,
    preferredActiveId: string,
  ): Promise<ExternalCaptureOutcome> {
    if (this.semanticConflictRescueFailed) {
      // Preserve the first unrescued capture in memory and ignore all later
      // callbacks until restart. Auto-recovery could otherwise hide the only
      // copy of a concurrent semantic edit. This loads, merges, adopts,
      // rescues, publishes, and invalidates nothing; the caller still keeps the
      // capture so a clobbered data.json can be restored after the loop.
      return {
        capture,
        workingStore,
        baselineTrust,
        compatible: false,
        needsWriteback: false,
        blockingWarning: this.dataCompatibilityWarning,
        rescueStore: null,
        control: "continue",
      };
    }
    // The pre-extraction body invalidated the record and search caches in
    // the same synchronous turn that published this.store, so no observer
    // could see the merged envelope behind a stale projection. Every
    // publishing exit routes through here to keep that turn intact.
    const publishOutcome = (outcome: ExternalCaptureOutcome): ExternalCaptureOutcome => {
      this.invalidateRecordCache();
      return outcome;
    };
    // Roll back only this capture. Earlier captures in the same drained batch
    // may already have contributed valid remote changes to the working envelope
    // and must not be discarded by a later transient missing, incompatible, or
    // conflicting payload. All three snapshots must be taken before the load,
    // which replaces this.store, this.data and this.dataCompatibilityWarning.
    const fallbackStore = cloneJsonValue(workingStore);
    const fallbackBaselineTrust: ExternalReloadBaselineTrust = baselineTrust;
    const localWarning = this.dataCompatibilityWarning;
    const loaded = await this.loadPluginData(false, capture.read);
    const incomingWarning = this.dataCompatibilityWarning;
    const recoverableLegacyCapture: boolean = baselineTrust !== "identified"
      && !loaded.recognizedStore
      && "value" in capture.read
      && Object.keys(asUnknownRecord(capture.read.value)).length > 0
      && isRecognizedPluginData(capture.read.value);
    if (loaded.sourceWasMissing) {
      // Sync and filesystem adapters can briefly report a missing data.json
      // while replacing it. With no trusted baseline, wait for a later complete
      // capture and never publish an empty store. With a committed baseline,
      // restore that known-good envelope so a transient deletion cannot become
      // the next restart state.
      this.store = fallbackStore;
      this.useActiveData(this.requireActiveBase().data);
      // Deliberately restores the pre-load warning rather than clearing it.
      this.dataCompatibilityWarning = localWarning;
      const trustedBaseline = baselineTrust !== "none";
      return publishOutcome({
        capture,
        workingStore: fallbackStore,
        baselineTrust,
        compatible: trustedBaseline,
        needsWriteback: trustedBaseline,
        blockingWarning: "",
        rescueStore: null,
        control: "proceed",
      });
    }
    if (!loaded.compatible || incomingWarning) {
      this.store = fallbackStore;
      this.useActiveData(this.requireActiveBase().data);
      const blockingWarning = incomingWarning || localWarning;
      // The last compatible committed/accumulated envelope may not be part of
      // the incompatible file that must remain authoritative for a newer build.
      // Preserve it before this instance settles into read-only mode. The
      // rescue helper deduplicates identical stores.
      const rescueStore = baselineTrust !== "none" ? cloneJsonValue(fallbackStore) : null;
      this.dataCompatibilityWarning = blockingWarning;
      return publishOutcome({
        capture,
        workingStore: fallbackStore,
        baselineTrust,
        compatible: false,
        needsWriteback: false,
        blockingWarning,
        rescueStore,
        control: "proceed",
      });
    }
    if ((!loaded.recognizedStore || !loaded.hasVaultId) && !recoverableLegacyCapture) {
      this.store = fallbackStore;
      this.useActiveData(this.requireActiveBase().data);
      const blockingWarning = "Synced plugin data was written by an older build without a vault identity. Update Knowledge Base Command Center on the other device before editing; local bases remain read-only so neither copy is overwritten.";
      // Earlier captures in this batch may already be merged into the fallback;
      // the identity-less file stays authoritative on disk, so that merge
      // survives only through the rescue path.
      const rescueStore = baselineTrust !== "none" ? cloneJsonValue(fallbackStore) : null;
      this.dataCompatibilityWarning = blockingWarning;
      new Notice(this.dataCompatibilityWarning, 12000);
      return publishOutcome({
        capture,
        workingStore: fallbackStore,
        baselineTrust,
        compatible: false,
        needsWriteback: false,
        blockingWarning,
        rescueStore,
        control: "proceed",
      });
    }
    // An alias of the live store loadPluginData just installed, not a clone:
    // this.store and this.data expose the incoming, unmerged envelope to every
    // concurrent reader until the publication below.
    const incomingStore = this.store;
    try {
      const adopted = await this.adoptCompatibleExternalStore(
        loaded,
        incomingStore,
        workingStore,
        baselineTrust,
        preferredActiveId,
        recoverableLegacyCapture,
      );
      // Every compatible legacy envelope must be rewritten after its in-memory
      // schema upgrade, even when merge semantics are otherwise equal and
      // neither side requests conflict writeback. This applies to every arm
      // above, including the ones that omit the term from their own expression.
      const needsWriteback = adopted.needsWriteback || loaded.sourceVersion !== STORE_VERSION;
      this.store = adopted.workingStore;
      this.noticeHistoryClearedByMerge(this.store);
      if (this.reconcilePendingRequiredUndoCommit(this.store)
        || this.reconcilePendingRequiredUndoBatchCommit(this.store)
        || this.reconcilePendingHistoryTransitionCommit(this.store)) {
        this.applyDeviceLocalState(this.store, this.deviceLocalState);
      }
      if (loaded.legacyDeviceState?.vaultId === adopted.workingStore.vaultId) {
        // Only now is the external identity accepted. Apply the migrated
        // route/history to the final semantic winner and durably bind it before
        // the v14 write can neutralize the legacy fields in data.json.
        this.applyDeviceLocalState(adopted.workingStore, loaded.legacyDeviceState);
        this.storeDeviceLocalState(this.buildDeviceLocalState().state, true);
        this.noticeLegacyDeviceStateTruncation(
          loaded.legacyDeviceStateHistoryTruncated === true,
          loaded.legacyDeviceStateViewTruncated === true,
        );
      }
      this.useActiveData(this.requireActiveBase().data);
      this.dataCompatibilityWarning = this.vaultRenameJournalWarning;
      this.retainedExternalSettingsPayload = null;
      // Rename journals activate only from the worker's final settled outcome
      // (below), never from an intermediate capture's provisional adoption.
      return publishOutcome({
        capture,
        workingStore: adopted.workingStore,
        baselineTrust: adopted.baselineTrust,
        compatible: true,
        needsWriteback,
        blockingWarning: "",
        rescueStore: null,
        control: "proceed",
      });
    } catch (error) {
      // The rollback must be complete before this.store is republished, and the
      // sticky flag must be set before the warning text is chosen: it selects
      // between two messages and suppresses the rescue attempt.
      this.store = fallbackStore;
      this.useActiveData(this.requireActiveBase().data);
      if ("value" in capture.read) {
        this.retainedExternalSettingsPayload = cloneJsonValue(capture.read.value);
      }
      const semanticRescueFailed = error instanceof SemanticConflictRescueError;
      this.semanticConflictRescueFailed ||= semanticRescueFailed;
      const rescuePath = semanticRescueFailed
        ? ""
        : await this.writeConflictRescueStore(
          fallbackStore,
          `Synced knowledge-base data could not be merged: ${errorMessage(error)}`,
        );
      const blockingWarning = semanticRescueFailed
        ? "Concurrent knowledge-base edits could not be preserved before conflict resolution. Local bases remain read-only, the captured synced payload is retained in memory, and no conflict winner was adopted. Export every base or copy the plugin data.json before restarting Obsidian."
        : `Synced knowledge-base data could not be merged (${errorMessage(error)}). Local bases remain read-only and the captured synced payload will be preserved.${rescuePath ? ` A private local rescue was saved at ${rescuePath}.` : " Automatic local rescue failed; export every base before restarting Obsidian."}`;
      this.dataCompatibilityWarning = blockingWarning;
      new Notice(this.dataCompatibilityWarning, 12000);
      // `rescueStore` stays null on purpose: this arm has already written its
      // own rescue of the fallback inline, so the post-loop rescue must not
      // write the same envelope a second time under a different reason.
      return publishOutcome({
        capture,
        workingStore: fallbackStore,
        baselineTrust: fallbackBaselineTrust,
        compatible: false,
        needsWriteback: false,
        blockingWarning,
        rescueStore: null,
        control: "proceed",
      });
    }
  }

  /**
   * Persist the merged envelope of a compatible batch: force it back to disk
   * when the merge changed it or a local write may have replaced the captured
   * file, otherwise establish the commit point without an adapter write.
   *
   * "superseded" means a newer callback fenced the write, so the caller must
   * re-enter the drain loop without recording an outcome or refreshing views.
   * "deferred" means data.json was replaced again before every write: the merge
   * stays in memory and the next save writes it.
   */
  private async persistMergedExternalStore(
    outcome: ExternalCaptureOutcome,
    workingStore: PluginStore,
  ): Promise<"superseded" | "settled" | "deferred"> {
    const capturedFileMayHaveBeenOverwritten = this.adapterWriteGeneration !== outcome.capture.adapterWriteGeneration;
    const alreadyOnDisk = !outcome.needsWriteback && !capturedFileMayHaveBeenOverwritten;
    if (alreadyOnDisk || this.unreadPrimaryRounds >= UNREAD_PRIMARY_LIMIT) {
      // The latest captured file already contains this payload, or keeps changing.
      this.committedStoreSnapshot = this.neutralSyncedStore(workingStore);
      this.rollbackStoreSnapshot = cloneJsonValue(this.committedStoreSnapshot);
      this.persistDeviceLocalStateSafely();
      if (alreadyOnDisk) return "settled";
      this.deferredReloadCount += 1;
      new Notice("The plugin's data file keeps changing, so the combined changes are not saved yet. They will be saved with your next edit.", 12000);
      return "deferred";
    }
    const writebackGeneration = this.externalChangeGeneration;
    for (let attempt = 1; ; attempt += 1) {
      try {
        await this.saveStoreSnapshot(true, writebackGeneration);
      } catch (error) {
        if (error instanceof ExternalSettingsSupersededError) return "superseded";
        if (error instanceof UncheckedPrimaryError) {
          // Nothing was written, so this never turns KBCC read-only.
          if (attempt < 2) continue;
          this.committedStoreSnapshot = this.neutralSyncedStore(workingStore);
          this.rollbackStoreSnapshot = cloneJsonValue(this.committedStoreSnapshot);
          this.persistDeviceLocalStateSafely();
          this.deferredReloadCount += 1;
          new Notice("The plugin's data file could not be checked, so the combined changes are not saved yet. They will be saved with your next edit.", 12000);
          return "deferred";
        }
        this.markPersistenceUncertain(`Synced knowledge bases were merged in memory, but the merged data could not be saved (${errorMessage(error)}). The attempted write may have reached data.json; organization remains read-only until Obsidian is restarted after every base and data.json are preserved.`);
      }
      return "settled";
    }
  }

  /**
   * Fail closed for a blocked batch: rescue the last compatible accumulated
   * state, then put the captured file back when our own adapter may have
   * overwritten it. The rescue must reach disk before the restore, so the
   * in-memory state that is about to be discarded is preserved first.
   *
   * "superseded" means a newer callback fenced the restore, so the caller must
   * re-enter the drain loop without recording an outcome or refreshing views.
   */
  private async preserveBlockedExternalCapture(outcome: ExternalCaptureOutcome): Promise<"superseded" | "settled" | "deferred"> {
    if (outcome.rescueStore) {
      const rescuePath = await this.writeConflictRescueStore(
        outcome.rescueStore,
        "A valid synced update was followed by an incompatible or unreadable plugin-data capture; this is the last compatible accumulated state.",
      );
      // Augmented on the record so the batch's blocking warning stays the exact
      // text the user was shown.
      outcome.blockingWarning = rescuePath
        ? `${outcome.blockingWarning} The prior valid synced state was preserved in a private rescue at ${rescuePath}.`
        : `${outcome.blockingWarning} Automatic rescue of the prior valid synced state failed; do not restart Obsidian until you export every base or copy the plugin data.json.`;
      this.dataCompatibilityWarning = outcome.blockingWarning;
      // Written once: a restore tried again must not repeat the copy or its message.
      outcome.rescueStore = null;
      new Notice(outcome.blockingWarning, 15000);
    }
    const capturedFileMayHaveBeenOverwritten = this.adapterWriteGeneration !== outcome.capture.adapterWriteGeneration;
    const capturedRead = outcome.capture.read;
    if (!capturedFileMayHaveBeenOverwritten || !("value" in capturedRead)) return "settled";
    this.retainedExternalSettingsPayload = cloneJsonValue(capturedRead.value);
    const restoreGeneration = this.externalChangeGeneration;
    try {
      try {
        await this.restoreCapturedPluginData(outcome.capture, restoreGeneration);
      } catch (error) {
        if (!(error instanceof UncheckedPrimaryError)) throw error;
        await this.restoreCapturedPluginData(outcome.capture, restoreGeneration);
      }
      this.retainedExternalSettingsPayload = null;
    } catch (error) {
      if (error instanceof ExternalSettingsSupersededError) return "superseded";
      if (error instanceof UncheckedPrimaryError) {
        new Notice("The plugin's data file could not be checked, so the file from another device was not put back. Keep a copy of the plugin data before restarting Obsidian.", 15000);
        return "deferred";
      }
      this.markPersistenceUncertain(`${outcome.blockingWarning} The captured file is retained in memory, but restoring it to data.json failed (${errorMessage(error)}). The file may now contain an uncertain partial write; do not restart Obsidian until data.json and every base are preserved.`);
    }
    return "settled";
  }

  onExternalSettingsChange(): Promise<void> {
    return this.reloadExternalSettings();
  }

  /** `handed` is a file the pre-write check has already read; the host's own callback passes none. */
  private async reloadExternalSettings(handed?: ExternalPluginDataCapture): Promise<void> {
    if (this.unloaded) return;
    this.adoptSharedPersistenceUncertainty();
    if (this.persistenceUncertain) {
      this.recordExternalReload("blocked");
      new Notice("An external plugin-data change was not reloaded because organization is already in protected read-only mode.", 12000);
      return;
    }
    if (this.semanticConflictRescueFailed) {
      this.recordExternalReload("blocked");
      new Notice("Editing is paused to protect your data: an overlapping edit from another device could not be backed up. Before restarting, back up every knowledge base or copy the plugin data.json.", 12000);
      return;
    }
    // Preserve this device's current route/collapse/history before any synced
    // envelope is parsed. Captured data.json copies contain only compatibility
    // defaults for those fields and must never become live local state.
    this.captureLiveDeviceLocalState();
    // Sync services may update data.json while an adapter save or base switch is
    // still in flight. Capture the incoming file immediately: waiting for a
    // local write first could overwrite the only copy of that synced payload.
    // Every capture records the adapter-write generation so a later local write
    // forces the merged envelope back to disk even when it matches the capture.
    // No await may be introduced above the coalescing return below.
    this.externalChangeGeneration += 1;
    this.externalReloadBusy = true;
    if (handed) this.unreadPrimaryRounds += 1;
    this.externalReloadCaptures.push(handed ? Promise.resolve({ ...handed, handed: true as const }) : this.captureExternalPluginData(this.adapterWriteGeneration));
    this.externalReloadPending = true;
    if (this.externalReloadPromise) return this.externalReloadPromise;
    let settledReviewVersion = this.noteOrganizerReviewVersion();
    let settledSurfaceSemanticVersion = this.activeBaseSemanticVersion();
    let reviewChanged = false;
    const publishPresentationOwnership = (): void => {
      const surfaceVersion = this.activeBaseSemanticVersion();
      if (settledSurfaceSemanticVersion !== surfaceVersion) {
        this.surfaceEpoch += 1;
        settledSurfaceSemanticVersion = surfaceVersion;
      }
      const reviewVersion = this.noteOrganizerReviewVersion();
      if (settledReviewVersion !== reviewVersion) {
        this.organizerReviewGeneration += 1;
        settledReviewVersion = reviewVersion;
        reviewChanged = true;
      }
    };
    let operation: Promise<void>;
    let reloadOutcome: ExternalReloadOutcome = "blocked";
    const reload = async (): Promise<void> => {
      // Yield once so `operation` is installed before any clone or migration can
      // fail. Final cleanup below then owns both state fields atomically before
      // this promise settles; no callback can attach to a worker that has
      // already stopped draining captures.
      await Promise.resolve();
      this.unreadPrimaryRounds = 0;
      try {
        const initialCommittedStore = this.committedStoreSnapshot
          ? cloneJsonValue(this.committedStoreSnapshot)
          : null;
        // Sampled once for the whole worker: re-sampling per capture would let a
        // Sync-driven active-base change feed back into subsequent merges.
        const preferredActiveId = this.store.activeBaseId;
        let workingStore = cloneJsonValue(initialCommittedStore ?? this.store);
        this.applyDeviceLocalState(workingStore, undefined, { verifyHistory: false });
        let baselineTrust: ExternalReloadBaselineTrust = initialCommittedStore
          ? isFreshVaultId(initialCommittedStore.vaultId) ? "fresh" : "identified"
          : "none";
        // A blocked file that a local write replaced, still to be put back, and
        // the content that was KBCC's own when it was found.
        let pendingRestore: { outcome: ExternalCaptureOutcome; own: Set<string> } | null = this.owedRestore;
        do {
          this.externalReloadPending = false;
          await this.waitForOperationsIdle();
          await this.saveQueue;
          this.adoptSharedPersistenceUncertainty();
          if (this.persistenceUncertain) {
            const uncertainCaptures = await this.drainExternalPluginDataCaptures();
            const retained = uncertainCaptures.find((capture) => "value" in capture.read);
            if (retained && "value" in retained.read) {
              this.retainedExternalSettingsPayload = cloneJsonValue(retained.read.value);
            }
            new Notice(this.dataCompatibilityWarning, 15000);
            return;
          }
          // A transaction that was active when the callback arrived may have
          // committed or rolled back its local history while we waited.
          this.captureLiveDeviceLocalState();
          this.applyDeviceLocalState(workingStore, undefined, { verifyHistory: false });
          // A local write can be rejected only after the adapter has already
          // replaced data.json. Its transaction restores memory and records
          // that attempted causal head. Make the restored state a descendant
          // before comparing any captured Sync payload, so the failed action
          // cannot win merely because its file callback arrived first.
          this.advanceRejectedSemanticAttempts();
          if (this.rejectedSemanticAttemptsByBase.size > 0) {
            workingStore = cloneJsonValue(this.store);
            if (baselineTrust === "none") {
              baselineTrust = isFreshVaultId(workingStore.vaultId) ? "fresh" : "identified";
            }
          }
          // Resolve the whole drained batch before any writeback. Otherwise a
          // write for capture A could replace data.json before capture B's
          // asynchronous loadData call has actually read it.
          const captures = await this.drainExternalPluginDataCaptures();
          // Every callback observed up to this point is represented in the
          // drained array, including callbacks that arrived while a read was
          // resolving. Only a later callback should defer this batch's write.
          this.externalReloadPending = false;
          // One record per capture replaces five mutable accumulators. It is
          // rebuilt from scratch for every capture, so the batch decision below
          // describes exactly the last drained capture, while workingStore and
          // baselineTrust accumulate across the whole batch.
          let latestOutcome: ExternalCaptureOutcome | null = null;
          for (const capture of captures) {
            // A callback that only read KBCC's own file must not displace it.
            // Neither must a read that saw nothing.
            if (pendingRestore && !capture.handed && (!("value" in capture.read) || !capture.read.value || Object.keys(asUnknownRecord(capture.read.value)).length === 0 || this.isOneOf(pendingRestore.own, capture.read.value))) continue;
            const own = this.ownPrimaries();
            const outcome = await this.resolveExternalCaptureOutcome(
              capture,
              workingStore,
              baselineTrust,
              preferredActiveId,
            );
            latestOutcome = outcome;
            workingStore = outcome.workingStore;
            baselineTrust = outcome.baselineTrust;
            // Only now is that file taken in; an unreadable or missing one never is.
            if ("value" in capture.read && capture.read.value) this.rememberPrimary(capture.read.value);
            pendingRestore = !outcome.compatible && "value" in capture.read && this.adapterWriteGeneration !== capture.adapterWriteGeneration
              ? { outcome, own }
              : null;
            // Cache invalidation happens inside the resolver, in the same turn
            // as the store publication it belongs to.
          }

          // A newer callback already owns data.json. Drain it before attempting
          // any write for the batch we just processed.
          if (this.externalReloadPending || this.externalReloadCaptures.length > 0) continue;
          latestOutcome ??= pendingRestore?.outcome ?? null;

          let deferred = false;
          if (latestOutcome?.compatible) {
            this.owedRestore = null;
            const persisted = await this.persistMergedExternalStore(latestOutcome, workingStore);
            if (persisted === "superseded") continue;
            deferred = persisted === "deferred";
          } else if (latestOutcome?.blockingWarning) {
            const kept = await this.preserveBlockedExternalCapture(latestOutcome);
            if (kept === "superseded") continue;
            this.owedRestore = kept === "deferred" ? pendingRestore : null;
          }
          if (latestOutcome) {
            // Computed after the write attempts so a markPersistenceUncertain
            // raised by either of them downgrades the recorded outcome.
            reloadOutcome = latestOutcome.compatible && !latestOutcome.blockingWarning && !this.persistenceUncertain && !deferred
              ? "applied"
              : "blocked";
            // Final accepted authority: the batch is merged and written back and
            // no later capture is waiting. Only now may a rename journal bind.
            if (reloadOutcome === "applied" && !this.externalReloadPending && this.externalReloadCaptures.length === 0
              && this.activateVaultRenameJournalForCurrentStore()) {
              this.schedulePendingVaultRenameRepairs();
            }
          }
          try {
            // The batch's merge and writeback are complete: the refresh is
            // presentation work over a committed store. Lower the busy flag
            // first, or the view's reconcile-time saveViewState/savePluginData
            // calls hit the reload guards and abort the refresh, leaving the
            // open view on the pre-merge tree. Re-armed below so a capture
            // that arrives mid-refresh drains under the guard again.
            this.externalReloadBusy = false;
            // A valid synced endpoint can still need deterministic cleanup
            // (for example duplicate pins). Reconcile inside this worker's
            // existing transaction before any view captures its surface owner:
            // a public save here would queue behind the reload awaiting it,
            // and publishing before cleanup would stale freshly rendered UI.
            // Closed views keep their prior lazy-reconciliation behavior.
            if (!deferred && !this.isDataReadOnly() && this.app.workspace.getLeavesOfType(VIEW_TYPE)
              .some((leaf) => leaf.view instanceof EntVaultCommandCenterView)) {
              await this.reconcileRecords(this.getRecords(), true);
            }
            // The full reload promise still fences UI callbacks, including
            // both normalization and the following presentation await.
            publishPresentationOwnership();
            await this.refreshViews(false, true);
          } catch (error) {
            console.error("Knowledge Base Command Center reloaded synced data but could not refresh its views", error);
            // A newer file arrived during the clean-up: its own reload follows.
            if (!(error instanceof ExternalSettingsSupersededError)) new Notice("Synced knowledge-base data was reloaded, but the view could not refresh. Reopen the command center to update it.", 8000);
          } finally {
            this.externalReloadBusy = true;
          }
        } while (this.externalReloadPending || this.externalReloadCaptures.length > 0);
      } finally {
        if (this.externalReloadPromise === operation) {
          publishPresentationOwnership();
          this.externalReloadPromise = null;
          this.externalReloadBusy = false;
          this.recordExternalReload(reloadOutcome);
          if (reviewChanged) {
            try {
              await this.activeNoteOrganizerModal?.refreshAfterExternalChange();
            } catch (error) {
              console.error("Knowledge Base Command Center could not refresh the Organizer draft", error);
              new Notice("Your organizer draft is still open, but its destinations could not refresh. Keep the draft and retry after checking local recovery status.", 10000);
            }
          }
          if (reloadOutcome === "applied") {
            this.maybeShowLegacyIndexReview();
          }
        }
      }
    };
    // The reload owns every merge, rescue, authoritative writeback, and
    // fail-closed decision as one cross-instance logical transaction. A new
    // plugin instance must not read a partially-written capture in the narrow
    // gap between an adapter rejection and this worker's compensation or
    // uncertainty marker.
    operation = this.enqueueAppLogicalOperation(reload, true);
    this.externalReloadPromise = operation;
    return operation;
  }

  getKnowledgeBases(includeArchived = false): KnowledgeBaseEntry[] {
    return this.store.bases.filter((entry) => includeArchived || entry.archivedAt === null);
  }

  getActiveKnowledgeBase(): KnowledgeBaseEntry { return this.requireActiveBase(); }
  getActiveKnowledgeBaseId(): string { return this.store.activeBaseId; }
  getDataEpoch(): number { return this.dataEpoch; }
  getExternalChangeGeneration(): number { return this.externalChangeGeneration; }
  isExternalReloadInProgress(): boolean { return this.externalReloadBusy || this.externalReloadPromise !== null; }
  getBaseSurfaceVersion(): string {
    return JSON.stringify([this.appWriteGeneration, this.unloaded, this.deviceLocalPersistenceSuppressed,
      this.store.vaultId, this.store.activeBaseId, this.surfaceEpoch, this.dataCompatibilityWarning]);
  }

  private activeBaseSemanticVersion(): string {
    const entry = this.requireActiveBase();
    return JSON.stringify([this.store.vaultId, entry.id, entry.createdAt, entry.semanticHead, entry.semanticHash, this.dataCompatibilityWarning]);
  }

  private noteOrganizerReviewVersion(): string {
    return JSON.stringify([this.store.vaultId, this.dataCompatibilityWarning,
      this.store.bases.map((entry) => [entry.id, entry.createdAt, entry.archivedAt, entry.semanticHead, entry.semanticHash])]);
  }
  getSearchGeneration(): number { return this.searchGeneration; }
  /**
   * O(1) invalidation token for eligible Markdown-note projections. It advances
   * for every Markdown create/delete/rename and metadata change (including an
   * outside note's title or ID edit, which changes placeholder candidates
   * without adding a file), base changes, and record-cache invalidation. It is
   * independent of the global-search generation, which advances less often.
   */
  getVaultNoteGeneration(): number { return this.vaultNoteGeneration; }
  getVaultId(): string { return this.store.vaultId; }

  private noteOrganizerPathIsRestricted(path: string): boolean {
    const normalized = normalizePath(path);
    const configDir = normalizePath(this.app.vault.configDir).replace(/^\/+|\/+$/gu, "");
    return isImmutableSourcePath(normalized)
      || Boolean(configDir && pathIsInsideFolder(normalized, configDir));
  }

  noteOrganizerRestrictionReason(path: string): string | null {
    return this.noteOrganizerPathIsRestricted(path)
      ? "This note is in a protected source or Obsidian configuration area and cannot be organized by the command center."
      : null;
  }

  private noteOrganizerFileIsSelectable(file: TAbstractFile | null): file is TFile {
    return file instanceof TFile
      && file.extension.toLocaleLowerCase() === "md"
      && this.app.vault.getAbstractFileByPath(file.path) === file
      && !this.noteOrganizerPathIsRestricted(file.path);
  }

  private noteOrganizerSelection(
    selectedItems: readonly NoteOrganizerSelectedVaultItem[],
  ): NoteOrganizerSelectionSnapshot {
    const needsFolderExpansion = selectedItems.some((item) => item.kind === "folder");
    let inventory: TFile[];
    if (needsFolderExpansion) {
      inventory = this.app.vault.getMarkdownFiles();
    } else {
      inventory = [];
      for (const item of selectedItems) {
        const file = this.app.vault.getAbstractFileByPath(item.path);
        if (file instanceof TFile && file.extension.toLocaleLowerCase() === "md") inventory.push(file);
      }
    }
    return normalizeNoteOrganizerSelection(
      selectedItems,
      inventory,
      { isRestrictedPath: (path) => this.noteOrganizerPathIsRestricted(path) },
    );
  }

  private addNoteOrganizerContextMenuItems(
    menu: Menu,
    snapshot: NoteOrganizerSelectionSnapshot,
    source: Extract<NoteOrganizerSource, "file-menu" | "files-menu">,
  ): void {
    const descriptor = buildNoteOrganizerContextMenuDescriptor(snapshot);
    if (descriptor.noteCount === 0) {
      if (!snapshot.complete) {
        const title = snapshot.blockedReason === "selection-limit"
          ? `Folder contains more than ${MAX_NOTE_ORGANIZER_NOTES.toLocaleString()} reviewable notes`
          : "Folder is too large to snapshot safely";
        menu.addSeparator();
        menu.addItem((item) => item.setTitle(title).setIcon("network").setDisabled(true));
      }
      return;
    }
    menu.addSeparator();
    for (const action of descriptor.actions) {
      menu.addItem((item) => item
        .setTitle(action.title)
        .setIcon(action.icon)
        .setDisabled(!action.enabled)
        .onClick(() => {
          if (!action.enabled) return;
          if (action.id === "show-memberships") {
            const path = snapshot.paths[0];
            if (path) this.openNoteOrganizerMembership(path);
            return;
          }
          this.openNoteOrganizer(snapshot.paths, source);
        }));
    }
  }

  /**
   * A selection containing a folder is expanded only when the user chooses the
   * action, so merely opening the menu never enumerates the vault. The label
   * states no note count because none exists yet; the one-time snapshot is taken
   * at the click, with the same caps, restricted-path filter and explanations.
   */
  private addDeferredNoteOrganizerMenuItem(
    menu: Menu,
    selection: readonly TAbstractFile[],
    source: Extract<NoteOrganizerSource, "file-menu" | "files-menu">,
  ): void {
    const viable = selection.some((entry) => (entry instanceof TFolder
      ? !this.noteOrganizerPathIsRestricted(entry.path)
      : this.noteOrganizerFileIsSelectable(entry)));
    if (!viable) return;
    // Freeze every selected entry's menu-time path together with its object.
    const frozen = selection.map((entry) => ({ entry, path: entry.path }));
    const items = frozen.map(({ entry, path }): NoteOrganizerSelectedVaultItem => ({
      path,
      kind: entry instanceof TFolder ? "folder" : "file",
    }));
    menu.addSeparator();
    menu.addItem((item) => item
      .setTitle("Organize current Markdown notes in the command center…")
      .setIcon("network")
      .onClick(() => {
        // Any selected entry that was renamed, deleted or replaced since the menu
        // opened rejects the whole action: it must neither organize a different
        // target nor silently shrink to the remaining entries.
        const moved = frozen.some(({ entry, path }) => (
          entry.path !== path || this.app.vault.getAbstractFileByPath(path) !== entry
        ));
        if (moved) {
          new Notice("The selection changed since the menu opened. Nothing was opened; choose it again.");
          return;
        }
        const snapshot = this.noteOrganizerSelection(items);
        if (!snapshot.complete) {
          new Notice(snapshot.blockedReason === "selection-limit"
            ? `Folder contains more than ${MAX_NOTE_ORGANIZER_NOTES.toLocaleString()} reviewable notes`
            : "Folder is too large to snapshot safely");
          return;
        }
        if (snapshot.paths.length === 0) {
          new Notice("No reviewable Markdown notes were found in the selection. Nothing was opened.");
          return;
        }
        this.openNoteOrganizer(snapshot.paths, source);
      }));
  }

  private registerNoteOrganizerContextMenus(): void {
    const workspace = this.app.workspace;
    if (typeof workspace.on !== "function") return;
    this.registerEvent(workspace.on("file-menu", (menu, file) => {
      if (file instanceof TFolder) {
        this.addDeferredNoteOrganizerMenuItem(menu, [file], "file-menu");
        return;
      }
      this.addNoteOrganizerContextMenuItems(
        menu,
        this.noteOrganizerSelection([{ path: file.path, kind: "file" }]),
        "file-menu",
      );
    }));
    this.registerEvent(workspace.on("files-menu", (menu, files) => {
      if (files.some((file) => file instanceof TFolder)) {
        this.addDeferredNoteOrganizerMenuItem(menu, files, "files-menu");
        return;
      }
      const selected = files.map((file): NoteOrganizerSelectedVaultItem => ({ path: file.path, kind: "file" }));
      this.addNoteOrganizerContextMenuItems(menu, this.noteOrganizerSelection(selected), "files-menu");
    }));
    this.registerEvent(workspace.on("editor-menu", (menu, _editor, info) => {
      const file = info.file;
      if (!this.noteOrganizerFileIsSelectable(file)) return;
      this.addNoteOrganizerContextMenuItems(
        menu,
        this.noteOrganizerSelection([{ path: file.path, kind: "file" }]),
        "file-menu",
      );
    }));
  }

  /** Read-only all-base organization summary for the editor indicator. */
  getNoteOrganizerMembershipSummary(path: string): NoteOrganizerMembershipSummary {
    const normalized = normalizePath(path);
    const activeBaseId = this.getActiveKnowledgeBaseId();
    const cached = this.noteOrganizerMembershipSummaryCache.get(normalized);
    if (cached
      && cached.activeBaseId === activeBaseId
      && cached.generation === this.searchGeneration) {
      this.noteOrganizerMembershipSummaryCache.delete(normalized);
      this.noteOrganizerMembershipSummaryCache.set(normalized, cached);
      return cached.summary;
    }
    if (cached) this.noteOrganizerMembershipSummaryCache.delete(normalized);
    const abstract = this.app.vault.getAbstractFileByPath(normalized);
    const file = abstract instanceof TFile && abstract.extension.toLowerCase() === "md" ? abstract : null;
    const projections: NoteOrganizerBaseProjection[] = this.getKnowledgeBases().map((entry) => {
      const recordMap = this.recordsByPathCacheByBase.get(entry.id);
      let record = recordMap?.get(normalized) ?? null;
      if (!recordMap) {
        for (const candidate of this.iterateRecordScanForEntry(
          entry,
          file ? [file] : [],
          undefined,
          normalized,
        )) {
          if (candidate?.path === normalized) {
            record = candidate;
            break;
          }
        }
      }
      return {
        baseId: entry.id,
        name: entry.data.settings.workspaceName,
        data: entry.data,
        record,
      };
    });
    const summary = summarizeNoteOrganizerMembership(normalized, projections, activeBaseId, {
      pathExists: file !== null,
      // A physical rename precedes its async all-base repair. Project every
      // persisted membership through the same ordered overlay as record scans
      // so the editor indicator cannot briefly (or in read-only mode,
      // indefinitely) report the renamed note as unorganized.
      projectPath: (storedPath) => this.projectPendingRenamePath(storedPath),
    });
    this.noteOrganizerMembershipSummaryCache.set(normalized, {
      activeBaseId,
      generation: this.searchGeneration,
      summary,
    });
    while (this.noteOrganizerMembershipSummaryCache.size > MAX_NOTE_ORGANIZER_MEMBERSHIP_CACHE_ENTRIES) {
      const oldest = this.noteOrganizerMembershipSummaryCache.keys().next();
      if (oldest.done) break;
      this.noteOrganizerMembershipSummaryCache.delete(oldest.value);
    }
    return summary;
  }

  openNoteOrganizerMembership(path: string): void {
    new NoteMembershipModal(this, normalizePath(path)).open();
  }

  private noteOrganizerHeadingOption(heading: LayoutHeading): OrganizerHeadingOption {
    const subheadings: Array<{ id: string; name: string }> = [];
    const visit = (node: LayoutSubheading, labels: readonly string[]): void => {
      const nextLabels = [...labels, node.title];
      subheadings.push({ id: node.id, name: nextLabels.join(" / ") });
      for (const child of childSubheadings(node)) visit(child, nextLabels);
    };
    for (const child of heading.subheadings) visit(child, [heading.title]);
    return { id: heading.id, name: heading.title, subheadings };
  }

  private noteOrganizerBaseOptions(notePath?: string, detailedBaseIds?: readonly string[], collectionCreations: readonly OrganizerCollectionCreation[] = []): OrganizerBaseOption[] {
    const activeBaseId = this.getActiveKnowledgeBaseId();
    const detailed = new Set(detailedBaseIds ?? [activeBaseId]);
    return this.getKnowledgeBases().map((entry) => {
      const staged = collectionCreations.filter((creation) => creation.baseId === entry.id);
      const data = staged.length ? cloneJsonValue(entry.data) : entry.data;
      stageOrganizerCollectionCreations(data, staged);
      const records = detailed.has(entry.id) ? this.getRecordsForEntry(entry) : this.recordsCacheByBase.get(entry.id) ?? [];
      const tree = buildCurriculumTree(records, data.curriculumVisual, data.settings.workspaceMode === "ent-clinical");
      const groups: string[] = [];
      const usedGroups = new Set<string>();
      const addGroup = (value: string): void => {
        const clean = value.normalize("NFC").trim();
        const key = normalizedNameKey(clean);
        if (!clean || clean.length > 100 || usedGroups.has(key)) return;
        usedGroups.add(key);
        groups.push(clean);
      };
      for (const group of data.indexGroupOrder) addGroup(group);
      for (const group of Object.values(data.indexGroupByPath)) addGroup(group);
      const portableGroupById = new Map(data.portableIndex.groups.map((group) => [group.id, group.title]));
      for (const subject of data.portableIndex.subjects) {
        if (subject.indexed) addGroup(portableGroupById.get(subject.groupId) ?? "");
      }
      for (const record of records) {
        if (recordBelongsToIndex(record, data.settings.workspaceMode === "ent-clinical")) addGroup(record.domain);
      }
      if (groups.length === 0) addGroup("Ungrouped");
      const file = notePath ? this.app.vault.getAbstractFileByPath(notePath) : null;
      const record = notePath ? records.find((candidate) => candidate.path === notePath) ?? null : null;
      const factContext = file instanceof TFile ? this.noteOrganizerFileFactContext(entry) : null;
      const fact = file instanceof TFile && factContext ? this.noteOrganizerFileFact(file, entry, record, factContext) : null;
      const protectedGroup = data.settings.workspaceMode === "ent-clinical" && !data.settings.allowClinicalVisualGroupMoves;
      const sourceDerivedName = data.settings.workspaceMode === "ent-clinical"
        && !data.settings.allowClinicalVisualGroupMoves
        ? "Canonical source group (per note)"
        : "Suggested group (per note)";
      const childrenByGroup = new Map<string, Array<{ id: string; name: string }>>();
      for (const node of tree.nodeByPath.values()) {
        if (node.record.path === notePath) continue;
        try {
          const trail = organizerIndexTrail(tree, node.record.path);
          if (notePath && trail.paths.includes(notePath)) continue;
          const key = normalizedNameKey(node.record.domain);
          const children = childrenByGroup.get(key) ?? [];
          children.push({ id: node.record.path, name: trail.label });
          childrenByGroup.set(key, children);
        } catch { /* Invalid/depth-limited parents are not selectable. */ }
      }
      const indexHeadings: OrganizerHeadingOption[] = [{
        id: "index-group-source-derived",
        name: sourceDerivedName,
        subheadings: [],
        sourceDerived: true,
      }, ...groups.filter((name) => !protectedGroup || !fact || normalizedNameKey(name) === normalizedNameKey(fact.suggestedIndexGroup)).map((name): OrganizerHeadingOption => ({
        id: `index-group-${fingerprintText(`${entry.id}\0${normalizedNameKey(name)}`).slice(0, 24)}`,
        name,
        subheadings: childrenByGroup.get(normalizedNameKey(name)) ?? [],
      }))];
      let initialPrimary: OrganizerPrimaryDraft | undefined;
      if (notePath) {
        const heading = record && recordBelongsToIndex(record, data.settings.workspaceMode === "ent-clinical")
          ? indexHeadings.find((candidate) => !candidate.sourceDerived && normalizedNameKey(candidate.name) === normalizedNameKey(record.domain)) : null;
        initialPrimary = record?.libraryId || (fact && !fact.indexEligible && data.settings.workspaceMode === "ent-clinical")
          ? { mode: "keep", libraryId: null, headingId: null, subheadingId: null }
          : heading
            ? { mode: "index", libraryId: null, headingId: heading.id, subheadingId: tree.parentByPath.get(notePath) ?? null }
            : { mode: "keep", libraryId: null, headingId: null, subheadingId: null };
        const ownerIds = factContext?.ownerIdsByPath.get(notePath) ?? [];
        const owner = ownerIds.length === 1 ? factContext?.subjectById.get(ownerIds[0]) : null;
        const libraryId = owner ? subjectLibraryId(owner) : null;
        if (owner && libraryId && data.portableIndex.libraries.some((library) => library.id === libraryId && library.archivedAt === null)) {
          const locations: OrganizerPrimaryDraft[] = [];
          for (const libraryHeading of data.portableIndex.libraryLayouts[libraryId] ?? []) {
            forEachLayoutNode([libraryHeading], (node) => {
              if (node.subjects.includes(owner.id)) locations.push({ mode: "library", libraryId, headingId: libraryHeading.id, subheadingId: node === libraryHeading ? null : node.id });
            });
          }
          if (locations.length <= 1) initialPrimary = locations[0] ?? { mode: "library", libraryId, headingId: null, subheadingId: null };
        }
      }
      return {
        id: entry.id,
        name: data.settings.workspaceName,
        current: entry.id === activeBaseId,
        indexName: data.settings.indexLabel,
        indexHeadings,
        ...(initialPrimary ? { initialPrimary } : {}),
        ...(notePath ? { initialCollections: data.collections.reduce<Array<{ headingId: string; subheadingId: string | null }>>((targets, heading) => {
          forEachLayoutNode([heading], (node) => {
            if (node.subjects.includes(notePath)) targets.push({ headingId: heading.id, subheadingId: node === heading ? null : node.id });
          });
          return targets;
        }, []) } : {}),
        ...(fact && data.settings.workspaceMode === "ent-clinical" ? { indexRestriction: !fact.indexEligible
          ? `This note is classified as ${fact.sourceKind}; the protected Index accepts topic notes. Choose a compatible Library instead.`
          : protectedGroup ? `The ENT preset keeps this note in ${fact.suggestedIndexGroup}. Choose a parent within that heading; its source classification will not change.` : "" } : {}),
        libraries: data.portableIndex.libraries
          .filter((library) => library.archivedAt === null)
          .map((library) => ({
            id: library.id,
            name: library.name,
            headings: (data.portableIndex.libraryLayouts[library.id] ?? [])
              .map((heading) => this.noteOrganizerHeadingOption(heading)),
          })),
        collections: data.collections.map((heading) => this.noteOrganizerHeadingOption(heading)),
      };
    }).sort((left, right) => Number(right.id === activeBaseId) - Number(left.id === activeBaseId)
      || left.name.localeCompare(right.name)
      || left.id.localeCompare(right.id));
  }

  private noteOrganizerVaultSnapshot(selectedPaths?: readonly string[]): OrganizerVaultNode[] {
    const files = (selectedPaths
      ? selectedPaths.map((path) => this.app.vault.getAbstractFileByPath(path)).filter((file): file is TFile => file instanceof TFile && file.extension.toLowerCase() === "md")
      : this.app.vault.getMarkdownFiles())
      .filter((file) => !this.noteOrganizerPathIsRestricted(file.path))
      .sort((left, right) => left.path.localeCompare(right.path));
    if (files.length > MAX_NOTE_ORGANIZER_SELECTION_CANDIDATES) {
      throw new Error(`This vault has more than ${MAX_NOTE_ORGANIZER_SELECTION_CANDIDATES.toLocaleString()} selectable Markdown notes. Narrow the selection from File Explorer and reopen the organizer.`);
    }
    type MutableFolder = { kind: "folder"; name: string; path: string; children: OrganizerVaultNode[] };
    const roots: OrganizerVaultNode[] = [];
    const folders = new Map<string, MutableFolder>();
    for (const file of files) {
      const segments = file.path.split("/");
      let parentChildren = roots;
      let parentPath = "";
      for (const segment of segments.slice(0, -1)) {
        const path = parentPath ? `${parentPath}/${segment}` : segment;
        let folder = folders.get(path);
        if (!folder) {
          folder = { kind: "folder", name: segment, path, children: [] };
          folders.set(path, folder);
          parentChildren.push(folder);
        }
        parentChildren = folder.children;
        parentPath = path;
      }
      parentChildren.push({ kind: "note", name: file.basename, path: file.path });
    }
    const sortNodes = (nodes: OrganizerVaultNode[]): void => {
      nodes.sort((left, right) => Number(left.kind === "note") - Number(right.kind === "note")
        || left.name.localeCompare(right.name)
        || left.path.localeCompare(right.path));
      for (const node of nodes) if (node.kind === "folder") sortNodes(node.children as OrganizerVaultNode[]);
    };
    sortNodes(roots);
    return roots;
  }

  private noteOrganizerFileFact(
    file: TFile,
    entry: KnowledgeBaseEntry,
    record: VaultRecord | null,
    context: NoteOrganizerFileFactContext,
  ): NoteOrganizerFileFact {
    const data = entry.data;
    const frontmatter = asUnknownRecord(this.app.metadataCache.getFileCache(file)?.frontmatter);
    const owners = context.ownerIdsByPath.get(file.path) ?? [];
    const subject = owners.length === 1
      ? context.subjectById.get(owners[0] ?? "") ?? null
      : null;
    const clinicalMode = data.settings.workspaceMode === "ent-clinical";
    const proposalFolder = normalizePath(data.settings.proposalFolder).replace(/^\/+|\/+$/gu, "");
    const identity = this.identityForFile(
      file,
      frontmatter,
      data,
      clinicalMode,
      new Set([file.path]),
      proposalFolder ? `${proposalFolder}/` : "",
      context.directPaths,
      context.excludedPaths,
      data.settings.primaryFolder,
    );
    const classification = clinicalMode
      ? this.clinicalIndexClassification(
        file.path,
        subject,
        record?.kind ?? subject?.recordKind ?? identity?.kind ?? "note",
        data,
      )
      : { kind: record?.kind ?? subject?.recordKind ?? identity?.kind ?? "note", indexEligible: true };
    const configuredIdValue = frontmatter[data.settings.idProperty];
    const configuredId = subject?.configuredId
      || record?.curriculumId
      || (typeof configuredIdValue === "number" ? String(configuredIdValue) : asText(configuredIdValue));
    const title = subject?.title
      || record?.title
      || asText(frontmatter.title, asText(frontmatter.canonical_name, file.basename));
    const configuredGroup = data.settings.groupProperty
      ? asStringList(frontmatter[data.settings.groupProperty])[0] ?? ""
      : "";
    // Protected clinical grouping is derived from the note's source
    // projection. A stale pre-policy visual override must never become the
    // canonical group merely because the Organizer reviewed this note.
    const protectedClinicalGroup = clinicalMode && !data.settings.allowClinicalVisualGroupMoves;
    let suggestedIndexGroup = protectedClinicalGroup
      ? record?.domain || configuredGroup
      : data.indexGroupByPath[file.path]
        || (subject?.indexed ? context.groupTitleById.get(subject.groupId) ?? "" : "")
        || record?.domain
        || configuredGroup;
    if (!suggestedIndexGroup && data.settings.primaryFolder
      && pathIsInsideFolder(file.path, data.settings.primaryFolder)) {
      suggestedIndexGroup = configuredGroupFromPath(file.path, data.settings.primaryFolder);
    }
    if (!suggestedIndexGroup && !clinicalMode) {
      let linkedRoot = "";
      for (const source of data.indexFolderSources) {
        if (pathIsInsideFolder(file.path, source.path)
          && (source.path === INDEX_FOLDER_VAULT_ROOT || source.path.length > linkedRoot.length)) {
          linkedRoot = source.path;
        }
      }
      if (linkedRoot) {
        suggestedIndexGroup = configuredGroupFromIndexRoot(
          file.path,
          linkedRoot,
          file.parent?.name || "Ungrouped",
        );
      }
    }
    if (!suggestedIndexGroup) suggestedIndexGroup = file.parent?.isRoot() ? "Ungrouped" : file.parent?.name || "Ungrouped";
    const configDir = normalizePath(this.app.vault.configDir).replace(/^\/+|\/+$/gu, "");
    const inConfig = Boolean(configDir && pathIsInsideFolder(file.path, configDir));
    const inTemplateFolder = Boolean(data.settings.templatesFolder
      && pathIsInsideFolder(file.path, data.settings.templatesFolder));
    const eligible = !inConfig
      && !isImmutableSourcePath(file.path)
      && !inTemplateFolder
      && (!clinicalMode || !isRestrictedVaultPath(file.path, this.app.vault.configDir));
    return {
      path: file.path,
      baseId: entry.id,
      title,
      mtime: file.stat.mtime,
      size: file.stat.size,
      exists: true,
      markdown: true,
      eligible,
      sourceKind: classification.kind,
      sourceRole: record?.role ?? identity?.role ?? (subject && !subject.indexed ? "library" : "vault-note"),
      configuredId,
      indexEligible: classification.indexEligible,
      suggestedIndexGroup,
    };
  }

  private noteOrganizerFileFactContext(entry: KnowledgeBaseEntry): NoteOrganizerFileFactContext {
    const ownerIdsByPath = new Map<string, string[]>();
    for (const [subjectId, path] of Object.entries(entry.data.portableIndex.resolvedPathBySubjectId)) {
      if (!path) continue;
      const owners = ownerIdsByPath.get(path) ?? [];
      owners.push(subjectId);
      ownerIdsByPath.set(path, owners);
    }
    return {
      ownerIdsByPath,
      subjectById: new Map(entry.data.portableIndex.subjects.map((subject) => [subject.id, subject])),
      groupTitleById: new Map(entry.data.portableIndex.groups.map((group) => [group.id, group.title])),
      directPaths: this.directIndexPathSet(entry.data),
      excludedPaths: this.excludedPaths(entry.data, entry.id),
    };
  }

  /**
   * Project only the selected files for an organizer review. A cold global
   * organizer must not rescan a 250k-note vault once for every destination
   * base merely to classify one or two selected notes.
   */
  private noteOrganizerRecordsForEntry(
    entry: KnowledgeBaseEntry,
    files: readonly TFile[],
  ): ReadonlyMap<string, VaultRecord> {
    const cached = this.recordsByPathCacheByBase.get(entry.id);
    if (cached) {
      const selectedRecords: Array<readonly [string, VaultRecord]> = [];
      for (const file of files) {
        const record = cached.get(file.path);
        if (record) selectedRecords.push([file.path, record] as const);
      }
      return new Map(selectedRecords);
    }
    const wanted = new Set(files.map((file) => file.path));
    const records = new Map<string, VaultRecord>();
    for (const record of this.iterateRecordScanForEntry(entry, files)) {
      if (record && wanted.has(record.path)) records.set(record.path, record);
    }
    return records;
  }

  private noteOrganizerDirective(
    path: string,
    destination: OrganizerDestinationDraft,
    optionsByBaseId: ReadonlyMap<string, OrganizerBaseOption>,
  ): NoteOrganizerDirective {
    const base = optionsByBaseId.get(destination.baseId);
    if (!base) throw new Error(`Knowledge base ${destination.baseId} is no longer available.`);
    let primary: NoteOrganizerPrimaryDirective;
    if (destination.primary.mode === "keep" || destination.primary.mode === "none") {
      primary = { mode: destination.primary.mode };
    } else if (destination.primary.mode === "index") {
      const heading = base.indexHeadings.find((candidate) => candidate.id === destination.primary.headingId);
      if (!heading) throw new Error(`Choose an exact ${base.indexName} section in “${base.name}”.`);
      if (destination.primary.subheadingId && !heading.subheadings.some((item) => item.id === destination.primary.subheadingId)) {
        throw new Error(`The selected ${base.indexName} subheading is unavailable. Choose its current location again.`);
      }
      primary = heading.sourceDerived ? { mode: "index" } : {
        mode: "index", groupTitle: heading.name, parentPath: destination.primary.subheadingId ?? null,
      };
    } else {
      if (!destination.primary.libraryId) throw new Error(`Choose a Library in “${base.name}”.`);
      primary = {
        mode: "library",
        libraryId: destination.primary.libraryId,
        ...(destination.primary.headingId ? { headingId: destination.primary.headingId } : {}),
        ...(destination.primary.subheadingId ? { subheadingId: destination.primary.subheadingId } : {}),
      };
    }
    let collections: NoteOrganizerCollectionsDirective;
    if (destination.collections.mode === "keep") collections = { mode: "keep" };
    else collections = {
      mode: destination.collections.mode,
      targets: destination.collections.targets.map((target) => ({
        headingId: target.headingId,
        ...(target.subheadingId ? { subheadingId: target.subheadingId } : {}),
      })),
    };
    return { path, baseId: destination.baseId, primary, collections };
  }

  private freshOrganizerIndexTree(entry: KnowledgeBaseEntry): CurriculumTreeResult {
    const files = this.app.vault.getMarkdownFiles();
    if (files.length > MAX_NOTE_ORGANIZER_SELECTION_CANDIDATES) throw new Error("This vault exceeds the safe Index destination scan limit.");
    const records: VaultRecord[] = [];
    for (const record of this.iterateRecordScanForEntry(entry, files)) if (record) records.push(record);
    return buildCurriculumTree(records, entry.data.curriculumVisual, entry.data.settings.workspaceMode === "ent-clinical");
  }

  private withOrganizerIndexPlacement(
    fact: NoteOrganizerFileFact,
    entry: KnowledgeBaseEntry,
    tree: CurriculumTreeResult,
    targetPath: string | null,
    identities?: Map<string, { path: string; file: TFile; mtime: number; size: number }>,
  ): NoteOrganizerFileFact {
    const indexPlacement = organizerIndexPlacement(entry.data, tree, fact.path, targetPath);
    if (identities) {
      const parentPaths = [indexPlacement.currentParentPath, targetPath];
      for (const parent of parentPaths) {
        if (!parent) continue;
        for (const path of organizerIndexTrail(tree, parent).paths) {
          if (isPortablePlaceholderPath(path)) continue;
          const file = this.app.vault.getAbstractFileByPath(path);
          if (!(file instanceof TFile) || file.extension.toLowerCase() !== "md") {
            throw new Error("An Index parent or ancestor is no longer an available Markdown note. Refresh the location.");
          }
          identities.set(path, { path, file, mtime: file.stat.mtime, size: file.stat.size });
        }
      }
    }
    return { ...fact, indexPlacement };
  }

  private async prepareNoteOrganizer(draft: NoteOrganizerDraft): Promise<OrganizerPreparedPlan> {
    this.assertDataWritable();
    if (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0 || this.isExternalReloadInProgress()) {
      throw new Error("Finish the current knowledge-base or Sync operation before preparing the organizer review.");
    }
    const rawDraft = asUnknownRecord(draft);
    if (draft.version !== 1) throw new Error("This note organizer draft is unsupported.");
    if (!Array.isArray(rawDraft.selectedPaths) || draft.selectedPaths.length > MAX_NOTE_ORGANIZER_NOTES) {
      throw new Error(`Choose at most ${MAX_NOTE_ORGANIZER_NOTES.toLocaleString()} Markdown notes in one organizer review.`);
    }
    if (!Array.isArray(rawDraft.destinations) || !Array.isArray(rawDraft.overrides)) {
      throw new Error("The organizer destination draft is malformed. Reopen the organizer and review it again.");
    }
    const paths = [...new Set(draft.selectedPaths.map((path) => normalizePath(path)))];
    if (paths.length !== draft.selectedPaths.length) throw new Error("The organizer selection contains a duplicate or invalid note path.");
    const pathSet = new Set(paths);
    const requestedOptions = [...draft.destinations];
    for (const override of draft.overrides) requestedOptions.push(...override.destinations);
    const collectionCreations = validateOrganizerCollectionCreations(draft.collectionCreations);
    const options = this.noteOrganizerBaseOptions(undefined, [...new Set(requestedOptions.filter((destination) => destination.primary.mode === "index" && destination.primary.subheadingId).map((destination) => destination.baseId))], collectionCreations);
    const optionsByBaseId = new Map(options.map((base) => [base.id, base]));
    if (new Set(draft.overrides.map((override) => override.path)).size !== draft.overrides.length
      || draft.overrides.some((override) => !pathSet.has(override.path))) {
      throw new Error("The organizer has a duplicate or unselected note override. Refresh its selection.");
    }
    const overrideByPath = new Map(draft.overrides.map((override) => [override.path, override]));
    const directives: NoteOrganizerDirective[] = [];
    const directivePairs = new Set<string>();
    const skippedPaths = new Set<string>();
    let collectionTargetCount = 0;
    for (const path of paths) {
      const override = overrideByPath.get(path);
      if (override?.mode === "skip") {
        skippedPaths.add(path);
        continue;
      }
      const destinations = override?.mode === "custom" ? override.destinations : draft.destinations;
      for (const destination of destinations) {
        if (directives.length >= MAX_NOTE_ORGANIZER_DIRECTIVES) {
          throw new Error(`Choose at most ${MAX_NOTE_ORGANIZER_DIRECTIVES.toLocaleString()} note/base destinations in one organizer review.`);
        }
        collectionTargetCount += destination.collections.mode === "keep"
          ? 0
          : destination.collections.targets.length;
        if (collectionTargetCount > MAX_NOTE_ORGANIZER_COLLECTION_TARGETS) {
          throw new Error(`Choose at most ${MAX_NOTE_ORGANIZER_COLLECTION_TARGETS.toLocaleString()} Collection targets in one organizer review.`);
        }
        const pair = `${destination.baseId}\0${path}`;
        if (directivePairs.has(pair)) {
          throw new Error(`“${path}” has more than one destination card for the same knowledge base.`);
        }
        directivePairs.add(pair);
        directives.push(this.noteOrganizerDirective(path, destination, optionsByBaseId));
      }
    }
    if (directives.length === 0) {
      const rows: OrganizerReviewRow[] = paths.map((path) => ({
        path,
        noteTitle: path.split("/").pop()?.replace(/\.md$/iu, "") ?? path,
        baseId: null,
        baseName: null,
        outcome: "skipped",
        before: { primary: "Skipped", collections: [] },
        after: { primary: "Skipped", collections: [] },
      }));
      return {
        preparedToken: null,
        reviewRows: rows,
        warnings: [],
        errors: ["Every selected note is skipped or has no destination. Choose at least one knowledge-base destination."],
        summary: { noteCount: paths.length, baseCount: 0, changeCount: 0, unchangedCount: 0, skippedCount: paths.length },
      };
    }
    const filesByPath = new Map<string, TFile>();
    for (const path of paths) {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!this.noteOrganizerFileIsSelectable(file)) {
        throw new Error(`“${path}” is no longer an eligible Markdown note. Refresh the organizer selection.`);
      }
      filesByPath.set(path, file);
    }
    const requestedBaseIds = [...new Set(directives.map((directive) => directive.baseId))];
    const directivePathsByBaseId = new Map<string, Set<string>>();
    for (const directive of directives) {
      const basePaths = directivePathsByBaseId.get(directive.baseId) ?? new Set<string>();
      basePaths.add(directive.path);
      directivePathsByBaseId.set(directive.baseId, basePaths);
    }
    const entriesById = new Map<string, KnowledgeBaseEntry>();
    const recordsByBaseId = new Map<string, ReadonlyMap<string, VaultRecord>>();
    const factContextByBaseId = new Map<string, NoteOrganizerFileFactContext>();
    for (const baseId of requestedBaseIds) {
      const entry = this.store.bases.find((candidate) => candidate.id === baseId && candidate.archivedAt === null);
      if (!entry) throw new Error(`Destination knowledge base ${baseId} is unavailable or archived.`);
      entriesById.set(baseId, entry);
      const basePaths = directivePathsByBaseId.get(baseId) ?? new Set<string>();
      const baseFiles: TFile[] = [];
      for (const path of basePaths) {
        const file = filesByPath.get(path);
        if (file) baseFiles.push(file);
      }
      recordsByBaseId.set(baseId, this.noteOrganizerRecordsForEntry(entry, baseFiles));
      factContextByBaseId.set(baseId, this.noteOrganizerFileFactContext(entry));
    }
    const indexTrees = new Map<string, CurriculumTreeResult>();
    const indexFileIdentities = new Map<string, { path: string; file: TFile; mtime: number; size: number }>();
    const facts = directives.map((directive) => {
      const file = filesByPath.get(directive.path);
      const entry = entriesById.get(directive.baseId);
      if (!file || !entry) throw new Error("A selected note or destination disappeared while preparing the review.");
      const fact = this.noteOrganizerFileFact(
        file,
        entry,
        recordsByBaseId.get(entry.id)?.get(file.path) ?? null,
        factContextByBaseId.get(entry.id) as NoteOrganizerFileFactContext,
      );
      if (directive.primary?.mode !== "index" || directive.primary.parentPath === undefined) return fact;
      let tree = indexTrees.get(entry.id);
      if (!tree) {
        tree = this.freshOrganizerIndexTree(entry);
        indexTrees.set(entry.id, tree);
      }
      return this.withOrganizerIndexPlacement(fact, entry, tree, directive.primary.parentPath, indexFileIdentities);
    });
    const plan = createNoteOrganizerPlan(this.store, facts, directives, {
      expectedExternalGeneration: this.organizerReviewGeneration,
      collectionCreations,
    });
    const token: PreparedNoteOrganizerCommit = {
      kind: "knowledge-base-command-center-prepared-note-organizer",
      plan,
      fileIdentities: [...filesByPath].map(([path, file]) => ({ path, file })),
      indexFileIdentities: [...indexFileIdentities.values()],
      consumed: false,
    };
    this.preparedNoteOrganizerCommits.add(token);
    const diffByPair = new Map(plan.diffs.map((diff) => [`${diff.baseId}\0${diff.path}`, diff]));
    const reviewByPair = new Map(plan.reviews.map((review) => [`${review.baseId}\0${review.path}`, review]));
    const directivesByPath = new Map<string, NoteOrganizerDirective[]>();
    for (const directive of directives) {
      const current = directivesByPath.get(directive.path) ?? [];
      current.push(directive);
      directivesByPath.set(directive.path, current);
    }
    const rows: OrganizerReviewRow[] = [];
    for (const path of paths) {
      const file = filesByPath.get(path);
      const title = file?.basename ?? path.split("/").pop()?.replace(/\.md$/iu, "") ?? path;
      if (skippedPaths.has(path)) {
        rows.push({
          path,
          noteTitle: title,
          baseId: null,
          baseName: null,
          outcome: "skipped",
          before: { primary: "Skipped", collections: [] },
          after: { primary: "Skipped", collections: [] },
        });
        continue;
      }
      for (const directive of directivesByPath.get(path) ?? []) {
        const pair = `${directive.baseId}\0${path}`;
        const review = reviewByPair.get(pair);
        if (!review) throw new Error("The exact organizer review is incomplete. Refresh it before applying.");
        const diff = diffByPair.get(pair);
        const describePrimary = (primary: typeof review.before.primary): string => primary.kind === "none"
          ? "No primary placement"
          : primary.kind === "index"
            ? `Index — ${primary.groupTitle}${primary.parentPath ? ` / ${primary.parentLabel || primary.parentPath}` : " / Heading root"}`
            : `Library — ${primary.libraryName}${primary.placement ? ` / ${primary.placement.label}` : " / Unplaced"}`;
        const warnings = diff
          && directive.primary?.mode === "index"
          && diff.primaryChange === null
          && review.before.primary.kind === "index"
          && review.after.primary.kind === "index"
          && !entriesById.get(directive.baseId)?.data.directIndexPaths.includes(path)
          && !entriesById.get(directive.baseId)?.data.manualIndexPaths.includes(path)
          ? ["Adds durable direct Index membership and a portable identity. This note will stay indexed if its linked folder is later unlinked."]
          : [];
        rows.push({
          path,
          noteTitle: title,
          baseId: review.baseId,
          baseName: review.baseName,
          outcome: review.changed ? "change" : "unchanged",
          before: {
            primary: describePrimary(review.before.primary),
            collections: review.before.collections.map((item) => item.label),
          },
          after: {
            primary: describePrimary(review.after.primary),
            collections: review.after.collections.map((item) => item.label),
          },
          ...(warnings.length > 0 ? { warnings } : {}),
        });
      }
    }
    return {
      preparedToken: token,
      reviewRows: rows,
      warnings: [
        ...(collectionCreations.length ? [`Creates ${collectionCreations.length} new Collection heading${collectionCreations.length === 1 ? "" : "s"} together with the selected membership: ${collectionCreations.slice(0, 20).map((item) => item.title).join(", ")}${collectionCreations.length > 20 ? ", …" : ""}. Cancel creates nothing.`] : []),
        ...(plan.summary.noOpDirectiveCount > 0
          ? [`${plan.summary.noOpDirectiveCount.toLocaleString()} note/base destination${plan.summary.noOpDirectiveCount === 1 ? " is" : "s are"} already in the requested state.`]
          : []),
      ],
      errors: [],
      summary: {
        noteCount: paths.length,
        baseCount: requestedBaseIds.length,
        changeCount: plan.diffs.length,
        unchangedCount: plan.summary.noOpDirectiveCount,
        skippedCount: skippedPaths.size,
      },
    };
  }

  private async applyPreparedNoteOrganizer(preparedToken: unknown): Promise<OrganizerApplyResult> {
    this.assertDataWritable();
    if (this.isExternalReloadInProgress()) throw new Error("Wait for the synced update to finish, then refresh the review.");
    if (!preparedToken || typeof preparedToken !== "object") throw new Error("The prepared organizer review is unavailable.");
    const token = preparedToken as PreparedNoteOrganizerCommit;
    if (!this.preparedNoteOrganizerCommits.has(token)
      || token.kind !== "knowledge-base-command-center-prepared-note-organizer"
      || token.consumed) {
      throw new Error("The prepared organizer review is stale or was already used. Prepare it again.");
    }
    token.consumed = true;
    const identityByPath = new Map(token.fileIdentities.map((identity) => [identity.path, identity]));
    const currentFacts = (): NoteOrganizerFileFact[] => {
      for (const identity of token.indexFileIdentities) {
        const file = this.app.vault.getAbstractFileByPath(identity.path);
        if (!(file instanceof TFile) || file !== identity.file || file.stat.mtime !== identity.mtime || file.stat.size !== identity.size) {
          throw new Error("An Index parent or ancestor changed, moved, or was replaced after review. Refresh the location.");
        }
      }
      const entriesById = new Map(token.plan.baseGuards.map((guard) => {
        const entry = this.store.bases.find((candidate) => candidate.id === guard.baseId && candidate.archivedAt === null);
        if (!entry) throw new Error(`Knowledge base “${guard.baseName}” is no longer available.`);
        return [guard.baseId, entry] as const;
      }));
      const recordsByBaseId = new Map<string, ReadonlyMap<string, VaultRecord>>();
      const factContextByBaseId = new Map<string, NoteOrganizerFileFactContext>();
      const factPathsByBaseId = new Map<string, Set<string>>();
      for (const fact of token.plan.fileFacts) {
        const pathsForBase = factPathsByBaseId.get(fact.baseId) ?? new Set<string>();
        pathsForBase.add(fact.path);
        factPathsByBaseId.set(fact.baseId, pathsForBase);
      }
      for (const [baseId, entry] of entriesById) {
        const pathsForBase = factPathsByBaseId.get(baseId) ?? new Set<string>();
        const baseFiles = token.fileIdentities
          .filter(({ path }) => pathsForBase.has(path))
          .map(({ file }) => file);
        recordsByBaseId.set(baseId, this.noteOrganizerRecordsForEntry(entry, baseFiles));
        factContextByBaseId.set(baseId, this.noteOrganizerFileFactContext(entry));
      }
      const indexTrees = new Map<string, CurriculumTreeResult>();
      return token.plan.fileFacts.map((expected) => {
        const identity = identityByPath.get(expected.path);
        const current = this.app.vault.getAbstractFileByPath(expected.path);
        if (!identity || current !== identity.file || !this.noteOrganizerFileIsSelectable(current)) {
          throw new Error(`“${expected.path}” moved, disappeared, or was replaced after review.`);
        }
        const entry = entriesById.get(expected.baseId);
        if (!entry) throw new Error(`Destination knowledge base ${expected.baseId} is unavailable.`);
        const fact = this.noteOrganizerFileFact(
          identity.file,
          entry,
          recordsByBaseId.get(entry.id)?.get(identity.path) ?? null,
          factContextByBaseId.get(entry.id) as NoteOrganizerFileFactContext,
        );
        if (!expected.indexPlacement) return fact;
        let tree = indexTrees.get(entry.id);
        if (!tree) {
          tree = this.freshOrganizerIndexTree(entry);
          indexTrees.set(entry.id, tree);
        }
        return this.withOrganizerIndexPlacement(fact, entry, tree, expected.indexPlacement.target?.path ?? null);
      });
    };
    // Validate before joining the queued store transaction, then repeat inside
    // it so waiting behind Settings, Sync, or another App instance cannot turn
    // the displayed review into a different organization change.
    applyNoteOrganizerPlan(this.store, token.plan, currentFacts(), this.organizerReviewGeneration);
    let batchHistory: NoteOrganizerBatchHistoryToken | null = null;
    await this.commitBaseStoreChange(() => {
      const beforeStore = cloneJsonValue(this.store);
      const candidate = applyNoteOrganizerPlan(
        this.store,
        token.plan,
        currentFacts(),
        this.organizerReviewGeneration,
      );
      batchHistory = createNoteOrganizerBatchHistoryToken(beforeStore, candidate, {
        id: token.plan.id,
        label: token.plan.label,
        affectedBaseIds: token.plan.operations.map((operation) => operation.baseId),
      });
      if (!batchHistory) throw new Error("The prepared organizer review no longer contains a semantic change.");
      this.store = candidate;
      this.useActiveData(this.requireActiveBase().data);
    }, true, token.plan.operations.map((operation) => operation.baseId), "Note Organizer");
    const sessionBatchUndoReady = this.stagedRequiredUndoBatchCommit === null;
    this.noteOrganizerBatchHistory = sessionBatchUndoReady ? batchHistory : null;
    const changedNotes = new Set(token.plan.diffs.map((diff) => diff.path)).size;
    const resultPrefix = `${changedNotes.toLocaleString()} note${changedNotes === 1 ? "" : "s"} organized across ${token.plan.operations.length.toLocaleString()} knowledge ${token.plan.operations.length === 1 ? "base" : "bases"}. Markdown files were not moved or changed.`;
    return {
      changedNotes,
      changedBases: token.plan.operations.length,
      changeCount: token.plan.diffs.length,
      message: sessionBatchUndoReady
        ? `${resultPrefix} Use the note organizer Undo command to reverse the whole batch in this session; every affected base also keeps durable Undo.`
        : `${resultPrefix} The change was saved, but device-local Undo finalization is pending. Restart Obsidian before further organization; after restart, use each affected base's durable Undo. Session batch Undo is unavailable.`,
    };
  }

  canUndoNoteOrganizerBatch(): boolean {
    return !this.isDataReadOnly() && this.noteOrganizerBatchHistory?.state === "applied";
  }
  canRedoNoteOrganizerBatch(): boolean {
    return !this.isDataReadOnly() && this.noteOrganizerBatchHistory?.state === "undone";
  }
  async undoNoteOrganizerBatch(): Promise<void> { await this.applyNoteOrganizerBatchHistory("undo"); }
  async redoNoteOrganizerBatch(): Promise<void> { await this.applyNoteOrganizerBatchHistory("redo"); }

  private async applyNoteOrganizerBatchHistory(direction: NoteOrganizerBatchHistoryDirection): Promise<void> {
    const currentToken = this.noteOrganizerBatchHistory;
    if (!currentToken) throw new Error("There is no in-session multi-base Note Organizer change to reverse.");
    let nextToken: NoteOrganizerBatchHistoryToken | null = null;
    let affectedBaseIds: string[] = [];
    let projectionFailed = false;
    try {
      await this.commitBaseStoreChange(() => {
        if (this.noteOrganizerBatchHistory !== currentToken) {
          throw new Error("The Note Organizer batch history changed. Run the command again.");
        }
        let projection: ReturnType<typeof projectNoteOrganizerBatchTransition>;
        try {
          projection = projectNoteOrganizerBatchTransition(this.store, currentToken, direction);
        } catch (error) {
          projectionFailed = true;
          throw error;
        }
        this.store = projection.store;
        this.useActiveData(this.requireActiveBase().data);
        nextToken = projection.token;
        affectedBaseIds = projection.requiredUndoBatchBaseIds;
      }, true, currentToken.affectedBaseIds, "Note Organizer");
    } catch (error) {
      if (projectionFailed && this.noteOrganizerBatchHistory === currentToken) {
        this.noteOrganizerBatchHistory = null;
        throw new Error(`${errorMessage(error)} The session-wide Note Organizer ${direction === "undo" ? "Undo" : "Redo"} is no longer available. Use each affected knowledge base's own durable Undo instead.`);
      }
      throw error;
    }
    if (!nextToken || affectedBaseIds.length === 0) {
      throw new Error("The Note Organizer batch history did not produce a complete multi-base transition.");
    }
    this.noteOrganizerBatchHistory = nextToken;
    new Notice(`${direction === "undo" ? "Undid" : "Redid"} the last multi-base Note Organizer change. Markdown files were not changed.`);
  }

  openNoteOrganizer(
    preselectedPaths: readonly string[] = [],
    source: NoteOrganizerSource = "command",
  ): void {
    if (this.unloaded || this.deviceLocalPersistenceSuppressed) return;
    if (!this.appWriteBarrier) this.activateAppWriteBarrier();
    if (this.activeNoteOrganizerModal) {
      new Notice("The vault note organizer is already open.");
      return;
    }
    if (this.appWriteBarrier?.activeNoteOrganizerGeneration !== null) {
      new Notice("The vault note organizer is already open in another Obsidian window.");
      return;
    }
    if (this.activeUpdateAnnouncementModal
      || this.appWriteBarrier?.activeUpdateAnnouncementVersion !== null
      || this.activeLegacyIndexReviewModal
      || this.appWriteBarrier?.activeLegacyIndexReviewBaseId !== null) {
      new Notice("Close the current review window before opening the note organizer.");
      return;
    }
    if (preselectedPaths.some((path) => this.noteOrganizerPathIsRestricted(path))) {
      new Notice("One or more selected notes are in a protected source or Obsidian configuration area and cannot be organized by the plugin. Nothing was opened.", 8000);
      return;
    }
    const selected = this.noteOrganizerSelection(preselectedPaths.map((path) => ({ path, kind: "file" as const })));
    if (preselectedPaths.length > 0) {
      const expectedPaths = new Set(preselectedPaths.map((path) => normalizePath(path)));
      const exactSelection = expectedPaths.size === preselectedPaths.length
        && selected.paths.length === expectedPaths.size
        && selected.paths.every((path) => expectedPaths.has(path));
      if (!selected.complete || !exactSelection) {
        new Notice(selected.blockedReason === "selection-limit"
          ? "Too many notes were selected for one organizer review. Choose fewer notes."
          : "The selected notes changed, moved, or became unavailable. Nothing was opened; select them again.", 8000);
        return;
      }
    }
    const modal = new NoteOrganizerModal({
      app: this.app,
      getVaultSnapshot: () => this.noteOrganizerVaultSnapshot(selected.paths.length === 1 ? selected.paths : undefined),
      getBases: (baseIds) => this.noteOrganizerBaseOptions(selected.paths.length === 1 ? selected.paths[0] : undefined, baseIds?.length ? baseIds : undefined),
      isReadOnly: () => this.isDataReadOnly(),
      prepare: (draft) => this.prepareNoteOrganizer(draft),
      applyPrepared: (token) => this.applyPreparedNoteOrganizer(token),
    }, {
      source,
      preselectedPaths: selected.paths,
      singleNote: selected.paths.length === 1,
      onClosed: () => {
        if (this.activeNoteOrganizerModal === modal) this.activeNoteOrganizerModal = null;
        if (this.appWriteBarrier?.activeNoteOrganizerGeneration === this.appWriteGeneration) {
          this.appWriteBarrier.activeNoteOrganizerGeneration = null;
        }
      },
    });
    this.activeNoteOrganizerModal = modal;
    if (this.appWriteBarrier) this.appWriteBarrier.activeNoteOrganizerGeneration = this.appWriteGeneration;
    try {
      modal.open();
    } catch {
      this.dismissActiveNoteOrganizer();
      console.warn("Knowledge Base Command Center could not open the Note Organizer.");
    }
  }

  private dismissActiveNoteOrganizer(): boolean {
    const modal = this.activeNoteOrganizerModal;
    if (!modal) return false;
    try {
      modal.dismissImmediately();
    } catch {
      console.warn("Knowledge Base Command Center could not dismiss the Note Organizer cleanly.");
    } finally {
      // Real Obsidian calls onClose synchronously. Keep the claim cleanup here
      // as a defensive boundary for recovery/test hosts and modal-close faults.
      if (this.activeNoteOrganizerModal === modal) this.activeNoteOrganizerModal = null;
      if (this.appWriteBarrier?.activeNoteOrganizerGeneration === this.appWriteGeneration) {
        this.appWriteBarrier.activeNoteOrganizerGeneration = null;
      }
    }
    return true;
  }

  openNoteOrganizerDrop(dataTransfer: DataTransfer | null): void {
    if (!dataTransfer) {
      new Notice("The dropped item did not include a reviewable vault note path.");
      return;
    }
    const parsed = parseNoteOrganizerDrop({
      types: Array.from(dataTransfer.types),
      files: dataTransfer.files,
      getData: (type) => dataTransfer.getData(type),
    });
    if (parsed.blocked || parsed.paths.length === 0) {
      const reason = parsed.rejectedReasons.includes("filesystem-payload")
        ? "Operating-system files cannot be imported by dropping them here. Drag existing Obsidian Markdown notes or use the vault browser."
        : "The drop did not contain safe existing Markdown note paths. Use the vault browser or File Explorer context menu.";
      new Notice(reason, 8000);
      return;
    }
    const currentPaths = parsed.paths.filter((path) => this.noteOrganizerFileIsSelectable(
      this.app.vault.getAbstractFileByPath(path),
    ));
    if (currentPaths.length !== parsed.paths.length) {
      new Notice("One or more dropped paths are missing, restricted, or not Markdown. Nothing was opened.", 8000);
      return;
    }
    this.openNoteOrganizer(currentPaths, "drop");
  }

  private loadKbccReturnNavigationState(): void {
    if (this.kbccReturnNavigationStateLoaded || this.deviceLocalPersistenceSuppressed) return;
    this.kbccReturnNavigationStateLoaded = true;
    try {
      if (typeof this.app.loadLocalStorage !== "function") return;
      const loaded = this.app.loadLocalStorage(KBCC_RETURN_NAVIGATION_STATE_KEY) as unknown;
      this.kbccReturnNavigationState = loaded === null || loaded === undefined
        ? null
        : parseKbccReturnNavigationState(loaded);
    } catch (error) {
      this.kbccReturnNavigationState = null;
      console.warn("Knowledge Base Command Center ignored malformed return navigation", error);
      try {
        if (typeof this.app.saveLocalStorage === "function") {
          this.app.saveLocalStorage(KBCC_RETURN_NAVIGATION_STATE_KEY, null);
        }
      } catch {
        console.warn("Knowledge Base Command Center could not clear malformed return navigation.");
      }
    }
  }

  private persistKbccReturnNavigationState(): boolean {
    if (this.deviceLocalPersistenceSuppressed || !this.kbccReturnNavigationState) return false;
    try {
      if (typeof this.app.saveLocalStorage !== "function") throw new Error("Device-local storage is unavailable.");
      this.app.saveLocalStorage(KBCC_RETURN_NAVIGATION_STATE_KEY, this.kbccReturnNavigationState);
      return true;
    } catch (error) {
      console.warn("Knowledge Base Command Center could not preserve return navigation", error);
      if (!this.kbccReturnPersistenceWarningShown) {
        this.kbccReturnPersistenceWarningShown = true;
        new Notice("The command center return destination will work in this session, but it could not be preserved across an Obsidian restart.", 8000);
      }
      return false;
    }
  }

  private rememberKbccReturnDestination(route: KbccReturnRoute): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    this.loadKbccReturnNavigationState();
    if (!this.committedStoreSnapshot
      && this.kbccReturnNavigationState
      && this.kbccReturnNavigationState.vaultId !== this.store.vaultId) {
      // A temporarily missing data.json exposes a provisional vault-fresh ID
      // while Sync may still be delivering this vault's established store.
      // Never replace that established vault's return history with convenience
      // state captured against the untrusted bootstrap identity.
      return;
    }
    this.kbccReturnNavigationState = rememberKbccReturnRoute(
      this.kbccReturnNavigationState,
      this.store.vaultId,
      route,
    );
    this.persistKbccReturnNavigationState();
  }

  private kbccReturnRoute(notePath: string): KbccReturnRoute | null {
    if (this.deviceLocalPersistenceSuppressed) return null;
    this.loadKbccReturnNavigationState();
    const route = kbccReturnRouteForNote(this.kbccReturnNavigationState, this.store.vaultId, notePath);
    if (!route) return null;
    const entry = this.store.bases.find((candidate) => candidate.id === route.baseId && candidate.archivedAt === null);
    if (!entry) return null;
    const libraryId = libraryIdFromTab(route.view.activeTab);
    if (libraryId && !entry.data.portableIndex.libraries.some((library) => (
      library.id === libraryId && library.archivedAt === null
    ))) return null;
    return route;
  }

  private rewriteKbccReturnNavigationPaths(oldPath: string, newPath: string): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    this.loadKbccReturnNavigationState();
    const state = this.kbccReturnNavigationState;
    if (!state || state.vaultId !== this.store.vaultId) return;
    let changed = false;
    const rewritten = state.routes.map((route) => {
      const notePath = replacePathPrefix(route.notePath, oldPath, newPath);
      const selectedPath = replacePathPrefix(route.view.selectedPath, oldPath, newPath);
      changed ||= notePath !== route.notePath || selectedPath !== route.view.selectedPath;
      return {
        ...route,
        notePath,
        view: { ...route.view, selectedPath },
      };
    });
    if (!changed) return;
    this.kbccReturnNavigationState = rebuildBoundedKbccReturnNavigationState(state.vaultId, rewritten);
    this.persistKbccReturnNavigationState();
  }

  private pruneKbccReturnNavigationPaths(deletedPath: string, folderDelete: boolean): void {
    if (this.deviceLocalPersistenceSuppressed) return;
    this.loadKbccReturnNavigationState();
    const state = this.kbccReturnNavigationState;
    if (!state || state.vaultId !== this.store.vaultId) return;
    const matches = (path: string): boolean => path === deletedPath
      || (folderDelete && path.startsWith(`${deletedPath}/`));
    let changed = false;
    const retained = state.routes.filter((route) => {
      if (!matches(route.notePath)) return true;
      changed = true;
      return false;
    });
    for (const route of retained) {
      if (!route.view.selectedPath || !matches(route.view.selectedPath)) continue;
      route.view.selectedPath = "";
      route.view.detailVisible = false;
      route.view.detailScrollTop = 0;
      changed = true;
    }
    if (!changed) return;
    state.routes = retained;
    this.persistKbccReturnNavigationState();
  }

  private async returnToKbcc(notePath: string): Promise<void> {
    const route = this.kbccReturnRoute(notePath);
    let staleReturn = false;
    if (route) {
      try {
        if (this.getActiveKnowledgeBaseId() !== route.baseId) await this.switchKnowledgeBase(route.baseId);
        const view = await this.activateView();
        if (await view.restoreReturnViewState(route.view)) return;
        staleReturn = true;
      } catch (error) {
        // A destination can disappear through Sync between the header render
        // and activation. Falling back to Home is deterministic and path-free.
        console.warn("Knowledge Base Command Center could not restore a saved return destination", error);
        staleReturn = true;
      }
    }
    const home = await this.activateView();
    await home.openHomePage();
    if (staleReturn) {
      new Notice("The saved command center page is no longer available, so home was opened instead.", 7000);
    }
  }

  private scheduleNoteOrganizerIndicatorSync(): void {
    if (this.unloaded) return;
    if (this.noteOrganizerIndicatorTimer !== null) {
      this.noteOrganizerIndicatorTimerWindow?.clearTimeout(this.noteOrganizerIndicatorTimer);
    }
    const timerWindow = window.activeWindow ?? window;
    this.noteOrganizerIndicatorTimerWindow = timerWindow;
    this.noteOrganizerIndicatorTimer = timerWindow.setTimeout(() => {
      this.noteOrganizerIndicatorTimer = null;
      this.noteOrganizerIndicatorTimerWindow = null;
      this.syncNoteOrganizerIndicators();
    }, NOTE_ORGANIZER_INDICATOR_DEBOUNCE_MS);
  }

  private syncNoteOrganizerIndicators(): void {
    if (this.unloaded) return;
    const liveViews = new Set<MarkdownView>();
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      if (!(leaf.view instanceof MarkdownView)) continue;
      const view = leaf.view;
      if (typeof view.addAction !== "function") continue;
      liveViews.add(view);
      const file = view.file;
      if (!(file instanceof TFile) || file.extension.toLowerCase() !== "md") {
        const stale = this.noteOrganizerIndicators.get(view);
        stale?.membershipElement.remove();
        stale?.returnElement.remove();
        this.noteOrganizerIndicators.delete(view);
        continue;
      }
      let binding = this.noteOrganizerIndicators.get(view);
      if (!binding || !binding.membershipElement.isConnected || !binding.returnElement.isConnected) {
        binding?.membershipElement.remove();
        binding?.returnElement.remove();
        const next = {
          membershipElement: null as unknown as HTMLElement,
          returnElement: null as unknown as HTMLElement,
        };
        const membershipElement = view.addAction("circle", "Command center note organization", () => {
          const current = view.file;
          if (current instanceof TFile && current.extension.toLowerCase() === "md") {
            this.openNoteOrganizer([current.path]);
          }
        });
        const returnElement = view.addAction("library-big", "Open Knowledge Base Command Center home", () => {
          const current = view.file;
          if (current instanceof TFile && current.extension.toLowerCase() === "md") {
            this.run(() => this.returnToKbcc(current.path));
          }
        });
        next.membershipElement = membershipElement;
        next.returnElement = returnElement;
        binding = next;
        this.noteOrganizerIndicators.set(view, binding);
      }
      const summary = this.getNoteOrganizerMembershipSummary(file.path);
      const model = summary.indicator;
      const element = binding.membershipElement;
      setIcon(element, model.icon);
      element.addClass(...model.classNames);
      for (const state of [
        "organized-current",
        "collection-only-current",
        "organized-other",
        "not-organized",
        "broken",
      ]) {
        element.toggleClass(`ent-cc-note-membership-${state}`, model.state === state);
      }
      element.setAttribute("aria-label", model.ariaLabel);
      element.setAttribute("data-tooltip-position", "bottom");
      element.setAttribute("title", model.tooltip);
      const count = summary.totalBaseCount;
      if (count > 1) element.setAttribute("data-kbcc-count", String(count));
      else element.removeAttribute("data-kbcc-count");

      const returnRoute = this.kbccReturnRoute(file.path);
      const returnLabel = returnRoute
        ? "Open this note’s saved Knowledge Base Command Center page"
        : "Open Knowledge Base Command Center home";
      const returnElement = binding.returnElement;
      setIcon(returnElement, returnRoute ? "history" : "library-big");
      returnElement.addClass("ent-cc-return-to-kbcc");
      returnElement.toggleClass("is-return", Boolean(returnRoute));
      returnElement.toggleClass("is-home", !returnRoute);
      returnElement.setAttribute("aria-label", returnLabel);
      returnElement.setAttribute("data-tooltip-position", "bottom");
      returnElement.setAttribute("title", returnLabel);
      returnElement.setAttribute("data-kbcc-return-kind", returnRoute ? "saved-page" : "home");
    }
    for (const [view, binding] of [...this.noteOrganizerIndicators]) {
      if (liveViews.has(view) && binding.membershipElement.isConnected && binding.returnElement.isConnected) continue;
      binding.membershipElement.remove();
      binding.returnElement.remove();
      this.noteOrganizerIndicators.delete(view);
    }
  }

  /**
   * Build a path-free multi-base transfer from isolated copies. Each inner
   * value is produced and validated by the ordinary portable-v4 exporter, so
   * portfolio export never introduces a second package schema or reads note
   * bodies/attachments.
   */
  async createPortfolioExport(
    requests: ReadonlyArray<{ baseId: string; selection: PortableExportSelection; completeLibrarySet?: boolean }>,
    exportedAt = new Date().toISOString(),
  ): Promise<PortfolioExportV1> {
    if (this.isExternalReloadInProgress()) throw new Error("Finish reloading synced knowledge-base data before exporting a portfolio.");
    const selected = requests.map((request) => {
      const entry = this.store.bases.find((candidate) => candidate.id === request.baseId && candidate.archivedAt === null);
      if (!entry) throw new Error("A selected knowledge base is unavailable or archived.");
      return {
        entry,
        records: this.getRecordsForEntry(entry),
        selection: request.selection,
        completeLibrarySet: request.completeLibrarySet,
      };
    });
    // The exporter's per-base clone would otherwise mint fresh stable subject
    // IDs on every run, so re-importing two portfolios of the same state would
    // duplicate every linked subject. Allocate the IDs on the live registry
    // first and persist them, mirroring the single-base export flow. Read-only
    // stores keep clone-local allocation so recovery export remains possible;
    // writable busy stores reject the request instead of racing a second
    // allocation save.
    if (!this.isDataReadOnly() && selected.some((request) => selectionUsesSubjects(request.selection))) {
      if (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0) {
        throw new Error("Finish the current knowledge-base operation before exporting a portfolio with stable subject IDs.");
      }
      const backup = cloneJsonValue(this.store);
      let persistenceDelegated = false;
      try {
        const changedBaseIds: string[] = [];
        for (const request of selected) {
          if (!selectionUsesSubjects(request.selection)) continue;
          if (synchronizePortableRegistry(request.entry.data, request.records)) changedBaseIds.push(request.entry.id);
        }
        if (changedBaseIds.length > 0) {
          persistenceDelegated = true;
          await this.persistPortfolioRegistryAllocation(changedBaseIds, backup);
        }
      } catch (error) {
        // Registry synchronization, semantic-head advancement, and attempted
        // snapshot allocation all precede the adapter transaction. Any one of
        // them can still throw (for example under memory pressure), so the
        // caller owns the earliest rollback boundary—not only save failures.
        if (!persistenceDelegated) {
          this.store = backup;
          this.useActiveData(this.requireActiveBase().data);
          this.invalidateRecordCache();
        }
        throw error;
      }
    }
    return createPortfolioExport(selected, exportedAt, this.store.vaultId);
  }

  /**
   * Persist stable subject IDs that a portfolio export just allocated on live
   * knowledge bases. Export delivery awaits this complete transaction. A
   * rejected or fenced save restores the pre-allocation registry and publishes
   * a causal compensation when the attempted payload may have reached Sync.
   */
  private async persistPortfolioRegistryAllocation(
    changedBaseIds: readonly string[],
    backup: PluginStore,
  ): Promise<void> {
    let attemptedStore: PluginStore;
    try {
      for (const baseId of changedBaseIds) {
        const entry = this.store.bases.find((candidate) => candidate.id === baseId);
        if (entry) this.bumpEntrySemanticRevision(entry);
      }
      this.invalidateRecordCache();
      attemptedStore = cloneJsonValue(this.store);
    } catch (error) {
      this.store = backup;
      this.useActiveData(this.requireActiveBase().data);
      this.invalidateRecordCache();
      throw error;
    }
    this.directSaveBusyCount += 1;
    const operation = this.enqueueAppLogicalOperation(async () => {
      try {
        await this.saveStoreSnapshot();
      } catch (error) {
        const primaryWriteWasNotAttempted = primaryStoreWriteWasNotAttempted(error);
        if (!primaryWriteWasNotAttempted) {
          this.recordRejectedSemanticAttempts(this.neutralSyncedStore(attemptedStore));
        }
        this.store = backup;
        this.useActiveData(this.requireActiveBase().data);
        this.invalidateRecordCache();
        if (primaryWriteWasNotAttempted) {
          this.persistDeviceLocalStateSafely();
        } else if (!this.externalReloadBusy) {
          const compensationNeeded = this.advanceRejectedSemanticAttempts();
          if (compensationNeeded) {
            try {
              await this.saveStoreSnapshot();
            } catch (rollbackError) {
              console.error("Knowledge Base Command Center could not persist a rejected portfolio-ID rollback", rollbackError);
              this.markPersistenceUncertain("A rejected portfolio stable-ID allocation may have reached Sync, and its compensating rollback could not be saved. Knowledge bases remain read-only until Obsidian is restarted after data.json and a same-vault recovery are preserved.");
              throw new Error("Portfolio export was cancelled and its registry rollback could not be saved. Organization is now read-only; preserve data.json and export a same-vault recovery before restarting Obsidian.");
            }
          } else {
            this.persistDeviceLocalStateSafely();
          }
        } else {
          this.advanceRejectedSemanticAttempts();
        }
        throw error;
      }
    });
    this.directSaveTransactionQueue = operation.then(() => undefined, () => undefined);
    try {
      await operation;
    } finally {
      this.directSaveBusyCount -= 1;
      this.announceOperationsIdle();
    }
  }

  /** Prepare the sole exact mutation plan used by both portfolio preview and apply. */
  createPortfolioImportPlan(
    bundle: unknown,
    mappings: readonly PortfolioImportMapping[],
    allowCrossVaultReplace = false,
  ): PortfolioImportPlan {
    this.assertDataWritable();
    if (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0) {
      throw new Error("Finish the current knowledge-base operation before preparing a portfolio import.");
    }
    if (this.externalReloadBusy) throw new Error("Finish reloading synced knowledge-base data before preparing a portfolio import.");
    const recordsByBaseId = new Map<string, readonly VaultRecord[]>();
    for (const mapping of mappings) {
      const destination = mapping.destination;
      if (destination.kind !== "existing") continue;
      const entry = this.store.bases.find((candidate) => candidate.id === destination.baseId && candidate.archivedAt === null);
      if (entry) recordsByBaseId.set(entry.id, this.getRecordsForEntry(entry));
    }
    const folderExists = (path: string): boolean => this.app.vault.getAbstractFileByPath(normalizePath(path)) instanceof TFolder;
    const templateExists = (path: string): boolean => {
      const file = path ? this.app.vault.getAbstractFileByPath(normalizePath(path)) : null;
      return file instanceof TFile && file.extension.toLowerCase() === "md";
    };
    return createPortfolioImportPlan(this.store, bundle, mappings, {
      allowCrossVaultReplace,
      expectedExternalGeneration: this.externalChangeGeneration,
      recordsByBaseId,
      resources: {
        configDir: this.app.vault.configDir,
        folderExists,
        templateExists,
      },
    });
  }

  /**
   * Write usable per-base same-vault recovery files first, then commit every
   * previewed base as one guarded store transaction. A failed write or stale
   * guard leaves the store untouched; commitBaseStoreChange supplies the
   * existing adapter-save rollback and Sync compensation boundary.
   */
  async applyPortfolioImportPlan(
    plan: PortfolioImportPlan,
    typedConfirmation = "",
  ): Promise<string[]> {
    this.assertDataWritable();
    if (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0) {
      throw new Error("Finish the current knowledge-base operation before applying a portfolio import.");
    }
    if (this.externalReloadBusy) throw new Error("Finish reloading synced knowledge-base data before applying a portfolio import.");
    // Validate every stale/confirmation/plan-integrity guard before creating
    // recovery files. The guarded transaction repeats this check after them.
    const validationStore = cloneJsonValue(this.store);
    applyPortfolioImportPlan(validationStore, plan, typedConfirmation, this.externalChangeGeneration);
    const recoveryPaths: string[] = [];
    for (const recovery of plan.recoveryPackages) {
      const file = await this.writePortableJson("backup", recovery.package);
      recoveryPaths.push(file.path);
    }
    await this.commitBaseStoreChange(() => {
      applyPortfolioImportPlan(this.store, plan, typedConfirmation, this.externalChangeGeneration);
    }, true, plan.operations.map((operation) => operation.destinationBaseId), "portfolio import");
    return recoveryPaths;
  }

  getFollowUpCategories(): FollowUpCategoryDefinition[] {
    return this.data.settings.followUpCategories.map((category) => ({ ...category }));
  }

  async replaceFollowUpCategories(categories: readonly FollowUpCategoryDefinition[]): Promise<void> {
    const cleaned = cleanFollowUpCategoryDefinitions(categories);
    if (cleaned.length === 0 || cleaned.every((category) => category.archived)) {
      throw new Error("Keep at least one active Quick Append category.");
    }
    if (cleaned.length !== categories.length) throw new Error("One or more Quick Append categories are invalid or duplicated.");
    await this.mutate("Update Quick Append categories", () => {
      this.data.settings.followUpCategories = cleaned;
    }, { includeSettings: true });
  }

  openQuickAppendCurrentNote(explicitPath?: string): void {
    try {
      this.assertDataWritable();
      const file = explicitPath
        ? this.app.vault.getAbstractFileByPath(normalizePath(explicitPath))
        : this.app.workspace.getActiveFile();
      if (!(file instanceof TFile) || file.extension.toLocaleLowerCase() !== "md") {
        new Notice("Open a Markdown note first, then run quick append: Add to current note.", 7000);
        return;
      }
      this.openQuickAppendForFile(file);
    } catch (error) {
      new Notice(errorMessage(error), 8000);
    }
  }

  openQuickAppendExistingNote(): void {
    try {
      this.assertDataWritable();
      const ownsBase = createOpenedBaseGuard(this, { message: QUICK_APPEND_BASE_CHANGED_MESSAGE });
      const files = this.getVaultNoteFiles()
        .filter((file) => !isImmutableSourcePath(file.path))
        .sort((left, right) => left.path.localeCompare(right.path));
      if (files.length === 0) {
        new Notice("No Markdown notes are available for quick append.");
        return;
      }
      new VaultFilePickerModal(this.app, files, "Choose a note for Quick Append", (file) => {
        if (!ownsBase.owns()) {
          new Notice(
            this.isExternalReloadInProgress()
              ? QUICK_APPEND_SYNC_PENDING_MESSAGE
              : "The active knowledge base changed. Reopen quick append before choosing a note.",
            8000,
          );
          return;
        }
        this.openQuickAppendForFile(file);
      }).open();
    } catch (error) {
      new Notice(errorMessage(error), 8000);
    }
  }

  private openQuickAppendForFile(file: TFile): void {
    const ownsBase = createOpenedBaseGuard(this, { message: QUICK_APPEND_BASE_CHANGED_MESSAGE });
    const categories = this.getFollowUpCategories();
    if (!categories.some((category) => !category.archived)) {
      new Notice("No active quick append categories are configured. Restore or add one in plugin settings.", 8000);
      return;
    }
    new QuickAppendModal(this.app, {
      file,
      categories,
      initialDate: this.today(),
      onSubmit: async ({ categoryId, date, text }) => {
        if (this.isExternalReloadInProgress()) throw new Error(QUICK_APPEND_SYNC_PENDING_MESSAGE);
        if (!ownsBase.owns()) throw new Error(QUICK_APPEND_BASE_CHANGED_MESSAGE);
        await this.appendFollowUpToFile(file, categoryId, text, date);
      },
    }).open();
  }

  async appendFollowUpToFile(file: TFile, categoryId: string, text: string, date = this.today()): Promise<void> {
    const guard = this.captureNoteWriteGuard(() => JSON.stringify(
      this.data.settings.followUpCategories.find((item) => item.id === categoryId),
    ));
    const expectedPath = file.path;
    if (file.extension.toLocaleLowerCase() !== "md") throw new Error("Quick Append can change only Markdown notes.");
    if (isImmutableSourcePath(file.path)) throw new Error("Immutable source-book files cannot be changed by Quick Append.");
    const currentFile = this.app.vault.getAbstractFileByPath(file.path);
    if (!(currentFile instanceof TFile) || currentFile.extension.toLocaleLowerCase() !== "md" || currentFile !== file) {
      throw new Error("The selected note is no longer the same Markdown file. Reopen Quick Append and choose it again.");
    }
    const category = this.data.settings.followUpCategories.find((item) => item.id === categoryId && !item.archived);
    if (!category) throw new Error("The selected Quick Append category is no longer active.");
    let undo: FollowUpUndoMetadata | null = null;
    await this.app.vault.process(currentFile, (content) => {
      guard();
      if (currentFile.path !== expectedPath || this.app.vault.getAbstractFileByPath(expectedPath) !== currentFile) {
        throw new Error("The selected note is no longer the same Markdown file. Reopen Quick Append and choose it again.");
      }
      assertFollowUpNoteWritable(content);
      const result = appendFollowUpEntry({ content, category, text, date });
      undo = result.undo;
      return result.content;
    });
    if (!undo) throw new Error("Quick Append did not receive a completed atomic note update.");
    this.lastFollowUpUndo = { expiresAt: Date.now() + FOLLOW_UP_UNDO_WINDOW_MS, file: currentFile, undo };
    new Notice(`Added to ${category.label} in ${currentFile.basename}.`, 5000);
  }

  private canUndoLastFollowUpAppend(): boolean {
    const pending = this.lastFollowUpUndo;
    if (!pending) return false;
    if (Date.now() > pending.expiresAt) {
      this.lastFollowUpUndo = null;
      return false;
    }
    const currentFile = this.app.vault.getAbstractFileByPath(pending.file.path);
    if (currentFile !== pending.file) {
      this.lastFollowUpUndo = null;
      return false;
    }
    return true;
  }

  private async undoLastFollowUpAppend(): Promise<void> {
    const guard = this.captureNoteWriteGuard();
    const pending = this.lastFollowUpUndo;
    if (!pending || !this.canUndoLastFollowUpAppend()) throw new Error("There is no recent Quick Append change to undo.");
    const currentFile = this.app.vault.getAbstractFileByPath(pending.file.path);
    if (!(currentFile instanceof TFile) || currentFile !== pending.file) {
      throw new Error("The note changed or was replaced and the transient Quick Append undo is unavailable.");
    }
    const expectedPath = currentFile.path;
    await this.app.vault.process(currentFile, (content) => {
      guard();
      if (pending.file.path !== expectedPath || this.app.vault.getAbstractFileByPath(expectedPath) !== pending.file) {
        throw new Error("The note changed or was replaced and the transient Quick Append undo is unavailable.");
      }
      assertFollowUpNoteWritable(content);
      return reverseFollowUpAppend(content, pending.undo);
    });
    this.lastFollowUpUndo = null;
    new Notice(`Undid the last Quick Append in ${currentFile.basename}.`, 5000);
  }

  private cleanKnowledgeBaseName(name: string): string {
    const clean = name.normalize("NFC").trim();
    if (!clean) throw new Error("Enter a knowledge-base name.");
    if (clean.length > 100) throw new Error("Keep the knowledge-base name to 100 characters or fewer.");
    if (/[\p{Cc}\p{Cf}]/u.test(clean)) throw new Error("The knowledge-base name contains an unsupported control character.");
    return clean;
  }

  private knowledgeBaseNameExists(name: string, exceptId = ""): boolean {
    const key = normalizedNameKey(name);
    return this.store.bases.some((entry) => entry.id !== exceptId
      && entry.archivedAt === null
      && normalizedNameKey(entry.data.settings.workspaceName) === key);
  }

  private createUniqueKnowledgeBaseEntry(data: PluginData): KnowledgeBaseEntry {
    const unavailable = new Set([
      ...this.store.bases.map((entry) => entry.id),
      ...Object.keys(this.store.deletedBaseIds),
    ]);
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const entry = createKnowledgeBaseEntry(data);
      if (!unavailable.has(entry.id)) return entry;
    }
    throw new Error("A new stable knowledge-base ID could not be allocated safely. Try again.");
  }

  private async commitBaseStoreChange(
    change: () => void,
    persistSyncedStore = true,
    requiredUndoBatchBaseIds: readonly string[] = [],
    requiredUndoBatchOperationLabel: RequiredUndoBatchOperationLabel = "multi-base change",
    /** Optional async check that runs inside the logical operation, after the save queue, before the backup clone and change(). */
    beforeChange?: () => Promise<void>,
  ): Promise<void> {
    this.assertDataWritable();
    if (this.baseOperationBusy) throw new Error("Another knowledge-base change is still being saved.");
    if (this.dataTransactionBusy) throw new Error("Finish the current organization change before switching knowledge bases.");
    if (this.isExternalReloadInProgress()) throw new Error("Finish reloading synced knowledge-base data before switching bases.");
    // A debounced text control has already mutated the active PluginData object.
    // Commit or causally compensate that draft before a lifecycle transaction
    // snapshots/rebinds the store, otherwise switching bases could publish the
    // draft without the settings transaction that owns its rollback boundary.
    if (this.settingsTab && !await this.settingsTab.prepareForKnowledgeBaseChange()) {
      throw new Error("Save or restore the pending settings change before changing knowledge bases.");
    }
    // The flush yields through the shared logical/adapter barriers. Recheck all
    // owners before claiming baseOperationBusy in case Sync or another action
    // began while the settings write was settling.
    if (this.baseOperationBusy) throw new Error("Another knowledge-base change is still being saved.");
    if (this.dataTransactionBusy) throw new Error("Finish the current organization change before switching knowledge bases.");
    if (this.isExternalReloadInProgress()) throw new Error("Finish reloading synced knowledge-base data before switching bases.");
    this.baseOperationBusy = true;
    try {
      // The whole logical transaction—not merely its first adapter write—is
      // shared across replacement plugin instances. Direct/settings saves that
      // were already requested finish before a base switch can rebind `data`.
      await this.directSaveTransactionQueue;
      if (this.isExternalReloadInProgress()) throw new Error("Finish reloading synced knowledge-base data before switching bases.");
      await this.enqueueAppLogicalOperation(async () => {
        await this.saveQueue;
        if (beforeChange) await beforeChange();
        // Protection can be set while this change waited behind Sync, saves or
        // the settings flush. Re-check after the last await: a protected store
        // must not mutate (and saveExplicitStoreSnapshot would not write it).
        this.assertDataWritable();
        const backup = cloneJsonValue(this.store);
        let attemptedStore: PluginStore | null = null;
        let pendingRequiredUndoBatchCommit: PendingRequiredUndoBatchCommit | null = null;
        let olderLocalHistoryTruncated = false;
        let olderLocalViewStateTruncated = false;
        try {
          change();
          this.useActiveData(this.requireActiveBase().data);
          this.invalidateRecordCache();
          if (persistSyncedStore) {
            if (requiredUndoBatchBaseIds.length > 0) {
              pendingRequiredUndoBatchCommit = this.prepareRequiredUndoBatchCommit(
                backup,
                requiredUndoBatchBaseIds,
                requiredUndoBatchOperationLabel,
              );
              const preparedAttemptedStore = cloneJsonValue(this.store);
              // This required local write is the final fallible preparation
              // before attemptedStore becomes authoritative for the primary.
              const localReduction = this.persistRequiredUndoBatchState(
                backup,
                pendingRequiredUndoBatchCommit,
                requiredUndoBatchOperationLabel,
              );
              olderLocalHistoryTruncated ||= localReduction.historyTruncated;
              olderLocalViewStateTruncated ||= localReduction.viewStateTruncated;
              this.stagedRequiredUndoBatchCommit = pendingRequiredUndoBatchCommit;
              this.stagedRequiredUndoBatchOperationLabel = requiredUndoBatchOperationLabel;
              attemptedStore = preparedAttemptedStore;
            } else {
              attemptedStore = cloneJsonValue(this.store);
            }
            await this.saveStoreSnapshot();
            if (pendingRequiredUndoBatchCommit) {
              const finalization = this.finalizeRequiredUndoBatchCommit(
                pendingRequiredUndoBatchCommit,
                requiredUndoBatchOperationLabel,
              );
              olderLocalHistoryTruncated ||= finalization.historyTruncated;
              olderLocalViewStateTruncated ||= finalization.viewStateTruncated;
              if (finalization.finalized) {
                this.stagedRequiredUndoBatchCommit = null;
                this.stagedRequiredUndoBatchOperationLabel = "multi-base change";
              }
            }
          } else {
            this.persistDeviceLocalState();
          }
        } catch (error) {
          let batchResolutionSafe = false;
          const primaryWriteMayHaveBeenAttempted = attemptedStore !== null
            && !primaryStoreWriteWasNotAttempted(error);
          if (primaryWriteMayHaveBeenAttempted && attemptedStore) {
            this.recordRejectedSemanticAttempts(this.neutralSyncedStore(attemptedStore));
          }
          this.store = backup;
          this.useActiveData(this.requireActiveBase().data);
          this.invalidateRecordCache();
          const envelopeRollback = primaryWriteMayHaveBeenAttempted && attemptedStore
            ? this.prepareRejectedEnvelopeRollback(backup, attemptedStore)
            : { changed: false, unsafeReason: "" };
          if (envelopeRollback.unsafeReason) {
            this.markPersistenceUncertain(`${envelopeRollback.unsafeReason} Knowledge bases remain read-only until Obsidian is restarted after the plugin data.json and a same-vault recovery are preserved.`);
          } else {
            // A save KBCC knows never reached data.json (or whose read-back
            // failed) is recorded but never compensated: the file on disk may be
            // one KBCC did not read. The next ordinary save advances past it.
            const compensationNeeded = primaryWriteMayHaveBeenAttempted
              && (this.advanceRejectedSemanticAttempts() || envelopeRollback.changed);
            if (compensationNeeded && !this.externalReloadBusy) {
              try {
                await this.saveStoreSnapshot();
                batchResolutionSafe = true;
              } catch (rollbackError) {
                console.error("Knowledge Base Command Center could not persist the failed base-change rollback", rollbackError);
                this.markPersistenceUncertain("A rejected knowledge-base change may have reached Sync, and its compensating rollback could not be saved. Knowledge bases remain read-only until Obsidian is restarted after the plugin data.json and a same-vault recovery are preserved.");
                throw new Error("The knowledge-base change failed and its rollback could not be saved. Organization is now read-only; preserve data.json and export a same-vault recovery before restarting Obsidian.");
              }
            } else if (!primaryWriteMayHaveBeenAttempted) {
              this.persistDeviceLocalStateSafely();
              batchResolutionSafe = true;
            }
          }
          if (pendingRequiredUndoBatchCommit && batchResolutionSafe) {
            this.reconcilePendingRequiredUndoBatchCommit(this.store);
          }
          try {
            await this.refreshViews(false, true);
          } catch (refreshError) {
            console.error("Knowledge Base Command Center restored a failed base change but could not refresh its view", refreshError);
          }
          this.noticeRequiredUndoBatchReduction(
            olderLocalHistoryTruncated,
            olderLocalViewStateTruncated,
            requiredUndoBatchOperationLabel,
          );
          throw error;
        }
        // The store change is committed once saveData succeeds. A rendering
        // failure must not roll memory back while leaving the new base on disk.
        try {
          await this.refreshViews(false, true);
        } catch (error) {
          console.error("Knowledge Base Command Center saved the base change but could not refresh its view", error);
          new Notice("The knowledge-base change was saved, but the view could not refresh. Reopen the command center to update it.", 8000);
        }
        this.noticeRequiredUndoBatchReduction(
          olderLocalHistoryTruncated,
          olderLocalViewStateTruncated,
          requiredUndoBatchOperationLabel,
        );
      });
    } finally {
      this.baseOperationBusy = false;
      this.announceOperationsIdle();
    }
  }

  async switchKnowledgeBase(id: string): Promise<void> {
    if (id === this.store.activeBaseId) return;
    const target = this.store.bases.find((entry) => entry.id === id && entry.archivedAt === null);
    if (!target) throw new Error("That knowledge base is unavailable.");
    await this.commitBaseStoreChange(() => { this.store.activeBaseId = target.id; }, false);
    new Notice(`Switched to “${target.data.settings.workspaceName}”.`);
    this.maybeShowLegacyIndexReview();
  }

  async createKnowledgeBase(name: string, mode: WorkspaceMode, defaultNoteFolder = ""): Promise<KnowledgeBaseEntry> {
    const cleanName = this.cleanKnowledgeBaseName(name);
    if (mode === "generic" && !defaultNoteFolder.trim()) {
      throw new Error("Choose a default new-note folder for this knowledge base.");
    }
    if (this.knowledgeBaseNameExists(cleanName)) throw new Error(`A knowledge base named “${cleanName}” already exists.`);
    if (this.store.bases.length >= MAX_KNOWLEDGE_BASES) throw new Error(`This installation already contains the maximum of ${MAX_KNOWLEDGE_BASES} knowledge bases, including archived bases.`);
    let created: KnowledgeBaseEntry | null = null;
    await this.commitBaseStoreChange(() => {
      const next = cloneJsonValue(DEFAULT_DATA);
      next.settings = cloneJsonValue(mode === "ent-clinical" ? ENT_CLINICAL_SETTINGS : DEFAULT_SETTINGS);
      next.settings.setupComplete = true;
      next.settings.workspaceName = cleanName;
      if (mode === "generic" && defaultNoteFolder.trim()) {
        // The same derivation and path rules the New knowledge base form previews.
        const derived = deriveNewBaseFolders(defaultNoteFolder, this.app.vault.configDir);
        if (derived.error) throw new Error(derived.error);
        next.settings.primaryFolder = derived.folder;
        next.settings.defaultNoteFolder = derived.folder;
        next.settings.proposalFolder = derived.inbox;
      }
      created = this.createUniqueKnowledgeBaseEntry(next);
      this.store.bases.push(created);
      this.store.activeBaseId = created.id;
    });
    if (!created) throw new Error("The knowledge base could not be created.");
    return created;
  }

  async renameKnowledgeBase(id: string, name: string): Promise<void> {
    const cleanName = this.cleanKnowledgeBaseName(name);
    if (this.knowledgeBaseNameExists(cleanName, id)) throw new Error(`A knowledge base named “${cleanName}” already exists.`);
    await this.commitBaseStoreChange(() => {
      const entry = this.store.bases.find((candidate) => candidate.id === id);
      if (!entry) throw new Error("That knowledge base is unavailable.");
      entry.data.settings.workspaceName = cleanName;
      this.bumpEntrySemanticRevision(entry);
    });
  }

  async duplicateKnowledgeBase(id: string, name: string): Promise<KnowledgeBaseEntry> {
    const source = this.store.bases.find((entry) => entry.id === id);
    if (!source) throw new Error("That knowledge base is unavailable.");
    const cleanName = this.cleanKnowledgeBaseName(name);
    if (this.knowledgeBaseNameExists(cleanName)) throw new Error(`A knowledge base named “${cleanName}” already exists.`);
    if (this.store.bases.length >= MAX_KNOWLEDGE_BASES) throw new Error(`This installation already contains the maximum of ${MAX_KNOWLEDGE_BASES} knowledge bases, including archived bases.`);
    let duplicate: KnowledgeBaseEntry | null = null;
    await this.commitBaseStoreChange(() => {
      const copy = cloneJsonValue(source.data);
      copy.settings.workspaceName = cleanName;
      copy.undoStack = [];
      copy.redoStack = [];
      copy.layoutSnapshots = [];
      copy.selectedPath = "";
      copy.activeTab = copy.settings.defaultTab;
      duplicate = this.createUniqueKnowledgeBaseEntry(copy);
      this.store.bases.push(duplicate);
      this.store.activeBaseId = duplicate.id;
    });
    if (!duplicate) throw new Error("The knowledge base could not be duplicated.");
    return duplicate;
  }

  /**
   * Restore a previewed kept copy as a NEW base. `sourceMatches` rereads the
   * copy and compares it byte for byte. The active base, every existing base
   * and all Markdown are untouched. The final outcome is always shown here,
   * so it is surfaced even when the review window was closed.
   */
  /** The destination a review window is about to show: data epoch, vault identity and active base. */
  getRecoveryDestination(): RecoveryDestination {
    return { surface: this.getBaseSurfaceVersion(), vaultId: this.store.vaultId, activeBaseId: this.store.activeBaseId };
  }

  async restoreKeptCopy(
    intent: RecoveryRestoreIntent,
    sourceMatches: () => Promise<boolean>,
    /** Captured at preview time by the review window; defaults to now for direct callers. */
    destination: RecoveryDestination = this.getRecoveryDestination(),
  ): Promise<RecoveryApplyResult> {
    const outcome = (result: RecoveryApplyResult): RecoveryApplyResult => {
      new Notice(result.status === "applied"
        ? `Restored “${intent.name}” as a new knowledge base. Your active base did not change.`
        : result.status === "failed" ? `${result.message} Nothing was changed.`
          : `${result.message} Check Manage knowledge bases before trying again.`, 12000);
      return result;
    };
    const failed = (message: string): RecoveryApplyResult => outcome({ status: "failed", message });
    const stale = (): boolean => this.getBaseSurfaceVersion() !== destination.surface || this.store.vaultId !== destination.vaultId
      || this.store.activeBaseId !== destination.activeBaseId || intent.sourceVaultId !== destination.vaultId;
    if (stale()) return failed("Knowledge-base data changed since this copy was reviewed. Reopen the review.");
    try { this.assertDataWritable(); } catch { return failed("Knowledge bases are read-only, so the copy was not restored."); }
    let refusal = "";
    let changeRan = false;
    try {
      await this.commitBaseStoreChange(() => {
        changeRan = true;
        // Synchronous and immediately before the mutation: nothing can interleave after these checks.
        if (this.isDataReadOnly()) refusal = "Knowledge bases became read-only, so the copy was not restored.";
        else if (stale()) refusal = "Knowledge-base data changed before the copy could be added. Reopen the review.";
        else if (this.store.bases.length >= MAX_KNOWLEDGE_BASES) refusal = `This installation already contains the maximum of ${MAX_KNOWLEDGE_BASES} knowledge bases, including archived bases.`;
        else if (this.knowledgeBaseNameExists(intent.name)) refusal = "A knowledge base with that name now exists. Reopen the review.";
        else if (this.store.bases.some((entry) => entry.id === intent.newBaseId) || intent.newBaseId in this.store.deletedBaseIds) refusal = "The new base identity is no longer available. Reopen the review.";
        if (refusal) throw new Error(refusal);
        this.store.bases.push(cloneJsonValue(intent.entry));
      }, true, [], "multi-base change", async () => {
        // Inside the logical operation, after the save queue: the bounded exact-bytes revalidation.
        let same = false;
        try { same = await sourceMatches(); } catch { same = false; }
        if (!same) { refusal = "The kept copy changed or is no longer available. Reopen the review."; throw new Error(refusal); }
      });
    } catch {
      if (refusal) return failed(refusal);
      if (!changeRan) {
        return failed(this.isDataReadOnly() ? "Knowledge bases became read-only, so the copy was not restored." : "Another knowledge-base change is still saving. Try again in a moment.");
      }
      // The change ran and the commit rejected it: it has compensated and rolled memory back.
      return this.persistenceUncertain
        ? outcome({ status: "uncertain", message: "The restore may not have finished saving." })
        : failed("The restored base could not be saved.");
    }
    return outcome({ status: "applied", baseId: intent.newBaseId });
  }

  /** "Review kept copies": discovery over the export folders and plugin directory, then the review window. */
  openRecoveryCopyReview(): void {
    const adapter = this.app.vault.adapter;
    const host: RecoveryHost = {
      list: async (folder) => { try { return (await adapter.list(folder)).files; } catch { return null; } },
      stat: async (path) => { const info = await adapter.stat(path); return info?.type === "file" ? { size: info.size, mtime: info.mtime } : null; },
      read: async (path) => new Uint8Array(await adapter.readBinary(path)),
    };
    let selected: RecoveryCandidate | null = null;
    const vaultId = (): string => this.store.vaultId;
    new RecoveryCopyModal(this.app, {
      isReadOnly: () => this.isDataReadOnly(),
      getCurrentVaultId: vaultId,
      getExistingNames: () => this.store.bases.filter((entry) => entry.archivedAt === null).map((entry) => entry.data.settings.workspaceName),
      getExistingBaseIds: () => [...this.store.bases.map((entry) => entry.id), ...Object.keys(this.store.deletedBaseIds)],
      generateIdentity: () => ({ baseId: makeId("base"), semanticHead: fingerprintText(`${makeId("head")}:${Math.random()}`) }),
      discover: async () => {
        // Never substitute the vault root: use manifest.dir, else the official config folder plus the plugin id if it exists, else skip.
        let pluginDir = this.manifest.dir ?? "";
        if (!pluginDir && this.manifest.id) {
          const derived = normalizePath(`${this.app.vault.configDir}/plugins/${this.manifest.id}`);
          if (await adapter.exists(derived).catch(() => false)) pluginDir = derived;
        }
        return discoverRecoveryCopies(host, {
          exportFolders: [...new Set(this.store.bases.map((entry) => normalizePath(entry.data.settings.exportsFolder || SYNC_RECOVERY_EXPORT_FOLDER)))],
          legacyExportFolder: SYNC_RECOVERY_EXPORT_FOLDER,
          pluginDir,
        });
      },
      load: (candidate) => { selected = candidate; return loadRecoveryCopy(host, candidate.path, { currentVaultId: vaultId() }); },
      pickExplicit: () => pickRecoveryFile(this.app, this.app.vault.getFiles()),
      getDestination: () => this.getRecoveryDestination(),
      onApply: (intent, destination) => this.restoreKeptCopy(intent, () => selected ? recoverySourceUnchanged(host, selected.path, intent) : Promise.resolve(false), destination),
      onOpenRestored: (baseId) => this.openRestoredKeptBase(baseId),
    }).open();
  }

  /** Separate from the restore: switches to the restored base only on request. */
  async openRestoredKeptBase(baseId: string): Promise<void> {
    try {
      await this.switchKnowledgeBase(baseId);
    } catch {
      new Notice("The restored base could not be opened. Choose it in the knowledge-base list.", 8000);
    }
  }

  async archiveKnowledgeBase(id: string): Promise<void> {
    const available = this.getKnowledgeBases();
    if (available.length <= 1) throw new Error("Create another knowledge base before archiving the last one.");
    await this.commitBaseStoreChange(() => {
      const entry = this.store.bases.find((candidate) => candidate.id === id && candidate.archivedAt === null);
      if (!entry) throw new Error("That knowledge base is unavailable.");
      entry.archivedAt = Math.max(Date.now(), entry.updatedAt + 1);
      this.bumpEntrySemanticRevision(entry, entry.archivedAt);
      if (this.store.activeBaseId === id) {
        const fallback = this.store.bases.find((candidate) => candidate.id !== id && candidate.archivedAt === null);
        if (!fallback) throw new Error("No fallback knowledge base is available.");
        this.store.activeBaseId = fallback.id;
      }
    });
  }

  async restoreKnowledgeBase(id: string): Promise<void> {
    await this.commitBaseStoreChange(() => {
      const entry = this.store.bases.find((candidate) => candidate.id === id && candidate.archivedAt !== null);
      if (!entry) throw new Error("That archived knowledge base is unavailable.");
      if (this.knowledgeBaseNameExists(entry.data.settings.workspaceName, entry.id)) {
        const original = entry.data.settings.workspaceName;
        const prefix = original.slice(0, 86).trim();
        let candidate = `${prefix} (restored)`;
        let suffix = 2;
        while (this.knowledgeBaseNameExists(candidate, entry.id)) {
          candidate = `${prefix} (restored ${suffix})`;
          suffix += 1;
        }
        entry.data.settings.workspaceName = candidate;
      }
      entry.archivedAt = null;
      this.bumpEntrySemanticRevision(entry);
    });
  }

  /** Permanently removes plugin-owned state for one archived base. Markdown files are never touched. */
  async deleteArchivedKnowledgeBase(id: string, expectedUpdatedAt: number): Promise<void> {
    if (!Number.isFinite(expectedUpdatedAt) || expectedUpdatedAt <= 0) {
      throw new Error("The archived knowledge-base confirmation is stale. Reopen Manage knowledge bases and try again.");
    }
    await this.commitBaseStoreChange(() => {
      if (id === this.store.activeBaseId) throw new Error("The active knowledge base cannot be permanently deleted.");
      if (!this.store.bases.some((entry) => entry.archivedAt === null)) {
        throw new Error("At least one knowledge base must remain available.");
      }
      const index = this.store.bases.findIndex((entry) => entry.id === id);
      const entry = index >= 0 ? this.store.bases[index] : undefined;
      if (!entry) throw new Error("That archived knowledge base is unavailable.");
      if (entry.archivedAt === null) throw new Error("Archive this knowledge base before permanently deleting it.");
      if (entry.updatedAt !== expectedUpdatedAt) {
        throw new Error("That archived knowledge base changed after the confirmation opened. Review it again before deleting.");
      }
      if (!Object.prototype.hasOwnProperty.call(this.store.deletedBaseIds, id)
        && Object.keys(this.store.deletedBaseIds).length >= MAX_DELETED_KNOWLEDGE_BASE_IDS) {
        throw new Error(`This vault already contains ${MAX_DELETED_KNOWLEDGE_BASE_IDS.toLocaleString()} permanent-deletion tombstones. No older tombstone was discarded; export your bases before changing plugin data manually.`);
      }
      const deletedAt = Math.max(Date.now(), entry.updatedAt + 1);
      this.store.deletedBaseIds[id] = deletedAt;
      const proof = createDeletedBaseCausality(entry, deletedAt);
      if (proof) (this.store.deletedBaseCausality ??= {})[id] = proof;
      this.store.bases.splice(index, 1);
    });
  }

  assertDataWritable(): void {
    this.adoptSharedPersistenceUncertainty();
    if (this.dataCompatibilityWarning) throw new Error(this.dataCompatibilityWarning);
    if (this.stagedRequiredUndoBatchCommit) {
      throw new Error(`${requiredUndoBatchUndoLabel(this.stagedRequiredUndoBatchOperationLabel)} Undo finalization is pending. Restart Obsidian so the protected local journal can be reconciled before changing knowledge-base data.`);
    }
  }

  isDataReadOnly(): boolean {
    this.adoptSharedPersistenceUncertainty();
    return Boolean(this.dataCompatibilityWarning || this.stagedRequiredUndoBatchCommit);
  }
  isClinicalMode(): boolean { return this.data.settings.workspaceMode === "ent-clinical"; }
  canVisuallyMoveAcrossGroups(): boolean { return !this.isClinicalMode() || this.data.settings.allowClinicalVisualGroupMoves; }

  getLibraries(includeArchived = false): LibraryDefinition[] {
    return (this.data.portableIndex.libraries ?? [])
      .filter((library) => includeArchived || library.archivedAt === null)
      .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name))
      .map((library) => ({ ...library }));
  }

  getLibrary(libraryId: string): LibraryDefinition | null {
    const library = (this.data.portableIndex.libraries ?? []).find((candidate) => candidate.id === libraryId);
    return library ? { ...library } : null;
  }

  getLibraryNoteProfile(libraryId: string): LibraryNoteProfile | null {
    const profile = this.data.settings.libraryNoteProfiles[libraryId];
    return profile ? { ...profile } : null;
  }

  getLibraryDisplayProfile(libraryId: string): LibraryDisplayProfile {
    const profiles = this.data.settings.libraryDisplayProfiles;
    return normalizeLibraryDisplayProfile(Object.prototype.hasOwnProperty.call(profiles, libraryId) ? profiles[libraryId] : null);
  }

  async setLibraryDisplayProfile(libraryId: string, profile: LibraryDisplayProfile | null): Promise<void> {
    const library = this.requireLibrary(libraryId);
    if (profile !== null) {
      const error = validateLibraryDisplayProfile(profile);
      if (error) throw new Error(error);
    }
    const cleaned = profile === null ? null : normalizeLibraryDisplayProfile(profile);
    const originalData = this.data;
    const originalBaseId = this.getActiveKnowledgeBaseId();
    const originalLibrary = JSON.stringify(library);
    const originalProfile = JSON.stringify(this.data.settings.libraryDisplayProfiles[libraryId] ?? null);
    if (originalProfile === JSON.stringify(cleaned)) return;
    await this.mutate(`${cleaned ? "Update" : "Reset"} display for “${library.name}”`, () => {
      if (this.data !== originalData || this.getActiveKnowledgeBaseId() !== originalBaseId
        || JSON.stringify(this.requireLibrary(libraryId)) !== originalLibrary
        || JSON.stringify(this.data.settings.libraryDisplayProfiles[libraryId] ?? null) !== originalProfile) {
        throw new Error("The Library changed. Reopen Library settings before saving your display choices.");
      }
      if (cleaned) this.data.settings.libraryDisplayProfiles[libraryId] = normalizeLibraryDisplayProfile(cleaned);
      else delete this.data.settings.libraryDisplayProfiles[libraryId];
    }, { includeSettings: true, requireUndo: true });
  }

  /**
   * Finishes the generic setup wizard as ONE required-Undo settings
   * transaction (the same mutate route as every other settings-bearing
   * organization change). Everything the user reviewed is rechecked inside the
   * queued action, immediately before the write; any mismatch throws and
   * mutate restores the prior data, so nothing is half-applied. Never moves,
   * creates or edits a Markdown note or folder.
   */
  async commitSetupSettings(
    value: WorkspaceSetupValue,
    reviewed: SetupInboxEffects | null,
    ownsBase: () => boolean,
  ): Promise<void> {
    const cleanFolder = (folder: string): string => folder.trim().replace(/^\/+|\/+$/gu, "");
    const verify = (): typeof this.data.settings => {
      if (!ownsBase()) throw new Error("Setup was not saved. Wait for sync to finish; if the knowledge base changed, reopen setup.");
      this.assertDataWritable();
      // A settled no-op Sync reload replaces PluginData; always use the live settings.
      const settings = this.data.settings;
      if (settings.workspaceMode !== "generic") throw new Error("Setup is only for generic knowledge bases.");
      for (const folder of [value.primaryFolder, value.defaultNoteFolder, value.templatesFolder, value.proposalFolder, value.exportsFolder]) {
        const error = validateWritableFolderPath(folder, this.app.vault.configDir);
        if (error) throw new Error(error);
      }
      if (value.defaultNewNoteMode === "template") {
        const templatePathError = validateTemplateFilePath(value.defaultTemplatePath, value.templatesFolder, this.app.vault.configDir);
        if (templatePathError) throw new Error(templatePathError);
        if (!(this.app.vault.getAbstractFileByPath(value.defaultTemplatePath) instanceof TFile)) throw new Error("The selected default template could not be found.");
      }
      const currentInbox = cleanFolder(settings.proposalFolder);
      const nextInbox = cleanFolder(value.proposalFolder);
      if (reviewed) {
        if (reviewed.previousFolder !== currentInbox
          || reviewed.nextFolder !== nextInbox
          || reviewed.affectedCount !== this.countOrphanedByProposalFolderChange(nextInbox)) {
          throw new SetupReviewOutdatedError();
        }
      } else if (nextInbox !== currentInbox) {
        throw new SetupReviewOutdatedError("The Inbox folder changed while setup was open. Review the change before applying it.");
      }
      return settings;
    };
    // Checked once before the transaction so a refused review rolls nothing
    // back (a rollback replaces the active data and would close the wizard's
    // ownership), and again inside the queued action, right before the write.
    verify();
    // The preflight is the same check run synchronously inside the queued
    // operation, before mutate snapshots or can roll back anything.
    await this.mutate("Finish setup", () => {
      Object.assign(verify(), value, { setupComplete: true });
    }, { includeSettings: true, requireUndo: true, preflight: () => { verify(); } });
  }

  openLibrarySettings(libraryId: string): void {
    const library = this.getLibrary(libraryId);
    if (!library) {
      new Notice("That library is no longer available.");
      return;
    }
    new LibrarySettingsModal(this, library).open();
  }

  getEffectiveLibraryNoteProfile(libraryId: string): EffectiveLibraryNoteProfile {
    this.requireLibrary(libraryId);
    return resolveLibraryNoteProfile(this.data.settings, libraryId);
  }

  validateLibraryNoteProfile(libraryId: string, profile: LibraryNoteProfile): string | null {
    if (!this.getLibrary(libraryId)) return "That library is no longer available.";
    const error = validateLibraryNoteProfile(profile, this.data.settings, libraryId, this.app.vault.configDir);
    if (error) return error;
    const effective = resolveLibraryNoteProfile({
      ...this.data.settings,
      libraryNoteProfiles: { ...this.data.settings.libraryNoteProfiles, [libraryId]: profile },
    }, libraryId);
    if (effective.mode !== "template") return null;
    const template = this.app.vault.getAbstractFileByPath(normalizePath(effective.templatePath));
    return template instanceof TFile && template.extension.toLocaleLowerCase() === "md"
      ? null
      : "The selected Library template could not be found.";
  }

  async setLibraryNoteProfile(libraryId: string, profile: LibraryNoteProfile | null): Promise<void> {
    const library = this.requireLibrary(libraryId);
    if (profile !== null) {
      const error = this.validateLibraryNoteProfile(libraryId, profile);
      if (error) throw new Error(error);
    }
    const cleaned = profile === null
      ? null
      : cleanLibraryNoteProfiles({ [libraryId]: profile }, new Set([libraryId]))[libraryId] ?? null;
    if (profile !== null) {
      if (!cleaned || Object.keys(cleaned).length !== Object.keys(profile).length) {
        throw new Error("The Library profile contains an unsupported value or vault path.");
      }
    }
    const current = this.data.settings.libraryNoteProfiles[libraryId] ?? null;
    if (JSON.stringify(current) === JSON.stringify(cleaned)) return;
    await this.mutate(`${cleaned ? "Update" : "Reset"} creation defaults for “${library.name}”`, () => {
      this.requireLibrary(libraryId);
      if (cleaned) this.data.settings.libraryNoteProfiles[libraryId] = { ...cleaned };
      else delete this.data.settings.libraryNoteProfiles[libraryId];
    }, { includeSettings: true, requireUndo: true });
  }

  private libraryDefinitions(): LibraryDefinition[] {
    return this.data.portableIndex.libraries ??= [];
  }

  private cleanLibraryName(value: string, label: string): string {
    const clean = value.normalize("NFC").trim();
    if (!clean) throw new Error(`Enter a ${label}.`);
    if (clean.length > 100) throw new Error(`Keep the ${label} to 100 characters or fewer.`);
    if (/[\p{Cc}\p{Cf}]/u.test(clean)) throw new Error(`The ${label} contains an unsupported control character.`);
    return clean;
  }

  private cleanLibraryIcon(icon: string): string {
    return (LIBRARY_ICON_IDS as readonly string[]).includes(icon) ? icon : "library";
  }

  private normalizedOrganizationLabel(value: string): string {
    return value.normalize("NFC").trim().toLowerCase();
  }

  private assertUniqueLibraryName(name: string, exceptId = ""): void {
    const key = this.normalizedOrganizationLabel(name);
    if ((this.data.portableIndex.libraries ?? []).some((library) => library.id !== exceptId
      && this.normalizedOrganizationLabel(library.name) === key)) {
      throw new Error(`A library named “${name}” already exists, including archived libraries.`);
    }
  }

  private requireLibrary(libraryId: string, includeArchived = true): LibraryDefinition {
    const library = (this.data.portableIndex.libraries ?? []).find((candidate) => candidate.id === libraryId);
    if (!library || (!includeArchived && library.archivedAt !== null)) {
      throw new Error("That library is no longer available.");
    }
    return library;
  }

  private normalizeLibraryOrder(): void {
    this.libraryDefinitions()
      .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name))
      .forEach((library, index) => { library.order = index; });
  }

  async createLibrary(input: LibraryDefinitionInput): Promise<string> {
    const name = this.cleanLibraryName(input.name, "library name");
    const singularName = this.cleanLibraryName(input.singularName, "singular item name");
    this.assertUniqueLibraryName(name);
    if ((this.data.portableIndex.libraries ?? []).length >= MAX_LIBRARIES) {
      throw new Error(`A knowledge base can contain at most ${MAX_LIBRARIES} libraries.`);
    }
    let id = makeId("library");
    while (this.getLibrary(id)) id = makeId("library");
    await this.mutate(`Create library “${name}”`, () => {
      this.assertUniqueLibraryName(name);
      const libraries = this.libraryDefinitions();
      libraries.push({
        id,
        name,
        singularName,
        icon: this.cleanLibraryIcon(input.icon),
        order: libraries.length,
        sourceKind: null,
        archivedAt: null,
      });
      this.data.portableIndex.libraryLayouts[id] = [];
      this.data.activeTab = libraryTabId(id);
    }, { includePortableIndex: true, includeActiveTab: true, requireUndo: true });
    return id;
  }

  async updateLibrary(libraryId: string, input: LibraryDefinitionInput): Promise<void> {
    const name = this.cleanLibraryName(input.name, "library name");
    const singularName = this.cleanLibraryName(input.singularName, "singular item name");
    this.assertUniqueLibraryName(name, libraryId);
    await this.mutate(`Update library “${name}”`, () => {
      const library = this.requireLibrary(libraryId);
      this.assertUniqueLibraryName(name, libraryId);
      library.name = name;
      library.singularName = singularName;
      // Preserve a forward-compatible icon imported by an older/newer device
      // when this edit changes only labels. A newly chosen icon must still be
      // one of this build's curated, registered choices.
      library.icon = input.icon === library.icon ? library.icon : this.cleanLibraryIcon(input.icon);
    }, { includePortableIndex: true, requireUndo: true });
  }

  async reorderLibrary(libraryId: string, destinationIndex: number): Promise<void> {
    const ordered = this.getLibraries(true);
    const from = ordered.findIndex((library) => library.id === libraryId);
    if (from < 0) throw new Error("That library is no longer available.");
    const to = Math.max(0, Math.min(ordered.length - 1, Math.trunc(destinationIndex)));
    if (from === to) return;
    await this.mutate(`Reorder library “${ordered[from]?.name ?? "Library"}”`, () => {
      const current = [...this.libraryDefinitions()]
        .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name));
      const currentFrom = current.findIndex((library) => library.id === libraryId);
      if (currentFrom < 0) throw new Error("That library is no longer available.");
      const [library] = current.splice(currentFrom, 1);
      if (!library) return;
      current.splice(Math.max(0, Math.min(current.length, to)), 0, library);
      current.forEach((candidate, index) => { candidate.order = index; });
      this.data.portableIndex.libraries = current;
    }, { includePortableIndex: true, requireUndo: true });
  }

  async archiveLibrary(libraryId: string): Promise<void> {
    const current = this.requireLibrary(libraryId, false);
    await this.mutate(`Archive library “${current.name}”`, () => {
      const library = this.requireLibrary(libraryId, false);
      library.archivedAt = Date.now();
      const tab = libraryTabId(libraryId);
      if (this.data.activeTab === tab) this.data.activeTab = "curriculum";
      if (this.data.settings.defaultTab === tab) this.data.settings.defaultTab = "curriculum";
    }, { includePortableIndex: true, includeSettings: true, includeActiveTab: true, requireUndo: true });
  }

  async restoreLibrary(libraryId: string): Promise<void> {
    const current = this.requireLibrary(libraryId);
    if (current.archivedAt === null) return;
    await this.mutate(`Restore library “${current.name}”`, () => {
      const library = this.requireLibrary(libraryId);
      library.archivedAt = null;
      this.normalizeLibraryOrder();
    }, { includePortableIndex: true, requireUndo: true });
  }

  librarySubjectCount(libraryId: string): number {
    const active = this.requireActiveBase();
    let counts = this.librarySubjectCountsCacheByBase.get(active.id);
    if (!counts) {
      // Count the effective record projection rather than portable identities.
      // Native ENT records belong to their built-in Library before one-time
      // catalog initialization, while resolved identities and placeholders are
      // already deduplicated by the projection. Cache one O(records) pass so a
      // manager containing many Libraries does not rescan the vault per row.
      const pathsByLibrary = new Map<string, Set<string>>();
      for (const record of this.getRecordsForEntry(active)) {
        if (!record.libraryId) continue;
        const paths = pathsByLibrary.get(record.libraryId) ?? new Set<string>();
        paths.add(record.path);
        pathsByLibrary.set(record.libraryId, paths);
      }
      counts = new Map([...pathsByLibrary].map(([id, paths]) => [id, paths.size]));
      this.librarySubjectCountsCacheByBase.set(active.id, counts);
    }
    return counts.get(libraryId) ?? 0;
  }

  /**
   * Resolve immutable clinical source classification without allowing visual
   * Index or Library membership to change it. A native topic parked in a custom
   * Library is intentionally excluded from the Index; that exclusion must not
   * make it look like a generic note when it returns to the Index.
   */
  private clinicalIndexClassification(
    path: string,
    subject: PortableSubjectDefinition | null,
    fallbackKind: RecordKind,
    data = this.data,
    fileByPath?: ReadonlyMap<string, TFile>,
  ): { kind: RecordKind; indexEligible: boolean } {
    const file = isPortablePlaceholderPath(path)
      ? null
      : fileByPath
        ? fileByPath.get(path) ?? null
        : this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) {
      const kind = subject?.recordKind ?? fallbackKind;
      return { kind, indexEligible: kind === "topic" };
    }
    const frontmatter = asUnknownRecord(this.app.metadataCache.getFileCache(file)?.frontmatter);
    const proposalFolder = normalizePath(data.settings.proposalFolder).replace(/^\/+|\/+$/gu, "");
    const detected = this.identityForFile(
      file,
      frontmatter,
      data,
      true,
      new Set([file.path]),
      proposalFolder ? `${proposalFolder}/` : "",
      new Set(),
      // Classification is source-derived. Ignore the visual exclusion created
      // while a topic sits in a custom Library.
      new Set(),
    );
    const kind = detected?.kind ?? subject?.recordKind ?? fallbackKind;
    return {
      kind,
      // An imported topic may intentionally be backed by an Inbox proposal
      // until promotion. This is the sole non-native-topic Index exception.
      indexEligible: kind === "topic" || (kind === "proposal" && subject?.recordKind === "topic"),
    };
  }

  /**
   * Classify persisted clinical membership for upgrade repair without reading
   * a TFile or metadata cache. Vault Sync can deliver plugin data before its
   * Markdown files, so filesystem-dependent repair would produce different
   * provisional fingerprints on otherwise identical devices.
   */
  private deterministicClinicalRepairClassification(
    path: string,
    subject: PortableSubjectDefinition | null,
    fallbackKind: RecordKind,
    data: PluginData,
  ): { kind: RecordKind; indexEligible: boolean } {
    if (isPortablePlaceholderPath(path)) {
      const kind = subject?.recordKind ?? fallbackKind;
      return { kind, indexEligible: kind === "topic" };
    }
    const normalized = normalizePath(path);
    // normalizePath("") is "/" in real Obsidian, and pathIsInsideFolder(x, "/")
    // matches every path; re-strip so an empty folder never classifies notes.
    const proposalFolder = normalizePath(data.settings.proposalFolder).replace(/^\/+|\/+$/gu, "");
    let kind: RecordKind;
    if (proposalFolder && pathIsInsideFolder(normalized, proposalFolder)) kind = "proposal";
    else if (pathIsInsideFolder(normalized, data.settings.primaryFolder)) kind = "topic";
    else {
      // Array.prototype.at is ES2022; this build targets ES2018 for older
      // mobile web views, and esbuild does not polyfill runtime methods.
      const basename = (normalized.split("/").pop() ?? "").replace(/\.md$/i, "");
      kind = CLINICAL_LIBRARY_SOURCES.find((source) => pathIsInsideFolder(normalized, source.root)
        && basename.startsWith(source.prefix))?.kind ?? "note";
    }
    return {
      kind,
      indexEligible: kind === "topic" || (kind === "proposal" && subject?.recordKind === "topic"),
    };
  }

  /**
   * Repair data written before the ENT Index destination guard existed. The
   * pass is deterministic, touches plugin data only, and covers active,
   * inactive, and archived bases before one store-level writeback.
   */
  private remediateInvalidClinicalIndexes(
    entries: readonly KnowledgeBaseEntry[] = this.store.bases,
    /**
     * Invoked (idempotently) immediately before the first mutation of any
     * entry, so a caller that needs the pre-repair envelope can snapshot it
     * without cloning the whole store on the far more common no-op startup.
     */
    beforeMutation?: () => void,
  ): boolean {
    let storeChanged = false;

    for (const entry of entries) {
      const data = entry.data;
      if (data.settings.workspaceMode !== "ent-clinical") continue;
      const subjectById = new Map(data.portableIndex.subjects.map((subject) => [subject.id, subject]));
      const ownerIdsByPath = new Map<string, string[]>();
      for (const [subjectId, path] of Object.entries(data.portableIndex.resolvedPathBySubjectId)) {
        if (!path || !subjectById.has(subjectId)) continue;
        const owners = ownerIdsByPath.get(path) ?? [];
        owners.push(subjectId);
        ownerIdsByPath.set(path, owners);
      }
      const changedSubjectIds = new Set<string>();
      const removedIndexPaths = new Set<string>();
      let entryChanged = false;

      const rehome = (subject: PortableSubjectDefinition, path: string, kind: RecordKind): void => {
        beforeMutation?.();
        const libraryId = isLibraryKind(kind) ? BUILTIN_LIBRARY_IDS[kind] : null;
        if (subject.indexed) { subject.indexed = false; entryChanged = true; }
        if (subject.parentId !== null) { subject.parentId = null; entryChanged = true; }
        if (subject.recordKind !== kind) { subject.recordKind = kind; entryChanged = true; }
        if (subject.libraryId !== libraryId) { subject.libraryId = libraryId; entryChanged = true; }
        changedSubjectIds.add(subject.id);
        removedIndexPaths.add(path);
      };

      // First repair every explicitly indexed portable identity. Source
      // classification wins over stale imported recordKind metadata.
      for (const subject of data.portableIndex.subjects) {
        if (!subject.indexed) continue;
        const path = portableSubjectPath(data, subject.id);
        const classification = this.deterministicClinicalRepairClassification(
          path,
          subject,
          subject.recordKind,
          data,
        );
        if (!classification.indexEligible) rehome(subject, path, classification.kind);
      }

      // Direct paths are a second entrance into the protected Index. Remove
      // invalid paths and rehome all identities bound to a native clinical
      // Library path, including source-kind collisions.
      const currentDirectPaths = [...this.directIndexPathSet(data)];
      const nextDirectPaths: string[] = [];
      for (const path of currentDirectPaths) {
        const placeholderId = portableSubjectIdFromPath(path);
        const ownerIds = placeholderId ? [placeholderId] : ownerIdsByPath.get(path) ?? [];
        const subjects = ownerIds.map((id) => subjectById.get(id)).filter((subject): subject is PortableSubjectDefinition => Boolean(subject));
        const representative = subjects[0] ?? null;
        const classification = this.deterministicClinicalRepairClassification(
          path,
          representative,
          representative?.recordKind ?? "note",
          data,
        );
        if (classification.indexEligible) {
          nextDirectPaths.push(path);
          continue;
        }
        entryChanged = true;
        removedIndexPaths.add(path);
        for (const subject of subjects) rehome(subject, path, classification.kind);
      }
      if (nextDirectPaths.length !== currentDirectPaths.length
        || nextDirectPaths.some((path, index) => path !== currentDirectPaths[index])
        || data.manualIndexPaths.length > 0) {
        beforeMutation?.();
        data.directIndexPaths = nextDirectPaths;
        data.manualIndexPaths = [];
        entryChanged = true;
      }

      if (!entryChanged) continue;
      beforeMutation?.();
      // A subject leaving the Index cannot remain a curriculum parent or in a
      // stale custom Library layout. Reconciliation places protected records
      // in their built-in Library as explicit or durable Unplaced entries.
      for (const subject of data.portableIndex.subjects) {
        if (subject.parentId && changedSubjectIds.has(subject.parentId)) subject.parentId = null;
      }
      for (const [path, parentPath] of Object.entries(data.curriculumVisual.parentByPath)) {
        if (removedIndexPaths.has(path)) delete data.curriculumVisual.parentByPath[path];
        else if (parentPath && removedIndexPaths.has(parentPath)) data.curriculumVisual.parentByPath[path] = null;
      }
      for (const [container, paths] of Object.entries(data.curriculumVisual.orderByContainer)) {
        const next = paths.filter((path) => !removedIndexPaths.has(path));
        if (next.length > 0) data.curriculumVisual.orderByContainer[container] = next;
        else delete data.curriculumVisual.orderByContainer[container];
      }
      for (const path of removedIndexPaths) delete data.indexGroupByPath[path];
      reconcilePortableLibraryLayouts(data.portableIndex);
      // This is schema/invariant repair, not a user edit. Preserve updatedAt so
      // a stale synced payload cannot become newest merely because this build
      // repaired it before last-writer-wins merging.
      storeChanged = true;
    }
    return storeChanged;
  }

  private normalizeActiveDataAfterRestore(): void {
    if (this.data.settings.workspaceMode === "ent-clinical") {
      normalizeKnowledgeBaseLibrariesAndNavigation(this.data);
    }
    this.remediateInvalidClinicalIndexes([this.requireActiveBase()]);
  }

  /** Path → every portable identity resolved to it, built in one pass. */
  private portableOwnerIdsByPath(): ReadonlyMap<string, string[]> {
    const owners = new Map<string, string[]>();
    for (const [subjectId, resolvedPath] of Object.entries(this.data.portableIndex.resolvedPathBySubjectId)) {
      const existing = owners.get(resolvedPath);
      if (existing) existing.push(subjectId);
      else owners.set(resolvedPath, [subjectId]);
    }
    return owners;
  }

  /**
   * `context` lets a bulk caller reuse one owner/subject index across every
   * path it validates instead of rescanning the portable registry per item.
   */
  private clinicalIndexClassificationForPath(
    path: string,
    context?: {
      ownerIdsByPath: ReadonlyMap<string, string[]>;
      subjectById: ReadonlyMap<string, PortableSubjectDefinition>;
    },
  ): { kind: RecordKind; indexEligible: boolean; title: string } | { error: string } {
    const placeholderId = portableSubjectIdFromPath(path);
    const ownerIds = placeholderId
      ? [placeholderId]
      : context
        ? context.ownerIdsByPath.get(path) ?? []
        : Object.entries(this.data.portableIndex.resolvedPathBySubjectId)
          .filter(([, resolvedPath]) => resolvedPath === path)
          .map(([subjectId]) => subjectId);
    if (ownerIds.length > 1) {
      return { error: "That Markdown note has more than one portable identity. Repair the duplicate path owner before moving it." };
    }
    const owner = ownerIds[0];
    const subject = owner
      ? (context ? context.subjectById.get(owner) ?? null : this.getPortableSubject(owner))
      : null;
    if (placeholderId && !subject) return { error: "That portable subject is no longer available." };
    const file = placeholderId ? null : this.app.vault.getAbstractFileByPath(path);
    if (!placeholderId && (!(file instanceof TFile) || file.extension.toLowerCase() !== "md")) {
      return { error: "Choose an existing Markdown note or portable placeholder." };
    }
    const record = this.getRecord(path);
    const classification = this.clinicalIndexClassification(
      path,
      subject,
      subject?.recordKind ?? record?.kind ?? "note",
    );
    return {
      ...classification,
      title: subject?.title ?? record?.title ?? (file instanceof TFile ? file.basename : "Untitled subject"),
    };
  }

  /** Return why a record cannot enter the Index, without changing plugin data. */
  getRecordIndexDestinationError(
    path: string,
    context?: {
      ownerIdsByPath: ReadonlyMap<string, string[]>;
      subjectById: ReadonlyMap<string, PortableSubjectDefinition>;
    },
  ): string | null {
    if (!this.isClinicalMode()) return null;
    const classification = this.clinicalIndexClassificationForPath(path, context);
    if ("error" in classification) return classification.error;
    if (classification.indexEligible) return null;
    return `The ENT ${this.data.settings.indexLabel} accepts topic subjects only. “${classification.title}” is source-classified as ${classification.kind} and cannot be moved there.`;
  }

  /** Assert the complete active ENT Index invariant after a bulk/import apply. */
  assertClinicalIndexEligibility(): void {
    if (!this.isClinicalMode()) return;
    const subjectById = new Map(this.data.portableIndex.subjects.map((subject) => [subject.id, subject]));
    const ownerIdByPath = new Map<string, string | null>();
    for (const [subjectId, path] of Object.entries(this.data.portableIndex.resolvedPathBySubjectId)) {
      if (!path || !subjectById.has(subjectId)) continue;
      ownerIdByPath.set(path, ownerIdByPath.has(path) ? null : subjectId);
    }
    const candidateSubjectIdByPath = new Map<string, string | null>();
    for (const subject of this.data.portableIndex.subjects) {
      if (subject.indexed) candidateSubjectIdByPath.set(portableSubjectPath(this.data, subject.id), subject.id);
    }
    for (const path of this.directIndexPathSet()) {
      if (candidateSubjectIdByPath.has(path)) continue;
      const placeholderId = portableSubjectIdFromPath(path);
      candidateSubjectIdByPath.set(path, placeholderId ?? ownerIdByPath.get(path) ?? null);
    }
    const fileByPath = new Map<string, TFile>();
    for (const path of candidateSubjectIdByPath.keys()) {
      if (isPortablePlaceholderPath(path)) continue;
      const file = this.app.vault.getAbstractFileByPath(path);
      if (file instanceof TFile && file.extension.toLowerCase() === "md") fileByPath.set(path, file);
    }
    let firstError = "";
    let incompatibleCount = 0;
    const reject = (message: string): void => {
      if (!firstError) firstError = message;
      incompatibleCount += 1;
    };
    for (const [path, subjectId] of candidateSubjectIdByPath) {
      if (!isPortablePlaceholderPath(path) && ownerIdByPath.get(path) === null) {
        reject("That Markdown note has more than one portable identity. Repair the duplicate path owner before moving it.");
        continue;
      }
      const subject = subjectId ? subjectById.get(subjectId) ?? null : null;
      if (isPortablePlaceholderPath(path) && !subject) {
        reject("That portable subject is no longer available.");
        continue;
      }
      const file = fileByPath.get(path) ?? null;
      if (!isPortablePlaceholderPath(path) && !file) {
        reject("Choose an existing Markdown note or portable placeholder.");
        continue;
      }
      const classification = this.clinicalIndexClassification(
        path,
        subject,
        subject?.recordKind ?? "note",
        this.data,
        fileByPath,
      );
      if (classification.indexEligible) continue;
      const title = subject?.title ?? file?.basename ?? "Untitled subject";
      reject(`The ENT ${this.data.settings.indexLabel} accepts topic subjects only. “${title}” is source-classified as ${classification.kind} and cannot be moved there.`);
    }
    if (incompatibleCount === 0) return;
    const more = incompatibleCount > 1
      ? ` ${incompatibleCount - 1} additional indexed subject${incompatibleCount === 2 ? " is" : "s are"} incompatible.`
      : "";
    throw new Error(`${firstError}${more} The ENT Index was not changed.`);
  }

  /** Removing a visual custom placement may reveal a protected native Library. */
  getRecordUnassignedLibraryFallback(record: Pick<VaultRecord, "kind" | "role">): LibraryDefinition | null {
    if (!this.isClinicalMode() || record.role !== "library") return null;
    return this.getLibraries(true).find((library) => library.sourceKind === record.kind) ?? null;
  }

  private clinicalLibraryRemovalClassification(subject: PortableSubjectDefinition): {
    kind: RecordKind;
    indexEligible: boolean;
  } {
    const resolvedPath = this.data.portableIndex.resolvedPathBySubjectId[subject.id] ?? "";
    return this.clinicalIndexClassification(
      resolvedPath || portablePlaceholderPath(subject.id),
      subject,
      subject.recordKind,
    );
  }

  /** Return why an archived custom library cannot be rehomed to a destination, without changing plugin data. */
  getLibraryRemovalDestinationError(
    libraryId: string,
    destination: LibraryRemovalDestination,
  ): string | null {
    const source = (this.data.portableIndex.libraries ?? []).find((library) => library.id === libraryId);
    if (!source) return "That library is no longer available.";
    if (source.sourceKind !== null) return "Built-in clinical libraries cannot be permanently deleted.";
    if (source.archivedAt === null) return "Archive this library before permanently deleting it.";
    const targetLibraryId = typeof destination === "object" ? destination.libraryId : null;
    if (targetLibraryId === libraryId) return "Choose a different destination library.";
    const target = targetLibraryId
      ? (this.data.portableIndex.libraries ?? []).find((library) => library.id === targetLibraryId)
      : null;
    if (targetLibraryId && (!target || target.archivedAt !== null)) return "That destination library is no longer available.";
    if (!this.isClinicalMode() || destination === "unassigned" || target?.sourceKind === null) return null;

    const classified = this.data.portableIndex.subjects
      .filter((subject) => subjectLibraryId(subject) === libraryId)
      .map((subject) => ({ subject, ...this.clinicalLibraryRemovalClassification(subject) }));
    const incompatible = destination === "index"
      ? classified.filter((item) => !item.indexEligible)
      : classified.filter((item) => item.kind !== target?.sourceKind);
    if (incompatible.length === 0) return null;

    const kinds = [...new Set(incompatible.map((item) => item.kind))].sort().join(", ");
    const examples = incompatible.slice(0, 3).map((item) => `“${item.subject.title}”`).join(", ");
    const more = incompatible.length > 3 ? ` and ${incompatible.length - 3} more` : "";
    const destinationRule = destination === "index"
      ? "The ENT knowledge index accepts topic subjects only"
      : `The built-in ${target?.name ?? "clinical"} library accepts ${target?.sourceKind ?? "matching"} subjects only`;
    return `${destinationRule}. ${incompatible.length} incompatible subject${incompatible.length === 1 ? "" : "s"} (${kinds}): ${examples}${more}. No subjects were moved. Move incompatible records first, or choose Unassigned or a custom library.`;
  }

  /** Permanently remove one archived custom library without deleting or editing Markdown notes. */
  async deleteLibrary(libraryId: string, destination: LibraryRemovalDestination = "unassigned"): Promise<void> {
    const current = this.requireLibrary(libraryId);
    const destinationError = this.getLibraryRemovalDestinationError(libraryId, destination);
    if (destinationError) throw new Error(destinationError);
    const targetLibraryId = typeof destination === "object" ? destination.libraryId : null;
    await this.mutate(`Delete archived library “${current.name}”`, () => {
      const library = this.requireLibrary(libraryId);
      if (library.sourceKind !== null || library.archivedAt === null) {
        throw new Error("That library can no longer be permanently deleted.");
      }
      const targetLibrary = targetLibraryId ? this.requireLibrary(targetLibraryId, false) : null;
      const targetGroupId = targetLibrary
        ? this.ensureCatalogPortableGroup(targetLibrary.id, targetLibrary.name)
        : destination === "index" ? this.ensureTopicPortableGroup("Ungrouped") : null;
      const sourceSubjects = this.data.portableIndex.subjects
        .filter((subject) => subjectLibraryId(subject) === libraryId);
      const sourceGroupIds = new Set(sourceSubjects.map((subject) => subject.groupId));
      this.removePortableSubjectsFromLibraryLayouts(new Set(sourceSubjects.map((subject) => subject.id)));
      for (const subject of sourceSubjects) {
        const path = portableSubjectPath(this.data, subject.id);
        subject.indexed = destination === "index";
        if (subject.indexed) delete subject.libraryId;
        else subject.libraryId = targetLibraryId;
        subject.parentId = null;
        if (targetGroupId) subject.groupId = targetGroupId;
        if (destination === "index") {
          this.setDirectIndexMembershipState(path, true);
          this.data.indexGroupByPath[path] = "Ungrouped";
        } else {
          this.setDirectIndexMembershipState(path, false);
          delete this.data.indexGroupByPath[path];
        }
        resetCurriculumVisualPath(this.data.curriculumVisual, path);
      }
      const referencedGroupIds = new Set(this.data.portableIndex.subjects.map((subject) => subject.groupId));
      this.data.portableIndex.groups = this.data.portableIndex.groups.filter((group) => (
        !sourceGroupIds.has(group.id) || referencedGroupIds.has(group.id)
      ));
      delete this.data.portableIndex.libraryLayouts[libraryId];
      delete this.data.settings.libraryNoteProfiles[libraryId];
      delete this.data.settings.libraryDisplayProfiles[libraryId];
      this.data.portableIndex.libraries = this.libraryDefinitions()
        .filter((candidate) => candidate.id !== libraryId);
      this.normalizeLibraryOrder();
      const tab = libraryTabId(libraryId);
      if (this.data.activeTab === tab) this.data.activeTab = "curriculum";
      if (this.data.settings.defaultTab === tab) this.data.settings.defaultTab = "curriculum";
      this.data.savedViews = this.data.savedViews.filter((view) => view.tab !== tab);
      this.dedupeActiveOrganizationPaths();
    }, { includePortableIndex: true, includeSettings: true, includeActiveTab: true, requireUndo: true });
  }

  private invalidateKnowledgeBaseSearchSnapshot(): void {
    this.searchGeneration += 1;
    this.vaultNoteGeneration += 1;
    this.knowledgeBaseSearchVaultSnapshot = null;
  }

  invalidateRecordCache(membershipChanged = true): void {
    this.invalidateKnowledgeBaseSearchSnapshot();
    this.recordsCacheByBase.clear();
    this.clearInactiveSearchRecordsCache();
    this.recordsByPathCacheByBase.clear();
    this.librarySubjectCountsCacheByBase.clear();
    this.legacyIndexReviewPlanCache = null;
    if (membershipChanged) {
      this.referencedPathsCacheByBase.clear();
      this.excludedPathsCacheByBase.clear();
    }
    this.recordLinkIndex.clear();
    this.recordLinkIndexBaseId = "";
    this.backlinkIndex = null;
  }

  /** Canonical exact-note memberships plus the deprecated in-memory alias. */
  private directIndexPathSet(data = this.data): Set<string> {
    return new Set([...(data.directIndexPaths ?? []), ...(data.manualIndexPaths ?? [])]);
  }

  /** Whether a generic path is supplied by a folder the user explicitly linked. */
  pathHasLinkedIndexSource(path: string, data = this.data): boolean {
    return pathIsInIndexFolderSources(path, data.indexFolderSources ?? []);
  }

  /** Folder-derived membership that must be hidden when direct membership is removed. */
  private pathHasAutomaticIndexSource(path: string, data = this.data): boolean {
    return data.settings.workspaceMode === "ent-clinical"
      ? pathIsInsideFolder(path, data.settings.primaryFolder)
      : this.pathHasLinkedIndexSource(path, data);
  }

  /**
   * The one mutation primitive for exact-note membership. Storage location is
   * deliberately absent: Add always records durable intent, even when a note
   * happens to sit under a linked folder.
   */
  setDirectIndexMembershipState(path: string, indexed: boolean): void {
    if (indexed) {
      if (!this.data.directIndexPaths.includes(path)) this.data.directIndexPaths.push(path);
      this.data.manualIndexPaths = this.data.manualIndexPaths.filter((candidate) => candidate !== path);
      this.data.excludedIndexPaths = this.data.excludedIndexPaths.filter((candidate) => candidate !== path);
      return;
    }
    this.data.directIndexPaths = this.data.directIndexPaths.filter((candidate) => candidate !== path);
    this.data.manualIndexPaths = this.data.manualIndexPaths.filter((candidate) => candidate !== path);
    if (this.pathHasAutomaticIndexSource(path)
      && !this.data.excludedIndexPaths.includes(path)) this.data.excludedIndexPaths.push(path);
  }

  getIndexFolderSources(): readonly IndexFolderSource[] {
    return this.data.indexFolderSources;
  }

  private hasLegacyIndexSource(): boolean {
    return this.data.settings.workspaceMode === "generic"
      && this.data.indexFolderSources.some((source) => source.origin === "legacy-primary-folder");
  }

  private buildLegacyIndexReview(
    sourceId: string,
    records = this.getRecords(),
    existingMarkdownPaths = new Set(this.app.vault.getMarkdownFiles().map((file) => file.path)),
  ): LegacyIndexReviewPlan {
    const source = this.data.indexFolderSources.find((candidate) => candidate.id === sourceId);
    const sourceFolderAvailable = source?.path === INDEX_FOLDER_VAULT_ROOT
      || Boolean(source && this.app.vault.getAbstractFileByPath(normalizePath(source.path)) instanceof TFolder);
    return buildLegacyIndexReviewPlan({
      data: this.data,
      records,
      existingMarkdownPaths,
      sourceFolderAvailable,
      sourceId,
    });
  }

  /** Exact active-base previews used by startup, Settings, and the main Index warning. */
  getLegacyIndexReviewPlans(): LegacyIndexReviewPlan[] {
    if (this.data.settings.workspaceMode !== "generic") return [];
    const legacySources = this.data.indexFolderSources
      .filter((source) => source.origin === "legacy-primary-folder");
    if (legacySources.length === 0) return [];
    const baseId = this.getActiveKnowledgeBaseId();
    const records = this.getRecords();
    if (this.legacyIndexReviewPlanCache?.baseId === baseId
      && this.legacyIndexReviewPlanCache.records === records) {
      return this.legacyIndexReviewPlanCache.plans;
    }
    const existingMarkdownPaths = new Set(this.app.vault.getMarkdownFiles().map((file) => file.path));
    const plans = legacySources.map((source) => this.buildLegacyIndexReview(
      source.id,
      records,
      existingMarkdownPaths,
    ));
    this.legacyIndexReviewPlanCache = { baseId, records, plans };
    return plans;
  }

  /**
   * Preserve the reviewed subset as direct membership and unlink the legacy
   * source in one Undo-required transaction. Rebuilding inside `mutate` makes
   * the displayed list the sole plan: vault, metadata, Sync, or membership
   * drift aborts instead of changing an unseen note.
   */
  async applyLegacyIndexReview(
    reviewed: LegacyIndexReviewPlan,
    preservePaths: readonly string[],
    syncContentsConfirmed: boolean,
  ): Promise<void> {
    if (!syncContentsConfirmed) {
      throw new Error("Confirm that Obsidian Sync has finished and the linked folder is complete before unlinking it.");
    }
    const commit = withLegacyIndexReviewSelection(reviewed, preservePaths);
    await this.mutate(`Review legacy Index folder “${reviewed.source.path}”`, () => {
      const current = this.buildLegacyIndexReview(reviewed.source.id);
      if (current.fingerprint !== reviewed.fingerprint) {
        throw new Error("The legacy Index source or its notes changed after review. Reopen the review and try again.");
      }
      const currentCommit = withLegacyIndexReviewSelection(current, preservePaths);
      if (currentCommit.fingerprint !== commit.fingerprint
        || !applyLegacyIndexReviewToData(this.data, currentCommit)) {
        throw new Error("The legacy Index review changed before it could be applied. Reopen the review and try again.");
      }
      this.invalidateRecordCache();
    }, { requireUndo: true });
  }

  /** Record an informed choice to retain the migrated folder as a normal link. */
  async keepLegacyIndexSource(reviewed: LegacyIndexReviewPlan): Promise<void> {
    await this.mutate(`Keep folder “${reviewed.source.path}” linked to the Index`, () => {
      const current = this.buildLegacyIndexReview(reviewed.source.id);
      if (current.fingerprint !== reviewed.fingerprint
        || !acceptLegacyIndexSourceToData(this.data, current)) {
        throw new Error("The legacy Index source or its notes changed after review. Reopen the review and try again.");
      }
      this.invalidateRecordCache();
    }, { requireUndo: true });
  }

  /** Safe fallback when candidate enumeration itself cannot open a review. */
  async keepLegacyIndexSourceById(sourceId: string, expectedPath: string): Promise<void> {
    await this.mutate(`Keep folder “${expectedPath}” linked to the Index`, () => {
      const matches = this.data.indexFolderSources.filter((source) => source.id === sourceId);
      const source = matches[0];
      if (matches.length !== 1
        || !source
        || source.origin !== "legacy-primary-folder"
        || source.path !== expectedPath) {
        throw new Error("The legacy Index source changed before it could be kept. Reopen Settings and try again.");
      }
      source.origin = "user";
      this.invalidateRecordCache();
    }, { requireUndo: true });
  }

  async linkIndexFolder(path: string): Promise<void> {
    if (this.isClinicalMode()) throw new Error("The protected ENT preset does not accept generic linked folders.");
    const clean = normalizePath(path.trim()).replace(/^\/+|\/+$/gu, "");
    const pathError = validateWritableFolderPath(clean, this.app.vault.configDir) || (!clean ? "Choose a folder." : null);
    if (pathError) throw new Error(pathError);
    const folder = this.app.vault.getAbstractFileByPath(clean);
    if (!(folder instanceof TFolder)) throw new Error("Choose an existing vault folder to link.");
    await this.mutate(`Link folder “${clean}” to the Index`, () => {
      const existing = this.data.indexFolderSources.find((source) => source.path === clean);
      if (existing) {
        existing.origin = "user";
        return;
      }
      if (this.data.indexFolderSources.length >= MAX_INDEX_FOLDER_SOURCES) {
        throw new Error(`A knowledge base can link at most ${MAX_INDEX_FOLDER_SOURCES.toLocaleString()} folders.`);
      }
      this.data.indexFolderSources.push({ id: makeId("index-folder"), path: clean, origin: "user" });
      this.invalidateRecordCache();
    }, { requireUndo: true });
  }

  async unlinkIndexFolder(sourceId: string): Promise<void> {
    if (this.isClinicalMode()) throw new Error("The protected ENT source folder cannot be unlinked.");
    const source = this.data.indexFolderSources.find((candidate) => candidate.id === sourceId);
    if (!source) throw new Error("That linked folder is no longer available.");
    await this.mutate(`Unlink folder “${source.path}” from the Index`, () => {
      const removed = this.data.indexFolderSources.find((candidate) => candidate.id === sourceId);
      if (!removed) throw new Error("That linked folder changed before it could be removed.");
      this.data.indexFolderSources = this.data.indexFolderSources.filter((candidate) => candidate.id !== sourceId);
      // Hidden entries exist only to override a folder source. Remove entries
      // owned solely by the unlinked source; overlapping sources keep theirs.
      this.data.excludedIndexPaths = this.data.excludedIndexPaths.filter((candidate) => (
        !pathIsInIndexFolderSources(candidate, [removed])
        || pathIsInIndexFolderSources(candidate, this.data.indexFolderSources)
      ));
      this.invalidateRecordCache();
    }, { requireUndo: true });
  }

  private referencedPaths(data = this.data, baseId = this.store.activeBaseId): Set<string> {
    const cached = this.referencedPathsCacheByBase.get(baseId);
    if (cached) return cached;
    const paths = new Set([...this.directIndexPathSet(data), ...data.pinnedPaths, ...data.nextStudyPaths]);
    forEachLayoutNode(data.collections, (node) => {
      for (const path of node.subjects) paths.add(path);
    });
    for (const subject of data.portableIndex.subjects) {
      const path = data.portableIndex.resolvedPathBySubjectId[subject.id];
      // A resolved library identity must stay discoverable even though it is
      // intentionally absent from the topic index. Otherwise a newly created
      // or linked generic note falls back to a false unresolved placeholder.
      if (path) paths.add(path);
    }
    this.referencedPathsCacheByBase.set(baseId, paths);
    return paths;
  }

  private excludedPaths(data = this.data, baseId = this.store.activeBaseId): Set<string> {
    const cached = this.excludedPathsCacheByBase.get(baseId);
    if (cached) return cached;
    const paths = new Set(data.excludedIndexPaths);
    this.excludedPathsCacheByBase.set(baseId, paths);
    return paths;
  }

  private clearInactiveSearchRecordsCache(): void {
    this.inactiveSearchRecordsCache.clear();
    this.inactiveSearchCachedRecordCount = 0;
  }

  private deleteInactiveSearchRecords(baseId: string): void {
    const records = this.inactiveSearchRecordsCache.get(baseId);
    if (!records) return;
    this.inactiveSearchRecordsCache.delete(baseId);
    this.inactiveSearchCachedRecordCount = Math.max(0, this.inactiveSearchCachedRecordCount - records.length);
    if (!this.recordsCacheByBase.has(baseId)) this.recordsByPathCacheByBase.delete(baseId);
  }

  private getInactiveSearchRecords(baseId: string): VaultRecord[] | undefined {
    return this.inactiveSearchRecordsCache.get(baseId);
  }

  private retainInactiveSearchRecords(baseId: string, records: VaultRecord[]): void {
    // Every global search visits every base in the same pass, so ordinary LRU
    // admission is pathological: the first miss evicts a later hit and the
    // entire cache churns forever. Keep the already-admitted working set stable;
    // path/configuration invalidation removes only entries that must be rebuilt.
    if (this.inactiveSearchRecordsCache.has(baseId)) return;
    if (records.length > MAX_INACTIVE_SEARCH_CACHED_RECORDS) return;
    if (this.inactiveSearchCachedRecordCount + records.length > MAX_INACTIVE_SEARCH_CACHED_RECORDS) return;
    this.inactiveSearchRecordsCache.set(baseId, records);
    this.inactiveSearchCachedRecordCount += records.length;
    if (!this.recordsCacheByBase.has(baseId)) {
      this.recordsByPathCacheByBase.set(baseId, new Map(records.map((record) => [record.path, record])));
    }
  }

  private projectPendingRenamePath(path: string): string {
    let projected = path;
    for (const rename of this.applicableVaultRenames()) {
      projected = replacePathPrefix(projected, rename.oldPath, rename.newPath);
    }
    return projected;
  }

  private projectPendingRenamePathMap(source: Record<string, string>): Map<string, string> {
    const projected: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const [path, value] of Object.entries(source)) projected[path] = value;
    // Match rewritePluginDataPathPrefix exactly: a renamed source key replaces
    // any stale destination key, irrespective of object insertion order.
    for (const rename of this.applicableVaultRenames()) {
      for (const [path, value] of Object.entries(projected)) {
        const next = replacePathPrefix(path, rename.oldPath, rename.newPath);
        if (next === path) continue;
        projected[next] = value;
        delete projected[path];
      }
    }
    return new Map(Object.entries(projected));
  }

  private *filesForSearchEntry(
    entry: KnowledgeBaseEntry,
    snapshot: KnowledgeBaseSearchVaultSnapshot,
  ): Generator<TFile> {
    const settings = entry.data.settings;
    const candidates = new Set<string>();
    const addPath = function* (path: string): Generator<TFile> {
      const file = snapshot.filesByPath.get(path);
      if (file && !candidates.has(file.path)) {
        candidates.add(file.path);
        yield file;
      }
    };
    const addRoot = function* (folder: string): Generator<TFile> {
      if (folder.trim() === INDEX_FOLDER_VAULT_ROOT) {
        for (const file of snapshot.files) yield* addPath(file.path);
        return;
      }
      const clean = normalizePath(folder).replace(/^\/+|\/+$/gu, "");
      if (!clean) return;
      yield* addPath(clean);
      const prefix = `${clean}/`;
      let low = 0;
      let high = snapshot.files.length;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if ((snapshot.files[middle]?.path ?? "") < prefix) low = middle + 1;
        else high = middle;
      }
      for (let index = low; index < snapshot.files.length; index += 1) {
        const file = snapshot.files[index];
        if (!file?.path.startsWith(prefix)) break;
        yield* addPath(file.path);
      }
    };

    if (settings.workspaceMode === "ent-clinical") {
      yield* addRoot(this.projectPendingRenamePath(settings.primaryFolder));
    } else {
      for (const source of entry.data.indexFolderSources) yield* addRoot(this.projectPendingRenamePath(source.path));
    }
    yield* addRoot(this.projectPendingRenamePath(settings.proposalFolder));
    if (settings.workspaceMode === "ent-clinical") {
      for (const root of [PROCEDURE_ROOT, MEDICATION_ROOT, SYNDROME_ROOT, "07 Evidence Updates/"]) yield* addRoot(root);
      for (const file of snapshot.clinicalProposalFiles) yield* addPath(file.path);
    }
    for (const path of this.referencedPaths(entry.data, entry.id)) yield* addPath(this.projectPendingRenamePath(path));
    for (const path of this.excludedPaths(entry.data, entry.id)) yield* addPath(this.projectPendingRenamePath(path));
    for (const path of Object.keys(entry.data.indexGroupByPath)) yield* addPath(this.projectPendingRenamePath(path));
  }

  private rebuildRecordLinkIndex(records: VaultRecord[]): void {
    this.recordLinkIndex.clear();
    for (const record of records) {
      const basename = record.path.split("/").pop()?.replace(/\.md$/i, "") ?? "";
      for (const value of [record.path.replace(/\.md$/i, ""), basename, record.title, ...record.aliases]) {
        const key = normalizeWikiLink(value).toLowerCase();
        if (key && !this.recordLinkIndex.has(key)) this.recordLinkIndex.set(key, record);
      }
    }
  }

  getRecords(): VaultRecord[] {
    const active = this.requireActiveBase();
    const records = this.getRecordsForEntry(active);
    if (this.recordLinkIndexBaseId !== active.id) {
      this.rebuildRecordLinkIndex(records);
      this.recordLinkIndexBaseId = active.id;
    }
    return records;
  }

  async searchKnowledgeBases(
    query: string,
    options: KnowledgeBaseSearchOptions = {},
  ): Promise<KnowledgeBaseSearchResultSet<KnowledgeBaseSearchSource> | null> {
    const requestGeneration = this.searchGeneration;
    const activeBaseId = this.store.activeBaseId;
    const allEntries = this.getKnowledgeBases()
      .sort((a, b) => Number(b.id === activeBaseId) - Number(a.id === activeBaseId)
        || a.data.settings.workspaceName.localeCompare(b.data.settings.workspaceName));
    const entries = options.baseIds ? allEntries.filter((entry) => options.baseIds?.includes(entry.id)) : allEntries;
    const sources: KnowledgeBaseSearchSource[] = entries.map((entry) => ({
      baseId: entry.id,
      baseName: entry.data.settings.workspaceName,
      data: entry.data,
    }));
    const collector = new BoundedKnowledgeBaseSearchCollector(
      sources,
      parseQuery(query),
      options.limit ?? DEFAULT_CROSS_BASE_SEARCH_LIMIT,
      options.linkedFirst,
    );
    const cancelled = (): boolean => requestGeneration !== this.searchGeneration || Boolean(options.isCancelled?.());
    const checkpoint = createSearchCheckpoint(cancelled, options.yieldEvery);
    if (cancelled()) return null;

    const needsVaultSnapshot = entries.some((entry) => {
      return !this.recordsCacheByBase.has(entry.id) && !this.inactiveSearchRecordsCache.has(entry.id);
    });
    let vaultSnapshot = this.knowledgeBaseSearchVaultSnapshot;
    if (needsVaultSnapshot && vaultSnapshot?.generation !== requestGeneration) vaultSnapshot = null;
    if (needsVaultSnapshot && !vaultSnapshot) {
      const files = await sortSearchInventory(this.app.vault.getMarkdownFiles(), checkpoint);
      if (!files) return null;
      const filesByPath = new Map<string, TFile>();
      for (const file of files) {
        filesByPath.set(file.path, file);
        const ready = checkpoint();
        if (ready === false || (ready !== true && !await ready)) return null;
      }
      // Resolve the union of path-eligible files before touching metadata. A
      // generic base may link a few hundred notes in a 250k-file vault; reading
      // every unrelated cache entry made the first cross-base query scale with
      // the whole vault instead of the configured knowledge bases.
      const structuralSnapshot: KnowledgeBaseSearchVaultSnapshot = {
        files,
        filesByPath,
        clinicalProposalFiles: [],
        frontmatterByPath: new Map<string, Record<string, unknown>>(),
        generation: requestGeneration,
      };
      const eligiblePaths = new Set<string>();
      for (const entry of allEntries) {
        for (const file of this.filesForSearchEntry(entry, structuralSnapshot)) {
          eligiblePaths.add(file.path);
          const ready = checkpoint();
          if (ready === false || (ready !== true && !await ready)) return null;
        }
      }
      const hasClinicalBase = allEntries.some((entry) => entry.data.settings.workspaceMode === "ent-clinical");
      const clinicalProposalFiles: TFile[] = [];
      const frontmatterByPath = new Map<string, Record<string, unknown>>();
      for (const file of files) {
        // Clinical proposals are intentionally discoverable outside configured
        // roots, so a cold snapshot containing a clinical base still inspects
        // the vault to preserve that contract. Generic-only searches read
        // metadata strictly for their pre-scoped union.
        if (!hasClinicalBase && !eligiblePaths.has(file.path)) {
          const ready = checkpoint();
          if (ready === false || (ready !== true && !await ready)) return null;
          continue;
        }
        const frontmatter = asUnknownRecord(this.app.metadataCache.getFileCache(file)?.frontmatter);
        const clinicalProposal = hasClinicalBase && frontmatter.type === "topic-proposal";
        if (eligiblePaths.has(file.path) || clinicalProposal) frontmatterByPath.set(file.path, frontmatter);
        if (clinicalProposal) clinicalProposalFiles.push(file);
        const ready = checkpoint();
        if (ready === false || (ready !== true && !await ready)) return null;
      }
      if (cancelled()) return null;
      vaultSnapshot = { files, filesByPath, clinicalProposalFiles, frontmatterByPath, generation: requestGeneration };
      this.knowledgeBaseSearchVaultSnapshot = vaultSnapshot;
    }
    const frontmatterByPath = vaultSnapshot?.frontmatterByPath ?? new Map<string, Record<string, unknown>>();

    for (let baseIndex = 0; baseIndex < entries.length; baseIndex += 1) {
      if (cancelled()) return null;
      const entry = entries[baseIndex];
      if (!entry) continue;
      const collectionPaths = options.collectionId !== undefined ? collectionSearchPaths(entry.data, options.collectionId) : null;
      const cached = this.recordsCacheByBase.get(entry.id) ?? this.getInactiveSearchRecords(entry.id);
      const retentionCapacity = Math.max(0, MAX_INACTIVE_SEARCH_CACHED_RECORDS - this.inactiveSearchCachedRecordCount);
      // Active projections are never retained by search; a cache miss beyond
      // the stable working-set budget must stream, not accumulate a second
      // unbounded copy that is rejected only after the entire base is scanned.
      let scannedRecords: VaultRecord[] | null = !cached && entry.id !== activeBaseId && retentionCapacity > 0 ? [] : null;
      const entryFiles: TFile[] = [];
      if (!cached && vaultSnapshot) {
        for (const file of this.filesForSearchEntry(entry, vaultSnapshot)) {
          entryFiles.push(file);
          const ready = checkpoint();
          if (ready === false || (ready !== true && !await ready)) return null;
        }
      }
      const scan: Iterable<VaultRecord | null> = cached ?? this.iterateRecordScanForEntry(entry, entryFiles, frontmatterByPath);
      for (const record of scan) {
        if (record && scannedRecords) {
          if (scannedRecords.length < retentionCapacity) scannedRecords.push(record);
          else scannedRecords = null;
        }
        if (record && (!options.libraryId || record.libraryId === options.libraryId)
          && (!collectionPaths || collectionPaths.has(record.path))
          && (options.availability !== "linked" || !record.isPlaceholder)
          && (options.availability !== "placeholders" || record.isPlaceholder)) collector.consider(baseIndex, record);
        const ready = checkpoint();
        if (ready === false || (ready !== true && !await ready)) return null;
      }
      if (cancelled()) return null;
      if (scannedRecords) this.retainInactiveSearchRecords(entry.id, scannedRecords);
    }
    return cancelled() ? null : collector.finish();
  }

  private getRecordsForEntry(entry: KnowledgeBaseEntry): VaultRecord[] {
    const cached = this.recordsCacheByBase.get(entry.id);
    if (cached) return cached;
    return this.buildRecordsForEntry(entry, this.app.vault.getMarkdownFiles());
  }

  private buildRecordsForEntry(
    entry: KnowledgeBaseEntry,
    files: readonly TFile[],
    frontmatterByPath?: ReadonlyMap<string, Record<string, unknown>>,
  ): VaultRecord[] {
    const records: VaultRecord[] = [];
    for (const record of this.iterateRecordScanForEntry(entry, files, frontmatterByPath)) {
      if (record) records.push(record);
    }
    records.sort(compareVaultRecords);
    this.recordsCacheByBase.set(entry.id, records);
    this.recordsByPathCacheByBase.set(entry.id, new Map(records.map((record) => [record.path, record])));
    return records;
  }

  /**
   * `restrictToPath` narrows the portable-placeholder pass to the one record
   * that a single vault event can change. Every field of a record is derived
   * from its own file plus plugin data, and a placeholder is suppressed only by
   * a record at the identical path, so the restricted scan yields exactly the
   * entry a full scan would have produced for that path.
   */
  private *iterateRecordScanForEntry(
    entry: KnowledgeBaseEntry,
    files: readonly TFile[],
    frontmatterByPath?: ReadonlyMap<string, Record<string, unknown>>,
    restrictToPath?: string,
  ): Generator<VaultRecord | null> {
    const data = entry.data;
    const clinicalMode = data.settings.workspaceMode === "ent-clinical";
    const canMoveAcrossGroups = !clinicalMode || data.settings.allowClinicalVisualGroupMoves;
    const referenced = new Set([...this.referencedPaths(data, entry.id)].map((path) => this.projectPendingRenamePath(path)));
    const proposalFolder = normalizePath(this.projectPendingRenamePath(data.settings.proposalFolder)).replace(/^\/+|\/+$/gu, "");
    const proposalRoot = proposalFolder ? `${proposalFolder}/` : "";
    const settings = data.settings;
    const primaryFolder = this.projectPendingRenamePath(settings.primaryFolder);
    // Membership lookups run once per Markdown file, so exact paths are a set
    // and linked folders are projected once across any pending vault rename.
    const direct = new Set([...this.directIndexPathSet(data)].map((path) => this.projectPendingRenamePath(path)));
    const indexFolderSources = data.indexFolderSources.map((source) => ({
      ...source,
      path: this.projectPendingRenamePath(source.path),
    }));
    const indexFolderSourceRoots = new Set(indexFolderSources.map((source) => source.path));
    const excluded = new Set([...this.excludedPaths(data, entry.id)].map((path) => this.projectPendingRenamePath(path)));
    const projectedIndexGroupByPath = this.projectPendingRenamePathMap(data.indexGroupByPath);
    const projectedDisplayNameByPath = this.projectPendingRenamePathMap(data.displayNameByPath);
    const recordPaths = new Set<string>();
    const portableIdByPath = new Map<string, string>();
    const portableSubjectById = new Map(data.portableIndex.subjects.map((subject) => [subject.id, subject]));
    const portableGroupById = new Map(data.portableIndex.groups.map((group) => [group.id, group]));
    const relinkableSubjectIds = new Set(data.portableIndex.relinkableSubjectIds ?? []);
    // Projecting a library can touch thousands of records. Resolve every
    // subject's outer heading once instead of scanning the complete nested
    // layout for each record (which made large catalogs quadratic).
    const portableLibraryHeadingBySubject = new Map<string, string>();
    const libraries = data.portableIndex.libraries ?? [];
    const libraryById = new Map(libraries.map((library) => [library.id, library]));
    const libraryHeadingKey = (libraryId: string, subjectId: string): string => `${libraryId}\0${subjectId}`;
    for (const library of libraries) {
      for (const heading of data.portableIndex.libraryLayouts?.[library.id] ?? []) {
        // Subjects nested at any depth still map to their OUTER heading title;
        // records deliberately surface the top-level heading, not the leaf.
        forEachLayoutNode([heading], (node) => {
          for (const subjectId of node.subjects) {
            const key = libraryHeadingKey(library.id, subjectId);
            if (!portableLibraryHeadingBySubject.has(key)) portableLibraryHeadingBySubject.set(key, heading.title);
          }
        });
      }
    }
    for (const [subjectId, path] of Object.entries(data.portableIndex.resolvedPathBySubjectId)) {
      const projectedPath = this.projectPendingRenamePath(path);
      if (projectedPath && !portableIdByPath.has(projectedPath)) portableIdByPath.set(projectedPath, subjectId);
    }
    for (const file of files) {
      const linkedGroupingRoot = clinicalMode ? "" : nearestLinkedIndexFolder(file.path, indexFolderSourceRoots);
      let frontmatter = frontmatterByPath?.get(file.path) ?? {};
      if (!frontmatterByPath && clinicalMode) frontmatter = asUnknownRecord(this.app.metadataCache.getFileCache(file)?.frontmatter);
      const identity = this.identityForFile(
        file,
        frontmatter,
        data,
        clinicalMode,
        referenced,
        proposalRoot,
        direct,
        excluded,
        primaryFolder,
        linkedGroupingRoot,
      );
      if (!identity) {
        yield null;
        continue;
      }
      if (!frontmatterByPath && !clinicalMode) frontmatter = asUnknownRecord(this.app.metadataCache.getFileCache(file)?.frontmatter);
      const { kind: detectedKind, role: detectedRole } = identity;
      const portableId = portableIdByPath.get(file.path);
      const portableSubject = portableId ? portableSubjectById.get(portableId) : undefined;
      const portableGroup = portableSubject ? portableGroupById.get(portableSubject.groupId)?.title ?? "" : "";
      // In the ENT preset a native path is the authority for its catalog. A
      // stale or colliding portable identity may organize that native record,
      // but it must never reclassify a clinical topic as a medication (or any
      // other cross-catalog combination). Imported topic placeholders backed
      // by proposals remain the one intentional projection exception below.
      const requestedLibraryId = portableSubject && !portableSubject.indexed ? subjectLibraryId(portableSubject) : null;
      const requestedLibrary = requestedLibraryId ? libraryById.get(requestedLibraryId) : undefined;
      // A custom library is visual-only and may contain any semantic type. A
      // protected system library must still match the native clinical type.
      const portableLibrary = requestedLibrary
        && (!clinicalMode || requestedLibrary.sourceKind === null || requestedLibrary.sourceKind === detectedKind)
        ? requestedLibrary
        : undefined;
      const nativeLibrary = clinicalMode && detectedRole === "library"
        ? libraries.find((library) => library.sourceKind === detectedKind)
        : undefined;
      // Native clinical Library sources stay in their protected catalog even
      // when stale data claims they are indexed. A valid custom Library can
      // still provide a visual placement without changing source semantics.
      const effectiveLibrary = portableLibrary ?? nativeLibrary;
      const portableLibraryId = effectiveLibrary?.id ?? null;
      const portableLibraryHeading = portableId && portableLibraryId
        ? portableLibraryHeadingBySubject.get(libraryHeadingKey(portableLibraryId, portableId)) ?? ""
        : "";
      const portableLibraryInGeneric = !clinicalMode && portableLibraryId !== null;
      const role = portableLibraryInGeneric ? "library" : detectedRole;
      const genericExplicitIndexMembership = !clinicalMode
        && (direct.has(file.path) || (Boolean(linkedGroupingRoot) && !excluded.has(file.path)));
      const entDomains = asStringList(frontmatter.ent_domains);
      const titleFallback = file.basename.replace(/^(Procedure|Drug|Syndrome)\s*-\s*/i, "");
      const configuredGroup = asStringList(frontmatter[settings.groupProperty])[0] ?? "";
      const visualGroup = canMoveAcrossGroups ? asText(projectedIndexGroupByPath.get(file.path)) : "";
      const configuredIdValue = frontmatter[settings.idProperty];
      const configuredId = typeof configuredIdValue === "number" ? String(configuredIdValue) : asText(configuredIdValue);
      const genericGroupingRoot = primaryFolder && pathIsInsideFolder(file.path, primaryFolder)
        ? primaryFolder
        : linkedGroupingRoot;
      const genericFolderFallback = file.parent?.isRoot() ? "Ungrouped" : file.parent?.name || "Ungrouped";
      const sourceDomain = detectedRole === "proposal"
        ? asText(frontmatter.proposed_domain, settings.inboxLabel)
        : detectedKind === "topic"
          ? configuredGroup || (clinicalMode
            ? asText(frontmatter.domain, cleanDomainFolder(file.path))
            : genericGroupingRoot
              ? configuredGroupFromIndexRoot(file.path, genericGroupingRoot, genericFolderFallback)
              : genericFolderFallback)
          : detectedKind === "procedure"
            ? asText(frontmatter.domain, "Procedures")
            : detectedKind === "medication"
              ? entDomains[0] || "Medications"
              : detectedKind === "syndrome"
                ? entDomains[0] || asText(frontmatter.syndrome_group, "Syndromes")
                : asText(frontmatter.domain, file.parent?.path || "Vault notes");
      const domain = portableLibraryId
        ? portableLibraryHeading || portableGroup || sourceDomain
        : detectedKind === "topic"
          ? visualGroup || asText(data.indexGroupAliases[sourceDomain], sourceDomain)
          : sourceDomain;
      // A clinical proposal can safely back an imported index subject while it
      // awaits promotion. Project that one record into both the Inbox (by role)
      // and the index (by kind/portableIndexed) without changing the Markdown.
      const proposalBacksIndexedSubject = detectedKind === "proposal"
        && portableSubject?.recordKind === "topic"
        && portableSubject.indexed;
      const sourceIndexEligible = detectedKind === "topic" || proposalBacksIndexedSubject;
      const portableMembershipApplies = Boolean(portableSubject && (
        portableSubject.indexed
          ? !clinicalMode || sourceIndexEligible
          : portableLibrary
            || requestedLibraryId === null && (!clinicalMode
              || portableSubject.recordKind === detectedKind
              || (portableSubject.recordKind === "topic" && detectedKind === "proposal"))
      ));
      const projectedPortableIndexed = portableSubject
        ? clinicalMode
          ? portableMembershipApplies
            ? Boolean(portableSubject.indexed && !portableLibraryId)
            : portableSubject.indexed ? false : undefined
          : portableLibraryId
            ? false
            : genericExplicitIndexMembership
        : clinicalMode && detectedKind === "topic" && excluded.has(file.path) ? false : undefined;
      const kind: RecordKind = proposalBacksIndexedSubject
        ? "topic"
        : clinicalMode ? detectedKind : portableSubject?.recordKind ?? detectedKind;
      const sourceTitle = asText(frontmatter.title, asText(frontmatter.canonical_name, titleFallback));
      const displayTitle = asText(projectedDisplayNameByPath.get(file.path));
      const aliases = asStringList(frontmatter.aliases);
      if (displayTitle && sourceTitle && displayTitle !== sourceTitle && !aliases.includes(sourceTitle)) aliases.push(sourceTitle);
      const record: VaultRecord = {
        path: file.path,
        title: displayTitle || sourceTitle,
        ...(displayTitle ? { sourceTitle } : {}),
        kind,
        role,
        curriculumId: configuredId || (clinicalMode ? asText(frontmatter.curriculum_id) : ""),
        domain,
        topicKind: asText(frontmatter.topic_kind, asText(frontmatter.type, asText(frontmatter.approach, role === "vault-note" ? "note" : kind))),
        priority: asText(frontmatter.priority),
        reviewStatus: asText(frontmatter.review_status),
        synthesisStatus: asText(frontmatter.synthesis_status, asText(frontmatter.procedure_status)),
        autoresearchStatus: asText(frontmatter.autoresearch_status),
        safetyCritical: frontmatter.safety_critical === true,
        sourceCount: Array.isArray(frontmatter.sources) ? frontmatter.sources.length : 0,
        aliases,
        relatedTopics: asStringList(frontmatter.related_topics),
        parentTopic: role === "proposal"
          ? (clinicalMode ? asText(frontmatter.proposed_parent) : asText(frontmatter[settings.parentProperty]))
          : asText(frontmatter[settings.parentProperty], clinicalMode ? asText(frontmatter.parent_topic) : ""),
        imageStatus: asText(frontmatter.image_status),
        doseStatus: asText(frontmatter.dose_status),
        sourceCoverage: asText(frontmatter.source_coverage),
        folderOrder: kind === "topic" ? this.indexGroupSortKey(data, domain, file.path, primaryFolder) : role === "proposal" ? "00" : "99",
        mtime: file.stat.mtime,
        aiLock: frontmatter.ai_lock === true,
        ...(portableId ? { portableId } : {}),
        ...(portableLibraryId ? { libraryId: portableLibraryId } : {}),
        ...(projectedPortableIndexed !== undefined ? { portableIndexed: projectedPortableIndexed } : {}),
        ...(portableId && relinkableSubjectIds.has(portableId) ? { portableRelinkable: true } : {}),
      };
      recordPaths.add(record.path);
      yield record;
    }
    for (const subject of data.portableIndex.subjects) {
      const resolvedPath = this.projectPendingRenamePath(data.portableIndex.resolvedPathBySubjectId[subject.id] || "");
      if (resolvedPath && recordPaths.has(resolvedPath)) {
        yield null;
        continue;
      }
      const path = resolvedPath || portablePlaceholderPath(subject.id);
      // A subject at another path can neither create nor suppress the single
      // record being rebuilt, so a restricted scan skips it without yielding.
      if (restrictToPath !== undefined && path !== restrictToPath) continue;
      if (recordPaths.has(path)) {
        yield null;
        continue;
      }
      const sourceGroup = portableGroupById.get(subject.groupId)?.title || "Ungrouped";
      const invalidClinicalIndexPlaceholder = clinicalMode && subject.indexed && subject.recordKind !== "topic";
      const requestedPlaceholderLibraryId = subject.indexed ? null : subjectLibraryId(subject);
      const activePlaceholderLibraryId = requestedPlaceholderLibraryId && libraryById.has(requestedPlaceholderLibraryId)
        ? requestedPlaceholderLibraryId
        : null;
      const libraryId = invalidClinicalIndexPlaceholder && isLibraryKind(subject.recordKind)
        ? BUILTIN_LIBRARY_IDS[subject.recordKind]
        : clinicalMode
          ? subject.indexed ? null : requestedPlaceholderLibraryId
          : activePlaceholderLibraryId;
      const libraryHeading = libraryId
        ? portableLibraryHeadingBySubject.get(libraryHeadingKey(libraryId, subject.id)) ?? ""
        : "";
      const domain = libraryHeading || (canMoveAcrossGroups ? asText(projectedIndexGroupByPath.get(path)) : "")
        || asText(data.indexGroupAliases[sourceGroup], sourceGroup);
      const displayTitle = asText(projectedDisplayNameByPath.get(path));
      const record: VaultRecord = {
        path,
        title: displayTitle || subject.title,
        ...(displayTitle ? { sourceTitle: subject.title } : {}),
        kind: subject.recordKind,
        role: "placeholder",
        curriculumId: subject.configuredId,
        domain,
        topicKind: subject.recordKind,
        priority: "",
        reviewStatus: "unverified",
        synthesisStatus: "",
        autoresearchStatus: "",
        safetyCritical: false,
        sourceCount: 0,
        aliases: [],
        relatedTopics: [],
        parentTopic: "",
        imageStatus: "",
        doseStatus: "",
        sourceCoverage: "",
        folderOrder: this.indexGroupSortKey(data, domain, path, primaryFolder),
        mtime: 0,
        aiLock: false,
        portableId: subject.id,
        ...(libraryId ? { libraryId } : {}),
        isPlaceholder: true,
        portableIndexed: clinicalMode
          ? invalidClinicalIndexPlaceholder ? false : subject.indexed
          : libraryId ? false : direct.has(path),
      };
      recordPaths.add(path);
      yield record;
    }
  }

  private identityForFile(
    file: TFile,
    frontmatter: Record<string, unknown>,
    data: PluginData,
    clinicalMode: boolean,
    referenced: Set<string>,
    proposalRoot: string,
    direct: Set<string>,
    excluded: Set<string>,
    primaryFolder = data.settings.primaryFolder,
    linkedIndexFolderRoot?: string,
  ): { kind: RecordKind; role: RecordRole } | null {
    if (!clinicalMode && direct.has(file.path)) return { kind: "topic", role: "canonical" };
    const suppliedByLinkedFolder = !clinicalMode && (linkedIndexFolderRoot === undefined
      ? pathIsInIndexFolderSources(file.path, data.indexFolderSources)
      : Boolean(linkedIndexFolderRoot));
    if (suppliedByLinkedFolder) {
      if (excluded.has(file.path)) {
        return referenced.has(file.path) ? { kind: "note", role: "vault-note" } : null;
      }
      return { kind: "topic", role: "canonical" };
    }
    if ((proposalRoot && file.path.startsWith(proposalRoot)) || (clinicalMode && frontmatter.type === "topic-proposal")) return { kind: "proposal", role: "proposal" };
    if (clinicalMode && pathIsInsideFolder(file.path, primaryFolder)) {
      // An explicitly hidden native topic should disappear from this base's
      // record/search catalog unless another plugin feature still references
      // it (collection, pin, queue, or portable custom-Library identity).
      // Referenced records keep their source-derived topic semantics below.
      if (excluded.has(file.path) && !referenced.has(file.path)) return null;
      // Hidden membership and custom-Library placement are plugin state, not
      // source semantics. Keep the native ENT kind/role stable and let the
      // projected membership flag decide whether this topic enters the Index.
      return asText(frontmatter[data.settings.idProperty], asText(frontmatter.curriculum_id))
        ? { kind: "topic", role: "canonical" }
        : { kind: "topic", role: "supporting" };
    }
    if (clinicalMode) {
      const source = CLINICAL_LIBRARY_SOURCES.find((candidate) => file.path.startsWith(candidate.root)
        && file.basename.startsWith(candidate.prefix));
      if (source) return { kind: source.kind, role: "library" };
    }
    return referenced.has(file.path) ? { kind: "note", role: "vault-note" } : null;
  }

  private removePortableSubjectsFromLibraryLayouts(subjectIds: ReadonlySet<string>): void {
    if (subjectIds.size === 0) return;
    for (const layout of Object.values(this.data.portableIndex.libraryLayouts ?? {})) {
      forEachLayoutNode(layout, (node) => {
        node.subjects = node.subjects.filter((candidate) => !subjectIds.has(candidate));
      });
    }
  }

  private removePortableSubjectFromLibraryLayouts(subjectId: string): void {
    this.removePortableSubjectsFromLibraryLayouts(new Set([subjectId]));
  }

  private replacePortableSubjectInLibraryLayouts(oldSubjectId: string, subjectId: string): void {
    if (oldSubjectId === subjectId) return;
    const subject = this.getPortableSubject(subjectId);
    const targetLibraryId = subject ? subjectLibraryId(subject) : null;
    let survivorAlreadyInTarget = false;
    if (targetLibraryId !== null) {
      forEachLayoutNode(this.data.portableIndex.libraryLayouts?.[targetLibraryId] ?? [], (node) => {
        survivorAlreadyInTarget ||= node.subjects.includes(subjectId);
      });
    }
    const targetAlreadyContainsSurvivor = survivorAlreadyInTarget;
    for (const [libraryId, layout] of Object.entries(this.data.portableIndex.libraryLayouts ?? {})) {
      let survivorPlaced = false;
      const replace = (subjects: string[]): string[] => {
        const next: string[] = [];
        for (const candidate of subjects) {
          if (libraryId !== targetLibraryId) {
            if (candidate !== oldSubjectId && candidate !== subjectId) next.push(candidate);
            continue;
          }
          if (targetAlreadyContainsSurvivor && candidate === oldSubjectId) continue;
          if (candidate !== oldSubjectId && candidate !== subjectId) {
            next.push(candidate);
            continue;
          }
          if (survivorPlaced) continue;
          survivorPlaced = true;
          next.push(subjectId);
        }
        return next;
      };
      forEachLayoutNode(layout, (node) => { node.subjects = replace(node.subjects); });
    }
  }

  /**
   * Path → record for the active projection. Bulk operations resolve hundreds
   * of paths inside one synchronous transaction, so they take this map once
   * instead of running a linear `find` per item.
   */
  private activeRecordsByPath(): ReadonlyMap<string, VaultRecord> {
    const records = this.getRecords();
    const byPath = this.recordsByPathCacheByBase.get(this.store.activeBaseId);
    // Paths are unique within a projection, so an equal size is a sufficient
    // check that the index still describes exactly these records.
    if (byPath && byPath.size === records.length) return byPath;
    return new Map(records.map((record) => [record.path, record]));
  }

  getRecord(path: string): VaultRecord | null { return this.activeRecordsByPath().get(path) ?? null; }
  getPortableSubject(subjectId: string) { return this.data.portableIndex.subjects.find((subject) => subject.id === subjectId) ?? null; }
  getPortableSubjectPath(subjectId: string): string { return portableSubjectPath(this.data, subjectId); }

  private cleanQuickEntryLabel(value: string, label: string): string {
    const clean = value.normalize("NFC").trim();
    if (!clean) throw new Error(`Enter a ${label}.`);
    if (clean.length > 1_000) throw new Error(`Keep the ${label} to 1,000 characters or fewer.`);
    if (/[\p{Cc}\p{Cf}]/u.test(clean) || /[\u202A-\u202E\u2066-\u2069]/u.test(clean)) {
      throw new Error(`The ${label} contains an unsupported control character.`);
    }
    return clean;
  }

  /** Create a stable, possibly empty visual Index group without touching Markdown. */
  async createQuickEntryIndexGroup(title: string): Promise<string> {
    const cleanTitle = this.cleanQuickEntryLabel(title, this.data.settings.groupLabel.toLocaleLowerCase());
    if (this.getIndexGroups().some((candidate) => this.normalizedOrganizationLabel(candidate) === this.normalizedOrganizationLabel(cleanTitle))) {
      throw new Error(`${cleanTitle} already exists.`);
    }
    await this.mutate(`Create visual group “${cleanTitle}”`, () => {
      this.data.indexGroupOrder.push(cleanTitle);
      registerPortableGroup(this.data, cleanTitle);
      this.data.activeTab = "curriculum";
    }, { includePortableIndex: true, includeActiveTab: true, requireUndo: true });
    return cleanTitle;
  }

  /**
   * Create an unresolved portable Index subject. The path is the plugin's
   * established placeholder identity; no vault file is created or fabricated.
   */
  async createQuickEntryPlaceholder(input: QuickEntryPlaceholderInput): Promise<string> {
    const title = this.cleanQuickEntryLabel(input.title, "subject name");
    const requestedGroup = this.cleanQuickEntryLabel(input.group, this.data.settings.groupLabel.toLocaleLowerCase());
    const parent = input.parentPath ? this.getRecord(input.parentPath) : null;
    if (input.parentPath && (!parent || !recordBelongsToIndex(parent, this.isClinicalMode()))) {
      throw new Error("Choose an indexed parent subject that is still available.");
    }
    if (parent && this.normalizedOrganizationLabel(parent.domain) !== this.normalizedOrganizationLabel(requestedGroup)) {
      throw new Error(`A subheading must stay in its parent’s ${this.data.settings.groupLabel.toLocaleLowerCase()} (${parent.domain}).`);
    }
    let subjectId = makeId("subject");
    while (this.getPortableSubject(subjectId)) subjectId = makeId("subject");
    const path = portablePlaceholderPath(subjectId);
    await this.mutate(`Create placeholder subject “${title}”`, () => {
      const group = registerPortableGroup(this.data, requestedGroup);
      if (!this.data.indexGroupOrder.some((candidate) => this.normalizedOrganizationLabel(candidate) === this.normalizedOrganizationLabel(group.title))) {
        this.data.indexGroupOrder.push(group.title);
      }
      const parentSubject = parent?.portableId ? this.getPortableSubject(parent.portableId) : null;
      this.data.portableIndex.subjects.push({
        id: subjectId,
        title,
        groupId: group.id,
        parentId: parentSubject?.id ?? null,
        order: this.data.portableIndex.subjects.length,
        indexed: true,
        configuredId: "",
        recordKind: "topic",
      });
      this.setDirectIndexMembershipState(path, true);
      const parentPath = parent?.path ?? null;
      this.data.curriculumVisual.parentByPath[path] = parentPath;
      const container = curriculumContainerKey(group.title, parentPath);
      const siblings = (this.data.curriculumVisual.orderByContainer[container] ?? []).filter((candidate) => candidate !== path);
      this.data.curriculumVisual.orderByContainer[container] = [...siblings, path];
      this.data.activeTab = "curriculum";
      this.data.selectedPath = path;
    }, { includePortableIndex: true, includeActiveTab: true, requireUndo: true });
    return path;
  }

  async createQuickEntryCollectionHeading(title: string): Promise<string> {
    const cleanTitle = this.cleanQuickEntryLabel(title, "collection heading");
    let id = makeId("collection");
    while (this.data.collections.some((heading) => heading.id === id)) id = makeId("collection");
    await this.mutate(`Create collection “${cleanTitle}”`, () => {
      this.data.collections.push({ id, title: cleanTitle, collapsed: false, subjects: [], subheadings: [] });
      this.data.activeTab = "collections";
    }, { includeActiveTab: true, requireUndo: true });
    return id;
  }

  /**
   * Create a collection subheading under the heading itself or, when
   * parentSubheadingId names a nested node at any depth, under that node.
   * Creation respects MAX_LAYOUT_DEPTH counting the heading as level 1.
   */
  async createQuickEntryCollectionSubheading(headingId: string, title: string, parentSubheadingId?: string): Promise<string> {
    const cleanTitle = this.cleanQuickEntryLabel(title, "collection subheading");
    let id = makeId("subheading");
    while (layoutNodeIdExists(this.data.collections, id)) id = makeId("subheading");
    await this.mutate(`Create collection subheading “${cleanTitle}”`, () => {
      const heading = this.data.collections.find((candidate) => candidate.id === headingId);
      if (!heading) throw new Error("That collection heading is no longer available.");
      const chain = parentSubheadingId ? findSubheadingChain(heading.subheadings, parentSubheadingId) : null;
      if (parentSubheadingId && !chain) throw new Error("That parent subheading is no longer available.");
      // The heading is level 1, so a parent chain of length n sits at depth n + 1.
      if (chain && chain.length + 2 > MAX_LAYOUT_DEPTH) {
        throw new Error(`That subheading is already at the maximum nesting depth (${MAX_LAYOUT_DEPTH} levels including the heading), so it cannot contain new subheadings.`);
      }
      const parent = chain?.[chain.length - 1];
      if (parent) (parent.subheadings ??= []).push({ id, title: cleanTitle, collapsed: false, subjects: [] });
      else heading.subheadings.push({ id, title: cleanTitle, collapsed: false, subjects: [] });
      heading.collapsed = false;
      for (const ancestor of chain ?? []) ancestor.collapsed = false;
      this.data.activeTab = "collections";
    }, { includeActiveTab: true, requireUndo: true });
    return id;
  }

  async createQuickEntryLibraryHeading(libraryId: string, title: string): Promise<string> {
    const library = this.requireLibrary(libraryId, false);
    const cleanTitle = this.cleanQuickEntryLabel(title, `${library.singularName.toLocaleLowerCase()} heading`);
    const layout = this.data.portableIndex.libraryLayouts[libraryId] ??= [];
    let id = makeId(`library-${libraryId}`);
    while (layout.some((heading) => heading.id === id)) id = makeId(`library-${libraryId}`);
    await this.mutate(`Create ${library.singularName.toLocaleLowerCase()} heading “${cleanTitle}”`, () => {
      this.requireLibrary(libraryId, false);
      (this.data.portableIndex.libraryLayouts[libraryId] ??= []).push({
        id,
        title: cleanTitle,
        collapsed: false,
        subjects: [],
        subheadings: [],
      });
      this.data.activeTab = libraryTabId(libraryId);
    }, { includePortableIndex: true, includeActiveTab: true, requireUndo: true });
    return id;
  }

  /**
   * Create a library subheading under the heading itself or, when
   * parentSubheadingId names a nested node at any depth, under that node.
   * Creation respects MAX_LAYOUT_DEPTH counting the heading as level 1.
   */
  async createQuickEntryLibrarySubheading(libraryId: string, headingId: string, title: string, parentSubheadingId?: string): Promise<string> {
    const library = this.requireLibrary(libraryId, false);
    const cleanTitle = this.cleanQuickEntryLabel(title, "library subheading");
    const layout = this.data.portableIndex.libraryLayouts[libraryId] ??= [];
    let id = makeId(`library-${libraryId}-subheading`);
    while (layoutNodeIdExists(layout, id)) id = makeId(`library-${libraryId}-subheading`);
    await this.mutate(`Create ${library.singularName.toLocaleLowerCase()} subheading “${cleanTitle}”`, () => {
      this.requireLibrary(libraryId, false);
      const heading = (this.data.portableIndex.libraryLayouts[libraryId] ?? []).find((candidate) => candidate.id === headingId);
      if (!heading) throw new Error("That library heading is no longer available.");
      const chain = parentSubheadingId ? findSubheadingChain(heading.subheadings, parentSubheadingId) : null;
      if (parentSubheadingId && !chain) throw new Error("That parent subheading is no longer available.");
      // The heading is level 1, so a parent chain of length n sits at depth n + 1.
      if (chain && chain.length + 2 > MAX_LAYOUT_DEPTH) {
        throw new Error(`That subheading is already at the maximum nesting depth (${MAX_LAYOUT_DEPTH} levels including the heading), so it cannot contain new subheadings.`);
      }
      const parent = chain?.[chain.length - 1];
      if (parent) (parent.subheadings ??= []).push({ id, title: cleanTitle, collapsed: false, subjects: [] });
      else heading.subheadings.push({ id, title: cleanTitle, collapsed: false, subjects: [] });
      heading.collapsed = false;
      for (const ancestor of chain ?? []) ancestor.collapsed = false;
      this.data.activeTab = libraryTabId(libraryId);
    }, { includePortableIndex: true, includeActiveTab: true, requireUndo: true });
    return id;
  }

  async renameRecordDisplay(path: string, title: string): Promise<void> {
    const record = this.getRecord(path);
    if (!record) throw new Error("That subject is no longer available.");
    const cleanTitle = title.trim();
    if (!cleanTitle) throw new Error("Enter a display name.");
    const renamePortablePlaceholder = Boolean(record.isPlaceholder && record.portableId);
    await this.mutate(`Rename display label for “${record.title}”`, () => {
      if (renamePortablePlaceholder && record.portableId) {
        const subject = this.getPortableSubject(record.portableId);
        if (!subject) throw new Error("That imported subject is no longer available.");
        subject.title = cleanTitle;
        delete this.data.displayNameByPath[path];
      } else {
        this.data.displayNameByPath[path] = cleanTitle;
      }
      this.data.selectedPath = path;
      this.invalidateRecordCache();
    }, { includePortableIndex: renamePortablePlaceholder });
  }

  async resetRecordDisplay(path: string): Promise<void> {
    const record = this.getRecord(path);
    if (!record || !this.data.displayNameByPath[path]) return;
    const sourceTitle = record.sourceTitle || record.title;
    await this.mutate(`Reset display label for “${record.title}”`, () => {
      delete this.data.displayNameByPath[path];
      this.invalidateRecordCache();
    });
    new Notice(`Restored the source label “${sourceTitle}”. The Markdown note was not changed.`);
  }

  private defaultLibraryHeadingTitle(libraryId: string): string {
    return this.requireLibrary(libraryId).name;
  }

  private ensureLibraryHeading(libraryId: string, target: CatalogPlacementTarget): LayoutHeading {
    const library = this.requireLibrary(libraryId, false);
    this.data.portableIndex.libraryLayouts[libraryId] ??= [];
    const layout = this.data.portableIndex.libraryLayouts[libraryId];
    let heading = target.headingId
      ? layout.find((candidate) => candidate.id === target.headingId)
      : undefined;
    if (target.headingId && !heading) throw new Error("That library heading is no longer available.");
    if (!heading && target.subheadingId) {
      // The owning top-level heading of a deep subheading target is resolved
      // by recursive containment; node ids are layout-global unique.
      heading = layout.find((candidate) => Boolean(findSubheadingAtAnyDepth(candidate.subheadings, target.subheadingId ?? "")));
      if (!heading) throw new Error("That library subheading is no longer available.");
    }
    const requestedTitle = target.headingTitle?.trim() || library.name;
    if (!heading) {
      const normalizedTitle = this.normalizedOrganizationLabel(requestedTitle);
      heading = layout.find((candidate) => this.normalizedOrganizationLabel(candidate.title) === normalizedTitle);
    }
    if (!heading) {
      let id = makeId(`${libraryId}-heading`);
      while (layoutNodeIdExists(layout, id)) id = makeId(`${libraryId}-heading`);
      heading = { id, title: requestedTitle, collapsed: false, subjects: [], subheadings: [] };
      layout.push(heading);
    }
    if (target.subheadingId && !findSubheadingAtAnyDepth(heading.subheadings, target.subheadingId)) {
      throw new Error("That library subheading does not belong to the selected heading.");
    }
    return heading;
  }

  private ensureCatalogPortableGroup(libraryId: string, title: string): string {
    return ensureLibraryCatalogGroup(this.data, libraryId, title);
  }

  private ensureTopicPortableGroup(title: string): string {
    const cleanTitle = title.trim() || "Ungrouped";
    const nonTopicGroupIds = new Set(this.data.portableIndex.subjects
      .filter((subject) => !subject.indexed)
      .map((subject) => subject.groupId));
    const normalizedTitle = this.normalizedOrganizationLabel(cleanTitle);
    const existing = this.data.portableIndex.groups.find((group) => !nonTopicGroupIds.has(group.id)
      && this.normalizedOrganizationLabel(group.title) === normalizedTitle);
    if (existing) return existing.id;
    let id = makeId("group");
    while (this.data.portableIndex.groups.some((group) => group.id === id)) id = makeId("group");
    this.data.portableIndex.groups.push({ id, title: cleanTitle, order: this.data.portableIndex.groups.length });
    return id;
  }

  private placePortableSubjectInLibrary(subjectId: string, libraryId: string, target: CatalogPlacementTarget): LayoutHeading {
    this.removePortableSubjectFromLibraryLayouts(subjectId);
    const heading = this.ensureLibraryHeading(libraryId, target);
    const subheadingChain = target.subheadingId
      ? findSubheadingChain(heading.subheadings, target.subheadingId)
      : null;
    const subheading = subheadingChain?.[subheadingChain.length - 1];
    if (target.subheadingId && !subheading) throw new Error("That library subheading is no longer available.");
    (subheading?.subjects ?? heading.subjects).push(subjectId);
    // The assignment selects this record and routes back to its Library. Keep
    // the exact destination reachable so a newly created or moved note is not
    // hidden behind a collapsed ancestor when the refreshed view opens.
    heading.collapsed = false;
    for (const ancestor of subheadingChain ?? []) ancestor.collapsed = false;
    return heading;
  }

  private detachPortableTopicChildren(subjectId: string, path: string): void {
    for (const candidate of this.data.portableIndex.subjects) {
      if (candidate.parentId !== subjectId) continue;
      candidate.parentId = null;
      this.data.curriculumVisual.parentByPath[portableSubjectPath(this.data, candidate.id)] = null;
    }
    for (const [childPath, parentPath] of Object.entries(this.data.curriculumVisual.parentByPath)) {
      if (parentPath === path) this.data.curriculumVisual.parentByPath[childPath] = null;
    }
    delete this.data.curriculumVisual.orderByContainer[`parent:${path}`];
  }

  /**
   * Assign one Markdown note or unresolved portable subject to the topic index
   * or a visual library catalog. This changes plugin data only; source Markdown
   * paths, frontmatter, content, aliases, collections, pins, and Next remain intact.
   */
  async assignRecordToCatalog(
    path: string,
    kind: "topic" | LibraryKind,
    target: CatalogPlacementTarget = {},
  ): Promise<void> {
    return kind === "topic"
      ? this.assignRecordToDestination(path, null, target)
      : this.assignRecordToDestination(path, kind, target, kind);
  }

  async assignRecordToLibrary(
    path: string,
    libraryId: string,
    target: CatalogPlacementTarget = {},
  ): Promise<void> {
    return this.assignRecordToDestination(path, libraryId, target);
  }

  /** Guarded touch/pen placement that preserves the current browsing route. */
  async moveLibraryRecordVisually(
    path: string,
    libraryId: string,
    source: LibraryVisualMembership | null,
    destination: LibraryVisualMembership,
    anchorSubjectId: string | null,
    position: "before" | "inside" | "after",
    assertCurrent: () => void,
  ): Promise<void> {
    assertCurrent();
    const request = {
      path, libraryId, source: source ? { ...source } : null,
      destination: { ...destination }, anchorSubjectId, position,
    };
    await this.mutate("Move record within library", () => {
      assertCurrent();
      applyLibraryVisualMove(this.data, this.getRecord(path), request);
    }, { includePortableIndex: true, requireUndo: true });
  }

  private async assignRecordToDestination(
    path: string,
    libraryId: string | null,
    target: CatalogPlacementTarget,
    legacyBuiltinKind: LibraryKind | null = null,
  ): Promise<void> {
    this.assertDataWritable();
    const existingDestination = libraryId ? this.getLibrary(libraryId) : null;
    const pendingBuiltin = libraryId && !existingDestination && legacyBuiltinKind === libraryId
      ? BUILTIN_LIBRARY_DEFINITIONS.find((library) => library.id === libraryId) ?? null
      : null;
    const destinationLibrary = existingDestination ?? pendingBuiltin;
    if (libraryId && !destinationLibrary) throw new Error("That library is no longer available.");
    if (destinationLibrary && destinationLibrary.archivedAt !== null) {
      throw new Error("That library is archived. Restore it before adding records.");
    }
    if (pendingBuiltin && (this.data.portableIndex.libraries ?? []).length >= MAX_LIBRARIES) {
      throw new Error(`A knowledge base can contain at most ${MAX_LIBRARIES} libraries.`);
    }
    const placeholderId = portableSubjectIdFromPath(path);
    const file = placeholderId ? null : this.app.vault.getAbstractFileByPath(path);
    if (!placeholderId && (!(file instanceof TFile) || file.extension.toLowerCase() !== "md")) {
      throw new Error("Choose an existing Markdown note or portable placeholder.");
    }
    if (file instanceof TFile && isImmutableSourcePath(file.path)) {
      throw new Error("Immutable source-book files cannot be assigned to a knowledge catalog.");
    }
    if (!destinationLibrary) {
      const indexDestinationError = this.getRecordIndexDestinationError(path);
      if (indexDestinationError) throw new Error(indexDestinationError);
    }
    const owners = placeholderId
      ? [placeholderId]
      : Object.entries(this.data.portableIndex.resolvedPathBySubjectId)
        .filter(([, resolvedPath]) => resolvedPath === path)
        .map(([subjectId]) => subjectId);
    if (owners.length > 1) throw new Error("That Markdown note has more than one portable identity. Repair the duplicate path owner before moving it.");
    const existingSubjectId = owners[0] ?? "";
    const existingSubject = existingSubjectId ? this.getPortableSubject(existingSubjectId) : null;
    if (placeholderId && !existingSubject) throw new Error("That portable subject is no longer available.");

    const record = this.getRecord(path);
    const frontmatter = file instanceof TFile
      ? asUnknownRecord(this.app.metadataCache.getFileCache(file)?.frontmatter)
      : {};
    let detectedKind: RecordKind = existingSubject?.recordKind ?? record?.kind ?? "note";
    if (this.isClinicalMode()) {
      detectedKind = this.clinicalIndexClassification(
        path,
        existingSubject,
        detectedKind,
      ).kind;
    }
    if (this.isClinicalMode() && destinationLibrary?.sourceKind && detectedKind !== destinationLibrary.sourceKind) {
      throw new Error(`Clinical source classification is fixed: this ${detectedKind} record cannot be placed in the built-in ${destinationLibrary.name} library.`);
    }

    const sourceTitle = existingSubject?.title
      || record?.title
      || asText(frontmatter.title, asText(frontmatter.canonical_name, file instanceof TFile ? file.basename : "Untitled subject"));
    const configuredId = existingSubject?.configuredId
      || record?.curriculumId
      || asText(frontmatter[this.data.settings.idProperty]);
    const newSubjectId = existingSubjectId || makeId("subject");
    const wasIndexed = existingSubject?.indexed === true
      || Boolean(record && recordBelongsToIndex(record, this.isClinicalMode()));
    const topicGroupTitle = target.headingTitle?.trim()
      || (file instanceof TFile ? this.suggestedIndexGroup(file) : "Ungrouped");
    const destinationLabel = destinationLibrary?.name ?? "the knowledge index";

    await this.mutate(`Move “${sourceTitle}” to ${destinationLabel}`, () => {
      if (pendingBuiltin && !this.getLibrary(pendingBuiltin.id)) {
        if (this.libraryDefinitions().length >= MAX_LIBRARIES) {
          throw new Error(`A knowledge base can contain at most ${MAX_LIBRARIES} libraries.`);
        }
        const order = this.libraryDefinitions().reduce((maximum, library) => Math.max(maximum, library.order), -1) + 1;
        this.libraryDefinitions().push({ ...pendingBuiltin, order, archivedAt: null });
        this.data.portableIndex.libraryLayouts[pendingBuiltin.id] ??= [];
      }
      const currentLibrary = libraryId ? this.requireLibrary(libraryId, false) : null;
      let subject = existingSubjectId ? this.getPortableSubject(existingSubjectId) : null;
      if (!subject) {
        const initialGroupId = !currentLibrary
          ? this.ensureTopicPortableGroup(topicGroupTitle)
          : this.ensureCatalogPortableGroup(currentLibrary.id, target.headingTitle?.trim() || currentLibrary.name);
        const semanticKind: RecordKind = currentLibrary?.sourceKind
          ? currentLibrary.sourceKind
          : detectedKind === "note" && !currentLibrary ? "topic" : detectedKind;
        subject = {
          id: newSubjectId,
          title: sourceTitle,
          groupId: initialGroupId,
          parentId: null,
          order: this.data.portableIndex.subjects.length,
          indexed: !currentLibrary,
          configuredId,
          recordKind: semanticKind,
          ...(currentLibrary ? { libraryId: currentLibrary.id } : {}),
        };
        this.data.portableIndex.subjects.push(subject);
        if (file instanceof TFile) this.data.portableIndex.resolvedPathBySubjectId[subject.id] = file.path;
      }

      if (!currentLibrary) {
        this.removePortableSubjectFromLibraryLayouts(subject.id);
        subject.indexed = true;
        delete subject.libraryId;
        subject.parentId = null;
        subject.groupId = this.ensureTopicPortableGroup(topicGroupTitle);
        this.setDirectIndexMembershipState(path, true);
        this.data.indexGroupByPath[path] = topicGroupTitle;
        resetCurriculumVisualPath(this.data.curriculumVisual, path);
      } else {
        if (wasIndexed) this.detachPortableTopicChildren(subject.id, path);
        const heading = this.placePortableSubjectInLibrary(subject.id, currentLibrary.id, target);
        const catalogGroupId = this.ensureCatalogPortableGroup(currentLibrary.id, heading.title);
        // System libraries retain their clinical semantics. Custom libraries
        // are visual containers and never rewrite a subject's semantic type.
        if (!this.isClinicalMode() && currentLibrary.sourceKind) subject.recordKind = currentLibrary.sourceKind;
        subject.indexed = false;
        subject.libraryId = currentLibrary.id;
        subject.parentId = null;
        subject.groupId = catalogGroupId;
        this.setDirectIndexMembershipState(path, false);
        delete this.data.indexGroupByPath[path];
        resetCurriculumVisualPath(this.data.curriculumVisual, path);
      }
      this.data.selectedPath = path;
      this.data.activeTab = currentLibrary ? libraryTabId(currentLibrary.id) : "curriculum";
      this.dedupeActiveOrganizationPaths();
    }, { includePortableIndex: true, requireUndo: true });
  }

  async removeRecordFromCatalog(path: string): Promise<void> {
    return this.removeRecordFromLibrary(path);
  }

  async removeRecordFromLibrary(path: string): Promise<void> {
    const record = this.getRecord(path);
    if (!record?.portableId || !record.libraryId) throw new Error("That record has no editable library placement.");
    await this.mutate(`Remove visual library placement for “${record.title}”`, () => {
      const subject = this.getPortableSubject(record.portableId ?? "");
      if (!subject) throw new Error("That portable subject is no longer available.");
      this.removePortableSubjectFromLibraryLayouts(subject.id);
      subject.libraryId = null;
      subject.indexed = false;
      subject.parentId = null;
      this.setDirectIndexMembershipState(path, false);
      delete this.data.indexGroupByPath[path];
      resetCurriculumVisualPath(this.data.curriculumVisual, path);
      this.data.selectedPath = path;
    }, { includePortableIndex: true, requireUndo: true });
  }

  /** Adopt an existing flat/native library into its editable path-free layout in one Undo-safe save. */
  async initializeLibraryCatalog(libraryId: string): Promise<void> {
    this.assertDataWritable();
    const library = this.requireLibrary(libraryId, false);
    const records = this.getRecords().filter((record) => record.libraryId === libraryId);
    const ownerIdsByPath = new Map<string, string[]>();
    for (const [subjectId, path] of Object.entries(this.data.portableIndex.resolvedPathBySubjectId)) {
      const owners = ownerIdsByPath.get(path) ?? [];
      owners.push(subjectId);
      ownerIdsByPath.set(path, owners);
    }
    for (const record of records) {
      if (!record.isPlaceholder && isImmutableSourcePath(record.path)) {
        throw new Error("Immutable source-book files cannot be assigned to a knowledge catalog.");
      }
      if ((ownerIdsByPath.get(record.path)?.length ?? 0) > 1) {
        throw new Error(`“${record.title}” has more than one portable identity. Repair the duplicate path owner before arranging this library.`);
      }
    }
    const recordsToInitialize = records.filter((record) => {
      const subjectId = record.portableId || portableSubjectIdFromPath(record.path);
      // A portable subject with no layout membership is intentionally unplaced
      // (for example after its heading was deleted). Only native records that
      // have never acquired a portable identity need one-time adoption.
      return !subjectId;
    });
    if (recordsToInitialize.length === 0) return;

    await this.mutate(`Initialize editable ${library.name} headings`, () => {
      const currentLibrary = this.requireLibrary(libraryId, false);
      // Adopting a large catalog mints one identity per record. Resolving each
      // owner (and proving each new ID unused) through a linear subject scan
      // made the whole adoption quadratic; keep one index, updated in step.
      const subjectById = new Map(this.data.portableIndex.subjects.map((subject) => [subject.id, subject]));
      for (const record of recordsToInitialize) {
        const placeholderId = portableSubjectIdFromPath(record.path);
        const ownerId = record.portableId || placeholderId || ownerIdsByPath.get(record.path)?.[0] || "";
        let subject = ownerId ? subjectById.get(ownerId) ?? null : null;
        if (!subject) {
          let id = makeId("subject");
          while (subjectById.has(id)) id = makeId("subject");
          const groupId = this.ensureCatalogPortableGroup(libraryId, record.domain || currentLibrary.name);
          subject = {
            id,
            title: record.title,
            groupId,
            parentId: null,
            order: this.data.portableIndex.subjects.length,
            indexed: false,
            configuredId: record.curriculumId,
            recordKind: currentLibrary.sourceKind ?? record.kind,
            libraryId,
          };
          this.data.portableIndex.subjects.push(subject);
          subjectById.set(id, subject);
          if (!record.isPlaceholder) this.data.portableIndex.resolvedPathBySubjectId[id] = record.path;
        }
        if (currentLibrary.sourceKind && this.isClinicalMode() && subject.recordKind !== currentLibrary.sourceKind) {
          throw new Error(`“${record.title}” belongs to ${subject.recordKind} and cannot be adopted into the built-in ${currentLibrary.name} library.`);
        }
        subject.indexed = false;
        subject.libraryId = libraryId;
        subject.parentId = null;
        const heading = this.placePortableSubjectInLibrary(subject.id, libraryId, { headingTitle: record.domain || currentLibrary.name });
        subject.groupId = this.ensureCatalogPortableGroup(libraryId, heading.title);
      }
    }, { includePortableIndex: true, requireUndo: true });
  }

  async removeRecordsFromIndex(paths: string[], label = "Remove subjects from this knowledge base"): Promise<void> {
    const uniquePaths = [...new Set(paths)];
    if (uniquePaths.length === 0) return;
    await this.mutate(label, () => {
      this.removeRecordsFromIndexState(uniquePaths);
    }, { includePortableIndex: true, requireUndo: true });
  }

  /** Apply removal inside an existing active-base transaction. */
  removeRecordsFromIndexState(paths: string[]): void {
    const removed = new Set(paths);
    this.data.directIndexPaths = this.data.directIndexPaths.filter((candidate) => !removed.has(candidate));
    this.data.manualIndexPaths = this.data.manualIndexPaths.filter((candidate) => !removed.has(candidate));
    // A thousand-note removal runs synchronously with the UI frozen. Index the
    // records, subjects, and hidden paths once instead of scanning all three
    // linearly for every path in the loop below.
    const recordsByPath = this.activeRecordsByPath();
    const subjectById = new Map(this.data.portableIndex.subjects.map((subject) => [subject.id, subject]));
    const excludedPaths = new Set(this.data.excludedIndexPaths);
    for (const path of removed) {
      const record = recordsByPath.get(path) ?? null;
      if (record?.portableId) {
        const subject = subjectById.get(record.portableId);
        if (subject) subject.indexed = false;
      }
      const requiresHiddenEntry = this.pathHasAutomaticIndexSource(path)
        || (this.isClinicalMode() && !isPortablePlaceholderPath(path));
      if (requiresHiddenEntry && !excludedPaths.has(path)) {
        excludedPaths.add(path);
        this.data.excludedIndexPaths.push(path);
      }
      delete this.data.indexGroupByPath[path];
      resetCurriculumVisualPath(this.data.curriculumVisual, path);
    }
    this.invalidateRecordCache();
  }

  async restoreRecordsToIndex(
    paths: string[],
    label = "Restore subjects to this knowledge base",
    targetGroup = "",
  ): Promise<void> {
    const uniquePaths = [...new Set(paths)];
    if (uniquePaths.length === 0) return;
    const destinationContext = {
      ownerIdsByPath: this.portableOwnerIdsByPath(),
      subjectById: new Map(this.data.portableIndex.subjects.map((subject) => [subject.id, subject])),
    };
    const incompatible = uniquePaths
      .map((path) => ({ path, error: this.getRecordIndexDestinationError(path, destinationContext) }))
      .filter((item): item is { path: string; error: string } => item.error !== null);
    if (incompatible.length > 0) {
      const first = incompatible[0];
      const more = incompatible.length > 1
        ? ` ${incompatible.length - 1} additional selected subject${incompatible.length === 2 ? " is" : "s are"} also incompatible.`
        : "";
      throw new Error(`${first?.error ?? "The selected subject cannot enter this Index."}${more} No subjects were restored.`);
    }
    const cleanTargetGroup = targetGroup.trim();
    const portableIdByPath = new Map(Object.entries(this.data.portableIndex.resolvedPathBySubjectId).map(([id, path]) => [path, id]));
    const restored = new Set(uniquePaths);
    await this.mutate(label, () => {
      if (cleanTargetGroup && !this.data.indexGroupOrder.includes(cleanTargetGroup)) {
        this.data.indexGroupOrder.push(cleanTargetGroup);
      }
      // Index everything the loop consults so a bulk restore stays linear in
      // the selection rather than quadratic in records × subjects × paths.
      const recordsByPath = this.activeRecordsByPath();
      const subjectById = new Map(this.data.portableIndex.subjects.map((subject) => [subject.id, subject]));
      const directPaths = this.directIndexPathSet();
      this.data.excludedIndexPaths = this.data.excludedIndexPaths.filter((candidate) => !restored.has(candidate));
      for (const path of uniquePaths) {
        const portableId = recordsByPath.get(path)?.portableId ?? portableIdByPath.get(path);
        if (portableId) {
          const subject = subjectById.get(portableId);
          if (subject) {
            this.removePortableSubjectFromLibraryLayouts(subject.id);
            delete subject.libraryId;
            subject.indexed = true;
            if (cleanTargetGroup) subject.groupId = this.ensureTopicPortableGroup(cleanTargetGroup);
          }
        }
        directPaths.add(path);
        if (cleanTargetGroup) this.data.indexGroupByPath[path] = cleanTargetGroup;
        else delete this.data.indexGroupByPath[path];
        resetCurriculumVisualPath(this.data.curriculumVisual, path);
      }
      this.data.directIndexPaths = [...directPaths];
      this.data.manualIndexPaths = [];
      this.invalidateRecordCache();
    }, { includePortableIndex: true, requireUndo: true });
  }

  private dedupeActiveOrganizationPaths(): void {
    const unique = (paths: string[]): string[] => [...new Set(paths)];
    forEachLayoutNode(this.data.collections, (node) => { node.subjects = unique(node.subjects); });
    this.data.pinnedPaths = unique(this.data.pinnedPaths);
    this.data.nextStudyPaths = unique(this.data.nextStudyPaths);
    this.data.directIndexPaths = unique([...this.data.directIndexPaths, ...this.data.manualIndexPaths]);
    this.data.manualIndexPaths = [];
    const direct = new Set(this.data.directIndexPaths);
    this.data.excludedIndexPaths = unique(this.data.excludedIndexPaths).filter((path) => !direct.has(path));
    for (const [container, paths] of Object.entries(this.data.curriculumVisual.orderByContainer)) {
      this.data.curriculumVisual.orderByContainer[container] = unique(paths);
    }
  }

  /**
   * The kind/configured-ID/clinical-group compatibility rules a candidate
   * note must satisfy before it can resolve a portable subject. Shared
   * between resolvePortableSubject (which throws the returned message) and
   * placeholderNoteCompatibilityIssue (which reports it before any file is
   * created), so the preflight and the real resolve can never drift.
   */
  private portableSubjectCompatibilityIssue(
    subject: PortableSubjectDefinition,
    existingOwner: PortableSubjectDefinition | null,
    candidateKind: RecordKind,
    rawCandidateConfiguredId: string,
    rawCandidateDomain: string,
  ): string | null {
    const compatibleKinds = subject.recordKind === candidateKind
      || (subject.recordKind === "topic" && candidateKind === "proposal")
      || (!this.isClinicalMode() && !existingOwner && (candidateKind === "topic" || candidateKind === "note"));
    if (!compatibleKinds) {
      return `This ${candidateKind} note cannot be linked to a portable ${subject.recordKind} subject.`;
    }
    const candidateConfiguredId = rawCandidateConfiguredId.trim();
    if (subject.configuredId.trim() && candidateConfiguredId && subject.configuredId.trim() !== candidateConfiguredId) {
      return `Configured ID mismatch: ${subject.configuredId.trim()} cannot be linked to ${candidateConfiguredId}.`;
    }
    const subjectGroupTitle = this.data.portableIndex.groups.find((group) => group.id === subject.groupId)?.title ?? "";
    const candidateDomain = rawCandidateDomain.trim();
    if (this.isClinicalMode() && !this.canVisuallyMoveAcrossGroups() && subjectGroupTitle && candidateDomain
      && this.normalizedOrganizationLabel(subjectGroupTitle) !== this.normalizedOrganizationLabel(candidateDomain)) {
      return `Clinical group mismatch: this subject belongs to ${subjectGroupTitle}, but the selected note belongs to ${candidateDomain}.`;
    }
    return null;
  }

  /**
   * The kind a note created in `folder` would classify as, using the same
   * folder rules identityForFile applies. A note landing outside every
   * classified root gets no record at all, which is exactly the case
   * resolvePortableSubject falls back on.
   */
  private createdNoteKindForFolder(subject: PortableSubjectDefinition, folder: string): RecordKind {
    const path = `${normalizePath(folder).replace(/^\/+|\/+$/gu, "")}/placeholder.md`;
    const proposalFolder = normalizePath(this.data.settings.proposalFolder).replace(/^\/+|\/+$/gu, "");
    if (proposalFolder && pathIsInsideFolder(path, proposalFolder)) return "proposal";
    if (this.data.settings.primaryFolder && pathIsInsideFolder(path, this.data.settings.primaryFolder)) return "topic";
    return !this.isClinicalMode() && subject.recordKind === "topic" ? "topic" : "note";
  }

  /**
   * Preflight for the placeholder "Create empty note" / "Create from
   * template" actions: would a note created at `destinationFolder` — with no
   * portable owner, no configured ID, and no frontmatter yet — pass
   * resolvePortableSubject's compatibility checks? Returns the exact message
   * resolve would throw AFTER the file already existed, so callers can refuse
   * up front instead of orphaning a just-created file on the linking step.
   * Deliberately conservative: checks that depend on frontmatter the new note
   * does not have yet cannot fire here, and the onCreated failure path stays
   * the backstop for them.
   */
  placeholderNoteCompatibilityIssue(subjectId: string, destinationFolder = ""): string | null {
    const subject = this.getPortableSubject(subjectId);
    if (!subject) return "The portable subject no longer exists.";
    return this.portableSubjectCompatibilityIssue(
      subject,
      null,
      this.createdNoteKindForFolder(subject, destinationFolder),
      "",
      "",
    );
  }

  async resolvePortableSubject(subjectId: string, path: string, mergeExistingIdentity = false): Promise<void> {
    this.assertDataWritable();
    const subject = this.getPortableSubject(subjectId);
    if (!subject) throw new Error("The portable subject no longer exists.");
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile) || file.extension.toLowerCase() !== "md") throw new Error("Choose an existing Markdown note.");
    if (isImmutableSourcePath(file.path)) throw new Error("Immutable source-book files cannot be linked as portable subjects.");
    const existingOwnerId = Object.entries(this.data.portableIndex.resolvedPathBySubjectId)
      .find(([otherId, otherPath]) => otherId !== subjectId && otherPath === file.path)?.[0] ?? "";
    const existingOwner = existingOwnerId ? this.getPortableSubject(existingOwnerId) : null;
    const candidateRecord = this.getRecord(file.path);
    const candidateKind: RecordKind = existingOwner?.recordKind
      ?? candidateRecord?.kind
      ?? (!this.isClinicalMode() && subject.recordKind === "topic" ? "topic" : "note");
    const compatibilityIssue = this.portableSubjectCompatibilityIssue(
      subject,
      existingOwner,
      candidateKind,
      existingOwner?.configuredId || candidateRecord?.curriculumId || "",
      candidateRecord?.domain ?? "",
    );
    if (compatibilityIssue) throw new Error(compatibilityIssue);
    if (existingOwnerId && !mergeExistingIdentity) {
      throw new Error("That Markdown note already has a portable identity. Confirm identity reassignment before linking it to this subject.");
    }
    const wasUnresolved = !this.data.portableIndex.resolvedPathBySubjectId[subjectId];
    if (existingOwnerId && mergeExistingIdentity) {
      const byId = new Map(this.data.portableIndex.subjects.map((candidate) => [candidate.id, candidate]));
      const isAncestor = (ancestorId: string, descendantId: string): boolean => {
        const visited = new Set<string>();
        let cursor = byId.get(descendantId)?.parentId ?? null;
        while (cursor && !visited.has(cursor)) {
          if (cursor === ancestorId) return true;
          visited.add(cursor);
          cursor = byId.get(cursor)?.parentId ?? null;
        }
        return false;
      };
      if (isAncestor(existingOwnerId, subjectId) || isAncestor(subjectId, existingOwnerId)) {
        throw new Error("A portable subject cannot merge with one of its ancestors or descendants. Move them apart first, then retry.");
      }
      const childrenByParent = new Map<string, typeof this.data.portableIndex.subjects>();
      for (const candidate of this.data.portableIndex.subjects) {
        if (!candidate.parentId) continue;
        const children = childrenByParent.get(candidate.parentId) ?? [];
        children.push(candidate);
        childrenByParent.set(candidate.parentId, children);
      }
      const descendantStack = [...(childrenByParent.get(existingOwnerId) ?? [])];
      const visitedDescendants = new Set<string>();
      let crossGroupDescendant = false;
      while (descendantStack.length > 0) {
        const descendant = descendantStack.pop();
        if (!descendant || visitedDescendants.has(descendant.id)) continue;
        visitedDescendants.add(descendant.id);
        if (descendant.groupId !== subject.groupId) {
          crossGroupDescendant = true;
          break;
        }
        descendantStack.push(...(childrenByParent.get(descendant.id) ?? []));
      }
      if (crossGroupDescendant) {
        throw new Error(`Cannot merge across groups while “${existingOwner?.title ?? file.basename}” has child subjects. Move or detach its children first.`);
      }
    }
    const oldPath = this.data.portableIndex.resolvedPathBySubjectId[subjectId] || portablePlaceholderPath(subjectId);
    const visual = this.data.curriculumVisual;
    const targetHasParentOverride = Object.getOwnPropertyDescriptor(visual.parentByPath, oldPath) !== undefined;
    const targetParentPath = targetHasParentOverride
      ? visual.parentByPath[oldPath] ?? null
      : subject.parentId ? portableSubjectPath(this.data, subject.parentId) : null;
    const targetGroupTitle = this.data.indexGroupByPath[oldPath]
      || this.data.portableIndex.groups.find((group) => group.id === subject.groupId)?.title
      || "Ungrouped";
    const targetContainerKey = curriculumContainerKey(targetGroupTitle, targetParentPath);
    const targetContainerOrder = [...(visual.orderByContainer[targetContainerKey] ?? [])];
    const sortedChildren = (parentId: string): string[] => this.data.portableIndex.subjects
      .filter((candidate) => candidate.parentId === parentId)
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
      .map((candidate) => portableSubjectPath(this.data, candidate.id));
    const targetChildOrder = [
      ...(visual.orderByContainer[`parent:${oldPath}`] ?? []),
      ...sortedChildren(subjectId),
    ];
    const ownerChildOrder = existingOwnerId ? [
      ...(visual.orderByContainer[`parent:${file.path}`] ?? []),
      ...sortedChildren(existingOwnerId),
    ] : [];
    await this.mutate(`Link portable subject “${subject.title}”`, () => {
      rewriteActivePluginDataPathPrefix(this.data, oldPath, file.path);
      if (existingOwnerId) {
        if (this.canVisuallyMoveAcrossGroups()) this.data.indexGroupByPath[file.path] = targetGroupTitle;
        else delete this.data.indexGroupByPath[file.path];
        if (existingOwner) subject.indexed ||= existingOwner.indexed;
        if (subject.parentId === existingOwnerId) subject.parentId = null;
        for (const candidate of this.data.portableIndex.subjects) {
          if (candidate.parentId === existingOwnerId && candidate.id !== subjectId) candidate.parentId = subjectId;
        }
        this.replacePortableSubjectInLibraryLayouts(existingOwnerId, subjectId);
        this.data.portableIndex.subjects = this.data.portableIndex.subjects.filter((candidate) => candidate.id !== existingOwnerId);
        delete this.data.portableIndex.resolvedPathBySubjectId[existingOwnerId];

        // The selected/imported identity is the survivor. Generic prefix
        // rewriting deliberately unions path-based memberships, but visual
        // maps can collide when both identities already have placements. Make
        // the survivor's parent and sibling position authoritative, then append
        // owner-only children in their previous order.
        const nextParent = targetParentPath === null ? null : replacePathPrefix(targetParentPath, oldPath, file.path);
        this.data.curriculumVisual.parentByPath[file.path] = nextParent;
        for (const [container, paths] of Object.entries(this.data.curriculumVisual.orderByContainer)) {
          const filtered = paths.filter((candidate) => candidate !== file.path);
          if (filtered.length > 0) this.data.curriculumVisual.orderByContainer[container] = filtered;
          else delete this.data.curriculumVisual.orderByContainer[container];
        }
        const nextTargetContainer = targetContainerKey.startsWith("parent:")
          ? `parent:${replacePathPrefix(targetContainerKey.slice(7), oldPath, file.path)}`
          : targetContainerKey;
        if (targetContainerOrder.length > 0) {
          const targetOrder = targetContainerOrder.map((candidate) => replacePathPrefix(candidate, oldPath, file.path));
          const remaining = this.data.curriculumVisual.orderByContainer[nextTargetContainer] ?? [];
          this.data.curriculumVisual.orderByContainer[nextTargetContainer] = [...new Set([...targetOrder, ...remaining])];
        }
        const childContainer = `parent:${file.path}`;
        const mergedChildren = [...new Set([
          ...targetChildOrder.map((candidate) => replacePathPrefix(candidate, oldPath, file.path)),
          ...ownerChildOrder.map((candidate) => replacePathPrefix(candidate, oldPath, file.path)),
          ...(this.data.curriculumVisual.orderByContainer[childContainer] ?? []),
        ].filter((candidate) => candidate !== file.path))];
        if (mergedChildren.length > 0) this.data.curriculumVisual.orderByContainer[childContainer] = mergedChildren;
      }
      this.data.portableIndex.resolvedPathBySubjectId[subjectId] = file.path;
      const relinkable = new Set(this.data.portableIndex.relinkableSubjectIds ?? []);
      if (existingOwnerId) relinkable.delete(existingOwnerId);
      if (wasUnresolved) relinkable.add(subjectId);
      this.data.portableIndex.relinkableSubjectIds = [...relinkable];
      this.dedupeActiveOrganizationPaths();
      if (subject.indexed) {
        this.setDirectIndexMembershipState(file.path, true);
      } else if (!this.isClinicalMode()) {
        this.setDirectIndexMembershipState(file.path, false);
      }
      this.data.selectedPath = file.path;
      this.invalidateRecordCache();
    }, { includePortableIndex: true, requireUndo: true });
  }

  async unlinkPortableSubject(subjectId: string): Promise<void> {
    this.assertDataWritable();
    const subject = this.getPortableSubject(subjectId);
    const oldPath = this.data.portableIndex.resolvedPathBySubjectId[subjectId];
    if (!subject || !oldPath) throw new Error("This portable subject is not linked to a Markdown note.");
    if (!(this.data.portableIndex.relinkableSubjectIds ?? []).includes(subjectId)) {
      throw new Error("Only a note explicitly linked from a portable placeholder can be unlinked.");
    }
    const placeholder = portablePlaceholderPath(subjectId);
    await this.mutate(`Unlink portable subject “${subject.title}”`, () => {
      rewriteActivePluginDataPathPrefix(this.data, oldPath, placeholder);
      delete this.data.portableIndex.resolvedPathBySubjectId[subjectId];
      this.data.selectedPath = placeholder;
      this.invalidateRecordCache();
    }, { includePortableIndex: true, requireUndo: true });
  }
  getCanonicalTopics(): VaultRecord[] { return this.getRecords().filter((record) => record.role === "canonical"); }
  getIndexRecords(): VaultRecord[] {
    const topicsOnly = this.isClinicalMode();
    return this.getRecords().filter((record) => recordBelongsToIndex(record, topicsOnly));
  }

  /**
   * How many currently visible Inbox notes would classify to NO record after
   * the Inbox folder changes to `nextFolder` — not merely leave the Inbox,
   * but disappear from every tab and search. Settings shows this before the
   * change is applied, because folder-derived membership makes the change
   * silent otherwise.
   */
  countOrphanedByProposalFolderChange(nextFolder: string): number {
    const clean = nextFolder.trim().replace(/^\/+|\/+$/gu, "");
    const referenced = this.referencedPaths();
    return this.getRecords().filter((record) => record.role === "proposal"
      && !(clean && pathIsInsideFolder(record.path, clean))
      && !referenced.has(record.path)
      && !this.pathHasAutomaticIndexSource(record.path)).length;
  }

  /** The generic primary folder is grouping-only; changing it cannot remove membership. */
  countOrphanedByPrimaryFolderChange(_nextFolder: string): number {
    return 0;
  }

  getIndexCandidateFiles(): TFile[] {
    if (this.isClinicalMode()) return [];
    const direct = this.directIndexPathSet();
    return this.getVaultNoteFiles(false).filter((file) => !direct.has(file.path));
  }

  suggestedIndexGroup(file: TFile): string {
    const settings = this.data.settings;
    const frontmatter = asUnknownRecord(this.app.metadataCache.getFileCache(file)?.frontmatter);
    const configured = settings.groupProperty ? asStringList(frontmatter[settings.groupProperty])[0] ?? "" : "";
    if (configured) return configured;
    if (settings.primaryFolder && pathIsInsideFolder(file.path, settings.primaryFolder)) {
      return configuredGroupFromPath(file.path, settings.primaryFolder);
    }
    let linkedRoot = "";
    for (const source of this.data.indexFolderSources) {
      if (source.path.length > linkedRoot.length && pathIsInsideFolder(file.path, source.path)) {
        linkedRoot = source.path;
      }
    }
    if (linkedRoot) {
      return configuredGroupFromIndexRoot(file.path, linkedRoot, file.parent?.name || "Ungrouped");
    }
    return file.parent?.isRoot() ? "Ungrouped" : file.parent?.name || "Ungrouped";
  }

  getIndexGroups(): string[] {
    const records = this.getIndexRecords();
    const effective = [...new Set([
      ...records.map((record) => record.domain),
      ...Object.values(this.data.indexGroupByPath),
    ].map((group) => group.trim()).filter(Boolean))];
    const folderOrder = new Map<string, string>();
    for (const record of records) {
      const current = folderOrder.get(record.domain);
      if (!current || record.folderOrder < current) folderOrder.set(record.domain, record.folderOrder);
    }
    const ordered = new Set(this.data.indexGroupOrder);
    const remaining = effective.filter((group) => !ordered.has(group)).sort((a, b) => (folderOrder.get(a) ?? `zz-${a}`).localeCompare(folderOrder.get(b) ?? `zz-${b}`, undefined, { numeric: true }) || a.localeCompare(b));
    return [...this.data.indexGroupOrder.filter((group, index, all) => group.trim() && all.indexOf(group) === index), ...remaining];
  }

  getIndexDiagnostics() {
    return buildIndexDiagnostics(this.data, this.getRecords(), new Set(this.app.vault.getMarkdownFiles().map((file) => file.path)));
  }

  getTaxonomyHealthFindings() {
    return buildTaxonomyHealthFindings({
      data: this.data,
      records: this.getRecords(),
      existingMarkdownPaths: new Set(this.app.vault.getMarkdownFiles().map((file) => file.path)),
      existingFolderPaths: new Set(this.app.vault.getAllLoadedFiles()
        .filter((file): file is TFolder => file instanceof TFolder)
        .map((folder) => folder.path)),
      configDir: this.app.vault.configDir,
    });
  }

  async applyTaxonomyHealthRepair(findingId: string, repair: TaxonomyRepairPlan): Promise<void> {
    const current = this.getTaxonomyHealthFindings().find((finding) => finding.id === findingId);
    if (!current?.repair || JSON.stringify(current.repair) !== JSON.stringify(repair)) {
      throw new Error("This finding changed after the preview. Recheck Taxonomy health before applying a repair.");
    }
    await this.mutate(repair.label, () => {
      // The transaction may have waited behind another save while vault files
      // or metadata changed without advancing the plugin data epoch. Rebuild
      // the finding at the commit boundary so the exact preview remains true.
      const currentAtCommit = this.getTaxonomyHealthFindings().find((finding) => finding.id === findingId);
      if (!currentAtCommit?.repair || JSON.stringify(currentAtCommit.repair) !== JSON.stringify(repair)) {
        throw new Error("This finding changed after the preview. Recheck Taxonomy health before applying a repair.");
      }
      if (!applyTaxonomyRepairToData(this.data, repair)) {
        throw new Error("This relationship changed after the preview. No repair was applied.");
      }
      this.invalidateRecordCache();
    }, { includePortableIndex: repair.kind === "clear-portable-parent", requireUndo: true });
  }

  /**
   * The one implementation of "Repair safe issues", applied to either the
   * live data (repairIndexOrganization) or a throwaway clone
   * (previewIndexRepair) so the preview can never drift from the repair.
   * `prunedPaths` are registrations for real Markdown notes that are missing
   * from THIS device's vault — the ones that may merely not have synced yet,
   * so the caller must confirm before dropping them. Everything else
   * (duplicates, stale placeholder paths, orphaned group entries, visual
   * reconciliation) is counted in `otherFixCount` and stays safe to apply
   * without confirmation.
   */
  private applyIndexRepairToData(data: PluginData): { prunedPaths: string[]; otherFixCount: number } {
    const existing = new Set(this.app.vault.getMarkdownFiles().map((file) => file.path));
    for (const subject of data.portableIndex.subjects) existing.add(portableSubjectPath(data, subject.id));
    const indexed = new Set(this.getIndexRecords().map((record) => record.path));
    const prunedPaths = new Set<string>();
    let otherFixCount = 0;
    const dropMissing = (path: string): void => {
      if (isPortablePlaceholderPath(path)) otherFixCount += 1;
      else prunedPaths.add(path);
    };
    const uniqueExisting = (paths: string[]): string[] => {
      const seen = new Set<string>();
      return paths.filter((path) => {
        if (!existing.has(path)) {
          dropMissing(path);
          return false;
        }
        if (seen.has(path)) {
          otherFixCount += 1;
          return false;
        }
        seen.add(path);
        return true;
      });
    };
    data.directIndexPaths = uniqueExisting([...data.directIndexPaths, ...data.manualIndexPaths]);
    data.manualIndexPaths = [];
    const direct = new Set(data.directIndexPaths);
    data.excludedIndexPaths = uniqueExisting(data.excludedIndexPaths).filter((path) => {
      if (!direct.has(path)) return true;
      otherFixCount += 1;
      return false;
    });
    data.pinnedPaths = uniqueExisting(data.pinnedPaths);
    data.nextStudyPaths = uniqueExisting(data.nextStudyPaths);
    forEachLayoutNode(data.collections, (node) => { node.subjects = uniqueExisting(node.subjects); });
    const excluded = new Set(data.excludedIndexPaths);
    for (const path of Object.keys(data.indexGroupByPath)) {
      if (!existing.has(path)) {
        dropMissing(path);
        delete data.indexGroupByPath[path];
      } else if (!indexed.has(path) && !excluded.has(path)) {
        otherFixCount += 1;
        delete data.indexGroupByPath[path];
      }
    }
    const cleanGroupOrder = [...new Set(data.indexGroupOrder.map((group) => group.trim()).filter(Boolean))];
    otherFixCount += data.indexGroupOrder.length - cleanGroupOrder.length;
    data.indexGroupOrder = cleanGroupOrder;
    const visualBefore = JSON.stringify(data.curriculumVisual);
    reconcileCurriculumVisual(
      data.curriculumVisual,
      this.getRecords(),
      data.indexGroupByPath,
      this.isClinicalMode(),
    );
    if (JSON.stringify(data.curriculumVisual) !== visualBefore) otherFixCount += 1;
    return { prunedPaths: [...prunedPaths].sort((a, b) => a.localeCompare(b)), otherFixCount };
  }

  /**
   * Dry-run of repairIndexOrganization: reports what the repair would do
   * without touching live data, so the index manager can require an explicit
   * confirmation before registrations for missing files are dropped — on a
   * device where those files simply have not synced yet, the drop would be
   * permanent and would propagate to every device.
   */
  private indexRepairProjection(data: PluginData): unknown {
    const collectionSubjects: Array<{ id: string; subjects: string[] }> = [];
    forEachLayoutNode(data.collections, (node) => {
      collectionSubjects.push({ id: node.id, subjects: [...node.subjects] });
    });
    return {
      directIndexPaths: data.directIndexPaths,
      indexFolderSources: data.indexFolderSources,
      manualIndexPaths: data.manualIndexPaths,
      excludedIndexPaths: data.excludedIndexPaths,
      pinnedPaths: data.pinnedPaths,
      nextStudyPaths: data.nextStudyPaths,
      collectionSubjects,
      indexGroupByPath: data.indexGroupByPath,
      indexGroupOrder: data.indexGroupOrder,
      curriculumVisual: data.curriculumVisual,
    };
  }

  previewIndexRepair(): IndexRepairPreview {
    const repaired = cloneJsonValue(this.data);
    const result = this.applyIndexRepairToData(repaired);
    return {
      ...result,
      // Fingerprint both sides of the plan. A same-count change that would
      // prune a different membership must invalidate the user's preview too.
      fingerprint: fingerprintText(JSON.stringify({
        before: this.indexRepairProjection(this.data),
        after: this.indexRepairProjection(repaired),
        result,
      })),
    };
  }

  private assertIndexRepairPreviewCurrent(expected: IndexRepairPreview): void {
    const current = this.previewIndexRepair();
    if (current.fingerprint !== expected.fingerprint
      || current.otherFixCount !== expected.otherFixCount
      || current.prunedPaths.length !== expected.prunedPaths.length
      || current.prunedPaths.some((path, index) => path !== expected.prunedPaths[index])) {
      throw new Error("Index diagnostics changed after the preview. Recheck Diagnostics before repairing. No repair was applied.");
    }
  }

  async repairIndexOrganization(expected: IndexRepairPreview): Promise<void> {
    // Avoid creating an Undo entry when the dialog is already stale, then
    // repeat at the transaction boundary in case this operation had to wait.
    this.assertIndexRepairPreviewCurrent(expected);
    await this.mutate("Repair safe index organization issues", () => {
      this.assertIndexRepairPreviewCurrent(expected);
      this.applyIndexRepairToData(this.data);
    }, { requireUndo: true });
  }

  getTemplateFiles(): TFile[] {
    const root = this.data.settings.templatesFolder;
    return this.app.vault.getMarkdownFiles()
      .filter((file) => root ? pathIsInsideFolder(file.path, root) : true)
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  getVaultNoteFiles(includeRestricted = false): TFile[] {
    const configDir = this.app.vault.configDir;
    const templatesFolder = this.data.settings.templatesFolder;
    return this.app.vault.getMarkdownFiles()
      .filter((file) => !this.isClinicalMode() || !isImmutableSourcePath(file.path))
      .filter((file) => includeRestricted || (this.isClinicalMode()
        ? !isRestrictedVaultPath(file.path, configDir)
        : !pathIsInsideFolder(file.path, configDir) && (!templatesFolder || !pathIsInsideFolder(file.path, templatesFolder))))
      .sort((a, b) => a.basename.localeCompare(b.basename));
  }

  private isRelevantToBase(path: string, data: PluginData, baseId: string): boolean {
    const proposalFolder = normalizePath(data.settings.proposalFolder).replace(/^\/+|\/+$/gu, "");
    const proposalRoot = proposalFolder ? `${proposalFolder}/` : "";
    const membershipRoots = data.settings.workspaceMode === "ent-clinical"
      ? [data.settings.primaryFolder]
      : data.indexFolderSources.map((source) => source.path);
    const hasVaultRootMembership = data.settings.workspaceMode === "generic"
      && membershipRoots.includes(INDEX_FOLDER_VAULT_ROOT);
    const configuredRoots = [...membershipRoots, data.settings.proposalFolder]
      .filter(Boolean)
      .map((root) => `${normalizePath(root)}/`);
    const clinicalRoots = data.settings.workspaceMode === "ent-clinical" ? [PROCEDURE_ROOT, MEDICATION_ROOT, SYNDROME_ROOT, "07 Evidence Updates/"] : [];
    return hasVaultRootMembership
      || [...configuredRoots, proposalRoot, ...clinicalRoots].filter(Boolean).some((root) => path.startsWith(root))
      || this.referencedPaths(data, baseId).has(path)
      || this.excludedPaths(data, baseId).has(path)
      || Object.getOwnPropertyDescriptor(data.indexGroupByPath, path) !== undefined;
  }

  isRelevant(path: string): boolean {
    return this.isRelevantToBase(path, this.data, this.store.activeBaseId);
  }

  /**
   * Rebuild the single record a vault event can have changed, in place, inside
   * an already-cached base projection. Returns false when the projection cannot
   * be patched safely; the caller then falls back to full invalidation.
   *
   * Dropping the whole projection instead made every keystroke pause re-scan
   * every markdown file in the vault (plus a full three-key locale-aware sort)
   * as soon as the view asked for records again.
   */
  private updateCachedRecordForPath(entry: KnowledgeBaseEntry, path: string, file: TFile | null): boolean {
    const cached = this.recordsCacheByBase.get(entry.id);
    const byPath = this.recordsByPathCacheByBase.get(entry.id);
    // A mismatched pair can only come from a partially retained search
    // projection; rebuilding from scratch is the correct answer there.
    if (!cached || !byPath || byPath.size !== cached.length) return false;
    // Only markdown files take part in a record scan, so a non-markdown event
    // must be projected exactly as an absent file would be.
    const scanFiles = file && file.extension.toLowerCase() === "md" ? [file] : [];
    let next: VaultRecord | null = null;
    for (const record of this.iterateRecordScanForEntry(entry, scanFiles, undefined, path)) {
      if (record) { next = record; break; }
    }
    if (next && next.path !== path) return false;
    const previous = byPath.get(path) ?? null;
    if (!previous && !next) return true;
    const removalIndex = previous ? cached.indexOf(previous) : -1;
    if (previous && removalIndex < 0) return false;
    // Publish a new array so a consumer still holding the previous projection
    // keeps a coherent snapshot, exactly as full invalidation did.
    const records = cached.slice();
    if (removalIndex >= 0) records.splice(removalIndex, 1);
    if (next) records.splice(recordInsertionIndex(records, next), 0, next);
    this.recordsCacheByBase.set(entry.id, records);
    if (next) byPath.set(path, next);
    else byPath.delete(path);
    return true;
  }

  /**
   * `change` carries the file the event was delivered for (null when it was
   * deleted). Supplying it enables the incremental path; omitting it keeps the
   * conservative whole-projection invalidation.
   */
  private invalidateRecordCachesForPath(path: string, change?: { file: TFile | null }): boolean {
    let relevant = false;
    let activeBaseInvalidated = false;
    const currentFile = change ? change.file : this.app.vault.getAbstractFileByPath(path);
    const currentFrontmatter = currentFile instanceof TFile
      ? asUnknownRecord(this.app.metadataCache.getFileCache(currentFile)?.frontmatter)
      : {};
    const isCurrentClinicalProposal = currentFrontmatter.type === "topic-proposal";
    for (const entry of this.getKnowledgeBases()) {
      const wasCachedRecord = this.recordsByPathCacheByBase.get(entry.id)?.has(path) ?? false;
      const isClinicalProposal = entry.data.settings.workspaceMode === "ent-clinical" && isCurrentClinicalProposal;
      if (!wasCachedRecord && !isClinicalProposal && !this.isRelevantToBase(path, entry.data, entry.id)) continue;
      relevant = true;
      if (!change || !this.updateCachedRecordForPath(entry, path, change.file)) {
        this.recordsCacheByBase.delete(entry.id);
        this.deleteInactiveSearchRecords(entry.id);
        this.recordsByPathCacheByBase.delete(entry.id);
      } else {
        // The retained search projection is shadowed by the patched one but
        // would otherwise go stale; it is cheap to rebuild during a search.
        this.deleteInactiveSearchRecords(entry.id);
      }
      this.librarySubjectCountsCacheByBase.delete(entry.id);
      if (entry.id === this.store.activeBaseId) activeBaseInvalidated = true;
    }
    if (activeBaseInvalidated) {
      this.recordLinkIndex.clear();
      this.recordLinkIndexBaseId = "";
    }
    return relevant;
  }

  async reconcileRecords(records: VaultRecord[], withinOperation = false): Promise<boolean> {
    // A view refresh after a committed portfolio may run before a rejected
    // marker-free local finalizer settles. Defer even deterministic semantic
    // normalization so the staged causal heads remain exact until restart.
    if (this.stagedRequiredUndoBatchCommit) return false;
    const valid = new Set(records.map((record) => record.path));
    const markdownPaths = new Set(this.app.vault.getMarkdownFiles().map((file) => file.path));
    let semanticChanged = false;
    let selectionChanged = false;
    // Preserve bindings whose Markdown file is temporarily unavailable. Sync
    // may deliver plugin data before notes; retaining the vault-relative path
    // lets the subject resolve automatically when the note arrives and avoids
    // propagating an irreversible placeholder conversion to other devices.
    const unique = (paths: string[]): string[] => [...new Set(paths)];
    const direct = unique([...this.data.directIndexPaths, ...this.data.manualIndexPaths]);
    const directSet = new Set(direct);
    const excluded = unique(this.data.excludedIndexPaths).filter((path) => !directSet.has(path));
    if (direct.length !== this.data.directIndexPaths.length
      || direct.some((path, index) => path !== this.data.directIndexPaths[index])
      || this.data.manualIndexPaths.length > 0) {
      this.data.directIndexPaths = direct;
      this.data.manualIndexPaths = [];
      semanticChanged = true;
    }
    if (excluded.length !== this.data.excludedIndexPaths.length || excluded.some((path, index) => path !== this.data.excludedIndexPaths[index])) {
      this.data.excludedIndexPaths = excluded;
      semanticChanged = true;
    }
    const groupOrder = [...new Set(this.data.indexGroupOrder.map((group) => group.trim()).filter(Boolean))];
    if (groupOrder.length !== this.data.indexGroupOrder.length || groupOrder.some((group, index) => group !== this.data.indexGroupOrder[index])) {
      this.data.indexGroupOrder = groupOrder;
      semanticChanged = true;
    }
    forEachLayoutNode(this.data.collections, (node) => {
      const next = unique(node.subjects);
      if (next.length !== node.subjects.length) { node.subjects = next; semanticChanged = true; }
    });
    const pins = unique(this.data.pinnedPaths);
    const nextStudy = unique(this.data.nextStudyPaths);
    if (pins.length !== this.data.pinnedPaths.length) { this.data.pinnedPaths = pins; semanticChanged = true; }
    if (nextStudy.length !== this.data.nextStudyPaths.length) { this.data.nextStudyPaths = nextStudy; semanticChanged = true; }
    if (!valid.has(this.data.selectedPath) && (!this.data.selectedPath || !markdownPaths.has(this.data.selectedPath))) {
      const fallback = records[0]?.path || "";
      if (fallback !== this.data.selectedPath) {
        this.data.selectedPath = fallback;
        selectionChanged = true;
      }
    }
    if (semanticChanged) {
      this.invalidateRecordCache();
      // Inside a base switch or organization transaction the logical barrier
      // is already held by the caller; queueing a public save behind it would
      // wait on the very operation this refresh belongs to. Run the save
      // inline instead, exactly as mutate() persists its own transaction. Only
      // this owned cleanup may save while reload presentation holds the queue.
      if (withinOperation) await this.savePluginDataOperation(true);
      else await this.savePluginData();
    } else if (selectionChanged) {
      await this.saveViewState(withinOperation);
    }
    return semanticChanged || selectionChanged;
  }

  async mutate(
    label: string,
    action: () => void,
    options: {
      includeSettings?: boolean;
      includePortableIndex?: boolean;
      includeLayoutSnapshots?: boolean;
      includeActiveTab?: boolean;
      requireUndo?: boolean;
      normalizeAfterRestore?: boolean;
      /**
       * Synchronous check run inside the queued operation before the snapshot,
       * the undo-stack change and the rollback try. A throw here mutates and
       * rolls back nothing, so it does not advance base ownership.
       */
      preflight?: () => void;
    } = {},
  ): Promise<void> {
    this.assertDataWritable();
    if (this.baseOperationBusy) throw new Error("Finish switching knowledge bases before changing its organization.");
    if (this.dataTransactionBusy) throw new Error("Another organization change is still being saved.");
    if (this.directSaveBusyCount > 0) throw new Error("Finish saving the current knowledge-base change before starting another organization transaction.");
    if (this.isExternalReloadInProgress()) throw new Error("Finish reloading synced knowledge-base data before changing its organization.");
    this.dataTransactionBusy = true;
    try {
      await this.enqueueAppLogicalOperation(async () => {
      options.preflight?.();
      const transactionMetadata = {
        updatedAt: this.requireActiveBase().updatedAt,
        semanticRevision: this.requireActiveBase().semanticRevision,
        semanticHead: this.requireActiveBase().semanticHead,
        semanticHash: this.requireActiveBase().semanticHash,
        semanticLineage: [...this.requireActiveBase().semanticLineage],
      };
      // Captured before the action runs, never inferred from mutated data.
      const priorHistoryBinding = options.requireUndo
        ? this.priorHistoryBindingFor(this.requireActiveBase())
        : undefined;
      const transactionBackup = options.requireUndo ? cloneJsonValue(this.data) : null;
      const previousUndoStack = [...this.data.undoStack];
      const previousRedoStack = [...this.data.redoStack];
      const previousSelectedPath = this.data.selectedPath;
      const previousActiveTab = this.data.activeTab;
      const previousCollapsed = cloneJsonValue(this.data.collapsed);
      let storeSaveAttempted = false;
      let olderLocalHistoryTruncated = false;
      let pendingRequiredUndoCommit: PendingRequiredUndoCommit | null = null;
      const snapshot = snapshotPersonal(
        this.data,
        label,
        options.includeSettings === true,
        options.includePortableIndex === true,
        options.includeLayoutSnapshots === true,
        options.includeActiveTab === true,
      );
      const undoStack = limitSnapshotStack([...this.data.undoStack, snapshot]);
      if (!undoStack.includes(snapshot)) {
        if (options.requireUndo) throw new Error("This change is too large for safe in-plugin Undo. Export a same-vault recovery backup, then reduce the operation size.");
        new Notice("This change is too large for the bounded undo history. Export a backup before further bulk organization changes.", 8000);
      }
      this.data.undoStack = undoStack;
      this.data.redoStack = [];
      try {
        action();
        if (options.normalizeAfterRestore === true) this.normalizeActiveDataAfterRestore();
        // Required-Undo journals fingerprint the exact semantic payload that
        // savePluginDataOperation will commit. Apply the same persisted text
        // bounds before reserving that causal head; the save path repeats this
        // idempotently as its final sink guard.
        enforceStoredTextBounds(this.data);
        // All organization mutations can affect membership, display aliases,
        // portable subjects, or record grouping. Central invalidation keeps
        // warm record-cache hits O(1) without relying on a proportional JSON key.
        this.invalidateRecordCache();
        if (options.requireUndo) {
          const entry = this.requireActiveBase();
          pendingRequiredUndoCommit = this.prepareRequiredUndoCommit(entry, snapshot);
          this.preparedRequiredUndoCommit = pendingRequiredUndoCommit;
          olderLocalHistoryTruncated = this.persistRequiredUndoState(
            entry.id,
            snapshot,
            pendingRequiredUndoCommit,
            previousRedoStack,
            priorHistoryBinding,
          );
        }
        storeSaveAttempted = true;
        await this.savePluginDataOperation();
        if (pendingRequiredUndoCommit) this.finalizeRequiredUndoCommit(pendingRequiredUndoCommit);
      } catch (error) {
        this.preparedRequiredUndoCommit = null;
        if (transactionBackup) {
          this.replaceActiveData(transactionBackup, transactionMetadata);
        } else {
          // The already-created personal snapshot is also the lightweight
          // rollback boundary for ordinary edits. Callers that change settings,
          // portable identities, or saved snapshots opt those fields into it.
          restoreSnapshot(this.data, snapshot);
          this.data.undoStack = previousUndoStack;
          this.data.redoStack = previousRedoStack;
          this.data.selectedPath = previousSelectedPath;
          this.data.activeTab = previousActiveTab;
          this.data.collapsed = previousCollapsed;
          // Replace the restored object only on failure. This invalidates stale
          // dialogs without imposing a full-data clone on every small action.
          this.replaceActiveData(cloneJsonValue(this.data), transactionMetadata);
        }
        this.invalidateRecordCache();
        // If an external change interrupted the write, the incoming file was
        // captured before the adapter save could replace it. Avoid writing a
        // second stale rollback snapshot; the reload below will merge the
        // restored in-memory store and persist the authoritative result.
        if (!storeSaveAttempted || primaryStoreWriteWasNotAttempted(error)) {
          // A required-Undo localStorage preflight failed before saveData was
          // entered. The restored semantic store is already authoritative, so
          // publishing a causal compensation would invent a write attempt and
          // could incorrectly mark a harmless storage failure as uncertainty.
          this.persistDeviceLocalStateSafely();
        } else if (!this.externalReloadBusy) {
          try {
            // A rejected adapter write may still have replaced data.json or
            // reached Sync. Publish the rollback as a newer semantic revision
            // so the rejected snapshot cannot reappear from another device.
            await this.savePluginDataOperation();
          } catch (rollbackError) {
            console.error("Knowledge Base Command Center could not persist the organization rollback", rollbackError);
            this.markPersistenceUncertain("A rejected organization change may have reached Sync, and its compensating rollback could not be saved. Knowledge bases remain read-only until Obsidian is restarted after the plugin data.json and a same-vault recovery are preserved.");
            throw new Error("The organization change failed and its rollback could not be saved. Organization is now read-only; preserve data.json and export a same-vault recovery before restarting Obsidian.");
          }
        } else {
          // The reload worker will merge and persist this causal compensation
          // after the transaction guard is released.
          this.advanceRejectedSemanticAttempts();
        }
        try {
          await this.refreshViews(false, true);
        } catch (refreshError) {
          console.error("Knowledge Base Command Center restored a failed organization change but could not refresh its view", refreshError);
        }
        throw error;
      }
      // The transaction is committed; a refresh (or its in-operation reconcile
      // save) failing afterwards must not make the saved change look rejected.
      try {
        await this.refreshViews(false, true);
      } catch (error) {
        console.error("Knowledge Base Command Center saved the organization change but could not refresh its view", error);
        new Notice("The change was saved, but the view could not refresh. Reopen the command center to update it.", 8000);
      }
      if (olderLocalHistoryTruncated) {
        new Notice("To keep undo available for this change after a restart, older undo or redo steps on this device were removed to stay within the 4-megabyte undo storage limit.", 10000);
      }
      });
    } finally {
      this.preparedRequiredUndoCommit = null;
      this.dataTransactionBusy = false;
      this.announceOperationsIdle();
    }
  }

  private async applyHistory(direction: "undo" | "redo"): Promise<void> {
    this.assertDataWritable();
    if (this.baseOperationBusy) throw new Error("Finish the current knowledge-base change before using history.");
    if (this.dataTransactionBusy) throw new Error("Another organization change is still being saved.");
    if (this.directSaveBusyCount > 0) throw new Error("Finish saving the current knowledge-base change before using history.");
    if (this.isExternalReloadInProgress()) throw new Error("Finish reloading synced knowledge-base data before using history.");
    const source = direction === "undo" ? this.data.undoStack : this.data.redoStack;
    if (source.length === 0) return;
    // Second gate: before popping, reserving an inverse or writing anything,
    // re-check that this pair is still bound to the payload it will act on.
    const gatedEntry = this.requireActiveBase();
    if (this.historyBindingIsStale(gatedEntry)) {
      gatedEntry.data.undoStack = [];
      gatedEntry.data.redoStack = [];
      this.historyBindingByBase.delete(gatedEntry.id);
      this.persistDeviceLocalStateSafely();
      this.historyResetNotice([privacySafeBaseName(gatedEntry.data.settings.workspaceName)]);
      return;
    }

    this.dataTransactionBusy = true;
    try {
      await this.enqueueAppLogicalOperation(async () => {
      const priorHistoryBinding = this.priorHistoryBindingFor(this.requireActiveBase());
      const priorUndoStack = [...this.data.undoStack];
      const priorRedoStack = [...this.data.redoStack];
      const sourceStack = direction === "undo" ? priorUndoStack : priorRedoStack;
      const snapshot = sourceStack[sourceStack.length - 1];
      if (!snapshot) return;
      const inverseSnapshot = snapshotPersonal(
        this.data,
        snapshot.label,
        Boolean(snapshot.settings),
        Boolean(snapshot.portableIndex),
        Boolean(snapshot.layoutSnapshots),
        snapshot.activeTab !== undefined,
      );
      const opposite = limitSnapshotStack([
        ...(direction === "undo" ? priorRedoStack : priorUndoStack),
        inverseSnapshot,
      ]);
      const retainedInverse = opposite[opposite.length - 1];
      if (retainedInverse !== inverseSnapshot
        || fingerprintText(canonicalJsonString(retainedInverse))
          !== fingerprintText(canonicalJsonString(inverseSnapshot))) {
        throw new Error(`The ${direction} cannot be completed safely because its exact inverse snapshot exceeds the bounded local history limit. Reduce the affected organization, then try again.`);
      }
      // Clone only after the inverse is proven retainable. Until this point no
      // live stack, restored payload, local journal, or primary store changed.
      const storeBackup = cloneJsonValue(this.store);
      let pendingHistoryTransitionCommit: PendingHistoryTransitionCommit | null = null;
      let storeSaveAttempted = false;
      let olderLocalHistoryTruncated = false;
      try {
        if (direction === "undo") {
          this.data.undoStack = priorUndoStack.slice(0, -1);
          this.data.redoStack = opposite;
        } else {
          this.data.redoStack = priorRedoStack.slice(0, -1);
          this.data.undoStack = opposite;
        }
        restoreSnapshot(this.data, snapshot);
        // Historical snapshots predate the ENT destination invariant. Repair
        // the restored active payload before its first write so Undo/Redo cannot
        // persist a medication, syndrome, or procedure back into the Index.
        this.normalizeActiveDataAfterRestore();
        // Reserve the history journal against the exact bounded payload that
        // the semantic writer will hash and commit.
        enforceStoredTextBounds(this.data);
        this.invalidateRecordCache();
        const entry = this.requireActiveBase();
        pendingHistoryTransitionCommit = this.prepareHistoryTransitionCommit(
          entry,
          direction,
          snapshot,
          inverseSnapshot,
          priorUndoStack,
          priorRedoStack,
        );
        if (pendingHistoryTransitionCommit) {
          this.preparedHistoryTransitionCommit = pendingHistoryTransitionCommit;
          olderLocalHistoryTruncated = this.persistHistoryTransitionState(
            entry.id,
            pendingHistoryTransitionCommit,
            priorUndoStack,
            priorRedoStack,
            priorHistoryBinding,
          );
        }
        if (pendingHistoryTransitionCommit) {
          storeSaveAttempted = true;
          await this.savePluginDataOperation();
          this.finalizeHistoryTransitionCommit(pendingHistoryTransitionCommit);
        } else {
          // Restoring a snapshot can be a semantic no-op (for example, when it
          // differs only in device-local view/history). Persist that completed
          // history transition directly: there is no synced payload to commit
          // and therefore no primary-write crash window to journal.
          const built = this.buildDeviceLocalState();
          if (built.historyTruncated) {
            const localByBaseId = new Map(built.state.bases.map((base) => [base.baseId, base.view]));
            for (const candidate of this.store.bases) {
              const local = localByBaseId.get(candidate.id);
              candidate.data.undoStack = cloneJsonValue(local?.undoStack ?? []);
              candidate.data.redoStack = cloneJsonValue(local?.redoStack ?? []);
            }
            this.useActiveData(this.requireActiveBase().data);
          }
          // Make the durable marker-free write the final fallible boundary.
          // If it rejects, the outer transaction restores the exact prior
          // stacks; after it succeeds, no post-commit bookkeeping can turn a
          // completed local transition into an apparent failure.
          this.storeDeviceLocalState(built.state, true);
          olderLocalHistoryTruncated = built.historyTruncated;
        }
      } catch (error) {
        this.preparedHistoryTransitionCommit = null;
        this.preserveNewerCausalMetadata(storeBackup);
        this.store = storeBackup;
        this.useActiveData(this.requireActiveBase().data);
        this.invalidateRecordCache();
        const primaryWriteMayHaveBeenAttempted = storeSaveAttempted
          && !primaryStoreWriteWasNotAttempted(error);
        if (!primaryWriteMayHaveBeenAttempted) {
          // A journal/quota/backup prerequisite failed before data.json. The
          // exact prior stacks are already authoritative; retrying their local
          // persistence is best-effort and never creates semantic uncertainty.
          this.persistDeviceLocalStateSafely();
        } else if (!this.externalReloadBusy) {
          try {
            // The rejected history payload may already be on disk. Advance
            // from its causal head before publishing the restored organization
            // and device-local history.
            const compensationNeeded = this.advanceRejectedSemanticAttempts();
            if (compensationNeeded) await this.saveStoreSnapshot();
            else this.persistDeviceLocalState();
          } catch (rollbackError) {
            console.error(`Knowledge Base Command Center could not persist the failed ${direction} rollback`, rollbackError);
            this.markPersistenceUncertain(`A rejected ${direction} may have reached Sync, and its compensating rollback could not be saved. Knowledge bases remain read-only until Obsidian is restarted after the plugin data.json and a same-vault recovery are preserved.`);
            try {
              await this.refreshViews(false, true);
            } catch (refreshError) {
              console.error(`Knowledge Base Command Center restored a failed ${direction} in memory but could not refresh its view`, refreshError);
            }
            throw new Error(`The ${direction} failed and its rollback could not be saved. Organization is now read-only; preserve data.json and export a same-vault recovery before restarting Obsidian.`);
          }
        } else {
          this.advanceRejectedSemanticAttempts();
        }
        try {
          await this.refreshViews(false, true);
        } catch (refreshError) {
          console.error(`Knowledge Base Command Center restored a failed ${direction} but could not refresh its view`, refreshError);
        }
        throw error;
      }
      try {
        await this.refreshViews(false, true);
      } catch (error) {
        console.error(`Knowledge Base Command Center saved ${direction} but could not refresh its view`, error);
        new Notice(`The ${direction} was saved, but the view could not refresh. Reopen the command center to update it.`, 8000);
      }
      if (olderLocalHistoryTruncated) {
        new Notice(`To keep this ${direction} safe, older undo or redo steps in other knowledge bases were removed to stay within the 4-megabyte undo storage limit.`, 10000);
      }
      new Notice(`${direction === "undo" ? "Undid" : "Redid"}: ${snapshot.label}`);
      });
    } finally {
      this.preparedHistoryTransitionCommit = null;
      this.dataTransactionBusy = false;
      this.announceOperationsIdle();
    }
  }

  async undo(): Promise<void> { await this.applyHistory("undo"); }
  async redo(): Promise<void> { await this.applyHistory("redo"); }

  resolveLink(link: string, sourcePath: string, records: Map<string, VaultRecord>): VaultRecord | null {
    const clean = normalizeWikiLink(link);
    const file = this.app.metadataCache.getFirstLinkpathDest(clean, sourcePath);
    if (file && records.has(file.path)) return records.get(file.path) ?? null;
    const lowered = clean.toLowerCase();
    return this.recordLinkIndex.get(lowered) ?? null;
  }

  private buildBacklinkIndex(): Map<string, string[]> {
    const graph = this.app.metadataCache.resolvedLinks;
    const index = new Map<string, string[]>();
    const forward = new Map<string, string[]>();
    for (const [source, links] of Object.entries(graph)) {
      const destinations = Object.keys(links);
      if (destinations.length > 0) forward.set(source, destinations);
      for (const destination of destinations) {
        // Append in place; copying the array per backlink is quadratic on hub notes.
        const sources = index.get(destination);
        if (sources) sources.push(source);
        else index.set(destination, [source]);
      }
    }
    this.backlinkIndex = index;
    this.backlinkForward = forward;
    this.backlinkDirty.clear();
    this.backlinkGraph = graph;
    return index;
  }

  /** Remember that one source's edges may have changed; the next lookup re-reads only that source. */
  private markBacklinkSourceDirty(path: string): void {
    if (this.backlinkIndex) this.backlinkDirty.add(path);
  }

  /**
   * Re-read one source's final edges and patch the reverse index. Returns whether
   * the visible backlinks changed. A replaced resolvedLinks object invalidates
   * the whole index instead.
   */
  private patchBacklinkSource(source: string): boolean {
    const index = this.backlinkIndex;
    if (!index) return false;
    const graph = this.app.metadataCache.resolvedLinks;
    if (graph !== this.backlinkGraph) {
      this.backlinkIndex = null;
      return true;
    }
    const previous = this.backlinkForward.get(source) ?? [];
    const links = graph[source] as Record<string, number> | undefined;
    const next = links ? Object.keys(links) : [];
    const nextSet = new Set(next);
    const previousSet = new Set(previous);
    let changed = false;
    for (const destination of previous) {
      if (nextSet.has(destination)) continue;
      changed = true;
      const sources = index.get(destination);
      if (!sources) continue;
      const position = sources.indexOf(source);
      if (position >= 0) sources.splice(position, 1);
      if (sources.length === 0) index.delete(destination);
    }
    for (const destination of next) {
      if (previousSet.has(destination)) continue;
      changed = true;
      const sources = index.get(destination);
      if (sources) sources.push(source);
      else index.set(destination, [source]);
    }
    if (next.length > 0) this.backlinkForward.set(source, next);
    else this.backlinkForward.delete(source);
    return changed;
  }

  getBacklinkPaths(path: string): string[] {
    let index = this.backlinkIndex;
    if (index && this.backlinkGraph !== this.app.metadataCache.resolvedLinks) index = null;
    if (!index) index = this.buildBacklinkIndex();
    if (this.backlinkDirty.size > 0) {
      const dirty = [...this.backlinkDirty];
      this.backlinkDirty.clear();
      for (const source of dirty) this.patchBacklinkSource(source);
      index = this.backlinkIndex ?? this.buildBacklinkIndex();
    }
    return index.get(path) ?? [];
  }

  validateGenericNote(value: GenericNoteFormValue): string | null {
    if (!value.title.trim()) return "Enter a note title.";
    const basenameError = newNoteBasenameError(value.title);
    if (basenameError) return basenameError;
    if (!genericNotePath(value.folder, value.title)) return "Choose a valid note title and destination.";
    const folderError = validateWritableFolderPath(value.folder, this.app.vault.configDir);
    if (folderError) return folderError;
    if (value.mode === "template") {
      const templatePathError = validateTemplateFilePath(value.templatePath, this.data.settings.templatesFolder, this.app.vault.configDir);
      if (templatePathError) return templatePathError;
      const template = this.app.vault.getAbstractFileByPath(normalizePath(value.templatePath));
      if (!(template instanceof TFile) || template.extension.toLocaleLowerCase() !== "md") return "The selected template could not be found.";
    }
    const path = normalizePath(genericNotePath(value.folder, value.title));
    if (isImmutableSourcePath(path)) return "Notes cannot be created inside the immutable source-book folder.";
    if (this.app.vault.getAbstractFileByPath(path)) return `A note already exists at ${path}.`;
    return null;
  }

  /** Capture once, then call synchronously at the final Vault write boundary. */
  private captureNoteWriteGuard(policy: () => string | undefined = () => ""): () => void {
    this.assertDataWritable();
    const data = this.data;
    const baseId = this.getActiveKnowledgeBaseId();
    const epoch = this.dataEpoch;
    const generation = this.externalChangeGeneration;
    const configDir = this.app.vault.configDir;
    const fingerprint = policy();
    return () => {
      this.assertDataWritable();
      if (data !== this.data || baseId !== this.getActiveKnowledgeBaseId()
        || epoch !== this.dataEpoch || generation !== this.externalChangeGeneration
        || configDir !== this.app.vault.configDir || fingerprint !== policy()) {
        throw new Error("The knowledge base, synced data, or note settings changed. Reopen this action before continuing.");
      }
    };
  }

  private captureCreationTemplateGuard(value: GenericNoteFormValue): () => void {
    if (value.mode !== "template") return () => {};
    const path = normalizePath(value.templatePath);
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) throw new Error("The selected template could not be found.");
    const { mtime, size } = file.stat;
    return () => {
      if (file.path !== path || this.app.vault.getAbstractFileByPath(path) !== file
        || file.stat.mtime !== mtime || file.stat.size !== size) {
        throw new Error("The selected template changed while the note was being prepared. Reopen the action and try again.");
      }
    };
  }

  /**
   * Re-resolve a fixed Library destination against live organization state.
   * IDs, not captured objects or labels, define the target. The returned token
   * values deliberately come from the live labels so a harmless local rename
   * while the form is open cannot stamp stale YAML into the new note.
   */
  private resolveLibraryKnowledgeNoteCreationTarget(
    libraryId: string,
    target: CatalogPlacementTarget,
    policy: LibraryKnowledgeNoteCreationPolicy,
  ): { tokenContext: TemplateTokenContext; labelFingerprint: string } {
    this.assertDataWritable();
    if (this.data !== policy.openedData
      || this.getActiveKnowledgeBaseId() !== policy.openedBaseId
      || this.dataEpoch !== policy.openedDataEpoch
      || this.externalChangeGeneration !== policy.openedExternalChangeGeneration) {
      throw new Error("The active knowledge base or its synced data changed. Close and reopen this form.");
    }
    if (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0 || this.externalReloadBusy) {
      throw new Error("Another knowledge-base change is still being saved. Wait for it to finish and try again.");
    }
    const library = this.requireLibrary(libraryId, false);
    if (this.isClinicalMode() && library.sourceKind !== null) {
      throw new Error(`The built-in ${library.name} library follows native clinical source classification.`);
    }
    const layout = this.data.portableIndex.libraryLayouts[libraryId] ?? [];
    let heading = target.headingId
      ? layout.find((candidate) => candidate.id === target.headingId)
      : undefined;
    if (target.headingId && !heading) {
      throw new Error("That library heading is no longer available. Reopen the action and try again.");
    }
    if (!heading && target.subheadingId) {
      heading = layout.find((candidate) => Boolean(findSubheadingAtAnyDepth(candidate.subheadings, target.subheadingId ?? "")));
    }
    const subheading = target.subheadingId && heading
      ? findSubheadingAtAnyDepth(heading.subheadings, target.subheadingId)
      : undefined;
    if (target.subheadingId && !subheading) {
      throw new Error("That library subheading is no longer available. Reopen the action and try again.");
    }
    const tokenContext: TemplateTokenContext = {
      id: "",
      category: subheading?.title ?? heading?.title ?? library.name,
      parent: "",
      library: library.name,
      type: library.singularName,
    };
    return {
      tokenContext,
      labelFingerprint: JSON.stringify([
        library.id,
        library.name,
        library.singularName,
        heading?.id ?? "",
        heading?.title ?? "",
        subheading?.id ?? "",
        subheading?.title ?? "",
      ]),
    };
  }

  /** Move only this operation's still-identical, still-unchanged file to trash. */
  private async trashPristineUnfiledKnowledgeNote(file: TFile, expectedContent: string): Promise<"trashed" | "kept" | "trash-refused"> {
    try {
      if (this.app.vault.getAbstractFileByPath(file.path) !== file) return "kept";
      // Rollback is destructive (though recoverable), so bypass the read
      // cache and compare the latest bytes Obsidian can read from disk.
      const currentContent = await this.app.vault.read(file);
      if (currentContent !== expectedContent || this.app.vault.getAbstractFileByPath(file.path) !== file) return "kept";
      // Obsidian 1.15.1+ resolves false, without throwing, when the system
      // trash refused the file; the 1.14 typings still say Promise<void>.
      const moved: unknown = await this.app.fileManager.trashFile(file);
      return moved === false ? "trash-refused" : "trashed";
    } catch (error) {
      console.warn(`Knowledge Base Command Center preserved unfiled note ${file.path} because safe trash rollback failed`, error);
      return "kept";
    }
  }

  /**
   * Fixed-destination Library creation saga. Every potentially slow read or
   * folder write happens before the final no-await preflight and Vault.create.
   * If the subsequent organization transaction fails, only a pristine file
   * created by this exact operation is moved to Obsidian's recoverable trash.
   */
  async createKnowledgeNoteInLibrary(
    value: GenericNoteFormValue,
    libraryId: string,
    target: CatalogPlacementTarget,
    policy: LibraryKnowledgeNoteCreationPolicy,
  ): Promise<TFile> {
    value = { ...value };
    this.resolveLibraryKnowledgeNoteCreationTarget(libraryId, target, policy);
    const initialValidation = this.validateGenericNote(value);
    if (initialValidation) throw new Error(initialValidation);
    const guard = this.captureNoteWriteGuard(() => this.data.settings.templatesFolder);
    const templateGuard = this.captureCreationTemplateGuard(value);
    const path = normalizePath(genericNotePath(value.folder, value.title));
    const folder = path.includes("/") ? path.substring(0, path.lastIndexOf("/")) : "";
    let templateMarkdown = "";
    if (value.mode === "template") {
      const template = this.app.vault.getAbstractFileByPath(normalizePath(value.templatePath));
      if (!(template instanceof TFile)) throw new Error("The selected template could not be found.");
      templateMarkdown = await this.app.vault.cachedRead(template);
    }
    const createdFolders: TFolder[] = [];
    let createdFile: TFile | null = null;
    try {
      await this.ensureFolder(folder, createdFolders);
      guard();
      templateGuard();
      const liveTarget = this.resolveLibraryKnowledgeNoteCreationTarget(libraryId, target, policy);
      const finalValidation = this.validateGenericNote(value);
      if (finalValidation) throw new Error(finalValidation);
      const now = new Date();
      const content = value.mode === "template"
        ? applyTemplateTokens(
          templateMarkdown,
          value.title,
          this.today(),
          now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          liveTarget.tokenContext,
        )
        : "";
      createdFile = await this.app.vault.create(path, content);
      try {
        const postCreateTarget = this.resolveLibraryKnowledgeNoteCreationTarget(libraryId, target, policy);
        if (postCreateTarget.labelFingerprint !== liveTarget.labelFingerprint) {
          throw new Error("The Library destination labels changed while the Markdown file was being created. Reopen the action and try again.");
        }
        await this.assignRecordToLibrary(createdFile.path, libraryId, target);
        return createdFile;
      } catch (error) {
        const rollback = await this.trashPristineUnfiledKnowledgeNote(createdFile, content);
        if (rollback === "trashed") {
          await this.removeCreatedEmptyFolders(createdFolders);
          throw new Error(`The note could not be filed under the selected Library destination (${errorMessage(error)}). The unchanged Markdown file was removed using your Obsidian deletion settings.`);
        }
        if (rollback === "trash-refused") {
          throw new Error(`The note was created at ${createdFile.path}, but it could not be filed (${errorMessage(error)}). It was kept in the vault because Obsidian could not move it to the trash; use Add existing note to place it.`);
        }
        throw new Error(`The note was created at ${createdFile.path}, but it could not be filed (${errorMessage(error)}). It was preserved because it could not be proved unchanged; use Add existing note to place it.`);
      }
    } catch (error) {
      if (!createdFile) await this.removeCreatedEmptyFolders(createdFolders);
      throw error;
    }
  }

  async createKnowledgeNote(value: GenericNoteFormValue, tokenContext: TemplateTokenContext = {}): Promise<TFile> {
    value = { ...value };
    tokenContext = { ...tokenContext };
    const guard = this.captureNoteWriteGuard(() => this.data.settings.templatesFolder);
    const validation = this.validateGenericNote(value);
    if (validation) throw new Error(validation);
    const templateGuard = this.captureCreationTemplateGuard(value);
    const path = normalizePath(genericNotePath(value.folder, value.title));
    const folder = path.includes("/") ? path.substring(0, path.lastIndexOf("/")) : "";
    let content = "";
    if (value.mode === "template") {
      const template = this.app.vault.getAbstractFileByPath(normalizePath(value.templatePath));
      if (!(template instanceof TFile)) throw new Error("The selected template could not be found.");
      const now = new Date();
      content = applyTemplateTokens(
        await this.app.vault.cachedRead(template),
        value.title,
        this.today(),
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        tokenContext,
      );
    }
    const createdFolders: TFolder[] = [];
    try {
      await this.ensureFolder(folder, createdFolders);
      guard();
      templateGuard();
      const finalValidation = this.validateGenericNote(value);
      if (finalValidation) throw new Error(finalValidation);
      const file = await this.app.vault.create(path, content);
      this.invalidateRecordCache();
      return file;
    } catch (error) {
      await this.removeCreatedEmptyFolders(createdFolders);
      throw error;
    }
  }

  /** Reopen the Generic setup wizard; the ENT preset is configured only in Settings. */
  runSetupAgain(): void {
    if (this.isClinicalMode()) {
      new Notice("Setup is only for generic knowledge bases. Change this one from the plugin settings instead.", 7000);
      return;
    }
    if (this.isDataReadOnly()) {
      new Notice("Editing is paused to protect your data, so setup cannot run now. Run the sync and backup status command for details.", 8000);
      return;
    }
    const ownsBase = createOpenedBaseGuard(this, {
      message: "The active knowledge base changed. Run setup again for the current base.",
    });
    void this.withView((view) => {
      if (ownsBase()) view.openSetupWizard();
    });
  }

  openAttachmentImport(note = this.app.workspace.getActiveFile()): void {
    if (!(note instanceof TFile) || note.extension.toLocaleLowerCase() !== "md") {
      new Notice("Open the Markdown note that should receive the attachment, then try again.", 7000);
      return;
    }
    if (isImmutableSourcePath(note.path)) {
      new Notice("Immutable source-book notes cannot receive plugin attachments.", 7000);
      return;
    }
    const policy = this.captureAttachmentPolicy();
    // Opened from the Command Center, the note has no active editor cursor, so
    // a cursor default would always be refused; start at the end of the note.
    const configuredMode = this.data.settings.attachmentInsertionMode;
    const cursorAvailable = this.app.workspace.getActiveViewOfType(MarkdownView)?.file === note;
    const insertionMode = configuredMode === "cursor" && !cursorAvailable ? "end" : configuredMode;
    new AttachmentImportModal(
      this.app,
      note.path,
      policy,
      policy.storageMode === "ask"
        ? this.app.vault.getAllLoadedFiles()
          .filter((file): file is TFolder => file instanceof TFolder)
          .map((folder) => folder.path)
          .filter(Boolean)
          .sort((left, right) => left.localeCompare(right))
        : [],
      insertionMode,
      cursorAvailable,
      async (value) => {
        this.assertAttachmentOperationCurrent(note, policy);
        await this.attachFilesToNote(note, value, policy);
      },
    ).open();
  }

  private openPrivacySafeAttachmentImportCurrentNote(): void {
    const note = this.app.workspace.getActiveFile();
    if (!(note instanceof TFile)
      || note.extension.toLocaleLowerCase() !== "md"
      || isImmutableSourcePath(note.path)
      || this.app.vault.getAbstractFileByPath(note.path) !== note
      || this.isDataReadOnly()) {
      // Keep protocol notices independent of the active path, title, or reason.
      // The route carries no note identity; it may act only on local UI state.
      new Notice("No eligible active Markdown note is available for attach file.", 7000);
      return;
    }
    this.openAttachmentImport(note);
  }

  private captureAttachmentPolicy(): AttachmentOperationPolicy {
    const settings = this.data.settings;
    return Object.freeze({
      expectedBaseId: this.getActiveKnowledgeBaseId(),
      expectedDataEpoch: this.getDataEpoch(),
      storageMode: settings.attachmentStorageMode,
      configuredFolder: settings.attachmentFolder,
      marker: settings.attachmentMarker,
      heading: settings.attachmentHeading,
    });
  }

  private assertAttachmentOperationCurrent(note: TFile, policy: AttachmentOperationPolicy): void {
    this.assertDataWritable();
    if (policy.expectedBaseId !== this.getActiveKnowledgeBaseId() || policy.expectedDataEpoch !== this.getDataEpoch()) {
      throw new Error("The active knowledge base or its synced data changed. Reopen Attach file before continuing.");
    }
    const current = this.app.vault.getAbstractFileByPath(note.path);
    if (current !== note || note.extension.toLocaleLowerCase() !== "md") {
      throw new Error("The selected note changed or was replaced. Reopen it before attaching the file.");
    }
    if (isImmutableSourcePath(note.path)) throw new Error("Immutable source-book notes cannot receive plugin attachments.");
  }

  /** Cursor insertion is valid only while the note still owns the active editor. */
  private assertAttachmentEditorCurrent(note: TFile, mode: AttachmentBatchValue["insertionMode"]): void {
    if (mode === "cursor" && this.app.workspace.getActiveViewOfType(MarkdownView)?.file !== note) {
      throw new Error("Open this note in the Markdown editor to insert at the cursor, or choose marker, heading, or end of note.");
    }
  }

  async attachFileToNote(
    note: TFile,
    value: AttachmentImportValue,
    policy = this.captureAttachmentPolicy(),
  ): Promise<TFile> {
    const { file, ...options } = value;
    const [created] = await this.attachFilesToNote(note, { ...options, files: [file] }, policy);
    if (!created) throw new Error("The attachment could not be added.");
    return created;
  }

  /**
   * Copy every selected file, in order, then insert all of their links in one
   * editor or atomic note write. If a later file cannot be copied, the files
   * already copied are still linked and the failure is reported.
   */
  async attachFilesToNote(
    note: TFile,
    value: AttachmentBatchValue,
    policy = this.captureAttachmentPolicy(),
  ): Promise<TFile[]> {
    this.assertDataWritable();
    this.assertAttachmentOperationCurrent(note, policy);
    const files = [...value.files];
    if (files.length === 0) throw new Error("Choose at least one file to attach.");
    if (files.length > MAX_ATTACHMENT_FILES) throw new Error(`Choose at most ${MAX_ATTACHMENT_FILES} files at a time.`);
    for (const file of files) {
      const subject = files.length === 1 ? "The selected file" : attachmentFileName(file.name);
      if (file.size > MAX_ATTACHMENT_BYTES) throw new Error(`${subject} is larger than the 100 MB attachment limit.`);
      if (file.size < 0) throw new Error(`${subject} has an invalid size.`);
    }
    const editorView = this.app.workspace.getActiveViewOfType(MarkdownView);
    const editorOwnsNote = editorView?.file === note;
    if (value.insertionMode === "cursor" && !editorOwnsNote) {
      throw new Error("Open this note in the Markdown editor to insert at the cursor, or choose marker, heading, or end of note.");
    }
    const currentMarkdown = editorOwnsNote ? editorView.editor.getValue() : await this.app.vault.cachedRead(note);
    assertMarkdownAiLockWritable(currentMarkdown);
    const insertionTarget = value.insertionMode === "marker" ? "marker"
      : value.insertionMode === "heading" ? "heading" : "end";
    // A note whose structure refuses the links (such as an unclosed code
    // fence) is refused before any copy, so no unlinked file is left behind.
    if (value.insertionMode !== "cursor") {
      insertAttachmentReferences(currentMarkdown, ["[[attachment]]"], insertionTarget, policy.marker, policy.heading);
    }

    const created: { file: TFile; name: string }[] = [];
    let copyFailure: unknown = null;
    for (const file of files) {
      const createdFolders: TFolder[] = [];
      let bytes: ArrayBuffer | null = null;
      let copied: TFile | null = null;
      let failure: unknown = null;
      // createBinary is exclusive. Only a positively identified name collision
      // (the path or a case-equivalent sibling now exists) earns a new name, a
      // finite number of times; every other failure stops at once.
      for (let attempt = 0; attempt < MAX_ATTACHMENT_CREATE_ATTEMPTS && copied === null && failure === null; attempt += 1) {
        let destination: string;
        try {
          this.assertAttachmentEditorCurrent(note, value.insertionMode);
          destination = await this.availableAttachmentDestination(note, file.name, value.requestedFolder, policy, createdFolders);
          this.assertAttachmentOperationCurrent(note, policy);
          this.assertAttachmentEditorCurrent(note, value.insertionMode);
          bytes ??= await file.arrayBuffer();
          this.assertAttachmentOperationCurrent(note, policy);
          this.assertAttachmentEditorCurrent(note, value.insertionMode);
        } catch (error) {
          failure = error;
          break;
        }
        try {
          copied = await this.app.vault.createBinary(destination, bytes);
        } catch (error) {
          console.error("Knowledge Base Command Center could not copy the selected attachment", error);
          if (policy.storageMode !== "obsidian" && isAttachmentExistsError(error) && this.attachmentPathTaken(destination)) continue;
          failure = new Error(`The attachment could not be copied to ${destination}.`);
        }
      }
      if (copied === null && failure === null) {
        failure = new Error(`No unused name was found for ${attachmentFileName(file.name)} after ${MAX_ATTACHMENT_CREATE_ATTEMPTS} attempts. Nothing was overwritten.`);
      }
      if (copied === null) {
        await this.removeCreatedEmptyFolders(createdFolders);
        if (created.length === 0) throw failure;
        copyFailure = failure;
        break;
      }
      created.push({ file: copied, name: file.name });
    }
    try {
      this.assertAttachmentOperationCurrent(note, policy);
      const references = created.map(({ file, name }) => attachmentReference(
        this.app.fileManager.generateMarkdownLink(file, note.path),
        name,
        value.display,
      ));
      if (references.some((reference) => !reference)) throw new Error("Obsidian generated an empty attachment link.");
      if (value.insertionMode === "cursor") {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (view?.file !== note) throw new Error("The active editor changed before the link was inserted.");
        this.assertAttachmentOperationCurrent(note, policy);
        assertMarkdownAiLockWritable(view.editor.getValue());
        view.editor.replaceRange(references.join("\n"), view.editor.getCursor());
      } else {
        this.assertAttachmentOperationCurrent(note, policy);
        await this.app.vault.process(note, (markdown) => {
          this.assertAttachmentOperationCurrent(note, policy);
          assertMarkdownAiLockWritable(markdown);
          return insertAttachmentReferences(
            markdown,
            references,
            insertionTarget,
            policy.marker,
            policy.heading,
          );
        });
      }
    } catch (error) {
      console.error("Knowledge Base Command Center copied an attachment but could not insert its link", error);
      const paths = created.map(({ file }) => file.path);
      const reason = errorMessage(error, "").trim().replace(/\.$/u, "");
      const because = reason ? ` (${reason})` : "";
      throw new AttachmentLinkInsertionError(paths.length === 1
        ? `The file was copied to ${paths[0] ?? ""}, but its Markdown link could not be inserted${because}. Add the link manually.`
        : `The files were copied to ${paths.join(", ")}, but their Markdown links could not be inserted${because}. Add the links manually.`, paths);
    }
    if (copyFailure !== null) {
      new Notice(
        `Attached ${created.length} of ${files.length} files. ${errorMessage(copyFailure, "The next file could not be copied.")} The remaining files were not copied.`,
        12000,
      );
    } else {
      new Notice(created.length === 1
        ? `Attached ${attachmentFileName(created[0]?.name ?? "")} inside the vault.`
        : `Attached ${created.length} files inside the vault.`, 5000);
    }
    return created.map(({ file }) => file);
  }

  private async availableAttachmentDestination(
    note: TFile,
    originalName: string,
    requestedFolder: string,
    policy: AttachmentOperationPolicy,
    createdFolders: TFolder[],
  ): Promise<string> {
    const mode = policy.storageMode;
    if (mode === "obsidian") {
      const destination = normalizePath(await this.app.fileManager.getAvailablePathForAttachment(attachmentFileName(originalName), note.path));
      const folder = destination.includes("/") ? destination.slice(0, destination.lastIndexOf("/")) : "";
      const error = validateWritableFolderPath(folder, this.app.vault.configDir);
      if (error || isImmutableSourcePath(destination)) throw new Error(error ?? "Obsidian selected an immutable source-book folder.");
      return destination;
    }

    const rawFolder = mode === "note-subfolder"
      ? noteAttachmentFolder(note.path)
      : mode === "ask"
        ? requestedFolder
        : policy.configuredFolder;
    const folder = canonicalAttachmentFolder(rawFolder);
    const error = validateWritableFolderPath(folder, this.app.vault.configDir);
    if (error) throw new Error(error);
    if (isImmutableSourcePath(`${folder}/attachment`)) throw new Error("Attachments cannot be stored inside immutable source-book folders.");
    await this.ensureFolder(folder, createdFolders);
    for (let suffix = 0; suffix <= 10_000; suffix += 1) {
      const path = attachmentPathCandidate(folder, originalName, suffix);
      if (isImmutableSourcePath(path)) throw new Error("Attachments cannot be stored inside immutable source-book folders.");
      if (!this.attachmentPathTaken(path)) return path;
    }
    throw new Error("No collision-free attachment filename could be created in that folder.");
  }

  /** True when the exact path, or a sibling equal after Unicode and case folding, already exists (file or folder). */
  private attachmentPathTaken(path: string): boolean {
    if (this.app.vault.getAbstractFileByPath(path)) return true;
    const slash = path.lastIndexOf("/");
    const parent = this.app.vault.getAbstractFileByPath(slash > 0 ? path.slice(0, slash) : "/");
    if (!(parent instanceof TFolder)) return false;
    const key = attachmentCollisionKey(path.slice(slash + 1));
    return parent.children.some((child) => attachmentCollisionKey(child.name) === key);
  }

  getPortableJsonFiles(): TFile[] {
    return this.app.vault.getFiles()
      .filter((file) => file.extension.toLowerCase() === "json")
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  /**
   * Preserve a complete local plugin envelope before Sync conflict handling can
   * replace it. The rescue is intentionally private and contains no note
   * bodies, but it does contain exact vault-relative paths and organization.
   */
  private async writeConflictRescueStore(store: PluginStore, reason: string): Promise<string> {
    try {
      const serializedStore = JSON.stringify(store);
      // A cached path is a claim, not proof: reuse it only when the saved file
      // still exists holding exactly the bytes that were written.
      if (serializedStore === this.lastConflictRescueStore && this.lastConflictRescuePath
        && await this.conflictRescueFileHolds(this.lastConflictRescuePath, this.lastConflictRescueContent, true)) {
        return this.lastConflictRescuePath;
      }
      const written = await this.writePortableJsonText("conflict", {
        kind: "knowledge-base-command-center-conflict-rescue",
        version: 1,
        exportedAt: new Date().toISOString(),
        reason,
        privacy: "Contains plugin organization and exact vault-relative paths; note contents are not included.",
        store,
      });
      // The new file is never trusted until it reads back byte-for-byte.
      if (!await this.conflictRescueFileHolds(written.file.path, written.content, false)) {
        throw new Error("the conflict rescue could not be verified");
      }
      this.lastConflictRescueStore = serializedStore;
      this.lastConflictRescuePath = written.file.path;
      this.lastConflictRescueContent = written.content;
      return written.file.path;
    } catch {
      console.error("Knowledge Base Command Center could not write a Sync conflict rescue.");
      return "";
    }
  }

  /**
   * True when `path` holds exactly `content`. With `checkSize`, the reported
   * size must equal the UTF-8 byte length before the file is read; any error or
   * doubt is "no", which makes the caller write a new verified file.
   */
  private async conflictRescueFileHolds(path: string, content: string, checkSize: boolean): Promise<boolean> {
    try {
      const adapter = this.app.vault.adapter;
      if (checkSize) {
        const stat = await adapter.stat(path);
        if (!stat || stat.size !== new TextEncoder().encode(content).length) return false;
      }
      return await adapter.read(path) === content;
    } catch {
      return false;
    }
  }

  async writePortableJson(kind: "backup" | "workspace" | "portable" | "portfolio" | "conflict", value: unknown): Promise<TFile> {
    return (await this.writePortableJsonText(kind, value)).file;
  }

  private async writePortableJsonText(
    kind: "backup" | "workspace" | "portable" | "portfolio" | "conflict",
    value: unknown,
  ): Promise<{ file: TFile; content: string }> {
    // Per-base setting; cleanSettings guarantees it non-empty, and the
    // classifier never reads it, so relocating it cannot orphan notes.
    const configuredFolder = this.data.settings.exportsFolder.trim().replace(/^\/+|\/+$/gu, "")
      || DEFAULT_EXPORTS_FOLDER;
    const folderError = validateWritableFolderPath(configuredFolder, this.app.vault.configDir);
    if (folderError) throw new Error(`The exports folder is not writable. ${folderError}`);
    const folder = normalizePath(configuredFolder);
    const content = `${JSON.stringify(value, null, 2)}\n`;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const basePath = normalizePath(`${folder}/knowledge-base-command-center-${kind}-${stamp}`);
    let path = `${basePath}.json`;
    let suffix = 2;
    while (this.app.vault.getAbstractFileByPath(path)) {
      path = `${basePath}-${suffix}.json`;
      suffix += 1;
    }
    const createdFolders: TFolder[] = [];
    try {
      await this.ensureFolder(folder, createdFolders);
      return { file: await this.app.vault.create(path, content), content };
    } catch (error) {
      await this.removeCreatedEmptyFolders(createdFolders);
      throw error;
    }
  }

  async readPortableJson(file: TFile): Promise<unknown> {
    if (file.extension.toLowerCase() !== "json") throw new Error("Choose a JSON export file.");
    if (file.stat.size > MAX_PORTABLE_PACKAGE_BYTES) throw new Error("The selected JSON is larger than the 10 MB import limit.");
    return JSON.parse(await this.app.vault.read(file)) as unknown;
  }

  async readPortfolioJson(file: TFile): Promise<unknown> {
    if (file.extension.toLowerCase() !== "json") throw new Error("Choose a JSON portfolio export file.");
    if (file.stat.size > MAX_PORTFOLIO_BUNDLE_BYTES) throw new Error("The selected portfolio is larger than the 32 MB import limit.");
    return JSON.parse(await this.app.vault.read(file)) as unknown;
  }

  validateProposal(value: TopicFormValue, currentPath = ""): string | null {
    if (!value.title) return "Enter a topic title.";
    const basenameError = newNoteBasenameError(value.title);
    if (basenameError) return basenameError;
    const folder = normalizePath(this.data.settings.proposalFolder);
    const folderError = this.isClinicalMode()
      ? validateProposalFolderPath(folder, this.app.vault.configDir)
      : validateWritableFolderPath(folder, this.app.vault.configDir);
    if (folderError) return folderError;
    const path = normalizePath(proposalPath(folder, value.title));
    const existing = this.app.vault.getAbstractFileByPath(path);
    if (existing && path !== currentPath) return `A note already exists at ${path}.`;
    return null;
  }

  validateCanonical(value: TopicFormValue, currentPath = "", preserveCurrentPath = false): string | null {
    if (!value.title) return "Enter a topic title.";
    if (!canonicalIdIsValid(value.curriculumId, value.domain)) return "Curriculum ID does not match the selected domain or expected ENT-XXX-### format.";
    if (!value.priority) return "Choose a study priority.";
    const loweredTitle = value.title.toLowerCase();
    const duplicate = this.getCanonicalTopics().find((record) => record.path !== currentPath && (
      record.curriculumId.toLowerCase() === value.curriculumId.toLowerCase()
      || record.title.toLowerCase() === loweredTitle
      || record.aliases.some((alias) => alias.toLowerCase() === loweredTitle)
    ));
    if (duplicate) return `Duplicate curriculum ID, title, or alias conflicts with ${duplicate.curriculumId} · ${duplicate.title}.`;
    const hierarchyError = canonicalHierarchyIssue(value, this.getCanonicalTopics(), currentPath);
    if (hierarchyError) return hierarchyError;
    if (!preserveCurrentPath) {
      const path = normalizePath(canonicalPath(value, this.data.settings.primaryFolder));
      const existing = this.app.vault.getAbstractFileByPath(path);
      if (existing && path !== currentPath) return `A note already exists at ${path}.`;
    }
    return null;
  }

  async createProposal(value: TopicFormValue): Promise<TFile> {
    value = { ...value };
    const guard = this.captureNoteWriteGuard(() => JSON.stringify([
      this.data.settings.proposalFolder, this.data.settings.workspaceMode,
    ]));
    const parent = value.parentPath ? this.app.vault.getAbstractFileByPath(value.parentPath) : null;
    const validation = this.validateProposal(value);
    if (validation) throw new Error(validation);
    const path = normalizePath(proposalPath(this.data.settings.proposalFolder, value.title));
    const content = buildProposalMarkdown({
      title: value.title,
      domain: value.domain,
      parentPath: value.parentPath,
      parentTopic: this.parentWikiLink(value.parentPath),
      topicKind: value.topicKind,
      priority: value.priority,
      safetyCritical: value.safetyCritical,
    }, this.today());
    const createdFolders: TFolder[] = [];
    let file: TFile;
    try {
      await this.ensureFolder(path.substring(0, path.lastIndexOf("/")), createdFolders);
      guard();
      const finalValidation = this.validateProposal(value);
      if (finalValidation) throw new Error(finalValidation);
      if (value.parentPath && this.app.vault.getAbstractFileByPath(value.parentPath) !== parent) {
        throw new Error("The parent note changed. Reopen this action before continuing.");
      }
      file = await this.app.vault.create(path, content);
    } catch (error) {
      await this.removeCreatedEmptyFolders(createdFolders);
      throw error;
    }
    this.invalidateRecordCache();
    try {
      await this.refreshViews();
    } catch (error) {
      console.error("Knowledge Base Command Center created the topic proposal but could not refresh its view", error);
      new Notice(`The topic proposal was created at ${file.path}, but the view could not refresh. Open the note from the file explorer.`, 9000);
    }
    return file;
  }

  async createCanonical(value: TopicFormValue): Promise<TFile> {
    value = { ...value };
    const guard = this.captureNoteWriteGuard(() => JSON.stringify([
      this.data.settings.primaryFolder, this.data.settings.workspaceMode,
    ]));
    const parent = value.parentPath ? this.app.vault.getAbstractFileByPath(value.parentPath) : null;
    const validation = this.validateCanonical(value);
    if (validation) throw new Error(validation);
    const path = normalizePath(canonicalPath(value, this.data.settings.primaryFolder));
    const content = buildCanonicalMarkdown({
      title: value.title,
      domain: value.domain,
      curriculumId: value.curriculumId,
      parentTopic: this.parentWikiLink(value.parentPath),
      topicKind: value.topicKind,
      priority: value.priority,
      safetyCritical: value.safetyCritical,
    }, this.today());
    const createdFolders: TFolder[] = [];
    let file: TFile;
    try {
      await this.ensureFolder(path.substring(0, path.lastIndexOf("/")), createdFolders);
      guard();
      const finalValidation = this.validateCanonical(value);
      if (finalValidation) throw new Error(finalValidation);
      if (value.parentPath && this.app.vault.getAbstractFileByPath(value.parentPath) !== parent) {
        throw new Error("The parent note changed. Reopen this action before continuing.");
      }
      file = await this.app.vault.create(path, content);
    } catch (error) {
      await this.removeCreatedEmptyFolders(createdFolders);
      throw error;
    }
    this.invalidateRecordCache();
    try {
      await this.refreshViews();
    } catch (error) {
      console.error("Knowledge Base Command Center created the canonical topic but could not refresh its view", error);
      new Notice(`The canonical topic was created at ${file.path}, but the view could not refresh. Open the note from the file explorer.`, 9000);
    }
    return file;
  }

  private assertNoteOperationFile(file: TFile, expectedPath: string, label: string): void {
    if (file.path !== expectedPath || this.app.vault.getAbstractFileByPath(expectedPath) !== file) {
      throw new Error(`${label} was replaced or moved while this operation was running. No unrelated file was changed.`);
    }
  }

  async promoteProposal(sourcePath: string, value: TopicFormValue): Promise<TFile> {
    this.assertDataWritable();
    const source = this.app.vault.getAbstractFileByPath(sourcePath);
    if (!(source instanceof TFile)) throw new Error("The proposal note could not be found.");
    const frontmatter = asUnknownRecord(this.app.metadataCache.getFileCache(source)?.frontmatter);
    if (frontmatter.type !== "topic-proposal") throw new Error("Only a topic-proposal note can be promoted.");
    if (frontmatter.ai_lock === true) throw new Error("This proposal has ai_lock: true and cannot be changed.");
    const validation = this.validateCanonical(value, sourcePath);
    if (validation) throw new Error(validation);
    const destination = normalizePath(canonicalPath(value, this.data.settings.primaryFolder));
    const originalContent = await this.app.vault.read(source);
    this.assertNoteOperationFile(source, sourcePath, "The proposal note");
    assertMarkdownAiLockWritable(originalContent);
    const originalState = markdownOperationState(originalContent);
    if (originalState.frontmatter.type !== "topic-proposal") {
      throw new Error("The proposal changed before promotion began. Only a topic-proposal note can be promoted.");
    }
    const originalPath = source.path;
    const createdFolders: TFolder[] = [];
    let rollbackExpectedContent = originalContent;
    this.assertRenameJournalRoom();
    try {
      await this.ensureFolder(destination.substring(0, destination.lastIndexOf("/")), createdFolders);
      this.assertNoteOperationFile(source, originalPath, "The proposal note");
      await this.app.fileManager.renameFile(source, destination);
      const moved = this.app.vault.getAbstractFileByPath(destination);
      if (moved !== source) {
        throw new Error("The promoted note was replaced at its destination while it was being moved. The replacement was not changed.");
      }
      this.assertNoteOperationFile(source, destination, "The promoted note");
      const contentAtMutationBoundary = await this.app.vault.read(source);
      this.assertNoteOperationFile(source, destination, "The promoted note");
      assertMarkdownAiLockWritable(contentAtMutationBoundary);
      if (contentAtMutationBoundary !== originalContent) {
        throw new Error("The proposal changed before its clinical frontmatter could be updated. Its newer content was kept.");
      }
      let expectedFrontmatterFingerprint: string | null = null;
      await this.app.fileManager.processFrontMatter(source, (metadata) => {
        this.assertNoteOperationFile(source, destination, "The promoted note");
        const liveMetadata = asUnknownRecord(metadata as unknown);
        if (liveMetadata.type !== "topic-proposal") {
          throw new Error("The proposal changed before its clinical frontmatter could be updated.");
        }
        if (liveMetadata.ai_lock === true) {
          throw new Error("This proposal became locked before its clinical frontmatter could be updated.");
        }
        applyCanonicalFrontmatter(liveMetadata, {
          value,
          parentTopic: this.parentWikiLink(value.parentPath),
          date: this.today(),
          forceUnverified: true,
          removeProposalFields: true,
        });
        expectedFrontmatterFingerprint = canonicalJsonString(liveMetadata);
      });
      this.assertNoteOperationFile(source, destination, "The promoted note");
      if (expectedFrontmatterFingerprint === null) {
        throw new Error("The proposal frontmatter update did not produce a verifiable operation token.");
      }
      const frontmatterOperationContent = await this.app.vault.read(source);
      this.assertNoteOperationFile(source, destination, "The promoted note");
      assertMarkdownAiLockWritable(frontmatterOperationContent);
      const frontmatterOperationState = markdownOperationState(frontmatterOperationContent);
      if (canonicalJsonString(frontmatterOperationState.frontmatter) !== expectedFrontmatterFingerprint
        || frontmatterOperationState.body !== originalState.body) {
        throw new Error("The proposal changed while its clinical frontmatter was being updated. Its newer content was kept, and automatic rollback will leave its current path untouched.");
      }
      // This read is accepted as an operation-owned rollback token only after
      // the complete semantic frontmatter and body were proven above.
      rollbackExpectedContent = frontmatterOperationContent;
      let rewrittenContent = rollbackExpectedContent;
      let contentChangedBeforeRewrite = false;
      await this.app.vault.process(source, (content) => {
        this.assertNoteOperationFile(source, destination, "The promoted note");
        if (content !== rollbackExpectedContent) {
          contentChangedBeforeRewrite = true;
          return content;
        }
        assertMarkdownAiLockWritable(content);
        rewrittenContent = rewriteTopLevelHeading(content, value.title)
          .replace(/> \[!warning\] Topic proposal — unverified\n> .*\n/, () => "> [!warning] Unverified clinical-topic scaffold\n> This educational note is now structurally canonical but remains unverified until the vault owner reviews source-traced content.\n");
        return rewrittenContent;
      });
      this.assertNoteOperationFile(source, destination, "The promoted note");
      if (contentChangedBeforeRewrite) {
        throw new Error("The proposal changed after its frontmatter was updated. Its newer content was kept, and automatic rollback will leave its current path untouched.");
      }
      rollbackExpectedContent = rewrittenContent;
      this.invalidateRecordCache();
    } catch (error) {
      let rollbackError: unknown = null;
      try {
        await this.restoreMovedFile(source, originalPath, destination, originalContent, rollbackExpectedContent);
      } catch (caughtRollbackError) {
        rollbackError = caughtRollbackError;
        console.error("Knowledge Base Command Center promotion rollback failed", caughtRollbackError);
      }
      await this.removeCreatedEmptyFolders(createdFolders);
      if (rollbackError) throw this.operationFailureWithRollback("promotion", error, rollbackError, originalPath, destination);
      throw error;
    }
    try {
      await this.refreshViews();
    } catch (error) {
      // Presentation is outside the note transaction. Once the exact note
      // write committed, a view failure must never roll durable content back.
      console.error("Knowledge Base Command Center could not refresh views after proposal promotion", error);
      new Notice("The proposal was promoted, but the knowledge base view could not refresh. Reopen the view to see the committed note.", 10000);
    }
    return source;
  }

  async editCanonicalPlacement(sourcePath: string, value: TopicFormValue): Promise<TFile> {
    this.assertDataWritable();
    const source = this.app.vault.getAbstractFileByPath(sourcePath);
    if (!(source instanceof TFile)) throw new Error("The canonical note could not be found.");
    const frontmatter = asUnknownRecord(this.app.metadataCache.getFileCache(source)?.frontmatter);
    if (frontmatter.ai_lock === true) throw new Error("This note has ai_lock: true and cannot be changed.");
    if (!asText(frontmatter.curriculum_id)) throw new Error("Only a canonical topic can use placement editing.");
    const currentRecord = this.getRecord(sourcePath);
    const preserveCurrentPath = canonicalPathInputsUnchanged(currentRecord, value);
    const validation = this.validateCanonical(value, sourcePath, preserveCurrentPath);
    if (validation) throw new Error(validation);
    // Sanitization rules may become stricter over time. Editing parent, priority,
    // or other metadata must not silently migrate an existing filename.
    const destination = preserveCurrentPath
      ? source.path
      : normalizePath(canonicalPath(value, this.data.settings.primaryFolder));
    const originalContent = await this.app.vault.read(source);
    this.assertNoteOperationFile(source, sourcePath, "The canonical note");
    assertMarkdownAiLockWritable(originalContent);
    const originalState = markdownOperationState(originalContent);
    if (!asText(originalState.frontmatter.curriculum_id)) {
      throw new Error("The note changed before placement editing began. Only a canonical topic can use placement editing.");
    }
    const originalPath = source.path;
    const createdFolders: TFolder[] = [];
    let rollbackExpectedContent = originalContent;
    try {
      if (destination !== originalPath) {
        this.assertRenameJournalRoom();
        await this.ensureFolder(destination.substring(0, destination.lastIndexOf("/")), createdFolders);
        this.assertNoteOperationFile(source, originalPath, "The canonical note");
        await this.app.fileManager.renameFile(source, destination);
        const moved = this.app.vault.getAbstractFileByPath(destination);
        if (moved !== source) {
          throw new Error("The canonical note was replaced at its destination while it was being moved. The replacement was not changed.");
        }
      }
      this.assertNoteOperationFile(source, destination, "The canonical note");
      const contentAtMutationBoundary = await this.app.vault.read(source);
      this.assertNoteOperationFile(source, destination, "The canonical note");
      assertMarkdownAiLockWritable(contentAtMutationBoundary);
      if (contentAtMutationBoundary !== originalContent) {
        throw new Error("The canonical note changed before its clinical frontmatter could be updated. Its newer content was kept.");
      }
      let expectedFrontmatterFingerprint: string | null = null;
      await this.app.fileManager.processFrontMatter(source, (metadata) => {
        this.assertNoteOperationFile(source, destination, "The canonical note");
        const liveMetadata = asUnknownRecord(metadata as unknown);
        if (!asText(liveMetadata.curriculum_id)) {
          throw new Error("The note changed before its clinical frontmatter could be updated.");
        }
        if (liveMetadata.ai_lock === true) {
          throw new Error("This note became locked before its clinical frontmatter could be updated.");
        }
        applyCanonicalFrontmatter(liveMetadata, {
          value,
          parentTopic: this.parentWikiLink(value.parentPath),
          date: this.today(),
          forceUnverified: false,
        });
        expectedFrontmatterFingerprint = canonicalJsonString(liveMetadata);
      });
      this.assertNoteOperationFile(source, destination, "The canonical note");
      if (expectedFrontmatterFingerprint === null) {
        throw new Error("The canonical frontmatter update did not produce a verifiable operation token.");
      }
      const frontmatterOperationContent = await this.app.vault.read(source);
      this.assertNoteOperationFile(source, destination, "The canonical note");
      assertMarkdownAiLockWritable(frontmatterOperationContent);
      const frontmatterOperationState = markdownOperationState(frontmatterOperationContent);
      if (canonicalJsonString(frontmatterOperationState.frontmatter) !== expectedFrontmatterFingerprint
        || frontmatterOperationState.body !== originalState.body) {
        throw new Error("The canonical note changed while its clinical frontmatter was being updated. Its newer content was kept, and automatic rollback will leave its current path untouched.");
      }
      // Do not adopt an arbitrary post-await read as rollback authority.
      rollbackExpectedContent = frontmatterOperationContent;
      let rewrittenContent = rollbackExpectedContent;
      let contentChangedBeforeRewrite = false;
      await this.app.vault.process(source, (content) => {
        this.assertNoteOperationFile(source, destination, "The canonical note");
        if (content !== rollbackExpectedContent) {
          contentChangedBeforeRewrite = true;
          return content;
        }
        assertMarkdownAiLockWritable(content);
        rewrittenContent = rewriteTopLevelHeading(content, value.title);
        return rewrittenContent;
      });
      this.assertNoteOperationFile(source, destination, "The canonical note");
      if (contentChangedBeforeRewrite) {
        throw new Error("The canonical note changed after its frontmatter was updated. Its newer content was kept, and automatic rollback will leave its current path untouched.");
      }
      rollbackExpectedContent = rewrittenContent;
      this.invalidateRecordCache();
    } catch (error) {
      let rollbackError: unknown = null;
      try {
        await this.restoreMovedFile(source, originalPath, destination, originalContent, rollbackExpectedContent);
      } catch (caughtRollbackError) {
        rollbackError = caughtRollbackError;
        console.error("Knowledge Base Command Center placement rollback failed", caughtRollbackError);
      }
      await this.removeCreatedEmptyFolders(createdFolders);
      if (rollbackError) throw this.operationFailureWithRollback("placement", error, rollbackError, originalPath, destination);
      throw error;
    }
    try {
      await this.refreshViews();
    } catch (error) {
      console.error("Knowledge Base Command Center could not refresh views after canonical placement", error);
      new Notice("The canonical note placement was saved, but the knowledge base view could not refresh. Reopen the view to see the committed note.", 10000);
    }
    return source;
  }

  private parentWikiLink(path: string): string {
    if (!path) return "";
    const parent = this.getCanonicalTopics().find((record) => record.path === path);
    if (!parent) return "";
    return `[[${parent.path.replace(/\.md$/, "").split("/").pop()}|${parent.sourceTitle || parent.title}]]`;
  }

  private today(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  private async ensureFolder(path: string, createdFolders: TFolder[] = []): Promise<void> {
    // Obsidian normalizes an empty path to "/"; the vault root always exists.
    const normalized = normalizePath(path).replace(/^\/+|\/+$/gu, "");
    if (!normalized) return;
    let built = "";
    for (const segment of normalized.split("/")) {
      built = built ? `${built}/${segment}` : segment;
      const existing = this.app.vault.getAbstractFileByPath(built);
      if (existing instanceof TFolder) continue;
      if (existing) throw new Error(`${built} exists but is not a folder.`);
      const created = await this.app.vault.createFolder(built);
      if (created instanceof TFolder) createdFolders.push(created);
    }
  }

  /** Remove only folders created by the failed operation and still confirmed empty. */
  private async removeCreatedEmptyFolders(createdFolders: TFolder[]): Promise<void> {
    for (const folder of [...createdFolders].reverse()) {
      const current = this.app.vault.getAbstractFileByPath(folder.path);
      if (current !== folder || folder.children.length > 0) continue;
      try {
        await this.app.fileManager.trashFile(folder);
      } catch (error) {
        // Leaving an empty folder is safer than broadening rollback deletion.
        console.warn(`Knowledge Base Command Center could not remove the empty rollback folder ${folder.path}`, error);
      }
    }
  }

  private async restoreMovedFile(
    operationFile: TFile,
    originalPath: string,
    destination: string,
    originalContent: string,
    expectedOperationContent: string,
  ): Promise<void> {
    const destinationFile = this.app.vault.getAbstractFileByPath(destination);
    const originalFile = this.app.vault.getAbstractFileByPath(originalPath);
    const operationAtOriginal = originalFile === operationFile;
    const operationAtDestination = destinationFile === operationFile;
    if (!operationAtOriginal && !operationAtDestination) {
      if (originalFile instanceof TFile && destinationFile instanceof TFile) {
        throw new Error(`Both ${originalPath} and ${destination} exist, but the file moved by this operation could not be identified. No content was changed.`);
      }
      throw new Error(`The file moved by this operation could not be safely identified at either ${originalPath} or ${destination}. No content was changed.`);
    }
    // Never select a file merely because it occupies the destination path. A
    // Sync client may create that path between validation and rename. Object
    // identity keeps rollback scoped to the exact TFile this operation began
    // with and prevents unrelated destination content from being overwritten.
    const file = operationFile;
    const failures: string[] = [];
    let contentChangedConcurrently = false;
    try {
      await this.app.vault.process(file, (content) => {
        if (content !== expectedOperationContent) {
          contentChangedConcurrently = true;
          return content;
        }
        return originalContent;
      });
    } catch (error) {
      failures.push(`content restore failed (${errorMessage(error)})`);
    }
    if (contentChangedConcurrently) {
      failures.push(`content and path restore skipped because ${file.path} changed after this operation's last write`);
    } else if (file.path !== originalPath) {
      try {
        await this.app.fileManager.renameFile(file, originalPath);
      } catch (error) {
        failures.push(`path restore failed (${errorMessage(error)})`);
      }
    }
    if (failures.length > 0) throw new Error(failures.join("; "));
  }

  private operationFailureWithRollback(
    operation: "promotion" | "placement",
    error: unknown,
    rollbackError: unknown,
    originalPath: string,
    destination: string,
  ): Error {
    const operationMessage = errorMessage(error);
    const rollbackMessage = errorMessage(rollbackError);
    return new Error(`${operationMessage} Automatic ${operation} rollback also failed (${rollbackMessage}). Inspect “${originalPath}” and “${destination}” before retrying; no further automatic changes were attempted.`);
  }

  private handleVaultRenameEvent(file: TAbstractFile, oldPath: string): void {
    if (!(file instanceof TFile) && !(file instanceof TFolder)) return;
    this.rewriteKbccReturnNavigationPaths(oldPath, file.path);
    const event: PendingVaultRename = { oldPath, newPath: file.path, folderRename: file instanceof TFolder };
    if (this.recordWaitingVaultRename(event)) {
      this.invalidateRecordCache();
      return;
    }
    // Every state obeys the same bound. A blocked journal's complete prefix is
    // frozen, and a foreign or read-only session refuses (rather than stores)
    // the event that would pass the bound, keeping the foreign raw evidence.
    const retained = this.retainedVaultRenameJournal;
    const ownsJournal = !retained || boundVaultIdOf(retained) === this.store.vaultId;
    if (this.vaultRenameSessionOverflow || (ownsJournal && retained?.blocked)) {
      this.invalidateRecordCache();
      return;
    }
    if (!vaultRenameAppendFits({ kind: "bound", vaultId: this.store.vaultId }, this.pendingVaultRenames, event)) {
      if (ownsJournal) {
        this.blockVaultRenameJournal("overflow", { kind: "bound", vaultId: this.store.vaultId }, this.pendingVaultRenames);
      } else {
        this.vaultRenameSessionOverflow = true;
        this.noticeVaultRenameBlocked("overflow");
      }
      this.invalidateRecordCache();
      return;
    }
    this.pendingVaultRenames.push(event);
    try {
      this.writeVaultRenameJournal(this.pendingVaultRenames);
      this.journaledVaultRenameCount = this.pendingVaultRenames.length;
    } catch (error) {
      // The in-memory overlay and immediate repair still protect this session.
      // The Notice is intentionally path-free because storage errors and vault
      // paths can contain private information.
      console.error("Knowledge Base Command Center could not persist a vault-rename repair journal", error);
      this.noticeVaultRenameJournalWriteFailure();
    }
    // The file has already moved while handleRename may still be waiting behind
    // Sync or another transaction. Evict every projection now so a search can
    // never publish the old path during that wait (or after a read-only rename
    // repair is rejected).
    this.invalidateRecordCache();
    this.schedulePendingVaultRenameRepairs();
  }

  private schedulePendingVaultRenameRepairs(): void {
    if (this.pendingVaultRenames.length === 0 || !this.vaultRenameReplayAllowed()) return;
    const repair = this.vaultRenameRepairQueue.then(async () => {
      // Process physical renames in event order. If one durable repair fails,
      // later overlays and their journal remain composed instead of being
      // removed from underneath an earlier stale persisted path.
      while (this.pendingVaultRenames.length > 0) {
        const pending = this.pendingVaultRenames[0];
        if (!pending) break;
        // Waiting is a result, not an error: evidence stays, nothing spins.
        if (this.vaultRenameHeadNeedsHold(pending)) break;
        try {
          await this.handleRename(pending.oldPath, pending.newPath, pending.folderRename);
        } catch (error) {
          if (error instanceof VaultRenameReplayWaiting) break;
          throw error;
        }
        if (this.journaledVaultRenameCount > 0) {
          const remaining = this.pendingVaultRenames.slice(1);
          try {
            // Cleanup is ordered after the semantic commit. If it fails, keep
            // the entry and stop; replaying that idempotent rewrite on restart
            // is safer than forgetting the only proof of the physical rename.
            this.writeVaultRenameJournal(remaining);
          } catch (error) {
            console.error("Knowledge Base Command Center could not finalize a vault-rename repair journal", error);
            this.noticeVaultRenameJournalWriteFailure();
            throw new Error("The note-path repair was saved, but its restart journal could not be finalized. The recovery entry was kept and can be replayed safely.");
          }
          this.journaledVaultRenameCount = remaining.length;
        }
        if (this.pendingVaultRenames[0] === pending) this.pendingVaultRenames.shift();
        else {
          const index = this.pendingVaultRenames.indexOf(pending);
          if (index >= 0) this.pendingVaultRenames.splice(index, 1);
        }
        // The durable store is authoritative through this event. Cancel every
        // projection that was built with the now-removed temporary overlay.
        this.invalidateRecordCache();
      }
    });
    this.vaultRenameRepairQueue = repair.catch(() => {});
    this.run(() => repair);
  }

  private async handleRename(oldPath: string, newPath: string, folderRename = false): Promise<void> {
    const deferredBefore = this.deferredReloadCount;
    const refusedBefore = this.unreadRefusalCount;
    for (;;) {
      // The file keeps changing: keep the rename in the journal for a later try.
      if (this.deferredReloadCount !== deferredBefore || this.unreadRefusalCount - refusedBefore >= UNREAD_PRIMARY_LIMIT) {
        new Notice("The plugin's data file keeps changing, so a renamed note's path is not updated yet. It will be updated at the next rename or restart.", 12000);
        throw new VaultRenameReplayWaiting();
      }
      // Wait outside the shared logical-operation slot. A Sync callback that
      // starts while a rename transaction is active is deliberately queued
      // behind that transaction; awaiting it from inside the slot would make
      // the two operations wait on each other.
      const pendingExternalReload = this.externalReloadPromise;
      if (pendingExternalReload) {
        await pendingExternalReload;
        continue;
      }
      await this.waitForOperationsIdle();
      const completed = await this.enqueueAppLogicalOperation(
        () => this.handleRenameOperation(oldPath, newPath, folderRename),
      );
      if (completed) return;
      const reload = this.externalReloadPromise;
      if (reload) await reload;
      else await Promise.resolve();
    }
  }

  private async handleRenameOperation(oldPath: string, newPath: string, folderRename = false): Promise<boolean> {
    // A vault rename is an all-base transaction. A Sync callback can begin in
    // either await window below, so merely sampling externalReloadPromise once
    // is insufficient: the rewrite could otherwise be rejected and the old
    // paths would remain after the Markdown file has already moved.
    // Another local operation or Sync reload can acquire its public guard
    // after the outer idle check but before this queued continuation runs.
    // Release the shared slot and retry rather than awaiting it here.
    if (this.baseOperationBusy || this.dataTransactionBusy || this.directSaveBusyCount > 0
      || this.externalReloadBusy || this.externalReloadPromise !== null) return false;

    this.assertDataWritable();
    // Recheck identity, authority and path applicability inside the guarded
    // operation, before anything is rewritten or dequeued.
    const head = this.pendingVaultRenames[0];
    if (head && head.oldPath === oldPath && head.newPath === newPath && head.folderRename === folderRename
      && this.vaultRenameHeadNeedsHold(head)) {
      throw new VaultRenameReplayWaiting();
    }
    const storeBackup = cloneJsonValue(this.store);
    const attemptExternalGeneration = this.externalChangeGeneration;
    this.baseOperationBusy = true;
    let retryAfterExternalReload = false;
    let historyWasTrimmed = false;
    let primaryStoreWriteStarted = false;
    try {
        const historyDepths = this.store.bases.map((entry) => [entry.data.layoutSnapshots.length, entry.data.undoStack.length, entry.data.redoStack.length]);
        let semanticChanged = false;
        let localStateChanged = false;
        for (const entry of this.store.bases) {
          const beforeSemanticHash = semanticEntryFingerprint(entry);
          const folderStateChanged = folderRename && rewritePluginDataFolderRename(entry.data, oldPath, newPath);
          const pathsChanged = rewritePluginDataPathPrefix(entry.data, oldPath, newPath);
          const templatePathChanged = !folderRename && rewritePluginDataTemplatePathRename(entry.data, oldPath, newPath);
          const entryChanged = pathsChanged || folderStateChanged || templatePathChanged;
          if (entryChanged) {
            if (semanticEntryFingerprint(entry) !== beforeSemanticHash) {
              this.bumpEntrySemanticRevision(entry);
              semanticChanged = true;
            } else {
              localStateChanged = true;
            }
          }
        }
        const boundedDepths = this.store.bases.map((entry) => [entry.data.layoutSnapshots.length, entry.data.undoStack.length, entry.data.redoStack.length]);
        historyWasTrimmed = boundedDepths.some((depths, baseIndex) => depths.some((depth, stackIndex) => depth < (historyDepths[baseIndex]?.[stackIndex] ?? 0)));
        this.invalidateRecordCache();
        if (semanticChanged) {
          primaryStoreWriteStarted = true;
          await this.saveStoreSnapshot();
        } else if (localStateChanged) {
          this.persistDeviceLocalState();
        }
        // A callback can start after saveStoreSnapshot has committed but before
        // this continuation resumes. Let that reload merge the committed rename,
        // then run the idempotent rewrite once more against its final envelope.
        retryAfterExternalReload = attemptExternalGeneration !== this.externalChangeGeneration
          || this.externalReloadBusy;
    } catch (error) {
        const interruptedByExternalReload = attemptExternalGeneration !== this.externalChangeGeneration
          || this.externalReloadBusy
          || this.externalReloadPromise !== null;
        this.store = storeBackup;
        this.useActiveData(this.requireActiveBase().data);
        this.invalidateRecordCache();
        const primaryWriteMayHaveBeenAttempted = primaryStoreWriteStarted
          && !primaryStoreWriteWasNotAttempted(error);
        const compensationNeeded = primaryWriteMayHaveBeenAttempted
          && this.advanceRejectedSemanticAttempts();
        if (interruptedByExternalReload) {
          retryAfterExternalReload = true;
        } else if (compensationNeeded) {
          try {
            await this.saveStoreSnapshot();
          } catch (rollbackError) {
            // Sync can also begin during the compensating write. Release the
            // operation guard and retry against that reload instead of waiting
            // for it here (the reload is itself waiting for this guard).
            if (attemptExternalGeneration !== this.externalChangeGeneration
              || this.externalReloadBusy
              || this.externalReloadPromise !== null) {
              retryAfterExternalReload = true;
            } else {
              console.error("Knowledge Base Command Center could not persist the failed vault-rename rollback", rollbackError);
              this.markPersistenceUncertain("A rejected vault-rename rewrite may have reached Sync, and its compensating rollback could not be saved. Knowledge bases remain read-only until Obsidian is restarted after the plugin data.json and a same-vault recovery are preserved.");
              throw new Error("The vault rename was detected, but its organization update and rollback could not be saved. Organization is now read-only; preserve data.json and export a same-vault recovery before restarting Obsidian.");
            }
          }
          if (!retryAfterExternalReload) throw error;
        } else {
          this.persistDeviceLocalStateSafely();
          throw error;
        }
    } finally {
      this.baseOperationBusy = false;
      this.announceOperationsIdle();
    }

    if (retryAfterExternalReload) return false;
    if (historyWasTrimmed) {
      new Notice("Some saved organization history no longer fit the plugin data budget after the rename and was removed. Current organization was preserved.", 8000);
    }
    this.scheduleRefresh();
    return true;
  }

  scheduleRefresh(invalidateRecords = true): void {
    this.refreshShouldInvalidateRecords ||= invalidateRecords;
    // A timer ID only cancels on the window that created it, and focus can move
    // to a popout between scheduling and cancellation. Remember the creator.
    if (this.refreshTimer !== null) this.refreshTimerWindow?.clearTimeout(this.refreshTimer);
    const timerWindow = window.activeWindow ?? window;
    this.refreshTimerWindow = timerWindow;
    this.refreshTimer = timerWindow.setTimeout(() => {
      this.refreshTimer = null;
      this.refreshTimerWindow = null;
      if (this.unloaded) return;
      const shouldInvalidate = this.refreshShouldInvalidateRecords;
      this.refreshShouldInvalidateRecords = false;
      this.run(() => this.refreshViews(shouldInvalidate));
    }, 250);
  }

  async refreshViews(invalidateRecords = true, withinOperation = false): Promise<void> {
    this.syncLibraryCommands();
    if (invalidateRecords) this.invalidateRecordCache();
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      if (leaf.view instanceof EntVaultCommandCenterView) await leaf.view.reload(withinOperation);
    }
    this.syncNoteOrganizerIndicators();
  }

  countMemberships(path: string): number {
    let total = 0;
    forEachLayoutNode(this.data.collections, (node) => { total += Number(node.subjects.includes(path)); });
    return total;
  }

  private indexGroupSortKey(
    data: PluginData,
    domain: string,
    path: string,
    primaryFolder = data.settings.primaryFolder,
  ): string {
    if (data.settings.workspaceMode === "ent-clinical" && !data.settings.allowClinicalVisualGroupMoves
      && pathIsInsideFolder(path, primaryFolder)) {
      const root = normalizePath(primaryFolder);
      const relative = normalizePath(path).slice(root.length + 1);
      return relative.split("/")[0] || "99";
    }
    const index = data.indexGroupOrder.indexOf(domain);
    return index >= 0 ? String(index).padStart(4, "0") : `zz-${domain.toLowerCase()}`;
  }

  private activeCommandCenterView(): EntVaultCommandCenterView | null {
    const workspace = this.app.workspace as typeof this.app.workspace & {
      getActiveViewOfType?: (viewType: typeof EntVaultCommandCenterView) => EntVaultCommandCenterView | null;
    };
    const active = workspace.getActiveViewOfType?.(EntVaultCommandCenterView) ?? null;
    return active instanceof EntVaultCommandCenterView ? active : null;
  }

  async openFile(file: TFile, sourceView?: EntVaultCommandCenterView): Promise<void> {
    const origin = sourceView ?? this.activeCommandCenterView();
    if (origin && file.extension.toLowerCase() === "md") {
      // Persist before same-tab navigation can destroy the originating view.
      // A failed note open leaves only a harmless path-bound route that cannot
      // affect any other editor and may still be useful if the note opens later.
      try {
        this.rememberKbccReturnDestination({
          notePath: file.path,
          baseId: this.getActiveKnowledgeBaseId(),
          capturedAt: Date.now(),
          view: origin.captureReturnViewState(),
        });
      } catch (error) {
        // Return navigation is a convenience layer. A malformed or oversized
        // volatile route must never block the core note-opening action.
        console.warn("Knowledge Base Command Center could not capture return navigation", error);
        if (!this.kbccReturnPersistenceWarningShown) {
          this.kbccReturnPersistenceWarningShown = true;
          new Notice("The note will open, but its command center return destination could not be preserved.", 8000);
        }
      }
    }
    if (file.extension.toLowerCase() === "md") {
      // A note that is already open is shown in its own tab, never as a
      // second copy. The view state also names notes in tabs the host has
      // not loaded yet. activeTime is not in the public API: without it the
      // first matching tab is used.
      let shown: WorkspaceLeaf | null = null;
      let shownTime = -1;
      for (const candidate of this.app.workspace.getLeavesOfType("markdown")) {
        if (candidate.getViewState?.().state?.file !== file.path) continue;
        const time = Number((candidate as { activeTime?: unknown }).activeTime) || 0;
        if (time > shownTime) { shown = candidate; shownTime = time; }
      }
      if (shown) {
        await this.app.workspace.revealLeaf(shown);
        this.app.workspace.setActiveLeaf(shown, { focus: true });
        return;
      }
    }
    const behavior = this.data.settings.openNoteBehavior;
    // A deliberate non-Markdown open from KBCC keeps the command center in
    // place: request a new tab and leave actual handling to the host.
    const leaf = origin && file.extension.toLowerCase() !== "md"
      ? this.app.workspace.getLeaf("tab")
      : behavior === "same-tab"
      ? this.app.workspace.getLeaf(false)
      : behavior === "split"
        ? this.app.workspace.getLeaf("split", "vertical")
        : this.app.workspace.getLeaf("tab");
    // This is an explicit Open action. A new tab may otherwise inherit the
    // host's background-tab preference and leave the user on note details.
    await leaf.openFile(file, { active: true });
    // setActiveLeaf skips tab selection when the leaf is already active but hidden.
    await this.app.workspace.revealLeaf(leaf);
  }
}
