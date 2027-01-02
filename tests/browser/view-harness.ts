import { Platform, Setting, type FuzzySuggestModal, type Modal, type SettingDefinitionItem, type SettingGroup } from "obsidian";
import * as obsidianHost from "obsidian";
import { TFile, TFolder, TestHarnessError } from "./obsidian-browser";

// The harness imports TFile from the esbuild override module directly; the
// production code imports it through the "obsidian" alias. They must be one
// constructor or instanceof checks in production would silently fail.
if (!Object.is(obsidianHost.TFile, TFile)) {
  throw new TestHarnessError("Browser harness TFile differs from the obsidian alias TFile");
}
import type EntVaultCommandCenterPlugin from "../../src/main";
import { EntVaultCommandCenterView } from "../../src/view";
import { buildCurriculumTree, canonicalJsonString, childSubheadings, clonePersonalOrganization, createDefaultStore, createKnowledgeBaseEntry, migrateData, parseQuery, portablePlaceholderPath, restoreSnapshot, semanticEntryFingerprint, snapshotPersonal, type LayoutHeading, type LayoutSubheading, type VaultRecord } from "../../src/model";
import { BoundedKnowledgeBaseSearchCollector } from "../../src/search";
import { KnowledgeNoteModal, RecordPickerModal, StringPickerModal, TopicEditorModal, VaultFilePickerModal, WorkspaceSetupModal } from "../../src/modals";
import { DOMAIN_DEFINITIONS } from "../../src/model";
import { QuickAppendModal } from "../../src/follow-up-modal";
import { LegacyIndexReviewModal } from "../../src/legacy-index-review-modal";
import { ExportImportCenterModal } from "../../src/portability-modal";
import { PortfolioTransferModal } from "../../src/portfolio-modal";
import { IndexManagerModal } from "../../src/index-manager";
import { AttachmentImportModal } from "../../src/attachment-modal";
import { AttachmentLinkInsertionError } from "../../src/attachment";
import { ClearDeviceLocalDataModal, SyncRecoveryCenterModal } from "../../src/sync-recovery-modal";
import { buildTaxonomyHealthFindings } from "../../src/taxonomy-health";
import { TaxonomyHealthModal, TaxonomyRepairPreviewModal } from "../../src/taxonomy-health-modal";
import { MembershipExplanationModal } from "../../src/membership-explanation-modal";
import { NoteMembershipModal } from "../../src/note-membership-modal";
import { summarizeNoteOrganizerMembership } from "../../src/note-organizer-surfaces";
import { CreatedNoteRecoveryModal } from "../../src/created-note-recovery-modal";
import { NoteOrganizerModal, type NoteOrganizerHost } from "../../src/note-organizer-modal";
import { EntCommandCenterSettingsTab } from "../../src/settings";
import { UpdateAnnouncementModal } from "../../src/update-announcement-modal";
import { UPDATE_ANNOUNCEMENT_0_28_2 } from "../../src/update-announcement";
import { applyNoteOrganizerPlan, createNoteOrganizerPlan, type NoteOrganizerDirective, type NoteOrganizerFileFact, type NoteOrganizerPrimaryState } from "../../src/note-organizer";
import { organizerIndexPlacement, organizerIndexTrail } from "../../src/note-organizer-index";
import { applyLibraryVisualMove, type LibraryVisualMoveRequest } from "../../src/library-visual-move";
import { ManageLibrariesModal } from "../../src/library-modal";
import { LibraryNoteProfileEditorModal, ManageLibraryNoteProfilesModal } from "../../src/library-profile-modal";
import { LibrarySettingsModal } from "../../src/library-settings-modal";
import { normalizeLibraryDisplayProfile, type LibraryDisplayProfile } from "../../src/library-display-profile";
import { CreateKnowledgeBaseModal, ManageKnowledgeBasesModal } from "../../src/knowledge-base-modal";

function record(index: number, overrides: Partial<VaultRecord> = {}): VaultRecord {
  return {
    path: `Research/Research note ${String(index).padStart(3, "0")}.md`,
    title: `Research note ${String(index).padStart(3, "0")}`,
    kind: "topic", role: "supporting", curriculumId: "", domain: "Research",
    topicKind: "Note", priority: "", reviewStatus: "unverified", synthesisStatus: "",
    autoresearchStatus: "", safetyCritical: false, sourceCount: 0, aliases: [],
    relatedTopics: [], parentTopic: "", imageStatus: "", doseStatus: "",
    sourceCoverage: "", folderOrder: "Research", mtime: index, aiLock: false,
    ...overrides,
  };
}

interface SearchOptions {
  limit?: number;
  baseIds?: string[];
  libraryId?: string;
  availability?: "all" | "linked" | "placeholders";
  linkedFirst?: boolean;
}

const parameters = new URLSearchParams(location.hash.slice(1));
Platform.isMobile = parameters.get("mobile") === "true";
// A folding phone is recognised only in the iPhone app.
Object.assign(Platform, { isIosApp: Platform.isMobile });
const mobileSpace = parameters.get("scenario") === "mobile-space";
const touchDrag = parameters.get("scenario") === "touch-drag";
const libraryGallery = parameters.get("scenario") === "library-gallery";
const relatedOverflow = parameters.get("scenario") === "related-overflow";
const attachmentScenario = parameters.get("scenario") === "attachments";
const placeholderLinkScenario = parameters.get("scenario") === "placeholder-link";
// Honest recording fakes for WF-10: they only note what the production view asked for.
const placeholderLinkCalls = { placed: [] as Array<{ path: string; group: string }>, linked: [] as Array<{ subjectId: string; path: string; merge: boolean }> };
const placeholderLinkNotes = ["Inbox/Laryngomalacia.md", "Inbox/Standalone.md"];
const attachmentNotePath = "Reading/Attachment overview.md";
const attachmentPaths = [
  "Attachments/Diagram.png", "Attachments/Review.pdf", "Attachments/Minutes.docx",
  "Attachments/Results.xlsx", "Attachments/Slides.pptx", "Attachments/Recording.mp3",
  "Attachments/Walkthrough.mp4", "Attachments/Archive.zip", "Attachments/Bundle.custom",
  "Attachments/README", `Attachments/${"SyntheticUnbrokenAttachmentName".repeat(5)}.pdf`,
  "Attachments/مرجع تجريبي طويل لتنظيم المرفقات مع إظهار جميع كلمات الاسم.pdf",
  "Attachments/One/shared.pdf", "Attachments/Two/shared.pdf",
  ...Array.from({ length: 12 }, (_, index) => `Attachments/Additional ${index + 1}.txt`),
];
let attachmentCacheReady = true;
const relatedOverviewPath = "Research/Relationship overview.md";
const externalBacklinkPaths = relatedOverflow ? [
  "External/Short backlink.md",
  "External/A synthetic reference with a deliberately long title that must remain completely readable on a narrow screen.md",
  `External/${"SyntheticUnbrokenReference".repeat(5)}.md`,
  "External/مرجع تجريبي طويل لتنظيم الملاحظات والروابط مع إبقاء جميع الكلمات واضحة وقابلة للقراءة.md",
] : [];
const count = mobileSpace ? 8 : Number(parameters.get("count") ?? 650);
const data = migrateData(null);
Object.assign(data.settings, {
  workspaceMode: "generic", workspaceName: "Research workspace",
  workspaceSubtitle: "Synthetic notes for browser regression tests",
  setupComplete: true, enableHoverPreview: false,
});
if (mobileSpace) Object.assign(data.settings, {
  workspaceName: "My knowledge base",
  workspaceSubtitle: "Search, organize, arrange, and create notes without moving source files. Keep your research and reference notes together.",
});
data.activeTab = "curriculum";
data.indexGroupOrder = ["Research"];
data.portableIndex.libraries = [{ id: "reading", name: "Reading", singularName: "Reading note", icon: "book-open", order: 0, sourceKind: null, archivedAt: null }];
data.portableIndex.libraryLayouts.reading = [];
if (parameters.get("scenario") === "export-portfolio") {
  data.portableIndex.libraries.push({
    ...data.portableIndex.libraries[0], id: "archive", name: "Archived reading", order: 1, archivedAt: 2,
  });
}
const records = Array.from({ length: count }, (_, index) => record(index));
const pathScenario = parameters.get("scenario") === "paths";
const rtl = document.documentElement.dir === "rtl";
if (pathScenario) {
  const paths = rtl ? [
    "Knowledge Base/مجلد تجريبي/ملاحظة تجريبية ١.md", "المعرفة/Sample Folder/Sample note.md", "Knowledge Base/Sample Folder/ملاحظة تجريبية.md",
  ] : [
    "Knowledge Base/Sample Folder/Sample note 1.md", "Knowledge Base/Review/Sample note.md", "Knowledge Base/Sample Folder/Getting started.md",
  ];
  paths.forEach((path, index) => { records[index] = record(index, { path, title: new TFile(path).basename }); });
}
records.push(record(count, { path: "Reading/Search reference.md", title: "Search reference", libraryId: "reading", role: "library" }));
records.push(record(count + 1, { path: portablePlaceholderPath("draft-search"), title: "Search draft", portableId: "draft-search", isPlaceholder: true }));
if (mobileSpace) {
  records.splice(count);
  data.portableIndex.libraries[0].name = "Resources";
  records.push(...Array.from({ length: 17 }, (_, index) => record(index, {
    path: `Resources/Reference ${String(index + 1).padStart(2, "0")}.md`,
    title: `Reference ${String(index + 1).padStart(2, "0")}`, libraryId: "reading", role: "library", domain: "Resources",
  })));
  records.push(...Array.from({ length: 714 }, (_, index) => record(index, {
    path: portablePlaceholderPath(`pending-${index}`), title: `Unlinked subject ${index + 1}`, portableId: `pending-${index}`, isPlaceholder: true,
  })));
  data.activeTab = "library:reading";
  data.pinnedPaths = records.slice(0, 2).map((item) => item.path);
}
data.directIndexPaths = records.filter((item) => !item.libraryId && !item.portableId).map((item) => item.path);
if (placeholderLinkScenario) {
  // One unresolved imported subject whose title matches the unindexed note "Laryngomalacia".
  data.portableIndex.groups = [{ id: "airway", title: "Airway", order: 0 }];
  data.portableIndex.subjects = [{ id: "subject-larynx", title: "Laryngomalacia", groupId: "airway", parentId: null, order: 0, indexed: true, configuredId: "", recordKind: "topic" }];
  data.portableIndex.resolvedPathBySubjectId = {};
}
data.collections = [{ id: "favorites", title: "Reading this week", collapsed: false, subjects: records.slice(0, 4).map((item) => item.path), subheadings: [] }];
if (touchDrag) {
  records.splice(0, records.length,
    ...["Alpha", "Beta", "Gamma", "Child"].map((title, index) => record(index, { path: `Research/${title}.md`, title })),
    record(5, { path: "Other/Delta.md", title: "Delta", domain: "Other" }),
    ...["Source A", "Source B", "Source C", "Source D"].map((title, index) => record(index + 10, {
      path: `Reading/${title}.md`, title, libraryId: "reading", portableId: `source-${index}`, role: "library", domain: "Sources",
    })),
    ...Array.from({ length: Number(parameters.get("extra") ?? 0) }, (_, index) => record(index + 100, {
      path: `Research/Extra ${String(index).padStart(3, "0")}.md`, title: `Extra ${String(index).padStart(3, "0")}`,
    })),
  );
  data.settings.workspaceName = "Touch drag synthetic workspace";
  data.indexGroupOrder = ["Research", "Other"];
  data.directIndexPaths = records.filter((item) => !item.libraryId).map((item) => item.path);
  data.curriculumVisual.parentByPath["Research/Child.md"] = "Research/Beta.md";
  data.indexGroupByPath = Object.fromEntries(records.filter((item) => !item.libraryId).map((item) => [item.path, item.domain]));
  data.portableIndex.groups = [{ id: "source-group", title: "Sources", order: 0 }];
  data.portableIndex.subjects = records.filter((item) => item.portableId).map((item, order) => ({
    id: item.portableId!, title: item.title, groupId: "source-group", parentId: null,
    order, indexed: false, configuredId: "", recordKind: "note", libraryId: "reading",
  }));
  data.portableIndex.resolvedPathBySubjectId = Object.fromEntries(records.filter((item) => item.portableId).map((item) => [item.portableId!, item.path]));
  data.portableIndex.libraryLayouts.reading = [{
    id: "sources", title: "Sources", collapsed: false, subjects: ["source-0", "source-1"],
    subheadings: [{ id: "studies", title: "Studies", collapsed: false, subjects: [], subheadings: [{
      id: "trials", title: "Trials", collapsed: false, subjects: [], subheadings: [{
        id: "randomized", title: "Randomized", collapsed: false, subjects: ["source-2"], subheadings: [],
      }],
    }] }],
  }, { id: "references", title: "References", collapsed: false, subjects: [], subheadings: [] }];
  data.collections = [
    { id: "favorites", title: "Favorites", collapsed: false, subjects: ["Research/Alpha.md", "Research/Beta.md"], subheadings: [] },
    { id: "review", title: "Review", collapsed: false, subjects: [], subheadings: [{ id: "next", title: "Next", collapsed: false, subjects: ["Research/Gamma.md"], subheadings: [] }] },
  ];
}
if (libraryGallery) {
  const stressTitles = parameters.get("galleryTitleStress") === "true";
  const titles = ["Atlas of discovery", "The creative mind", "A practical handbook", "Research methods", "Field notes", "Clinical reference", "A very long book title for checking narrow tablet and phone cards without horizontal overflow", "Reading wish list"];
  if (stressTitles) {
    titles[4] = "A complete illustrated reference for organizing a large collection of synthetic research notes without hiding the final words of the title";
    titles[5] = "دليل تجريبي شامل لتنظيم الكتب والملاحظات والمراجع العلمية مع عرض العنوان كاملاً دون إخفاء الكلمات الأخيرة";
    titles[6] = "SyntheticUnbrokenBookTitle".repeat(5);
    titles[7] = "A long reading wish list entry with no linked note and no cover that must still show every word in the title";
  }
  data.settings.workspaceName = "Book collection";
  data.activeTab = "library:reading";
  data.portableIndex.libraries[0].name = "Books";
  data.settings.libraryDisplayProfiles.reading = normalizeLibraryDisplayProfile({ layout: "cards" });
  records.splice(0, records.length, ...Array.from({ length: Number(parameters.get("galleryCount") ?? 8) }, (_, index) => record(index, {
    path: index === 7 ? portablePlaceholderPath("book-7") : `Reading/Book ${index}.md`,
    title: titles[index] ?? `Shelf book ${index}`,
    libraryId: "reading", portableId: `book-${index}`, isPlaceholder: index === 7, role: "library", domain: "Books",
  })));
  data.portableIndex.groups = [{ id: "books", title: "Books", order: 0 }];
  data.portableIndex.subjects = records.map((item, order) => ({
    id: item.portableId!, title: item.title, groupId: "books", parentId: null, order,
    indexed: false, configuredId: "", recordKind: "note", libraryId: "reading",
  }));
  data.portableIndex.resolvedPathBySubjectId = Object.fromEntries(records.filter((item) => !item.isPlaceholder).map((item) => [item.portableId!, item.path]));
  data.portableIndex.libraryLayouts.reading = [{ id: "favorites", title: "Favorites", collapsed: false,
    subjects: ["book-0", "book-1", "book-2", "book-3"], subheadings: [
      { id: "reference", title: "Reference", collapsed: false, subjects: ["book-4", "book-5"], subheadings: [] },
    ] }];
  data.directIndexPaths = [];
  data.collections = [];
}
if (parameters.get("scenario") === "tab-navigation") {
  // Synthetic long Library rail for navigation/overflow coverage only.
  for (let index = 0; index < 10; index += 1) {
    const id = `tabs-library-${index}`;
    data.portableIndex.libraries.push({
      id, name: index === 9 ? "مكتبة المراجع والكتب والأبحاث طويلة العنوان لاختبار التنقل والوصول إلى جميع الأقسام" : `Reference library ${index + 1}`,
      singularName: "Reference", icon: "book-open", order: index + 1, sourceKind: null, archivedAt: null,
    });
    data.portableIndex.libraryLayouts[id] = [];
  }
  records.push(...Array.from({ length: 80 }, (_, index) => record(index + count + 2, {
    path: `References/Reference ${index + 1}.md`, title: `Reference ${index + 1}`,
    libraryId: "tabs-library-9", role: "library", domain: "References",
  })));
  data.activeTab = "library:tabs-library-9";
}
if (relatedOverflow) {
  // Synthetic relationships exercise the actual production inspector; none of
  // these titles, IDs or paths are derived from a user's vault or screenshot.
  const linked = [
    record(1, { path: "Research/Short linked note.md", title: "Short linked note", curriculumId: "REL-001" }),
    record(2, { path: "Research/Spaced linked note.md", title: "A synthetic linked note with a deliberately long title that must show every word on a narrow screen", curriculumId: "SYNTHETIC-LONG-REFERENCE-IDENTIFIER-1234567890" }),
    record(3, { path: "Research/Unbroken linked note.md", title: "SyntheticUnbrokenLinkedTitle".repeat(15), curriculumId: "SYNTHETICUNBROKENIDENTIFIER".repeat(3) }),
    record(4, { path: "Research/RTL linked note.md", title: "ملاحظة تجريبية طويلة لتنظيم المراجع والروابط مع عرض جميع الكلمات دون إخفاء العنوان", curriculumId: "REL-RTL-004" }),
  ];
  linked.forEach((item) => { item.relatedTopics = [relatedOverviewPath]; });
  records.splice(0, records.length,
    record(0, { path: relatedOverviewPath, title: "Relationship overview", relatedTopics: linked.map((item) => item.path) }),
    ...linked,
  );
  data.directIndexPaths = records.map((item) => item.path);
  data.collections = [];
}
if (attachmentScenario) {
  records.splice(0, records.length,
    record(0, { path: attachmentNotePath, title: "Attachment overview", libraryId: "reading", role: "library" }),
    record(1, { path: "Reading/Plain note.md", title: "Plain note", libraryId: "reading", role: "library" }),
  );
  data.activeTab = "library:reading";
  data.directIndexPaths = [];
  data.collections = [];
}
const store = createDefaultStore(data, 1, "browser-synthetic-vault");
const otherData = migrateData(data);
otherData.settings.workspaceName = "Project workspace";
const sources = [
  { source: { baseId: store.activeBaseId, baseName: data.settings.workspaceName, data }, records },
  { source: { baseId: "other-base", baseName: otherData.settings.workspaceName, data: otherData }, records: [record(1, { path: "Projects/Search project.md", title: "Search project" })] },
];
let epoch = 0;
let generation = 0;
const touchDragActions = { mutations: [] as string[], undo: 0, redo: 0 };
const setupActions = { commits: [] as Array<{ inbox: string; reviewed: unknown }> };
const hostSwipeTouches: Array<{ ignored: boolean; handle: boolean; trusted: boolean }> = [];
function organizationFingerprint(): string {
  return canonicalJsonString({ ...clonePersonalOrganization(data), portableIndex: data.portableIndex });
}
const initialOrganization = organizationFingerprint();
const currentRecords = (): VaultRecord[] => touchDrag
  ? records.map((item) => ({ ...item, domain: data.indexGroupByPath[item.path] ?? item.domain }))
  : records;
const completedImportActions = { undo: 0, placeholderQueue: 0, closed: [] as boolean[] };
const files = records.filter((item) => touchDrag || libraryGallery ? !item.isPlaceholder : !item.portableId).map((item) => new TFile(item.path));
files.push(...externalBacklinkPaths.map((path) => new TFile(path)));
if (attachmentScenario) files.push(...[...attachmentPaths, "Attachments/Cover.jpg"].map((path) => new TFile(path)));
const placeholderLinkFiles = placeholderLinkNotes.map((path) => new TFile(path));
if (placeholderLinkScenario) files.push(...placeholderLinkFiles);
const openedRelatedPaths: string[] = [];
const coverFile = new TFile("Covers/Example.png");
const deviceLocalValues = new Map<string, unknown>();
let coverResource = "";
function syntheticCoverResource(): string {
  if (coverResource) return coverResource;
  // Synthetic host resource, detached before drawing or yielding to a paint.
  const canvas = document.body.createEl("canvas");
  canvas.remove();
  canvas.width = 400; canvas.height = 600;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#244753"; context.fillRect(0, 0, 400, 600);
  context.strokeStyle = "#dac592"; context.lineWidth = 2; context.strokeRect(25, 25, 350, 550);
  context.fillStyle = "#f8ecd4"; context.textAlign = "center";
  context.font = "18px sans-serif"; context.fillText("SYNTHETIC TEST COVER", 200, 105);
  context.font = "40px serif"; context.fillText("FIELD", 200, 270); context.fillText("NOTES", 200, 325);
  context.font = "20px sans-serif"; context.fillText("A. RESEARCHER", 200, 500);
  coverResource = canvas.toDataURL("image/png");
  return coverResource;
}
const app = {
  loadLocalStorage: (key: string) => deviceLocalValues.get(key) ?? null,
  saveLocalStorage: (key: string, value: unknown) => { deviceLocalValues.set(key, structuredClone(value)); },
  workspace: { getActiveFile: () => null, trigger: () => undefined },
  vault: { configDir: ".obsidian", getAbstractFileByPath: (path: string) => files.find((file) => file.path === path) ?? null, getMarkdownFiles: () => files,
    getResourcePath: () => syntheticCoverResource() },
  metadataCache: {
    getFirstLinkpathDest: (path: string) => path === coverFile.path ? coverFile
      : attachmentScenario ? files.find((file) => file.path === path) ?? null : null,
    getFileCache: (file: TFile) => {
      if (attachmentScenario && file.path === attachmentNotePath) return attachmentCacheReady ? {
        frontmatter: { Cover: "[[Attachments/Cover.jpg]]" },
        links: [...attachmentPaths, "Attachments/Not-synced.pdf", "Reading/Plain note.md", "https://example.invalid/remote.pdf"].map((link) => ({ link })),
        embeds: [{ link: "Attachments/Diagram.png" }, { link: "Attachments/Review.pdf#page=2" }],
        frontmatterLinks: [{ link: "Attachments/Archive.zip" }],
      } : null;
      if (!libraryGallery) return { frontmatter: {} };
      const index = files.indexOf(file);
      return { frontmatter: { author: "A. Researcher", reading_status: index % 2 === 0 ? "Reading" : "To read", year: 2026,
        // Exercise the phone-reported capitalization difference in the real
        // renderer, with synthetic image content only.
        [index === 0 ? "Cover" : "cover"]: index === 3 ? "https://covers.invalid/example.png"
          : index === 4 ? "[[Covers/Missing.png]]" : index === 5 ? ""
            : index === 1 ? "[Example](Covers/Example.png)" : "[[Covers/Example.png]]" } };
    },
  },
};
const plugin = {
  app, data,
  getActiveKnowledgeBaseId: () => store.activeBaseId,
  getDataEpoch: () => epoch,
  getExternalChangeGeneration: () => 0,
  getSearchGeneration: () => generation,
  getRecords: currentRecords,
  getIndexRecords: () => currentRecords().filter((item) => !item.libraryId),
  getRecord: (path: string) => currentRecords().find((item) => item.path === path),
  getVaultId: () => "browser-synthetic-vault",
  librarySubjectCount: (id: string) => records.filter((item) => item.libraryId === id).length,
  getShortCommandNames: () => false,
  setShortCommandNames: () => {},
  getIndexCandidateFiles: () => placeholderLinkScenario ? placeholderLinkFiles : files,
  suggestedIndexGroup: () => "Airway",
  getIndexGroups: () => ["Airway"],
  assignRecordToCatalog: async (path: string, _kind: string, options: { headingTitle: string }) => {
    placeholderLinkCalls.placed.push({ path, group: options.headingTitle });
  },
  resolvePortableSubject: async (subjectId: string, path: string, merge = false) => {
    placeholderLinkCalls.linked.push({ subjectId, path, merge });
  },
  getVaultNoteFiles: () => files,
  getTemplateFiles: () => [],
  validateGenericNote: (value: { title: string }) => value.title.trim() ? null : "Enter a title.",
  getLibraries: (includeArchived = false) => data.portableIndex.libraries.filter((library) => includeArchived || library.archivedAt === null),
  getLibrary: (id: string) => data.portableIndex.libraries.find((library) => library.id === id) ?? null,
  getLibraryDisplayProfile: (id: string) => normalizeLibraryDisplayProfile(data.settings.libraryDisplayProfiles[id]),
  setLibraryDisplayProfile: async (id: string, profile: LibraryDisplayProfile | null) => {
    await plugin.mutate("Update synthetic Library display", () => {
      if (profile) data.settings.libraryDisplayProfiles[id] = normalizeLibraryDisplayProfile(profile);
      else delete data.settings.libraryDisplayProfiles[id];
    });
  },
  openLibrarySettings: (id: string) => {
    const library = plugin.getLibrary(id);
    if (library) new LibrarySettingsModal(plugin as unknown as EntVaultCommandCenterPlugin, library).open();
  },
  getLibraryNoteProfile: (id: string) => data.settings.libraryNoteProfiles[id] ?? null,
  getEffectiveLibraryNoteProfile: () => ({ folder: "Reading", mode: "empty", templatePath: "" }),
  getKnowledgeBases: () => sources.map(({ source }) => ({ id: source.baseId, name: source.baseName, data: source.data, archivedAt: null })),
  getLegacyIndexReviewPlans: () => [],
  getPortableSubject: (id: string) => data.portableIndex.subjects.find((item) => item.id === id) ?? null,
  getRecordUnassignedLibraryFallback: () => null,
  getBacklinkPaths: (path: string) => relatedOverflow && path === relatedOverviewPath ? externalBacklinkPaths : [],
  resolveLink: (link: string) => relatedOverflow ? records.find((item) => item.path === link) ?? null : null,
  openFile: async (file: TFile) => { openedRelatedPaths.push(file.path); },
  isDataReadOnly: () => false, isClinicalMode: () => false,
  // Synthetic stand-ins for the setup journey. The real queued required-Undo
  // transaction is proven in the runtime tests; this host only records what the
  // production wizard asks it to commit and restores a real snapshot on Undo.
  assertDataWritable: () => undefined,
  refreshViews: async () => { await view.reload(); },
  countOrphanedByProposalFolderChange: () => 2,
  commitSetupSettings: async (value: Record<string, unknown>, reviewed: unknown, ownsBase: () => boolean) => {
    if (!ownsBase()) throw new Error("Setup was not saved.");
    const before = snapshotPersonal(data, "Finish setup", true);
    Object.assign(data.settings, value, { setupComplete: true });
    data.undoStack.push(before);
    data.redoStack = [];
    setupActions.commits.push({ inbox: String(value.proposalFolder), reviewed });
  },
  canVisuallyMoveAcrossGroups: () => touchDrag, countMemberships: () => 0,
  initializeLibraryCatalog: async () => undefined,
  moveLibraryRecordVisually: async (
    path: string, libraryId: string, source: LibraryVisualMoveRequest["source"],
    destination: LibraryVisualMoveRequest["destination"], anchorSubjectId: string | null,
    position: LibraryVisualMoveRequest["position"], assertCurrent: () => void,
  ) => {
    assertCurrent();
    await plugin.mutate("Move synthetic Library record visually", () => {
      assertCurrent();
      applyLibraryVisualMove(data, plugin.getRecord(path) ?? null, { path, libraryId, source, destination, anchorSubjectId, position });
    });
  },
  reconcileRecords: async () => false,
  saveViewState: async () => undefined, savePluginData: async () => undefined,
  // These counters verify production completion handlers cross the host
  // boundary; they do not simulate the real persistence writer or queue UI.
  // Production view drop callbacks own every organization edit. This synthetic
  // host supplies only snapshot/restore and refresh, not filesystem persistence.
  mutate: async (label: string, action: () => unknown) => {
    if (!touchDrag && !libraryGallery) throw new Error("Mutation is available only in isolated organization fixtures");
    const before = snapshotPersonal(data, label, libraryGallery, true);
    await action();
    data.undoStack.push(before);
    data.redoStack = [];
    touchDragActions.mutations.push(label);
    generation += 1;
    await view.reload();
  },
  undo: async () => {
    if (!touchDrag && !libraryGallery) { completedImportActions.undo += 1; data.undoStack.pop(); return; }
    const previous = data.undoStack.pop();
    if (!previous) return;
    data.redoStack.push(snapshotPersonal(data, previous.label, libraryGallery, true));
    restoreSnapshot(data, previous);
    touchDragActions.undo += 1;
    generation += 1;
    await view.reload();
  },
  redo: async () => {
    const next = data.redoStack.pop();
    if ((!touchDrag && !libraryGallery) || !next) return;
    data.undoStack.push(snapshotPersonal(data, next.label, libraryGallery, true));
    restoreSnapshot(data, next);
    touchDragActions.redo += 1;
    generation += 1;
    await view.reload();
  },
  openPlaceholderResolutionQueue: () => { completedImportActions.placeholderQueue += 1; },
  getSyncRecoveryCenterSnapshot: () => ({
    activeBaseName: data.settings.workspaceName, workspaceProfile: "Generic knowledge base",
    semanticRevision: 7, semanticHeadSummary: "1234abcd…", semanticCommitState: "committed",
    lastLocalSaveAt: Date.now() - 60_000, lastExternalReloadAt: Date.now() - 120_000,
    lastExternalReloadOutcome: "applied", conflictRescueCount: 0,
    conflictRescueCountIsLowerBound: false, artifactInspectionAvailable: true,
    newestConflictRescueAt: null, newestRecoveryExportAt: Date.now() - 3_600_000,
    readOnly: false, readOnlyReason: "Writable", stickyUntilRestart: false,
    activeBaseConcurrentEditAt: null, activeBaseConcurrentEditCount: 0,
    deviceProfile: Platform.isMobile ? "Mobile app (synthetic host)" : "Desktop app (synthetic host)",
    configProfile: "Default Obsidian configuration folder",
    deviceLocalStateProfile: "Active-base view profile stored on this device",
  }),
  searchKnowledgeBases: async (query: string, options: SearchOptions = {}) => {
    const selected = sources.filter(({ source }) => !options.baseIds || options.baseIds.includes(source.baseId));
    const filtered = selected.map(({ source, records: candidates }) => ({
      source,
      records: candidates.filter((item) => (!options.libraryId || item.libraryId === options.libraryId)
        && (options.availability !== "linked" || !item.isPlaceholder)
        && (options.availability !== "placeholders" || Boolean(item.isPlaceholder))),
    }));
    const collector = new BoundedKnowledgeBaseSearchCollector(filtered.map(({ source }) => source), parseQuery(query), options.limit, options.linkedFirst);
    filtered.forEach(({ records: candidates }, index) => {
      const paths = new Set<string>();
      candidates.forEach((item) => collector.consider(index, item, paths));
    });
    return collector.finish();
  },
};
const content = document.getElementById("kbcc-view");
if (!content) throw new Error("Missing browser test host");
if (touchDrag) {
  // Attribute-contract observer only, not an implementation of Obsidian's
  // swipe recognizer. Its actual host integration is verified separately in
  // the native app. Like the observed host, this bubbling ancestor listener
  // checks truthy dataset.ignoreSwipe, not defaultPrevented on PointerEvents.
  content.addEventListener("touchstart", (event) => {
    let ignored = false;
    let handle = false;
    for (let target = event.target as Node | null; target; target = target.parentNode) {
      if (target.nodeType !== Node.ELEMENT_NODE) continue;
      const element = target as HTMLElement;
      if (element.namespaceURI !== "http://www.w3.org/1999/xhtml") continue;
      if (element.classList.contains("ent-cc-touch-drag-handle")) handle = true;
      if (element.dataset.ignoreSwipe) ignored = true;
    }
    hostSwipeTouches.push({ ignored, handle, trusted: event.isTrusted });
  });
}
let view = new EntVaultCommandCenterView({ app, contentEl: content } as never, plugin as unknown as EntVaultCommandCenterPlugin);
let openedModal: Modal | null = null;
let organizer: NoteOrganizerModal | null = null;
const submittedTitles: string[] = [];
const organizerHost: NoteOrganizerHost = {
  app: app as never,
  getVaultSnapshot: () => files.slice(0, 8).map((file) => ({ kind: "note", name: file.basename, path: file.path })),
  getBases: () => [{
    id: store.activeBaseId, name: data.settings.workspaceName, current: true,
    indexName: "Knowledge Index", indexHeadings: [{ id: "research", name: "Research", subheadings: [] }],
    libraries: [], collections: [{ id: "favorites", name: "Reading this week", subheadings: [] }],
  }],
  prepare: async (draft) => ({
    preparedToken: { synthetic: true }, warnings: [], errors: [],
    summary: { noteCount: draft.selectedPaths.length, baseCount: 1, changeCount: draft.selectedPaths.length, unchangedCount: 0, skippedCount: 0 },
    reviewRows: draft.selectedPaths.map((path) => ({
      path, noteTitle: records.find((item) => item.path === path)?.title ?? path,
      baseId: store.activeBaseId, baseName: data.settings.workspaceName,
      outcome: "change", before: { primary: "Knowledge Index / Research", collections: [] },
      after: { primary: "Knowledge Index / Research", collections: ["Reading this week"] },
    })),
  }),
  applyPrepared: async () => { throw new Error("Browser renderer tests do not exercise the persistence writer; use the plugin integration suite."); },
};

// This separate fixture exercises the production modal and pure prepare/apply
// engine against an isolated, in-memory store. main.ts owns the real draft
// adapter and persistence writer; its integration suite covers that boundary.
const quickNoteTitle = parameters.get("scenario") === "quick-arabic" ? "ملاحظة تجريبية" : "Selected research note";
const quickNotePath = `Research/${quickNoteTitle}.md`;
const quickParentPath = "Research/Methods.md";
const quickRecords = [
  record(0, { path: quickNotePath, title: quickNoteTitle, domain: "General" }),
  record(1, { path: "Research/Evidence.md", title: "Evidence" }),
  record(2, { path: "Research/Study design.md", title: "Study design" }),
  record(3, { path: quickParentPath, title: "Methods" }),
  ...Array.from({ length: 14 }, (_, index) => record(index + 4, { path: `Research/Topic ${index + 1}.md`, title: `Topic ${index + 1}` })),
];
const quickData = migrateData(null);
Object.assign(quickData.settings, { workspaceMode: "generic", workspaceName: "Quick organizer synthetic base", setupComplete: true });
quickData.indexGroupOrder = ["General", "Research"];
quickData.directIndexPaths = quickRecords.map((item) => item.path);
quickData.indexGroupByPath = Object.fromEntries(quickRecords.map((item) => [item.path, item.domain]));
quickData.curriculumVisual.parentByPath = {
  [quickNotePath]: null,
  "Research/Study design.md": "Research/Evidence.md",
  [quickParentPath]: "Research/Study design.md",
};
quickData.collections = [{ id: "quick-reading", title: "Reading this week", collapsed: false, subjects: [], subheadings: [] }];
let quickStore = createDefaultStore(quickData, 1, "browser-quick-organizer-synthetic-vault");
const secondQuickData = migrateData(quickData);
secondQuickData.settings.workspaceName = "Second synthetic base";
quickStore.bases.push(createKnowledgeBaseEntry(secondQuickData, "quick-second-base", 1));
let quickOriginal = canonicalJsonString(quickStore);
const quickCounters = { prepared: 0, applied: 0 };
type QuickPlan = ReturnType<typeof createNoteOrganizerPlan>;
let quickToken: { plan: QuickPlan; directives: NoteOrganizerDirective[]; consumed: boolean } | null = null;
function quickTree(baseId: string) {
  const base = quickStore.bases.find((item) => item.id === baseId);
  if (!base) throw new Error("Synthetic organizer base unavailable");
  const currentRecords = quickRecords.map((item) => ({ ...item, domain: base.data.indexGroupByPath[item.path] ?? item.domain }));
  return { base, tree: buildCurriculumTree(currentRecords, base.data.curriculumVisual, false) };
}
function quickFacts(directives: readonly NoteOrganizerDirective[]): NoteOrganizerFileFact[] {
  return directives.map((directive) => {
    const item = quickRecords.find((candidate) => candidate.path === directive.path);
    if (!item) throw new Error("Synthetic organizer note unavailable");
    const { base, tree } = quickTree(directive.baseId);
    return {
      path: item.path, baseId: base.id, title: item.title, mtime: 1000, size: 250,
      exists: true, markdown: true, eligible: true, sourceKind: "topic", sourceRole: "supporting",
      configuredId: "", indexEligible: true, suggestedIndexGroup: item.domain,
      ...(directive.primary?.mode === "index" && directive.primary.parentPath !== undefined
        ? { indexPlacement: organizerIndexPlacement(base.data, tree, item.path, directive.primary.parentPath) } : {}),
    };
  });
}
function quickPrimaryLabel(primary: NoteOrganizerPrimaryState): string {
  if (primary.kind === "none") return "No primary placement";
  if (primary.kind === "library") return `Library — ${primary.libraryName}${primary.placement ? ` / ${primary.placement.label}` : " / Unplaced"}`;
  return `Index — ${primary.groupTitle} / ${primary.parentPath ? primary.parentLabel || primary.parentPath : "Heading root"}`;
}
function quickCollectionTargets(headings: readonly LayoutHeading[]) {
  const targets: Array<{ headingId: string; subheadingId: string | null; label: string; subjects: string[] }> = [];
  const visit = (node: LayoutHeading | LayoutSubheading, headingId: string, parent: string): void => {
    const label = parent ? `${parent} / ${node.title}` : node.title;
    targets.push({ headingId, subheadingId: node.id === headingId ? null : node.id, label, subjects: node.subjects });
    for (const child of childSubheadings(node)) visit(child, headingId, label);
  };
  for (const heading of headings) visit(heading, heading.id, "");
  return targets;
}
const quickOrganizerHost: NoteOrganizerHost = {
  app: app as never,
  getVaultSnapshot: async () => quickRecords.map((item) => ({ kind: "note", name: item.title, path: item.path })),
  getBases: async () => quickStore.bases.map((entry) => {
    const { base, tree } = quickTree(entry.id);
    const group = base.data.indexGroupByPath[quickNotePath] ?? "General";
    const targets = quickCollectionTargets(base.data.collections);
    const selectedSubject = base.data.portableIndex.subjects.find((item) => base.data.portableIndex.resolvedPathBySubjectId[item.id] === quickNotePath);
    return {
      id: base.id, name: base.data.settings.workspaceName, current: base.id === quickStore.activeBaseId,
      indexName: "Knowledge Index",
      indexHeadings: ["General", "Research"].map((name) => ({
        id: name, name, subheadings: quickRecords.filter((item) => item.path !== quickNotePath && tree.nodeByPath.get(item.path)?.record.domain === name)
          .map((item) => ({ id: item.path, name: organizerIndexTrail(tree, item.path).label })),
      })),
      initialPrimary: { mode: "index", libraryId: null, headingId: group, subheadingId: tree.parentByPath.get(quickNotePath) ?? null },
      initialCollections: targets.filter((target) => target.subjects.includes(quickNotePath)
        || Boolean(selectedSubject && target.subjects.includes(selectedSubject.id))).map(({ headingId, subheadingId }) => ({ headingId, subheadingId })),
      libraries: [], collections: base.data.collections.map((heading) => ({
        id: heading.id, name: heading.title,
        subheadings: targets.filter((target) => target.headingId === heading.id && target.subheadingId).map((target) => ({ id: target.subheadingId!, name: target.label })),
      })),
    };
  }),
  prepare: async (draft) => {
    if (draft.overrides.length || draft.selectedPaths.length !== 1 || draft.selectedPaths[0] !== quickNotePath) throw new Error("Unexpected quick organizer fixture selection");
    const directives: NoteOrganizerDirective[] = draft.destinations.map((destination) => {
      const primary = destination.primary;
      if (primary.mode === "library") throw new Error("The quick fixture has no Libraries");
      return {
        path: quickNotePath, baseId: destination.baseId,
        primary: primary.mode === "index" ? { mode: "index", groupTitle: primary.headingId ?? "General", parentPath: primary.subheadingId } : { mode: primary.mode },
        collections: destination.collections.mode === "keep" ? { mode: "keep" } : {
          mode: destination.collections.mode,
          targets: destination.collections.targets.map((target) => ({ headingId: target.headingId, ...(target.subheadingId ? { subheadingId: target.subheadingId } : {}) })),
        },
      };
    });
    const plan = createNoteOrganizerPlan(quickStore, quickFacts(directives), directives, { now: 1000 + quickCounters.prepared, collectionCreations: draft.collectionCreations });
    quickToken = { plan, directives, consumed: false };
    quickCounters.prepared += 1;
    return {
      preparedToken: quickToken, warnings: [], errors: [],
      summary: { noteCount: 1, baseCount: plan.summary.requestedBaseCount, changeCount: plan.diffs.length, unchangedCount: plan.summary.noOpDirectiveCount, skippedCount: 0 },
      reviewRows: plan.reviews.map((review) => ({
        path: review.path, noteTitle: review.title, baseId: review.baseId, baseName: review.baseName,
        outcome: review.changed ? "change" : "unchanged",
        before: { primary: quickPrimaryLabel(review.before.primary), collections: review.before.collections.map((item) => item.label) },
        after: { primary: quickPrimaryLabel(review.after.primary), collections: review.after.collections.map((item) => item.label) },
      })),
    };
  },
  applyPrepared: async (token) => {
    if (!quickToken || token !== quickToken || quickToken.consumed) throw new Error("Exact synthetic prepared token was not preserved");
    const { plan, directives } = quickToken;
    quickStore = applyNoteOrganizerPlan(quickStore, plan, quickFacts(directives), 0);
    quickToken.consumed = true;
    quickCounters.applied += 1;
    return { changedNotes: plan.summary.selectedNoteCount, changedBases: plan.summary.changedBaseCount, changeCount: plan.diffs.length };
  },
};

let settingsTab: EntCommandCenterSettingsTab | null = null;
let settingsContainer: HTMLElement | null = null;
let settingsEpoch = 0;
let releaseSettingsSave: (() => void) | null = null;
const settingsActions = { reviews: [] as string[], unlinked: [] as string[], kept: [] as string[], saves: 0 };

// Obsidian owns the outer Settings search/group layout. This narrow host uses
// the actual public definitions and invokes their production render callbacks;
// it never duplicates KBCC setting names, buttons, guards, or event handlers.
// Production render callbacks use only the Setting; the group argument is a
// loud placeholder so any future use fails visibly instead of silently.
const unsupportedSettingGroup = new Proxy({}, {
  get(): never {
    throw new TestHarnessError("SettingGroup is not supported by the browser harness");
  },
}) as SettingGroup;

function renderSettingDefinitions(parent: HTMLElement, definitions: SettingDefinitionItem[]): void {
  for (const definition of definitions) {
    if ("type" in definition && definition.type === "group") {
      const group = parent.createEl("section");
      group.createEl("h2", { text: definition.heading });
      renderSettingDefinitions(group, definition.items ?? []);
    } else if ("name" in definition) {
      const row = new Setting(parent).setName(definition.name);
      if (definition.desc) row.setDesc(definition.desc);
      const render = "render" in definition ? definition.render : undefined;
      if (render) render(row, unsupportedSettingGroup);
      else if ("control" in definition || "action" in definition) throw new Error("Unsupported Settings host control");
    } else {
      throw new Error("Unsupported Settings host definition");
    }
  }
}

if (placeholderLinkScenario) {
  // The synthetic FuzzySuggestModal host draws no suggestion list. Draw a plain listbox of the picker's own
  // items; choosing one closes the modal and then calls the production onChooseItem, as the real host does.
  for (const picker of [VaultFilePickerModal, StringPickerModal] as const) {
    const hostOpen: (this: Modal) => void = Reflect.get(picker.prototype, "open");
    picker.prototype.open = function openWithSuggestions(this: Modal & { getItems(): unknown[]; getItemText(item: never): string; onChooseItem(item: never): void }): void {
      hostOpen.call(this);
      const list = this.contentEl.createDiv({ attr: { role: "listbox", "aria-label": "Choices" } });
      for (const item of this.getItems()) {
        const option = list.createEl("button", { text: this.getItemText(item as never), attr: { role: "option", type: "button" } });
        option.addEventListener("click", () => { this.close(); this.onChooseItem(item as never); });
      }
    };
  }
}

// WF-03: the REAL AttachmentImportModal runs against a recording stand-in for the
// service. The stand-in only records what the modal submitted and applies the
// documented outcomes (stale editor refused before any copy; copied-but-not-linked
// error carrying the copied paths). It never touches a vault.
const attachmentImport = { editorOwned: true, insertFails: false, submissions: 0, copies: [] as string[] };
let releaseAttachment: (() => void) | null = null;
let finishSave: ((fail: boolean) => void) | null = null;

// The host stub has no suggestions of its own. Ask the real picker to render its first match.
function openPicker<T>(picker: FuzzySuggestModal<T>): void {
  openedModal = picker;
  picker.open();
  picker.renderSuggestion(picker.getSuggestions("")[0], picker.contentEl);
}

const harness = {
  ready: false,
  settleSave(fail: boolean) {
    if (!finishSave) throw new TestHarnessError("No pending form submission");
    finishSave(fail);
    finishSave = null;
  },
  openAttachmentImport(options: { insertFails?: boolean; pending?: boolean } = {}) {
    openedModal?.close();
    Object.assign(attachmentImport, { editorOwned: true, insertFails: Boolean(options.insertFails), submissions: 0, copies: [] });
    openedModal = new AttachmentImportModal(app as never, pathScenario ? files[0].path : attachmentNotePath, {
      expectedBaseId: store.activeBaseId, expectedDataEpoch: 0, storageMode: "fixed-folder",
      configuredFolder: "Files", marker: "<!-- kbcc:attachments -->", heading: "Attachments",
    }, [], "cursor", true, async (value) => {
      attachmentImport.submissions += 1;
      if (options.pending) await new Promise<void>((resolve) => { releaseAttachment = resolve; });
      if (value.insertionMode === "cursor" && !attachmentImport.editorOwned) {
        throw new Error("Open this note in the Markdown editor to insert at the cursor, or choose marker, heading, or end of note.");
      }
      const paths = value.files.map((file) => `Files/${file.name}`);
      attachmentImport.copies.push(...paths);
      if (attachmentImport.insertFails) {
        throw new AttachmentLinkInsertionError(`The files were copied to ${paths.join(", ")}, but their Markdown links could not be inserted. Add the links manually.`, paths);
      }
    });
    openedModal.open();
  },
  loseAttachmentEditor() { attachmentImport.editorOwned = false; },
  settleAttachment() { const release = releaseAttachment; releaseAttachment = null; release?.(); },
  attachmentImportSnapshot() { return { submissions: attachmentImport.submissions, copies: [...attachmentImport.copies] }; },
  startAddExisting() { view.startAddExistingToIndex(); },
  placeholderLinkSnapshot() { return structuredClone(placeholderLinkCalls); },
  workspaceLayoutSnapshot() {
    return { localValues: Object.fromEntries(deviceLocalValues), organizationUnchanged: organizationFingerprint() === initialOrganization };
  },
  async reopenView() {
    await view.onClose();
    view = new EntVaultCommandCenterView({ app, contentEl: content } as never, plugin as unknown as EntVaultCommandCenterPlugin);
    await view.onOpen();
  },
  relatedSnapshot() { return { openedPaths: [...openedRelatedPaths], selectedPath: data.selectedPath }; },
  setAttachmentCacheReady(ready: boolean) { attachmentCacheReady = ready; },
  removeAttachment(path: string) {
    const index = files.findIndex((file) => file.path === path);
    if (index >= 0) files.splice(index, 1);
  },
  syncMissingAttachment() { files.push(new TFile("Attachments/Not-synced.pdf")); },
  libraryDisplaySnapshot() { return plugin.getLibraryDisplayProfile("reading"); },
  async refresh(replaceData = false) {
    generation += 1;
    if (replaceData) epoch += 1;
    await view.reload();
  },
  async showEmptyCollection() {
    data.collections[0].subjects = [];
    data.activeTab = "collections";
    await view.reload();
  },
  openCompletedImport() {
    openedModal?.close();
    const undo = snapshotPersonal(data, "Import synthetic browser fixture");
    data.undoStack = [undo];
    const modal = new ExportImportCenterModal(
      plugin as unknown as EntVaultCommandCenterPlugin,
      "import",
      (dataChanged) => completedImportActions.closed.push(dataChanged),
    );
    // Enter only the outcome state; normal constructor/onOpen/render and all
    // completion handlers/guards are production code. No import is executed.
    Object.assign(modal, {
      completedImport: {
        subjectCatalogImported: true, addedSubjects: 1, matchedSubjects: 0,
        unresolvedSubjects: 1, totalPlaceholders: 1, exactCandidatePlaceholders: 1,
        placeholderSummaryAvailable: true,
      },
      completedImportUndoToken: canonicalJsonString(undo),
    });
    openedModal = modal;
    modal.open();
  },
  openSettings(options: { readOnly?: boolean; reviewUnavailable?: boolean; noLibraries?: boolean; holdSave?: boolean } = {}) {
    settingsTab?.hide();
    settingsContainer?.remove();
    const settingsData = migrateData(data);
    const legacySource = { id: "legacy-source", path: "Legacy", origin: "legacy-primary-folder" as const };
    settingsData.indexFolderSources = [legacySource, { id: "explicit-source", path: "Linked research", origin: "user" }];
    if (options.noLibraries) settingsData.portableIndex.libraries = [];
    settingsActions.reviews = []; settingsActions.unlinked = []; settingsActions.kept = []; settingsActions.saves = 0;
    settingsEpoch = 0;
    const settingsHost = {
      ...plugin, data: settingsData,
      isDataReadOnly: () => Boolean(options.readOnly),
      dataCompatibilityWarning: "Synthetic read-only fixture; no vault writes are available.",
      getDataEpoch: () => settingsEpoch,
      getKnowledgeBases: () => [{ id: store.activeBaseId, data: settingsData, archivedAt: null }],
      getLibraries: () => settingsData.portableIndex.libraries,
      getLegacyIndexReviewPlans: () => {
        if (options.reviewUnavailable) throw new Error("Synthetic legacy review cannot be prepared");
        return [{ source: legacySource, sourceFolderAvailable: true, candidates: [{ path: "Legacy/Source.md" }] }];
      },
      openLegacyIndexReview: (id: string) => { settingsActions.reviews.push(id); },
      unlinkIndexFolder: async (id: string) => { settingsActions.unlinked.push(id); },
      keepLegacyIndexSourceById: async (id: string) => { settingsActions.kept.push(id); },
      savePluginData: async () => {
        settingsActions.saves += 1;
        if (options.holdSave) await new Promise<void>((resolve) => { releaseSettingsSave = resolve; });
      },
      refreshViews: async () => undefined,
      newTabButtons: { enabled: false, setEnabled: () => undefined },
    };
    settingsContainer =document.body.createEl("main", { attr: { "aria-label": "Settings test host" } });
    Object.assign(settingsContainer.style, { height: "100%", overflow: "auto", padding: "20px" });
    view.contentEl.remove();
    settingsTab = new EntCommandCenterSettingsTab(app as never, settingsHost as never);
    const container = settingsContainer;
    const tab = settingsTab;
    const render = (): void => {
      container.empty();
      container.createEl("h1", { text: "Knowledge base command center settings" });
      renderSettingDefinitions(container, tab.getSettingDefinitions());
    };
    Object.assign(tab, { containerEl: container, update: render });
    render();
  },
  /** Opens the real production wizard route (view.openSetupWizard), not a directly constructed modal. */
  openSetupWizard() { view.openSetupWizard(); },
  async undoSetup() {
    const previous = data.undoStack.pop();
    if (!previous) return;
    data.redoStack.push(snapshotPersonal(data, previous.label, true));
    restoreSnapshot(data, previous);
    await view.reload();
  },
  setupSnapshot() {
    return { commits: setupActions.commits.map((commit) => ({ ...commit })), inbox: data.settings.proposalFolder, workspaceName: data.settings.workspaceName, setupComplete: data.settings.setupComplete, undoCount: data.undoStack.length };
  },
  invalidateSettings() { settingsEpoch += 1; },
  releaseSettingsSave() { releaseSettingsSave?.(); releaseSettingsSave = null; },
  settingsSnapshot() { return settingsActions; },
  async close() { settingsTab?.hide(); settingsContainer?.remove(); organizer?.dismissImmediately(); openedModal?.close(); await view.onClose(); },
  openModal(kind: "note" | "setup" | "export" | "portfolio" | "sync" | "organizer" | "quick-organizer" | "whats-new" | "index-manager" | "index-manager-sources"
    | "manage-libraries" | "library-settings" | "library-profile-editor" | "manage-library-profiles" | "create-base" | "manage-bases"
    | "topic-editor" | "quick-append" | "legacy-review" | "attachment-import" | "clear-device-local-data"
    | "taxonomy-health" | "taxonomy-repair" | "organizer-empty" | "organizer-unselected"
    | "index-manager-available" | "index-manager-hidden" | "membership-explanation" | "note-membership"
    | "created-note-recovery" | "record-picker" | "vault-file-picker", holdSave = false) {
    if (kind === "attachment-import") return this.openAttachmentImport();
    openedModal?.close();
    const modalPlugin = plugin as unknown as EntVaultCommandCenterPlugin;
    const folder = pathScenario ? files[0].path.slice(0, files[0].path.lastIndexOf("/")) : "Research";
    const submit = () => holdSave ? new Promise<void>((resolve, reject) => {
      finishSave = (fail) => fail ? reject(new Error("Synthetic save failed")) : resolve();
    }) : undefined;
    if (kind === "note") {
      openedModal = new KnowledgeNoteModal(app as never, {
        itemSingular: "note", templates: [],
        initial: { title: pathScenario ? files[0].basename : "", folder, mode: "empty", templatePath: "", addToCollection: false },
        destination: { label: "Knowledge Index / Research", onEdit: () => undefined },
        validate: (value) => value.title.trim() ? null : "Enter a title.",
        onSubmit: (value) => { submittedTitles.push(value.title); return submit(); },
      });
    } else if (kind === "clear-device-local-data") {
      openedModal = new ClearDeviceLocalDataModal(modalPlugin);
    } else if (kind === "taxonomy-health" || kind === "taxonomy-repair") {
      const sample = migrateData(null);
      sample.portableIndex.libraries = [data.portableIndex.libraries[0]];
      const duplicates = [0, 1, 2, 3].map((i) => record(i, {
        domain: rtl ? "عنوان رئيسي تجريبي" : "Sample heading", title: "Sample duplicate",
        ...(i >= 2 ? { libraryId: "reading", role: "library" as const } : {}),
      }));
      sample.curriculumVisual.parentByPath[duplicates[0].path] = "Missing/Parent.md";
      const findings = buildTaxonomyHealthFindings({
        data: sample, records: duplicates, existingMarkdownPaths: new Set(duplicates.map((item) => item.path)),
        existingFolderPaths: new Set(["Research"]), configDir: ".obsidian",
      });
      const repair = findings.find((item) => item.repair);
      if (!repair) throw new TestHarnessError("Missing synthetic taxonomy repair");
      openedModal = kind === "taxonomy-health"
        ? new TaxonomyHealthModal({ ...plugin, getTaxonomyHealthFindings: () => findings } as unknown as EntVaultCommandCenterPlugin)
        : new TaxonomyRepairPreviewModal(modalPlugin, repair, () => undefined);
    } else if (kind === "membership-explanation") {
      openedModal = new MembershipExplanationModal(modalPlugin.app, records[0], data);
    } else if (kind === "note-membership") {
      openedModal = new NoteMembershipModal({
        app: modalPlugin.app, noteOrganizerRestrictionReason: () => null, openNoteOrganizer: () => undefined,
        getNoteOrganizerMembershipSummary: (path) => summarizeNoteOrganizerMembership(path, [
          { baseId: store.activeBaseId, name: data.settings.workspaceName, data, record: records[0] },
        ], store.activeBaseId),
      }, files[0].path);
    } else if (kind === "created-note-recovery") {
      openedModal = new CreatedNoteRecoveryModal(modalPlugin.app, files[0].path, "Synthetic failure", async () => undefined, () => undefined);
    } else if (kind === "record-picker") {
      return openPicker(new RecordPickerModal(modalPlugin.app, records, "Choose parent", "Search", () => undefined));
    } else if (kind === "vault-file-picker") {
      return openPicker(new VaultFilePickerModal(modalPlugin.app, files, "Choose a note", () => undefined));
    } else if (kind === "setup") {
      openedModal = new WorkspaceSetupModal(app as never, data.settings, () => undefined);
    } else if (kind === "export") {
      openedModal = new ExportImportCenterModal(modalPlugin);
    } else if (kind === "portfolio") {
      openedModal = new PortfolioTransferModal(modalPlugin);
    } else if (kind === "manage-libraries") {
      openedModal = new ManageLibrariesModal(modalPlugin);
    } else if (kind === "library-settings" || kind === "library-profile-editor") {
      const library = plugin.getLibrary("reading");
      if (!library) throw new TestHarnessError("Synthetic Reading library unavailable");
      openedModal = kind === "library-settings"
        ? new LibrarySettingsModal(modalPlugin, library)
        : new LibraryNoteProfileEditorModal(modalPlugin, library);
    } else if (kind === "manage-library-profiles") {
      openedModal = new ManageLibraryNoteProfilesModal(modalPlugin);
    } else if (kind === "create-base") {
      openedModal = new CreateKnowledgeBaseModal(modalPlugin);
    } else if (kind === "manage-bases") {
      const archived = createKnowledgeBaseEntry(migrateData(null), "archived-base", 2);
      archived.data.settings.workspaceName = pathScenario && rtl ? "دليل المبتدئين (نسخة تجريبية)" : "Archived workspace";
      archived.archivedAt = 3;
      const managerPlugin = {
        ...plugin,
        getKnowledgeBases: (includeArchived = false) => includeArchived
          ? [...plugin.getKnowledgeBases(), archived] : plugin.getKnowledgeBases(),
      };
      openedModal = new ManageKnowledgeBasesModal(managerPlugin as unknown as EntVaultCommandCenterPlugin);
    } else if (kind === "topic-editor") {
      const domain = DOMAIN_DEFINITIONS[0].name;
      openedModal = new TopicEditorModal(app as never, {
        mode: "proposal", title: "Create topic proposal", submitLabel: "Create in Topic Inbox", proposalFolder: pathScenario ? folder : "Inbox",
        canonicalRecords: records.slice(0, 4).map((item) => ({ ...item, domain })),
        initial: { title: pathScenario ? files[0].basename : "Made-up topic", domain }, validate: () => null, onSubmit: () => undefined,
      });
    } else if (kind === "quick-append") {
      openedModal = new QuickAppendModal(app as never, {
        categories: [
          { id: "questions", label: "Questions", style: "checkbox", includeDate: false, archived: false },
          { id: "thoughts", label: "Thoughts", style: "bullet", includeDate: true, archived: false },
        ],
        file: files[0], initialDate: "2026-11-01", onSubmit: submit,
      } as never);
    } else if (kind === "legacy-review") {
      const plan = {
        version: 1 as const, source: { id: "legacy", path: "Legacy", origin: "legacy-primary-folder" as const },
        sourceFolderAvailable: true, preserveCapacity: 100, stateFingerprint: "state", fingerprint: "plan",
        candidates: Array.from({ length: 3 }, (_, index) => ({
          path: `Legacy/Sample${index ? ` ${index}` : ""}.md`, title: `Sample note ${index + 1}`, domain: "Research", kind: "topic" as const,
        })),
      };
      const reviewHost = { ...plugin, getLegacyIndexReviewPlans: () => [plan], applyLegacyIndexReview: async () => undefined, keepLegacyIndexSource: async () => undefined };
      openedModal = new LegacyIndexReviewModal(reviewHost as never, plan);
    } else if (kind === "index-manager" || kind === "index-manager-sources" || kind === "index-manager-available" || kind === "index-manager-hidden") {
      const indexFolderSources: typeof data.indexFolderSources = [
        { id: "inherited", path: "Research", origin: "legacy-primary-folder" },
        { id: "linked", path: "مجلد تجريبي", origin: "user" },
      ];
      const folders = indexFolderSources.map(({ path }) => new TFolder(path));
      const vault = {
        ...app.vault,
        getAbstractFileByPath: (path: string) => app.vault.getAbstractFileByPath(path) ?? folders.find((folder) => folder.path === path) ?? null,
      };
      const excludedIndexPaths = kind === "index-manager-hidden" ? [files[0].path] : data.excludedIndexPaths;
      const managerPlugin = { ...plugin, app: { ...app, vault }, data: { ...data, indexFolderSources, excludedIndexPaths } };
      const tab = kind === "index-manager-sources" ? "sources" : kind === "index-manager-available" ? "available"
        : kind === "index-manager-hidden" ? "hidden" : "indexed";
      openedModal = new IndexManagerModal(managerPlugin as unknown as EntVaultCommandCenterPlugin, tab);
    } else if (kind === "sync") {
      openedModal = new SyncRecoveryCenterModal(modalPlugin);
    } else if (kind === "whats-new") {
      openedModal = new UpdateAnnouncementModal(app as never, UPDATE_ANNOUNCEMENT_0_28_2);
    } else if (kind === "quick-organizer" && pathScenario) {
      const host: NoteOrganizerHost = { ...organizerHost, getBases: () => [{
        id: store.activeBaseId, name: data.settings.workspaceName, current: true, indexName: "Knowledge Index",
        indexHeadings: [{ id: "sample", name: rtl ? "عنوان رئيسي تجريبي" : "Sample heading", subheadings: [] }],
        initialPrimary: { mode: "index", libraryId: null, headingId: "sample", subheadingId: null },
        libraries: [], collections: [],
      }] };
      organizer = new NoteOrganizerModal(host, { singleNote: true, source: "file-menu", preselectedPaths: [files[0].path] });
      openedModal = organizer;
    } else if (kind === "quick-organizer") {
      organizer = new NoteOrganizerModal(quickOrganizerHost, { singleNote: true, source: "file-menu", preselectedPaths: [quickNotePath] });
      openedModal = organizer;
    } else {
      const host = kind === "organizer-empty" ? { ...organizerHost, getVaultSnapshot: () => [] } : organizerHost;
      const preselectedPaths = kind === "organizer" ? files.slice(0, pathScenario ? 3 : 2).map((file) => file.path) : [];
      organizer = new NoteOrganizerModal(host, { preselectedPaths });
      openedModal = organizer;
    }
    openedModal.open();
  },
  async refreshOrganizer() { await organizer?.refreshAfterExternalChange(); },
  touchDragSnapshot() {
    const tree = buildCurriculumTree(currentRecords(), data.curriculumVisual, false);
    const placements = (headings: readonly LayoutHeading[]): Record<string, string[]> => {
      const result: Record<string, string[]> = {};
      const visit = (nodes: readonly (LayoutHeading | LayoutSubheading)[]): void => nodes.forEach((node) => {
        result[node.id] = [...node.subjects];
        visit(childSubheadings(node));
      });
      visit(headings);
      return result;
    };
    return {
      ...touchDragActions, undoCount: data.undoStack.length, redoCount: data.redoStack.length,
      hostSwipeTouches: hostSwipeTouches.map((touch) => ({ ...touch })),
      unchanged: organizationFingerprint() === initialOrganization,
      fingerprint: organizationFingerprint(), parents: Object.fromEntries(tree.parentByPath),
      groups: { ...data.indexGroupByPath },
      roots: Object.fromEntries(tree.domains.map((domain) => [domain.domain, domain.roots.map((node) => node.record.path)])),
      library: placements(data.portableIndex.libraryLayouts.reading), collections: placements(data.collections),
      subjectGroups: Object.fromEntries(data.portableIndex.subjects.map((subject) => [subject.id, data.portableIndex.groups.find((group) => group.id === subject.groupId)?.title ?? null])),
    };
  },
  quickOrganizerSnapshot() {
    const { base, tree } = quickTree(quickStore.activeBaseId);
    const subjects = base.data.portableIndex.subjects;
    const selectedSubject = subjects.find((item) => base.data.portableIndex.resolvedPathBySubjectId[item.id] === quickNotePath);
    return {
      ...quickCounters, unchanged: canonicalJsonString(quickStore) === quickOriginal,
      parent: tree.parentByPath.get(quickNotePath) ?? null, group: base.data.indexGroupByPath[quickNotePath],
      undoCount: base.data.undoStack.length, activeBase: quickStore.activeBaseId,
      parents: Object.fromEntries([...tree.parentByPath].filter(([item]) => item !== quickNotePath)),
      collections: quickCollectionTargets(base.data.collections).filter((item) => item.subjects.includes(quickNotePath) || Boolean(selectedSubject && item.subjects.includes(selectedSubject.id))).map((item) => item.label),
      collectionNames: quickCollectionTargets(base.data.collections).map((item) => item.label),
      secondBase: canonicalJsonString(quickStore.bases.find((item) => item.id === "quick-second-base")),
    };
  },
  clearQuickCollections() {
    quickStore.bases.forEach((base) => {
      base.data.collections = [];
      base.semanticHash = semanticEntryFingerprint(base);
    });
    quickOriginal = canonicalJsonString(quickStore);
  },
  snapshot() { return { activeTab: data.activeTab, recordCount: records.length, selectedPath: data.selectedPath, submittedTitles, completedImportActions }; },
};
Object.assign(window, { kbccBrowserHarness: harness });
export type BrowserHarness = typeof harness;
void view.onOpen().then(() => { harness.ready = true; });

// Shared synthetic scene for tests that substitute a real plugin service.
export { app, plugin, view, store, deviceLocalValues, content };
