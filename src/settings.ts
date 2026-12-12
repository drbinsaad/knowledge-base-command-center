import { App, Notice, Plugin, PluginSettingTab, Setting, SettingDefinitionItem, SettingDefinitionRender, TFile, TFolder } from "obsidian";
import { ManageKnowledgeBasesModal } from "./knowledge-base-modal";
import { ManageLibrariesModal } from "./library-modal";
import { FollowUpCategoryManagerModal } from "./follow-up-modal";
import type { FollowUpCategoryDefinition } from "./follow-up";
import { ManageLibraryNoteProfilesModal } from "./library-profile-modal";
import type { LegacyIndexReviewPlan } from "./legacy-index-review";
import type EntVaultCommandCenterPlugin from "./main";
import { countLabel } from "./note-organizer-surfaces";
import {
  asUnknownRecord,
  cloneJsonValue,
  errorMessage,
  libraryTabId,
  pathIsInsideFolder,
  pathIsInIndexFolderSources,
  validateProposalFolderPath,
  validateWritableFolderPath,
  type LibraryDefinition,
  type AttachmentInsertionMode,
  type AttachmentStorageMode,
  type MainTab,
  type NewNoteMode,
  type OpenNoteBehavior,
  type KnowledgeBaseEntry,
  type PluginData,
  objectFromEntries,
} from "./model";
import { ConfirmModal, createOpenedBaseGuard, DEFAULT_NOTE_FOLDER_DESCRIPTION, StringPickerModal, TextPromptModal, VaultFilePickerModal } from "./modals";

interface SettingsHost extends Plugin {
  newTabButtons: EntVaultCommandCenterPlugin["newTabButtons"];
  data: PluginData;
  savePluginData(options?: { finishAfterUnload?: boolean }): Promise<void>;
  saveCompensatingRollback(): Promise<void>;
  markPersistenceUncertain(message: string): void;
  refreshViews(): Promise<void>;
  getTemplateFiles(): TFile[];
  getIndexGroups(): string[];
  getIndexRecords(): Array<{ path: string }>;
  linkIndexFolder(path: string): Promise<void>;
  unlinkIndexFolder(sourceId: string): Promise<void>;
  getLegacyIndexReviewPlans(): LegacyIndexReviewPlan[];
  openLegacyIndexReview(sourceId?: string): void;
  keepLegacyIndexSourceById(sourceId: string, expectedPath: string): Promise<void>;
  countOrphanedByProposalFolderChange(nextFolder: string): number;
  countOrphanedByPrimaryFolderChange(nextFolder: string): number;
  isDataReadOnly(): boolean;
  dataCompatibilityWarning: string;
  getKnowledgeBases(includeArchived?: boolean): KnowledgeBaseEntry[];
  getActiveKnowledgeBaseId(): string;
  getDataEpoch?(): number;
  getExternalChangeGeneration?(): number;
  switchKnowledgeBase(id: string): Promise<void>;
  renameKnowledgeBase(id: string, name: string): Promise<void>;
  runSetupAgain(): void;
  getLibraries(includeArchived?: boolean): LibraryDefinition[];
  librarySubjectCount(id: string): number;
  getFollowUpCategories(): FollowUpCategoryDefinition[];
  replaceFollowUpCategories(categories: readonly FollowUpCategoryDefinition[]): Promise<void>;
  getShortCommandNames(): boolean;
  setShortCommandNames(on: boolean): void;
}

type DirectSettingsDataField = "activeTab" | "indexGroupOrder";

const FIXED_ATTACHMENT_FOLDER_DESCRIPTION = "Used only when Attachment storage is set to a fixed vault folder.";

function renderSetting(
  name: string,
  desc: string,
  render: (setting: Setting) => void,
  aliases: string[] = [],
): SettingDefinitionRender {
  return {
    name,
    desc,
    aliases,
    render: (setting) => {
      setting.settingEl.addClass("ent-cc-setting");
      render(setting);
    },
  };
}

export class EntCommandCenterSettingsTab extends PluginSettingTab {
  private static readonly TEXT_SAVE_DELAY_MS = 600;
  private persistedDataSnapshot: PluginData | null = null;
  private settingsSaveRevision = 0;
  private persistedSettingsRevision = 0;
  private pendingSettingsSaves = 0;
  private settingsSaveBarrier: Promise<boolean> = Promise.resolve(true);
  private settingsWriteUncertain = false;
  private settingsRefreshPending = false;
  private settingsRefreshGeneration = 0;
  private bufferedTextSaveTimer: number | null = null;
  private bufferedTextSaveWindow: Window | null = null;
  private bufferedTextSaveBaseId = "";
  private bufferedTextSaveDataEpoch = 0;
  private bufferedTextSaveExternalGeneration = 0;
  private bufferedTextSaveData: PluginData | null = null;
  private bufferedTextSaveRefresh = false;

  constructor(app: App, private readonly host: SettingsHost) {
    super(app, host);
  }

  private rollbackAttemptedData(
    baseline: PluginData,
    attempted: PluginData,
    directDataFields: readonly DirectSettingsDataField[],
  ): void {
    const live = this.host.data;
    const liveSettings = live.settings as unknown as Record<string, unknown>;
    const baselineSettings = baseline.settings as unknown as Record<string, unknown>;
    const attemptedSettings = attempted.settings as unknown as Record<string, unknown>;
    for (const key of Object.keys(attemptedSettings)) {
      const before = baselineSettings[key];
      const tried = attemptedSettings[key];
      // Restore only fields this settings attempt changed, and only while the
      // live field still contains that attempted value. This is a three-way
      // rollback: a concurrent rename or other newer writer remains untouched.
      if (!Object.is(before, tried) && Object.is(liveSettings[key], tried)) {
        liveSettings[key] = before;
      }
    }
    if (directDataFields.includes("activeTab")
      && baseline.activeTab !== attempted.activeTab
      && live.activeTab === attempted.activeTab) {
      live.activeTab = baseline.activeTab;
    }
    const sameOrder = (left: readonly string[], right: readonly string[]): boolean => (
      left.length === right.length && left.every((value, index) => value === right[index])
    );
    if (directDataFields.includes("indexGroupOrder")
      && !sameOrder(baseline.indexGroupOrder, attempted.indexGroupOrder)
      && sameOrder(live.indexGroupOrder, attempted.indexGroupOrder)) {
      live.indexGroupOrder = [...baseline.indexGroupOrder];
    }
  }

  private clearBufferedTextSaveTimer(): void {
    if (this.bufferedTextSaveTimer !== null) {
      this.bufferedTextSaveWindow?.clearTimeout(this.bufferedTextSaveTimer);
    }
    this.bufferedTextSaveTimer = null;
    this.bufferedTextSaveWindow = null;
  }

  private hasPersistedSettingsChange(directDataFields: readonly DirectSettingsDataField[]): boolean {
    const persisted = this.persistedDataSnapshot;
    if (!persisted) return true;
    if (JSON.stringify(this.host.data.settings) !== JSON.stringify(persisted.settings)) return true;
    if (directDataFields.includes("activeTab") && this.host.data.activeTab !== persisted.activeTab) return true;
    if (directDataFields.includes("indexGroupOrder")) {
      const current = this.host.data.indexGroupOrder;
      const previous = persisted.indexGroupOrder;
      if (current.length !== previous.length || current.some((value, index) => value !== previous[index])) return true;
    }
    return false;
  }

  private requestSettingsRefresh(): void {
    this.settingsRefreshPending = true;
    this.settingsRefreshGeneration = (this.settingsRefreshGeneration ?? 0) + 1;
  }

  private scheduleTextSave(refresh = true): void {
    const viewWindow = this.containerEl.ownerDocument.defaultView;
    if (!viewWindow) {
      void this.save(refresh);
      return;
    }
    this.clearBufferedTextSaveTimer();
    this.bufferedTextSaveWindow = viewWindow;
    this.bufferedTextSaveBaseId = this.host.getActiveKnowledgeBaseId();
    this.bufferedTextSaveDataEpoch = this.host.getDataEpoch?.() ?? 0;
    this.bufferedTextSaveExternalGeneration = this.host.getExternalChangeGeneration?.() ?? 0;
    this.bufferedTextSaveData = this.host.data;
    this.bufferedTextSaveRefresh = this.bufferedTextSaveRefresh || refresh;
    if (refresh) this.requestSettingsRefresh();
    this.bufferedTextSaveTimer = viewWindow.setTimeout(() => {
      void this.flushBufferedTextSave();
    }, EntCommandCenterSettingsTab.TEXT_SAVE_DELAY_MS);
  }

  private async flushBufferedTextSave(acceptCompensatedRejection = false): Promise<boolean> {
    if (this.bufferedTextSaveTimer === null) return true;
    const openedBaseId = this.bufferedTextSaveBaseId;
    const openedDataEpoch = this.bufferedTextSaveDataEpoch;
    const openedExternalGeneration = this.bufferedTextSaveExternalGeneration;
    const openedData = this.bufferedTextSaveData;
    const refresh = this.bufferedTextSaveRefresh;
    this.clearBufferedTextSaveTimer();
    this.bufferedTextSaveRefresh = false;
    this.bufferedTextSaveData = null;
    if (this.host.data !== openedData
      || this.host.getActiveKnowledgeBaseId() !== openedBaseId
      || (this.host.getDataEpoch?.() ?? 0) !== openedDataEpoch
      || (this.host.getExternalChangeGeneration?.() ?? 0) !== openedExternalGeneration) {
      new Notice("The active knowledge base changed or synced data was replaced. Reopen this setting before continuing.", 8000);
      this.persistedDataSnapshot = cloneJsonValue(this.host.data);
      this.update();
      return false;
    }
    // A typed draft flush queued while the plugin is loaded may finish even if
    // Obsidian unloads the plugin before the queued save starts (T22).
    const saved = await this.save(refresh, [], true);
    if (saved || !acceptCompensatedRejection) return saved;
    // The user's requested value was rejected, but a base lifecycle operation
    // only needs memory and disk to have converged. The save barrier resolves
    // true after a verified host/Sync compensation and stays false for an
    // ambiguous partial write or read-only state.
    return this.settingsSaveBarrier;
  }

  /** Flush settings drafts and in-flight saves before rebinding active data. */
  async prepareForKnowledgeBaseChange(): Promise<boolean> {
    for (;;) {
      if (!await this.flushBufferedTextSave(true)) return false;
      const barrier = this.settingsSaveBarrier;
      if (!await barrier) return false;
      if (this.bufferedTextSaveTimer === null
        && this.pendingSettingsSaves === 0
        && barrier === this.settingsSaveBarrier) return true;
    }
  }

  private bindBufferedTextCommit(inputEl: HTMLInputElement): void {
    inputEl.addEventListener("blur", () => { void this.flushBufferedTextSave(); });
    inputEl.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      void this.flushBufferedTextSave();
      inputEl.blur();
    });
  }

  /** Persist direct settings controls transactionally, including Sync rejections. */
  private async save(
    refresh = true,
    directDataFields: readonly DirectSettingsDataField[] = [],
    finishAfterUnload = false,
  ): Promise<boolean> {
    if (refresh) this.requestSettingsRefresh();
    const operation = this.performSave(refresh, directDataFields, finishAfterUnload);
    this.settingsSaveBarrier = operation.then(
      () => !this.settingsWriteUncertain && !(this.host.isDataReadOnly?.() ?? false),
      () => false,
    );
    return operation;
  }

  private async performSave(
    refresh: boolean,
    directDataFields: readonly DirectSettingsDataField[],
    finishAfterUnload: boolean,
  ): Promise<boolean> {
    const effectiveRefresh = refresh || this.bufferedTextSaveRefresh || this.settingsRefreshPending;
    const refreshGeneration = this.settingsRefreshGeneration;
    this.clearBufferedTextSaveTimer();
    this.bufferedTextSaveRefresh = false;
    this.bufferedTextSaveData = null;
    // Matching the last committed snapshot is not a no-op while an older write
    // is pending: that older write may contain the value the user just reverted.
    if (this.pendingSettingsSaves === 0 && !this.hasPersistedSettingsChange(directDataFields)) {
      if (effectiveRefresh) {
        try {
          await this.host.refreshViews();
          if (refreshGeneration === this.settingsRefreshGeneration) this.settingsRefreshPending = false;
        } catch (error) {
          console.error("Knowledge Base Command Center could not refresh its saved settings", error);
          new Notice("The setting is already saved, but the command center could not refresh. Reopen it to see the change.", 8000);
        }
      }
      return true;
    }
    const revision = this.settingsSaveRevision + 1;
    this.settingsSaveRevision = revision;
    const attemptedBaseId = this.host.getActiveKnowledgeBaseId?.() ?? "";
    const attemptedDataEpoch = this.host.getDataEpoch?.() ?? 0;
    const attemptedExternalGeneration = this.host.getExternalChangeGeneration?.() ?? 0;
    const attemptedLiveData = this.host.data;
    const fallbackRollback = cloneJsonValue(this.persistedDataSnapshot ?? this.host.data);
    // Keep the exact attempted value independently from the host transaction:
    // a later input event may mutate the live object before this promise
    // settles, and three-way rollback must never read that newer value.
    const attempted = cloneJsonValue(this.host.data);
    this.pendingSettingsSaves += 1;
    try {
      await this.host.savePluginData(finishAfterUnload ? { finishAfterUnload } : undefined);
    } catch (error) {
      // Text controls can start another save while this one is in flight. An
      // older rejection must not roll back the newer live value; the latest
      // revision will either persist it or restore the last successful attempt.
      if (revision !== this.settingsSaveRevision) {
        this.pendingSettingsSaves -= 1;
        return false;
      }
      const stillOwnsAttemptedData = this.host.data === attemptedLiveData
        && (this.host.getActiveKnowledgeBaseId?.() ?? "") === attemptedBaseId
        && (this.host.getDataEpoch?.() ?? 0) === attemptedDataEpoch
        && (this.host.getExternalChangeGeneration?.() ?? 0) === attemptedExternalGeneration;
      if (stillOwnsAttemptedData) {
        this.rollbackAttemptedData(this.persistedDataSnapshot ?? fallbackRollback, attempted, directDataFields);
      }
      let compensated = false;
      try {
        await this.host.saveCompensatingRollback();
        compensated = !(this.host.isDataReadOnly?.() ?? false);
      } catch (rollbackError) {
        console.error("Knowledge Base Command Center could not persist a rejected setting rollback", rollbackError);
        this.host.markPersistenceUncertain("A rejected setting may have reached Sync, and its compensating rollback could not be saved. Knowledge bases remain read-only until Obsidian is restarted after the plugin data.json is copied or a same-vault recovery is exported.");
      }
      this.pendingSettingsSaves -= 1;
      this.settingsWriteUncertain = !compensated;
      if (compensated) {
        this.persistedDataSnapshot = cloneJsonValue(this.host.data);
        this.persistedSettingsRevision = Math.max(this.persistedSettingsRevision, revision);
      }
      new Notice(
        compensated
          ? `The setting was not saved and its prior value was restored: ${errorMessage(error)}`
          : `The setting write could not be confirmed: ${errorMessage(error)}`,
        8000,
      );
      try {
        await this.host.refreshViews();
        if (compensated && refreshGeneration === this.settingsRefreshGeneration) this.settingsRefreshPending = false;
      } catch (refreshError) {
        console.error("Knowledge Base Command Center restored a failed setting but could not refresh its view", refreshError);
      }
      this.update();
      return false;
    }
    this.pendingSettingsSaves -= 1;
    if (revision > this.persistedSettingsRevision) {
      this.persistedDataSnapshot = attempted;
      this.persistedSettingsRevision = revision;
    }
    this.settingsWriteUncertain = false;
    // A later input owns the live value and the eventual refresh. Refreshing
    // this superseded revision can make Obsidian rebuild controls mid-typing.
    if (revision !== this.settingsSaveRevision) return true;
    if (effectiveRefresh) {
      try {
        await this.host.refreshViews();
        if (refreshGeneration === this.settingsRefreshGeneration) this.settingsRefreshPending = false;
      } catch (error) {
        console.error("Knowledge Base Command Center saved a setting but could not refresh its view", error);
        new Notice("The setting was saved, but the command center could not refresh. Reopen it to see the change.", 8000);
      }
    }
    return true;
  }

  private createOpenedBaseGuard(openedBaseId = this.host.getActiveKnowledgeBaseId()): () => boolean {
    return createOpenedBaseGuard(this.host, {
      openedBaseId,
      message: "The active knowledge base changed or synced data was replaced. Reopen this setting before continuing.",
    });
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    // Keep action labels visible: native ButtonComponent.setIcon replaces text.
    // Intentionally icon-only controls must provide their own accessible name.
    // Settings search can ask for definitions while an onChange save is still
    // pending. Never bless that uncommitted live value as the rollback point.
    if (this.pendingSettingsSaves === 0 && this.bufferedTextSaveTimer === null) {
      this.persistedDataSnapshot = cloneJsonValue(this.host.data);
    }
    const settings = this.host.data.settings;
    const readOnly = this.host.isDataReadOnly();
    const definitions: SettingDefinitionItem[] = [{
      name: "About this knowledge base",
      desc: "Configure the command center for this vault. Organization and visual hierarchy remain in plugin data; source notes are never moved by index actions.",
      aliases: ["knowledge base", "index", "command center"],
    }];
    if (readOnly) {
      definitions.push({
        name: "Read-only compatibility mode",
        desc: this.host.dataCompatibilityWarning,
        aliases: ["warning", "data version"],
      });
    }

    const knowledgeBases = this.host.getKnowledgeBases();
    const activeBaseId = this.host.getActiveKnowledgeBaseId();
    const ownsConfiguredBase = this.createOpenedBaseGuard(activeBaseId);
    const activeBase = knowledgeBases.find((entry) => entry.id === activeBaseId);
    // Settings search/unit harnesses may provide only the historical host
    // surface. The production host always implements this review API.
    let legacyReviewPlans: LegacyIndexReviewPlan[] = [];
    let legacyReviewPreparationError = "";
    try {
      legacyReviewPlans = this.host.getLegacyIndexReviewPlans?.() ?? [];
    } catch (error) {
      legacyReviewPreparationError = errorMessage(error, "The legacy folder review is too large to prepare safely.");
    }
    const openLegacyReview = (sourceId: string): void => {
      void this.prepareForKnowledgeBaseChange().then((ready) => {
        if (!ready || !ownsConfiguredBase()) return;
        let currentPlan: LegacyIndexReviewPlan | undefined;
        try {
          currentPlan = (this.host.getLegacyIndexReviewPlans?.() ?? [])
            .find((plan) => plan.source.id === sourceId);
        } catch (error) {
          new Notice(errorMessage(error, "The legacy folder review could not be prepared."), 8000);
          this.update();
          return;
        }
        if (!currentPlan) {
          new Notice("This legacy index source no longer needs review.");
          this.update();
          return;
        }
        this.host.openLegacyIndexReview(currentPlan.source.id);
      });
    };
    if (legacyReviewPreparationError) {
      definitions.push({
        type: "group",
        heading: "Index migration review required",
        items: [{
          name: "Legacy folder review unavailable",
          desc: `${legacyReviewPreparationError} The inherited folder link remains active and no Markdown was changed. Let Obsidian Sync finish and retry; if the source exceeds the safe review limits, leave it linked until its scope can be reviewed safely.`,
          aliases: ["legacy", "migration", "automatic membership", "linked folder", "warning"],
        }],
      });
    } else if (legacyReviewPlans.length > 0) {
      const availablePlans = legacyReviewPlans.filter((plan) => plan.sourceFolderAvailable);
      const unavailableCount = legacyReviewPlans.length - availablePlans.length;
      const candidateCount = availablePlans.reduce((total, plan) => total + plan.candidates.length, 0);
      definitions.push({
        type: "group",
        heading: "Index migration review required",
        items: [
          {
            name: "Why this warning remains",
            desc: unavailableCount > 0
              ? `${legacyReviewPlans.length.toLocaleString()} legacy folder ${legacyReviewPlans.length === 1 ? "source still grants" : "sources still grant"} automatic Index membership. ${unavailableCount.toLocaleString()} ${unavailableCount === 1 ? "folder is" : "folders are"} unavailable on this device, so their notes cannot be counted safely until Obsidian Sync finishes or the folder is restored.`
              : `${legacyReviewPlans.length.toLocaleString()} legacy folder ${legacyReviewPlans.length === 1 ? "source still grants" : "sources still grant"} automatic Index membership. ${candidateCount.toLocaleString()} source-only Markdown ${candidateCount === 1 ? "note needs" : "notes need"} an explicit keep-or-remove choice. New notes below ${legacyReviewPlans.length === 1 ? "that folder" : "those folders"} will continue to appear automatically until reviewed.`,
            aliases: ["legacy", "migration", "automatic membership", "linked folder", "warning"],
          },
          ...legacyReviewPlans.map((plan) => renderSetting(
            plan.source.path,
            plan.sourceFolderAvailable
              ? `${plan.candidates.length.toLocaleString()} source-only Markdown ${plan.candidates.length === 1 ? "note currently depends" : "notes currently depend"} on this inherited folder link. Review exact notes, intentionally keep the dynamic link, or choose Not now. No Markdown file is changed by any review choice.`
              : "This inherited folder is unavailable on this device, so its notes cannot be counted safely. Open the review to keep the link intentionally, or choose Not now and let Obsidian Sync finish before unlinking. No Markdown file is changed.",
            (row) => {
              row.settingEl.addClass("ent-cc-legacy-warning");
              row.addButton((button) => button
                .setButtonText("Review…")
                .setCta()
                .setDisabled(readOnly)
                .onClick(() => {
                  if (!ownsConfiguredBase()) return;
                  openLegacyReview(plan.source.id);
                }));
            },
            ["review", "preserve direct", "unlink", "keep linked"],
          )),
        ],
      });
    }
    definitions.push({
      type: "group",
      heading: "Knowledge bases",
      items: [
        {
          name: "Separate knowledge bases",
          desc: "Use separate index profiles for ENT, research, general medicine, or any other subject inside the same vault. These are plugin knowledge bases—not Obsidian .base files or saved Workspace layouts. Each keeps its own index, folders, templates, collections, study state, and history. Switching never moves or rewrites Markdown notes.",
          aliases: ["multiple knowledge bases", "workspace", "profile", "ENT", "research"],
        },
        renderSetting(
          "Active knowledge base",
          activeBase
            ? `${countLabel(this.host.getIndexRecords().length, "index entry", "index entries")} · ${countLabel(activeBase.data.collections.length, "collection")} · ${activeBase.data.settings.workspaceMode === "ent-clinical" ? "ENT clinical" : "Generic"} preset`
            : "Choose the independent knowledge base shown in the command center.",
          (row) => {
            row.settingEl.addClass("ent-cc-base-setting");
            row.addDropdown((dropdown) => {
              const options = objectFromEntries(knowledgeBases.map((entry) => [entry.id, entry.data.settings.workspaceName] as const));
              dropdown.selectEl.addClass("ent-cc-base-setting-select");
              dropdown
                .addOptions(options)
                .setValue(activeBaseId)
                .setDisabled(readOnly || knowledgeBases.length < 2)
                .onChange(async (value) => {
                  dropdown.setDisabled(true);
                  try {
                    await this.host.switchKnowledgeBase(value);
                    this.update();
                  } catch (error) {
                    new Notice(errorMessage(error, "Could not switch knowledge bases."), 8000);
                    dropdown.setValue(activeBaseId).setDisabled(readOnly || knowledgeBases.length < 2);
                  }
                });
            });
            row.addButton((button) => {
              button.buttonEl.addClass("ent-cc-base-setting-manage");
              button
                .setButtonText("Manage…")
                .setDisabled(readOnly)
                .onClick(() => new ManageKnowledgeBasesModal(this.host as EntVaultCommandCenterPlugin).open());
            });
          },
          ["switch", "manage", "rename", "duplicate", "archive", "restore", "base", "profile"],
        ),
      ],
    });

    const activeLibraries = this.host.getLibraries();
    const allLibraries = this.host.getLibraries(true);
    const archivedLibraryCount = allLibraries.length - activeLibraries.length;
    const libraryRecordCount = activeLibraries.reduce(
      (total, library) => total + this.host.librarySubjectCount(library.id),
      0,
    );
    definitions.push({
      type: "group",
      heading: "Libraries",
      items: [
        {
          name: "Top-level libraries",
          desc: "Libraries are top-level tabs inside this knowledge base. Each has its own headings and subheadings. They are not separate knowledge bases, Obsidian .base files, or Collections.",
          aliases: ["categories", "sections", "tabs", "medications", "procedures", "syndromes"],
        },
        renderSetting(
          "Manage libraries",
          `${activeLibraries.length} active · ${archivedLibraryCount} archived · ${libraryRecordCount} classified ${libraryRecordCount === 1 ? settings.itemSingular : settings.itemPlural}. Open Library settings to rename, choose List or Cards, configure covers, or archive a Library. These actions never move, rewrite, or delete Markdown notes.`,
          (row) => {
            row.addButton((button) => button
              .setButtonText("Manage…")
              .setDisabled(readOnly)
              .onClick(() => {
                if (!ownsConfiguredBase()) return;
                new ManageLibrariesModal(this.host as EntVaultCommandCenterPlugin, () => this.update()).open();
              }));
          },
          ["create", "rename", "icon", "reorder", "archive", "restore", "delete", "library", "cards", "cover", "gallery", "display"],
        ),
        renderSetting(
          "Library creation profiles",
          "Optionally override the destination folder, empty/template mode, and template for each active or archived Library. Unconfigured Libraries inherit the knowledge base defaults, and every Create note form remains editable.",
          (row) => {
            row.addButton((button) => button
              .setButtonText("Configure…")
              .setDisabled(readOnly || allLibraries.length === 0)
              .onClick(() => {
                if (!ownsConfiguredBase()) return;
                new ManageLibraryNoteProfilesModal(this.host as EntVaultCommandCenterPlugin, () => this.update()).open();
              }));
          },
          ["template profile", "library folder", "default template", "note creation"],
        ),
      ],
    });

    const folderPaths = (): string[] => this.host.app.vault.getAllLoadedFiles()
      .filter((file): file is TFolder => file instanceof TFolder && !file.isRoot())
      .map((folder) => folder.path)
      .filter((path) => !validateWritableFolderPath(path, this.host.app.vault.configDir))
      .sort((a, b) => a.localeCompare(b));

    const folderSetting = (
      name: string,
      description: string,
      current: string,
      onValid: (value: string) => void,
      allowEmpty = true,
    ): SettingDefinitionRender => renderSetting(name, description, (row) => {
      row.addText((text) => {
        text
          .setPlaceholder(allowEmpty ? "Vault root (leave empty)" : "Folder/path")
          .setValue(current)
          .setDisabled(readOnly)
          .onChange((value) => {
            if (!ownsConfiguredBase()) return;
            const clean = value.trim().replace(/^\/+|\/+$/g, "");
            const error = validateWritableFolderPath(clean, this.host.app.vault.configDir) || (!allowEmpty && !clean ? "Choose a folder." : null);
            text.inputEl.toggleClass("is-error", Boolean(error));
            row.setDesc(error ?? description);
            if (error) return;
            onValid(clean);
            this.scheduleTextSave();
          });
        text.inputEl.dir = "auto";
        this.bindBufferedTextCommit(text.inputEl);
      });
      row.addButton((button) => button.setButtonText("Browse…").setDisabled(readOnly).onClick(() => {
        if (!ownsConfiguredBase()) return;
        const folders = folderPaths();
        if (folders.length === 0) return;
        new StringPickerModal(this.host.app, folders, `Choose ${name.toLowerCase()}`, "Search vault folders…", async (path) => {
          if (!ownsConfiguredBase()) return;
          onValid(path);
          await this.save();
          if (!ownsConfiguredBase()) return;
          this.update();
        }).open();
      }));
    }, ["folder", "path"]);

    /**
     * A folder whose change can silently remove notes from every view commits
     * on Enter/blur (or Browse) instead of per keystroke, and when the change
     * would orphan visible notes it asks first with the real count. Cancel
     * restores the stored value.
     */
    const guardedFolderSetting = (
      name: string,
      description: string,
      read: () => string,
      apply: (value: string) => void,
      validateFolder: (clean: string) => string | null,
      impact: (clean: string) => string | null,
    ): SettingDefinitionRender => renderSetting(name, description, (row) => {
      let pending: string | null = null;
      const commit = (inputEl: HTMLInputElement, value: string): void => {
        if (!ownsConfiguredBase()) return;
        if (value === read()) { pending = null; return; }
        const warning = impact(value);
        const applyChange = async (): Promise<void> => {
          if (!ownsConfiguredBase()) return;
          apply(value);
          pending = null;
          await this.save();
          if (!ownsConfiguredBase()) return;
          this.update();
        };
        if (!warning) { void applyChange(); return; }
        // Show the stored value while the question is open; a dismissed
        // dialog therefore leaves the setting visibly unchanged.
        inputEl.value = read();
        pending = null;
        new ConfirmModal(this.host.app, `Change ${name.toLowerCase()}?`, warning, "Change folder", applyChange).open();
      };
      row.addText((text) => {
        text.setPlaceholder("Folder/path").setValue(read()).setDisabled(readOnly).onChange((value) => {
          if (!ownsConfiguredBase()) return;
          const clean = value.trim().replace(/^\/+|\/+$/g, "");
          const error = validateFolder(clean);
          text.inputEl.toggleClass("is-error", Boolean(error));
          row.setDesc(error ?? description);
          pending = error === null ? clean : null;
        });
        text.inputEl.dir = "auto";
        text.inputEl.addEventListener("blur", () => { if (pending !== null) commit(text.inputEl, pending); });
        text.inputEl.addEventListener("keydown", (event) => {
          if (event.key !== "Enter") return;
          if (pending !== null) commit(text.inputEl, pending);
          text.inputEl.blur();
        });
      });
      row.addButton((button) => button.setButtonText("Browse…").setDisabled(readOnly).onClick(() => {
        if (!ownsConfiguredBase()) return;
        const folders = folderPaths();
        if (folders.length === 0) return;
        new StringPickerModal(this.host.app, folders, `Choose ${name.toLowerCase()}`, "Search vault folders…", (path) => {
          if (!ownsConfiguredBase()) return;
          const error = validateFolder(path);
          if (error) { new Notice(error); return; }
          // Settings can live in an Obsidian pop-out window. A main-window
          // instanceof check rejects that window's otherwise-valid input.
          const input = row.settingEl.querySelector<HTMLInputElement>("input");
          if (input) { input.value = path; commit(input, path); }
        }).open();
      }));
    }, ["folder", "path"]);

    const propertyNames = (): string[] => {
      const names = new Set<string>();
      const direct = new Set([
        ...(this.host.data.directIndexPaths ?? []),
        ...(this.host.data.manualIndexPaths ?? []),
      ]);
      const files = this.host.app.vault.getMarkdownFiles()
        .filter((file) => direct.has(file.path)
          || pathIsInIndexFolderSources(file.path, this.host.data.indexFolderSources ?? [])
          || (settings.workspaceMode === "ent-clinical" && pathIsInsideFolder(file.path, settings.primaryFolder)))
        .slice(0, 2000);
      for (const file of files) {
        const frontmatter = asUnknownRecord(this.host.app.metadataCache.getFileCache(file)?.frontmatter);
        for (const key of Object.keys(frontmatter)) if (key !== "position") names.add(key);
      }
      return [...names].sort((a, b) => a.localeCompare(b));
    };

    const propertySetting = (
      name: string,
      description: string,
      placeholder: string,
      current: string,
      onChange: (value: string) => void,
    ): SettingDefinitionRender => renderSetting(name, description, (row) => {
      row.addText((text) => {
        text
          .setPlaceholder(placeholder)
          .setValue(current)
          .setDisabled(readOnly)
          .onChange((value) => {
            if (!ownsConfiguredBase()) return;
            onChange(value.trim());
            this.scheduleTextSave();
          });
        text.inputEl.dir = "auto";
        this.bindBufferedTextCommit(text.inputEl);
      });
      row.addButton((button) => button.setButtonText("Choose…").setDisabled(readOnly).onClick(() => {
        if (!ownsConfiguredBase()) return;
        const properties = propertyNames();
        if (properties.length === 0) return;
        new StringPickerModal(this.host.app, properties, `Choose ${name.toLowerCase()}`, "Search frontmatter properties…", async (property) => {
          if (!ownsConfiguredBase()) return;
          onChange(property);
          await this.save();
          if (!ownsConfiguredBase()) return;
          this.update();
        }).open();
      }));
    }, ["frontmatter", "property", "metadata"]);

    const defaultTabs: Record<string, string> = {
      curriculum: settings.indexLabel,
      inbox: settings.inboxLabel,
      collections: "My Collections",
      queues: "Smart Queues",
    };
    for (const library of activeLibraries) defaultTabs[libraryTabId(library.id)] = library.name;
    const portableSubjectCount = this.host.data.portableIndex.subjects.length;
    const unresolvedPortableCount = this.host.data.portableIndex.subjects
      .filter((subject) => !this.host.data.portableIndex.resolvedPathBySubjectId[subject.id]).length;

    const membershipItems: SettingDefinitionRender[] = [
      renderSetting(
        "Membership rule",
        settings.workspaceMode === "ent-clinical"
          ? "Protected clinical source rules, direct membership, and imported placeholders decide what appears. Storage location is not an additional authority."
          : "A note appears only when you add it directly, deliberately link its folder, or import it as a placeholder. Merely creating or moving a note into a storage folder does not add it.",
        () => undefined,
        ["why included", "direct", "linked folder", "placeholder", "storage only"],
      ),
      ...(settings.workspaceMode === "ent-clinical" ? [
        renderSetting("Protected indexed-notes folder", "Canonical clinical creation and protected Index discovery follow this folder. This ENT safeguard is distinct from Generic linked-folder membership.", (row) => {
          row.addText((text) => {
            text.setValue(settings.primaryFolder).setDisabled(true);
            text.inputEl.dir = "auto";
          });
        }, ["folder", "path", "clinical scope"]),
      ] : [
        renderSetting(
          "Linked index folders",
          this.host.data.indexFolderSources.length === 0
            ? "None. Notes enter this Index only when you explicitly add them. Linking a folder is opt-in and includes its current and future Markdown notes without moving or editing them."
            : `${this.host.data.indexFolderSources.length} folder ${this.host.data.indexFolderSources.length === 1 ? "source is" : "sources are"} linked. An inherited legacy source remains automatic until you review it; the default new-note folder itself remains storage-only.`,
          (row) => {
            row.addButton((button) => button
              .setButtonText("Link folder…")
              .setDisabled(readOnly)
              .onClick(() => {
                if (!ownsConfiguredBase()) return;
                const linked = new Set(this.host.data.indexFolderSources.map((source) => source.path));
                const candidates = folderPaths().filter((path) => !linked.has(path));
                if (candidates.length === 0) {
                  new Notice("No additional writable vault folder is available to link.");
                  return;
                }
                new StringPickerModal(this.host.app, candidates, "Link folder to this Index", "Search vault folders…", async (path) => {
                  if (!ownsConfiguredBase()) return;
                  await this.host.linkIndexFolder(path);
                  if (!ownsConfiguredBase()) return;
                  this.update();
                }).open();
              }));
          },
          ["membership", "source", "include folder", "automatic notes"],
        ),
        ...this.host.data.indexFolderSources.map((source) => renderSetting(
          source.path,
          source.origin === "legacy-primary-folder"
            ? "Legacy linked source preserved during upgrade. Review exact notes before unlinking it or intentionally keeping it dynamic; Markdown files remain untouched."
            : "Explicit linked source. Notes below this folder join dynamically; the folder is never moved or edited.",
          (row) => {
            if (source.origin === "legacy-primary-folder") {
              row.settingEl.addClass("ent-cc-legacy-warning");
              row.addButton((button) => button
                .setButtonText("Review…")
                .setCta()
                .setDisabled(readOnly)
                .onClick(() => {
                  if (!ownsConfiguredBase()) return;
                  openLegacyReview(source.id);
                }));
              if (legacyReviewPreparationError) {
                row.addButton((button) => button
                  .setButtonText("Keep linked")
                  .setDisabled(readOnly)
                  .onClick(() => {
                    if (!ownsConfiguredBase()) return;
                    new ConfirmModal(
                      this.host.app,
                      "Keep this folder linked to the Index?",
                      `“${source.path}” will become an intentional dynamic source. Its current and future Markdown notes will continue to join the Index automatically. No Markdown file will be changed.`,
                      "Keep linked",
                      async () => {
                        if (!ownsConfiguredBase()) return;
                        await this.host.keepLegacyIndexSourceById(source.id, source.path);
                        if (!ownsConfiguredBase()) return;
                        this.update();
                      },
                    ).open();
                  }));
              }
            } else {
              row.addButton((button) => button
                .setButtonText("Unlink")
                .setDisabled(readOnly)
                .onClick(() => {
                  if (!ownsConfiguredBase()) return;
                  new ConfirmModal(
                    this.host.app,
                    "Unlink folder from this Index?",
                    `Notes supplied only by “${source.path}” will leave the Index. Notes explicitly added one by one, supplied by another linked folder, or used in Collections remain available. No Markdown file will be changed.`,
                    "Unlink folder",
                    async () => {
                      if (!ownsConfiguredBase()) return;
                      await this.host.unlinkIndexFolder(source.id);
                      if (!ownsConfiguredBase()) return;
                      this.update();
                    },
                  ).open();
                }));
            }
          },
          ["membership", "legacy", "unlink folder"],
        )),
      ]),
    ];

    definitions.push(
      {
        type: "group",
        heading: "Knowledge-base configuration",
        items: [
          renderSetting("Index preset", "The preset is fixed for this knowledge base so its folder and creation rules cannot drift apart. Create or duplicate a base to use another preset.", (row) => {
            row.addDropdown((dropdown) => dropdown
              .addOptions({ generic: "Generic knowledge base", "ent-clinical": "ENT clinical preset" })
              .setValue(settings.workspaceMode)
              .setDisabled(true));
          }, ["generic", "ENT", "clinical", "preset"]),
          ...(settings.workspaceMode === "generic" ? [renderSetting("Setup wizard", "Walk through the name, labels, and folders again. Existing notes are not moved or changed.", (row) => {
            row.addButton((button) => button
              .setButtonText("Run setup")
              .setDisabled(readOnly)
              .onClick(() => {
                if (!ownsConfiguredBase()) return;
                this.host.runSetupAgain();
              }));
          }, ["setup", "wizard", "onboarding", "getting started"])] : []),
          renderSetting("Command center name", "Displayed in the view title, header, and settings. The ribbon and hover source retain the stable plugin name.", (row) => {
            row.addText((text) => {
              text.setValue(settings.workspaceName).setDisabled(true);
              text.inputEl.dir = "auto";
            });
            row.addButton((button) => button
              .setButtonText("Rename…")
              .setDisabled(readOnly)
              .onClick(() => {
                if (!ownsConfiguredBase()) return;
                new TextPromptModal(this.app, {
                  title: "Rename knowledge base",
                  placeholder: "Knowledge base name",
                  initialValue: settings.workspaceName,
                  submitLabel: "Rename",
                  onSubmit: async (value) => {
                    if (!ownsConfiguredBase()) return;
                    await this.host.renameKnowledgeBase(activeBaseId, value);
                    if (ownsConfiguredBase()) this.update();
                  },
                }).open();
              }));
          }, ["workspace name", "title"]),
          renderSetting("Header description", "Short explanation shown below the command center name.", (row) => {
            row.addText((text) => {
              text.setPlaceholder("Search, organize, arrange, and create notes.").setValue(settings.workspaceSubtitle).setDisabled(readOnly).onChange((value) => {
                if (!ownsConfiguredBase()) return;
                settings.workspaceSubtitle = value.trim();
                this.scheduleTextSave();
              });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
          }, ["subtitle"]),
          renderSetting("Index name", "For example: Knowledge Index, Curriculum, Projects, Research Library.", (row) => {
            row.addText((text) => {
              text.setPlaceholder("Knowledge index").setValue(settings.indexLabel).setDisabled(readOnly).onChange((value) => {
                if (!ownsConfiguredBase()) return;
                const clean = value.trim();
                if (!clean) return;
                settings.indexLabel = clean;
                this.scheduleTextSave();
              });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
          }, ["curriculum", "library"]),
          renderSetting("Item singular", "Singular label used throughout the interface.", (row) => {
            row.addText((text) => {
              text.setPlaceholder("Note").setValue(settings.itemSingular).setDisabled(readOnly).onChange((value) => {
                if (!ownsConfiguredBase()) return;
                if (!value.trim()) return;
                settings.itemSingular = value.trim();
                this.scheduleTextSave();
              });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
          }, ["item name", "terminology"]),
          renderSetting("Item plural", "Plural label used throughout the interface.", (row) => {
            row.addText((text) => {
              text.setPlaceholder("Notes").setValue(settings.itemPlural).setDisabled(readOnly).onChange((value) => {
                if (!ownsConfiguredBase()) return;
                if (!value.trim()) return;
                settings.itemPlural = value.trim();
                this.scheduleTextSave();
              });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
          }, ["item names", "terminology"]),
          renderSetting("Group name", "Label for the top-level grouping property, such as Category, Domain, Area, or Course.", (row) => {
            row.addText((text) => {
              text.setPlaceholder("Group").setValue(settings.groupLabel).setDisabled(readOnly).onChange((value) => {
                if (!ownsConfiguredBase()) return;
                if (!value.trim()) return;
                settings.groupLabel = value.trim();
                this.scheduleTextSave();
              });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
          }, ["category", "domain", "area", "course"]),
        ],
      },
      {
        type: "group",
        heading: "Index membership",
        items: membershipItems,
      },
      {
        type: "group",
        heading: "Note storage and creation",
        items: [
          ...(settings.workspaceMode === "generic" ? [folderSetting(
            "Folder grouping root",
            "Optional fallback for deriving visual groups from subfolders. This path never adds notes to the Index.",
            settings.primaryFolder,
            (value) => { settings.primaryFolder = value; },
          )] : []),
          folderSetting("Default new-note folder", DEFAULT_NOTE_FOLDER_DESCRIPTION, settings.defaultNoteFolder, (value) => { settings.defaultNoteFolder = value; }),
          folderSetting("Templates folder", "Markdown templates offered by the per-note template picker. Leave empty to allow any Markdown file.", settings.templatesFolder, (value) => { settings.templatesFolder = value; }),
          renderSetting("Default starting content", "Every new note can override this choice.", (row) => {
            row.addDropdown((dropdown) => dropdown
              .addOptions({ empty: "Empty note", template: "Selected template" })
              .setValue(settings.defaultNewNoteMode)
              .setDisabled(readOnly)
              .onChange(async (value) => {
                if (!ownsConfiguredBase()) return;
                settings.defaultNewNoteMode = value as NewNoteMode;
                await this.save(false);
              }));
          }, ["empty note", "template"]),
          renderSetting("Default template", settings.defaultTemplatePath || "No default template selected. Every new note can still choose a template.", (row) => {
            row.addButton((button) => button
              .setButtonText(settings.defaultTemplatePath ? settings.defaultTemplatePath.split("/").pop()?.replace(/\.md$/, "") ?? "Choose…" : "Choose…")
              .setDisabled(readOnly)
              .onClick(() => {
                if (!ownsConfiguredBase()) return;
                const templates = this.host.getTemplateFiles();
                if (templates.length === 0) return;
                new VaultFilePickerModal(this.host.app, templates, "Choose the default note template", async (file) => {
                  if (!ownsConfiguredBase()) return;
                  settings.defaultTemplatePath = file.path;
                  await this.save(false);
                  if (!ownsConfiguredBase()) return;
                  this.update();
                }).open();
              }));
            row.addButton((button) => button.setIcon("x").setTooltip("Clear default template").setDisabled(readOnly || !settings.defaultTemplatePath).onClick(async () => {
              if (!ownsConfiguredBase()) return;
              settings.defaultTemplatePath = "";
              if (settings.defaultNewNoteMode === "template") settings.defaultNewNoteMode = "empty";
              await this.save(false);
              if (!ownsConfiguredBase()) return;
              this.update();
            }));
          }, ["template file"]),
          renderSetting("Attachment storage", "Used only by the explicit Attach file command. Ordinary paste and drag-and-drop continue to follow Obsidian's Files & Links setting.", (row) => {
            row.addDropdown((dropdown) => dropdown
              .addOptions({
                obsidian: "Follow Obsidian attachment setting",
                "fixed-folder": "Use a fixed vault folder",
                "note-subfolder": "Use a folder beside each note",
                ask: "Ask for a folder each time",
              })
              .setValue(settings.attachmentStorageMode)
              .setDisabled(readOnly)
              .onChange(async (value) => {
                if (!ownsConfiguredBase()) return;
                settings.attachmentStorageMode = value as AttachmentStorageMode;
                await this.save(false);
                if (ownsConfiguredBase()) this.update();
              }));
          }, ["attachments", "files", "upload", "folder"]),
          renderSetting("Fixed attachment folder", FIXED_ATTACHMENT_FOLDER_DESCRIPTION, (row) => {
            const disabled = readOnly || settings.attachmentStorageMode !== "fixed-folder";
            row.addText((text) => {
              let showingError = false;
              text.setPlaceholder("Attachments")
                .setValue(settings.attachmentFolder)
                .setDisabled(disabled)
                .onChange((value) => {
                  if (!ownsConfiguredBase()) return;
                  const clean = value.trim().replace(/^\/+|\/+$/g, "");
                  const error = validateWritableFolderPath(clean, this.host.app.vault.configDir);
                  text.inputEl.toggleClass("is-error", Boolean(error));
                  // A red border alone does not say why. Show the reason and
                  // what stays in effect; restore the normal text once valid.
                  if (error || showingError) {
                    row.setDesc(error
                      ? `${error} Attachments still use “${settings.attachmentFolder || "no folder yet"}” until you enter a valid folder.`
                      : FIXED_ATTACHMENT_FOLDER_DESCRIPTION);
                    showingError = Boolean(error);
                  }
                  if (error) return;
                  settings.attachmentFolder = clean;
                  this.scheduleTextSave(false);
                });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
            row.addButton((button) => button.setButtonText("Browse…").setDisabled(disabled).onClick(() => {
              if (!ownsConfiguredBase()) return;
              new StringPickerModal(this.host.app, folderPaths(), "Choose attachment folder", "Search vault folders…", async (path) => {
                if (!ownsConfiguredBase()) return;
                const error = validateWritableFolderPath(path, this.host.app.vault.configDir);
                if (error) return;
                settings.attachmentFolder = path;
                await this.save(false);
                if (ownsConfiguredBase()) this.update();
              }).open();
            }));
          }, ["attachments", "fixed folder"]),
          renderSetting("Attachment link location", "Default insertion point for the generated Markdown link. It can be changed for each upload.", (row) => {
            row.addDropdown((dropdown) => dropdown
              .addOptions({
                cursor: "Current editor cursor",
                marker: "Configured marker",
                heading: "Configured heading",
                end: "End of note",
              })
              .setValue(settings.attachmentInsertionMode)
              .setDisabled(readOnly)
              .onChange(async (value) => {
                if (!ownsConfiguredBase()) return;
                settings.attachmentInsertionMode = value as AttachmentInsertionMode;
                await this.save(false);
                if (ownsConfiguredBase()) this.update();
              }));
          }, ["insert", "embed", "cursor", "heading", "marker"]),
          renderSetting("Attachment marker", "Exact standalone line used when the link location is Configured marker.", (row) => {
            row.addText((text) => {
              text.setPlaceholder("<!-- kbcc:attachments -->")
                .setValue(settings.attachmentMarker)
                .setDisabled(readOnly || settings.attachmentInsertionMode !== "marker")
                .onChange((value) => {
                  if (!ownsConfiguredBase() || !value.trim()) return;
                  settings.attachmentMarker = value.trim();
                  this.scheduleTextSave(false);
                });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
          }, ["attachment marker"]),
          renderSetting("Attachment heading", "Heading title used when the link location is Configured heading.", (row) => {
            row.addText((text) => {
              text.setPlaceholder("Attachments")
                .setValue(settings.attachmentHeading)
                .setDisabled(readOnly || settings.attachmentInsertionMode !== "heading")
                .onChange((value) => {
                  if (!ownsConfiguredBase() || !value.trim()) return;
                  settings.attachmentHeading = value.trim().replace(/^#{1,6}\s+/u, "").replace(/\s+#+\s*$/u, "");
                  this.scheduleTextSave(false);
                });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
          }, ["attachment heading"]),
          folderSetting("Exports folder", "JSON backups, portable exports on mobile, and sync-conflict rescues are written here. Existing export files are not moved.", settings.exportsFolder, (value) => { settings.exportsFolder = value; }, false),
          guardedFolderSetting(
            "Inbox folder",
            settings.workspaceMode === "ent-clinical" ? "Clinical proposals must stay inside 01 Inbox." : "Notes in this folder appear in the Inbox section.",
            () => settings.proposalFolder,
            (value) => { settings.proposalFolder = value; },
            (clean) => {
              // An empty Inbox folder makes Inbox membership impossible:
              // every captured note would classify to no record at all.
              if (!clean) return "Choose an Inbox folder. Without one, notes aimed at the Inbox would not appear anywhere in this plugin.";
              return settings.workspaceMode === "ent-clinical"
                ? validateProposalFolderPath(clean, this.host.app.vault.configDir)
                : validateWritableFolderPath(clean, this.host.app.vault.configDir);
            },
            (clean) => {
              const orphaned = this.host.countOrphanedByProposalFolderChange(clean);
              if (orphaned === 0) return null;
              return `${orphaned} note${orphaned === 1 ? "" : "s"} in “${settings.proposalFolder}” will leave ${settings.inboxLabel} and no longer appear anywhere in this plugin. The files stay in the vault; use Add existing note to index any you still need.`;
            },
          ),
          renderSetting("Inbox name", "Label used for the Inbox section.", (row) => {
            row.addText((text) => {
              text.setPlaceholder("Inbox").setValue(settings.inboxLabel).setDisabled(readOnly).onChange((value) => {
                if (!ownsConfiguredBase()) return;
                if (!value.trim()) return;
                settings.inboxLabel = value.trim();
                this.scheduleTextSave();
              });
              text.inputEl.dir = "auto";
              this.bindBufferedTextCommit(text.inputEl);
            });
          }, ["proposal inbox"]),
        ],
      },
      {
        type: "group",
        heading: "Portable blueprint and link progress",
        items: [
          {
            name: "Portable subjects",
            desc: `${portableSubjectCount.toLocaleString()} subject ${portableSubjectCount === 1 ? "identity is" : "identities are"} stored in this knowledge base; ${unresolvedPortableCount.toLocaleString()} still ${unresolvedPortableCount === 1 ? "needs" : "need"} a Markdown note. Placeholders are plugin blueprint entries, not files or folder membership.`,
            aliases: ["placeholder", "no note", "import", "link progress"],
          },
          {
            name: "Safe linking policy",
            desc: "Exact title or configured-ID matches may be suggested for review, but the plugin never links a note automatically or uses fuzzy matching as identity. Create or link each placeholder deliberately from Smart Queues or its row action.",
            aliases: ["candidate", "resolve", "exact match", "automatic link"],
          },
          {
            name: "Import outcome preview",
            desc: "The Export / import center simulates selected sections against an isolated copy before Apply, reports predicted placeholders and exact local candidates, and requires confirmation for large placeholder imports. Markdown notes remain unchanged.",
            aliases: ["portable", "preview", "merge", "replace"],
          },
        ],
      },
      {
        type: "group",
        heading: "Metadata mapping",
        items: [
          {
            name: "Metadata mapping behavior",
            desc: "Property names are vault-specific. Suggestions sample up to 2,000 direct or linked-folder Index members; notes without properties still appear and folders provide safe fallbacks.",
            aliases: ["frontmatter", "properties"],
          },
          propertySetting("ID property", "Optional identifier shown beside each indexed note. Leave empty to disable it.", "id", settings.idProperty, (value) => { settings.idProperty = value; }),
          propertySetting("Group property", "If empty or absent, the first subfolder under the grouping root or linked source becomes the visual group.", "category", settings.groupProperty, (value) => { settings.groupProperty = value; }),
          propertySetting("Parent property", "A wikilink or note title used for default nesting. Leave empty to use only visual arrangement.", "parent", settings.parentProperty, (value) => { settings.parentProperty = value; }),
        ],
      },
      {
        type: "group",
        heading: "Navigation and behavior",
        items: [
          renderSetting("Default section", "Section shown when the command center opens for the first time.", (row) => {
            row.addDropdown((dropdown) => dropdown.addOptions(defaultTabs).setValue(settings.defaultTab).setDisabled(readOnly).onChange(async (value) => {
              if (!ownsConfiguredBase()) return;
              settings.defaultTab = value as MainTab;
              this.host.data.activeTab = value as MainTab;
              await this.save(true, ["activeTab"]);
            }));
          }, ["tab", "start page"]),
          renderSetting("Recent changes limit", "Maximum entries in the Recently changed smart queue (5–100).", (row) => {
            row.addSlider((slider) => {
              // A drag reports every intermediate step; instant updates plus a
              // direct save would clone the store and queue a data.json write on
              // each one. setInstant exists since Obsidian 1.6.6.
              if (typeof slider.setInstant === "function") slider.setInstant(false);
              slider.setLimits(5, 100, 5).setValue(settings.recentLimit).setDisabled(readOnly).onChange((value) => {
                if (!ownsConfiguredBase()) return;
                settings.recentLimit = value;
                this.scheduleTextSave();
              });
            });
          }, ["recent queue", "history"]),
          renderSetting("Hover previews", "Use Obsidian Page Preview when hovering a record title.", (row) => {
            row.addToggle((toggle) => toggle.setValue(settings.enableHoverPreview).setDisabled(readOnly).onChange(async (value) => {
              if (!ownsConfiguredBase()) return;
              settings.enableHoverPreview = value;
              await this.save();
            }));
          }, ["page preview"]),
          renderSetting("New tab buttons", "Add Knowledge base and Quick entry buttons to Obsidian's New tab page on this device. If Obsidian changes that page, no buttons are added.", (row) => {
            row.addToggle((toggle) => toggle.setValue(this.host.newTabButtons.enabled).onChange((value) => this.host.newTabButtons.setEnabled(value)));
          }, ["new tab", "empty tab", "start page"]),
          renderSetting("Open notes", "Choose where records open. Last note tab reuses the last note tab, not the KBCC tab.", (row) => {
            row.addDropdown((dropdown) => dropdown
              .addOptions({ "new-tab": "New tab (recommended)", "same-tab": "Last note tab", split: "Vertical split" })
              .setValue(settings.openNoteBehavior)
              .setDisabled(readOnly)
              .onChange(async (value) => {
                if (!ownsConfiguredBase()) return;
                settings.openNoteBehavior = value as OpenNoteBehavior;
                await this.save(false);
              }));
          }, ["new tab", "same tab", "split", "last note tab"]),
          renderSetting("Short command names", "Show KBCC instead of the full plugin name in front of its commands in the command list, on this device. Type kbcc to find them either way.", (row) => {
            row.addToggle((toggle) => toggle.setValue(this.host.getShortCommandNames()).onChange((value) => this.host.setShortCommandNames(value)));
          }, ["kbcc", "command palette"]),
        ],
      },
      {
        type: "group",
        heading: "Quick append",
        items: [
          {
            name: "Quick append behavior",
            desc: "Adds one item beneath a strict, plugin-owned Follow-up notes block in a chosen Markdown note. Existing text, ordinary paste/drop attachments, and note location are not changed.",
            aliases: ["follow up", "questions", "sources", "thoughts", "lectures", "reading"],
          },
          renderSetting(
            "Categories",
            `${String(settings.followUpCategories.filter((category) => !category.archived).length)} active · ${String(settings.followUpCategories.length)} total. Labels can change while stable marker IDs keep existing sections connected.`,
            (row) => {
              row.addButton((button) => button.setButtonText("Manage…").setDisabled(readOnly).onClick(() => {
                if (!ownsConfiguredBase()) return;
                new FollowUpCategoryManagerModal(this.host.app, this.host.getFollowUpCategories(), (categories) => {
                  if (!ownsConfiguredBase()) throw new Error("The active knowledge base changed. Reopen category management.");
                  return this.host.replaceFollowUpCategories(categories).then(() => {
                    if (ownsConfiguredBase()) this.update();
                  });
                }).open();
              }));
            },
            ["append", "category", "question", "source", "lecture"],
          ),
          {
            name: "Attachments in appended items",
            desc: "Quick append writes Markdown text only. Paste, drag, and attachment storage continue to follow Obsidian’s Files and Links setting; the plugin does not move existing attachments.",
            aliases: ["attachment folder", "files", "images"],
          },
        ],
      },
      {
        type: "group",
        heading: "Privacy and capabilities",
        items: [
          {
            name: "Vault indexing",
            desc: "Enumerates Markdown file paths and reads metadata inside this vault to build the index, pick notes and templates, and repair missing plugin references. No vault content is sent over a network.",
            aliases: ["privacy", "permissions", "enumeration", "files"],
          },
          {
            name: "Clipboard shortcuts",
            desc: "A copy button writes only the plugin-generated text shown by that action after you click it. The plugin never reads the clipboard.",
            aliases: ["privacy", "permissions", "copy"],
          },
        ],
      },
      {
        type: "group",
        heading: "ENT clinical safeguards",
        visible: settings.workspaceMode === "ent-clinical",
        items: [
          renderSetting("Safety badges", "Show a safety-critical indicator. This never changes clinical metadata.", (row) => {
            row.addToggle((toggle) => toggle.setValue(settings.showSafetyBadges).setDisabled(readOnly).onChange(async (value) => {
              if (!ownsConfiguredBase()) return;
              settings.showSafetyBadges = value;
              await this.save();
            }));
          }, ["clinical", "safety critical"]),
          renderSetting("Advanced canonical actions", "Show direct ENT canonical creation and placement editing. Promotion from the clinical Inbox remains available.", (row) => {
            row.addToggle((toggle) => toggle.setValue(settings.enableAdvancedCanonicalActions).setDisabled(readOnly).onChange(async (value) => {
              if (!ownsConfiguredBase()) return;
              settings.enableAdvancedCanonicalActions = value;
              await this.save();
            }));
          }, ["clinical", "topic placement", "create canonical"]),
          renderSetting("Visual cross-domain movement", "Allow ENT topics to be visually grouped across canonical domains. This changes only plugin organization; note folders, curriculum IDs, domain properties, and clinical metadata stay untouched. Off by default.", (row) => {
            row.addToggle((toggle) => toggle.setValue(settings.allowClinicalVisualGroupMoves).setDisabled(readOnly).onChange(async (value) => {
              if (!ownsConfiguredBase()) return;
              if (value && this.host.data.indexGroupOrder.length === 0) this.host.data.indexGroupOrder = this.host.getIndexGroups();
              settings.allowClinicalVisualGroupMoves = value;
              await this.save(true, ["indexGroupOrder"]);
            }));
          }, ["clinical", "groups", "arrange"]),
        ],
      },
    );
    return definitions;
  }

  override hide(): void {
    void this.flushBufferedTextSave();
    super.hide();
  }

  /** Queue a typed draft at plugin shut-down, before saves are refused (T22). */
  flushTextDraftBeforeUnload(): void {
    void this.flushBufferedTextSave();
  }
}
