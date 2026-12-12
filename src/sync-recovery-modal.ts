import { Modal, Notice, setIcon } from "obsidian";
import type EntVaultCommandCenterPlugin from "./main";
import { createOpenedBaseGuard, type OpenedBaseGuard } from "./modals";
import { formatLocalAge, type SyncRecoveryCenterSnapshot } from "./sync-recovery";
import { ExportImportCenterModal } from "./portability-modal";

/** Hoisted: sentence-case lint would lowercase Obsidian's official setting names. */
/** Hoisted for the same reason: official names (Undo, Clear device-local data) must keep their capitals. */
const KEPT_COPIES_INTRO = "Review a kept rescue copy or data backup and restore one of its knowledge bases as a new base. Full rescues are private: they can hold exact paths and per-base view and Undo history, and Clear device-local data does not remove them.";
const CHECK_SYNC_EACH_DEVICE = "Check this on each device (sync settings are per device): Settings → Sync → Vault configuration sync → Active community plugin list and Installed community plugin list.";

export class SyncRecoveryCenterModal extends Modal {
  private openedBaseId = "";
  private openedDataEpoch = 0;
  private ownsBase: OpenedBaseGuard | null = null;
  private focusTimer: number | null = null;
  private announcementTimer: number | null = null;
  private recheckAnnouncement = "";
  private diagnosticsOpen = false;

  constructor(private readonly plugin: EntVaultCommandCenterPlugin) {
    super(plugin.app);
  }

  onOpen(): void {
    this.openedBaseId = this.plugin.getActiveKnowledgeBaseId();
    this.openedDataEpoch = this.plugin.getDataEpoch();
    this.ownsBase = this.createBaseGuard();
    this.recheckAnnouncement = "";
    this.modalEl.addClass("ent-cc-sync-recovery-modal");
    this.contentEl.addClass("ent-cc-modal", "ent-cc-sync-recovery");
    this.titleEl.setText("Sync & recovery center");
    // Leave initial focus management to Obsidian's modal so VoiceOver first
    // receives the dialog title and context instead of jumping to the footer.
    this.render();
  }

  onClose(): void {
    const ownerWindow = this.contentEl.ownerDocument.defaultView;
    if (this.focusTimer !== null) {
      ownerWindow?.clearTimeout(this.focusTimer);
      this.focusTimer = null;
    }
    if (this.announcementTimer !== null) {
      ownerWindow?.clearTimeout(this.announcementTimer);
      this.announcementTimer = null;
    }
  }

  private createBaseGuard(): OpenedBaseGuard {
    return createOpenedBaseGuard(this.plugin, {
      message: "Knowledge-base data changed. Reopen sync & recovery center for a current local snapshot.",
      openedBaseId: this.openedBaseId,
      openedDataEpoch: this.openedDataEpoch,
      onStale: () => this.close(),
    });
  }

  /** Prototype-only unit-test fixtures do not run onOpen(); create on demand. */
  private baseGuard(): OpenedBaseGuard {
    return (this.ownsBase ??= this.createBaseGuard());
  }

  private guardOpenedBase(): boolean {
    return this.baseGuard()();
  }

  private ownsOpenedBase(): boolean {
    return this.baseGuard().owns();
  }

  private render(focusAction = false): void {
    if (!this.guardOpenedBase()) return;
    const snapshot = this.plugin.getSyncRecoveryCenterSnapshot();
    const now = Date.now();
    this.contentEl.empty();

    const intro = this.contentEl.createDiv({ cls: "ent-cc-sync-recovery-intro" });
    intro.createEl("p", {
      text: "Local facts only. This center does not inspect Obsidian Sync, network state, remote devices, or note contents.",
    });
    const mode = intro.createDiv({
      cls: `ent-cc-sync-recovery-mode ${snapshot.readOnly ? "is-read-only" : "is-writable"}`,
      attr: { role: "status", "aria-live": "polite" },
    });
    const modeIcon = mode.createSpan({ attr: { "aria-hidden": "true" } });
    setIcon(modeIcon, snapshot.readOnly ? "shield-alert" : "shield-check");
    mode.createSpan({ text: snapshot.readOnly ? "Protected read-only"
      : snapshot.semanticCommitState === "committed" ? "Local changes saved"
        : snapshot.semanticCommitState === "pending" ? "Local changes awaiting save" : "Local save not yet confirmed" });
    const recheckStatus = intro.createDiv({
      cls: "ent-cc-sync-recovery-recheck-status",
      attr: { role: "status", "aria-live": "polite", "aria-atomic": "true" },
    });
    this.announceRecheck(recheckStatus);

    const scroll = this.contentEl.createDiv({
      cls: "ent-cc-sync-recovery-scroll",
      attr: { role: "region", "aria-label": "Local Sync and Recovery diagnostics", tabindex: "0" },
    });
    this.renderActiveBase(scroll, snapshot);
    const nextSteps = this.section(scroll, "Recovery and next steps", "archive-restore");
    nextSteps.createEl("p", { text: `Last recovery export: ${formatLocalAge(snapshot.newestRecoveryExportAt, now)}.` });
    nextSteps.createEl("p", { text: snapshot.readOnly
      ? "Preserve plugin data and recovery files before troubleshooting. This screen cannot confirm whether another device has finished syncing."
      : "Keep a private organization backup before major changes. Each backup covers the active knowledge base only. Back up Markdown notes and attachments separately using your vault backup tools." });
    if (!snapshot.readOnly) {
      this.actionButton(nextSteps, "download", "Back up organization…", () => {
        this.close();
        new ExportImportCenterModal(this.plugin, "export", undefined, "backup").open();
      });
    }
    if (snapshot.readOnly) this.renderProtection(scroll, snapshot);
    this.renderRecovery(scroll, snapshot, now);
    // Always available, including in protected read-only mode: reviewing never writes.
    const review = this.section(scroll, "Kept copies", "archive-restore");
    review.createEl("p", { text: KEPT_COPIES_INTRO });
    this.actionButton(review, "archive-restore", "Review kept copies…", () => {
      this.close();
      this.plugin.openRecoveryCopyReview();
    });
    const diagnostics = scroll.createEl("details", { cls: "ent-cc-sync-recovery-diagnostics" });
    diagnostics.open = this.diagnosticsOpen;
    diagnostics.addEventListener("toggle", () => { this.diagnosticsOpen = diagnostics.open; });
    diagnostics.createEl("summary", { text: "Technical diagnostics" });
    const causalFacts = this.section(diagnostics, "Organization fingerprints", "fingerprint").createEl("dl", { cls: "ent-cc-sync-recovery-facts" });
    this.fact(causalFacts, "Semantic revision", snapshot.semanticRevision.toLocaleString());
    this.fact(causalFacts, "Semantic head", snapshot.semanticHeadSummary);
    diagnostics.createEl("p", {
      cls: "ent-cc-sync-recovery-note",
      text: "The head is a shortened non-secret fingerprint for comparison. Vault and knowledge-base identifiers are intentionally hidden.",
    });
    this.renderTimeline(diagnostics, snapshot, now);
    if (!snapshot.readOnly) this.renderProtection(diagnostics, snapshot);
    this.renderDevice(diagnostics, snapshot);
    scroll.createDiv({
      cls: "ent-cc-sync-recovery-boundary",
      text: "A quiet local history is not proof that remote changes have finished. Use your sync provider's own supported status surface before switching devices.",
    });

    const actions = this.contentEl.createDiv({ cls: "ent-cc-sync-recovery-actions" });
    const recheck = this.actionButton(actions, "refresh-cw", "Recheck local facts", () => {
      this.recheckAnnouncement = "Local facts rechecked.";
      this.render(true);
    });
    this.actionButton(actions, "trash-2", "Clear device-local data…", () => {
      new ClearDeviceLocalDataModal(this.plugin, () => this.close()).open();
    });
    this.actionButton(actions, "x", "Close", () => this.close());
    if (focusAction) this.focusFromOwnerWindow(recheck);
  }

  private renderActiveBase(parent: HTMLElement, snapshot: SyncRecoveryCenterSnapshot): void {
    const section = this.section(parent, "Active knowledge base", "library-big");
    section.createEl("p", { text: "Your organization is stored in this plugin's data, not in your notes. On several devices it travels only if your sync includes community plugin data." });
    section.createEl("p", { text: CHECK_SYNC_EACH_DEVICE });
    const facts = section.createEl("dl", { cls: "ent-cc-sync-recovery-facts" });
    this.fact(facts, "Last time plugin data changed outside this session", formatLocalAge(snapshot.lastExternalReloadAt, Date.now()));
    this.fact(facts, "Name", snapshot.activeBaseName);
    this.fact(facts, "Profile", snapshot.workspaceProfile);
    this.fact(facts, "Local commit state", snapshot.semanticCommitState === "committed"
      ? "Matches the last committed local snapshot"
      : snapshot.semanticCommitState === "pending"
        ? "Live semantic state differs from the last committed local snapshot"
        : "No committed local snapshot is available");
  }

  private renderTimeline(parent: HTMLElement, snapshot: SyncRecoveryCenterSnapshot, now: number): void {
    const section = this.section(parent, "Local persistence timeline", "history");
    const facts = section.createEl("dl", { cls: "ent-cc-sync-recovery-facts" });
    this.fact(facts, "Last successful local organization save", formatLocalAge(snapshot.lastLocalSaveAt, now));
    const reloadOutcome = snapshot.lastExternalReloadOutcome === "applied"
      ? " · applied locally"
      : snapshot.lastExternalReloadOutcome === "blocked"
        ? " · blocked locally"
        : "";
    this.fact(facts, "Last external plugin-data reload", `${formatLocalAge(snapshot.lastExternalReloadAt, now)}${reloadOutcome}`);
    this.fact(facts, "Newest confirmed recovery export", formatLocalAge(snapshot.newestRecoveryExportAt, now));
    section.createEl("p", {
      cls: "ent-cc-sync-recovery-note",
      text: "External reload means this plugin observed and handled a local data.json change. It does not mean a sync service is online or finished.",
    });
  }

  private renderRecovery(parent: HTMLElement, snapshot: SyncRecoveryCenterSnapshot, now: number): void {
    const section = this.section(parent, "Conflict and recovery artifacts", "archive-restore");
    if (!snapshot.artifactInspectionAvailable) {
      section.createDiv({
        cls: "ent-cc-sync-recovery-callout is-warning",
        attr: { role: "status" },
        text: "One or more export folders are missing on this device or could not be inspected, so complete artifact counts are unavailable. Let Sync finish, then refresh.",
      });
    } else {
      const facts = section.createEl("dl", { cls: "ent-cc-sync-recovery-facts" });
      const countPrefix = snapshot.conflictRescueCountIsLowerBound ? "At least " : "";
      this.fact(facts, "Conflict-rescue files", `${countPrefix}${snapshot.conflictRescueCount.toLocaleString()}`);
      this.fact(
        facts,
        snapshot.conflictRescueCountIsLowerBound ? "Newest inspected conflict rescue" : "Newest conflict rescue",
        formatLocalAge(snapshot.newestConflictRescueAt, now),
      );
    }
    if (snapshot.activeBaseConcurrentEditAt !== null) {
      const count = snapshot.activeBaseConcurrentEditCount;
      section.createDiv({
        cls: "ent-cc-sync-recovery-callout is-warning",
        attr: { role: "alert" },
        text: `${count} concurrent semantic edit${count === 1 ? "" : "s"} involving the active base ${count === 1 ? "was" : "were"} detected ${formatLocalAge(snapshot.activeBaseConcurrentEditAt, now).toLowerCase()}. A losing complete envelope was offered to private conflict rescue before deterministic merging.`,
      });
    } else {
      section.createDiv({
        cls: "ent-cc-sync-recovery-callout",
        text: "No same-base concurrent edit is recorded for the active base on this device. This is historical local evidence, not a live safety signal.",
      });
    }
    section.createEl("p", {
      cls: "ent-cc-sync-recovery-note",
      text: "Counts inspect the configured export folders for all knowledge bases and the legacy default folder, using only documented filenames and modification times. The combined scan is capped at 2,000 direct entries; capped counts are lower bounds. Full paths and note bodies are not displayed or read. A copy's contents are read only after you choose one in the kept-copies list.",
    });
  }

  private renderProtection(parent: HTMLElement, snapshot: SyncRecoveryCenterSnapshot): void {
    const section = this.section(parent, "Protection state", "shield");
    const facts = section.createEl("dl", { cls: "ent-cc-sync-recovery-facts" });
    this.fact(facts, "Organization mode", snapshot.readOnly ? "Protected read-only" : "Writable");
    this.fact(facts, "Reason", snapshot.readOnlyReason);
    this.fact(facts, "Sticky until restart", snapshot.stickyUntilRestart ? "Yes" : "No");
    if (snapshot.readOnly) {
      section.createDiv({
        cls: "ent-cc-sync-recovery-callout is-warning",
        attr: { role: "alert" },
        text: "Do not force a write. Preserve plugin data and private recovery material, then follow the documented recovery steps.",
      });
    }
  }

  private renderDevice(parent: HTMLElement, snapshot: SyncRecoveryCenterSnapshot): void {
    const section = this.section(parent, "This device", "monitor-smartphone");
    const facts = section.createEl("dl", { cls: "ent-cc-sync-recovery-facts" });
    this.fact(facts, "Runtime", snapshot.deviceProfile);
    this.fact(facts, "Obsidian configuration", snapshot.configProfile);
    this.fact(facts, "Device-local view state", snapshot.deviceLocalStateProfile);
    section.createEl("p", {
      cls: "ent-cc-sync-recovery-note",
      text: "These labels use only Obsidian's public platform, vault, and vault-scoped local-storage interfaces. Custom configuration names remain hidden.",
    });
  }

  private section(parent: HTMLElement, title: string, icon: string): HTMLElement {
    const section = parent.createEl("section", { cls: "ent-cc-sync-recovery-section" });
    const heading = section.createEl("h3");
    const iconEl = heading.createSpan({ attr: { "aria-hidden": "true" } });
    setIcon(iconEl, icon);
    heading.createSpan({ text: title });
    return section;
  }

  private fact(parent: HTMLElement, label: string, value: string): void {
    const row = parent.createDiv({ cls: "ent-cc-sync-recovery-fact" });
    row.createEl("dt", { text: label });
    row.createEl("dd", { text: value, attr: { dir: "auto" } });
  }

  private actionButton(parent: HTMLElement, icon: string, label: string, action: () => void): HTMLButtonElement {
    const button = parent.createEl("button", { cls: "ent-cc-button", type: "button" });
    const iconEl = button.createSpan({ attr: { "aria-hidden": "true" } });
    setIcon(iconEl, icon);
    button.createSpan({ text: label });
    button.addEventListener("click", () => {
      if (label !== "Close" && !this.guardOpenedBase()) return;
      action();
    });
    return button;
  }

  private focusFromOwnerWindow(element: HTMLElement): void {
    const ownerWindow = this.contentEl.ownerDocument.defaultView;
    if (!ownerWindow) {
      element.focus();
      return;
    }
    if (this.focusTimer !== null) ownerWindow.clearTimeout(this.focusTimer);
    this.focusTimer = null;
    let firedSynchronously = false;
    const timer = ownerWindow.setTimeout(() => {
      firedSynchronously = true;
      this.focusTimer = null;
      if (this.ownsOpenedBase() && this.contentEl.contains(element)) element.focus();
    }, 0);
    if (!firedSynchronously) this.focusTimer = timer;
  }

  private announceRecheck(element: HTMLElement): void {
    const message = this.recheckAnnouncement;
    this.recheckAnnouncement = "";
    if (!message) return;
    const ownerWindow = this.contentEl.ownerDocument.defaultView;
    if (!ownerWindow) {
      element.setText(message);
      return;
    }
    if (this.announcementTimer !== null) ownerWindow.clearTimeout(this.announcementTimer);
    this.announcementTimer = null;
    let firedSynchronously = false;
    const timer = ownerWindow.setTimeout(() => {
      firedSynchronously = true;
      this.announcementTimer = null;
      if (this.ownsOpenedBase() && this.contentEl.contains(element)) element.setText(message);
    }, 0);
    if (!firedSynchronously) this.announcementTimer = timer;
  }
}

export class ClearDeviceLocalDataModal extends Modal {
  private busy = false;

  constructor(
    private readonly plugin: EntVaultCommandCenterPlugin,
    private readonly onCleared: () => void = () => undefined,
  ) {
    super(plugin.app);
  }

  onOpen(): void {
    this.contentEl.addClass("ent-cc-modal", "ent-cc-clear-device-local");
    this.titleEl.setText("Clear device-local data?");
    this.contentEl.createEl("p", {
      text: "This clears this device's saved route, collapsed sections, undo and redo history, local sync and recovery facts, update-announcement history, any pending vault-rename recovery journal, and note-bound return destinations for this plugin. The bounded rename journal can contain the vault identity and old/new vault-relative paths. Return history can contain up to 24 opened-note paths with their command-center base, tab, selection, literal search text, detail, and scroll state. The plugin does not copy note bodies into this history, but entered search text can itself be sensitive. Neither local value syncs.",
    });
    this.contentEl.createEl("p", {
      text: "Synced knowledge-base organization, settings, Markdown notes, attachments, and recovery export files are not changed.",
    });
    this.contentEl.createEl("p", {
      text: "This also removes any legacy library-image permission from a private build. Online cover loading is unavailable in this release. Browser cookies and image cache are not cleared.",
    });
    const actions = this.contentEl.createDiv({ cls: "ent-cc-sync-recovery-actions" });
    const cancel = actions.createEl("button", { cls: "ent-cc-button ent-cc-cancel-button", type: "button", text: "Cancel" });
    const clear = actions.createEl("button", { cls: "ent-cc-button mod-warning", type: "button", text: "Clear device-local data" });
    cancel.addEventListener("click", () => this.close());
    clear.addEventListener("click", () => {
      if (this.busy) return;
      this.busy = true;
      cancel.disabled = true;
      clear.disabled = true;
      void this.plugin.clearDeviceLocalData().then(() => {
        this.close();
        this.onCleared();
        new Notice("Device-local plugin data cleared. Disable or uninstall now; restarting Obsidian resumes local route, recovery, and update tracking. Synced knowledge-base data and Markdown notes were not changed.", 10000);
      }).catch(() => {
        this.busy = false;
        cancel.disabled = false;
        clear.disabled = false;
        new Notice("Device-local plugin data could not be cleared. Please retry. Synced knowledge-base data and Markdown notes were not changed.", 10000);
      });
    });
  }
}
