import assert from "node:assert/strict";
import test from "node:test";
import { AddActionModal, CollectionPickerModal, KnowledgeNoteModal, TextPromptModal, VaultFilePickerModal, type KnowledgeNoteModalOptions } from "../src/modals.ts";
import { CreatedNoteRecoveryModal } from "../src/created-note-recovery-modal.ts";
import { migrateData, type VaultRecord } from "../src/model.ts";
import { EntVaultCommandCenterView } from "../src/view.ts";
import { asHtmlElement, createFakeDom } from "./support/fake-dom.ts";
import { Notice, TFile } from "./support/obsidian-stub.ts";

function harness() {
  const data = migrateData(null);
  data.settings.workspaceMode = "generic";
  data.collections = [
    { id: "first", title: "First", subjects: [], collapsed: false, subheadings: [] },
    { id: "target", title: "Target", subjects: [], collapsed: false, subheadings: [
      { id: "nested", title: "Nested", subjects: [], collapsed: false },
    ] },
  ];
  const file = new TFile("Notes/Example.md");
  let liveFile: TFile | undefined = file;
  let created = 0;
  let beforeMutation: (() => void) | undefined;
  const plugin = {
    data,
    getActiveKnowledgeBaseId: () => "base-a",
    getDataEpoch: () => 0,
    getBaseSurfaceVersion: () => "base-a:0",
    isDataReadOnly: () => false,
    isClinicalMode: () => false,
    getVaultNoteFiles: () => [file],
    getTemplateFiles: () => [],
    getLibraries: () => [],
    validateGenericNote: () => null,
    createKnowledgeNote: async () => { created += 1; return file; },
    getRecord: () => ({ path: file.path }),
    openFile: async () => undefined,
    mutate: async (_label: string, action: () => void) => { beforeMutation?.(); action(); },
  };
  const view = Object.create(EntVaultCommandCenterView.prototype) as {
    plugin: typeof plugin;
    app: object;
    loadedBaseId: string;
    loadedDataEpoch: number;
    query: string;
    records: VaultRecord[];
    countEl: HTMLElement;
    updateCount(visible: number): void;
    updateTabCountBadge(element: HTMLElement, tab: string): void;
    startCollectionNote(target: { headingId: string; subheadingId?: string }, create: boolean): void;
  };
  Object.assign(view, { plugin, app: { vault: { getAbstractFileByPath: (path: string) => liveFile?.path === path ? liveFile : null } }, loadedBaseId: "base-a", loadedDataEpoch: 0, query: "", records: [] });
  return { view, data, file, created: () => created, setLiveFile: (file: TFile | undefined) => { liveFile = file; }, beforeMutation: (callback: () => void) => { beforeMutation = callback; } };
}

test("Add always offers collection creation, and a populated picker can create and move atomically", async () => {
  const { view, data, file } = harness();
  const internals = view as unknown as {
    openAddActions(): void;
    openCollectionPicker(path: string, source?: { headingId: string }, move?: boolean): void;
  };
  const captured: { actions?: AddActionModal; picker?: CollectionPickerModal; prompt?: TextPromptModal } = {};
  const originals = [AddActionModal, CollectionPickerModal, TextPromptModal].map((ctor) => Object.getOwnPropertyDescriptor(ctor.prototype, "open"));
  AddActionModal.prototype.open = function () { captured.actions = this; };
  CollectionPickerModal.prototype.open = function () { captured.picker = this; };
  TextPromptModal.prototype.open = function () { captured.prompt = this; };
  try {
    internals.openAddActions();
    const createAction = captured.actions?.getItems().find((action) => action.id === "new-collection");
    assert.ok(createAction);
    captured.actions!.onChooseItem(createAction);
    assert.ok(captured.prompt);
    data.collections[0].subjects = [file.path];
    internals.openCollectionPicker(file.path, { headingId: "first" }, true);
    assert.ok(captured.picker);
    (captured.picker as unknown as { onCreate(): void }).onCreate();
    await (captured.prompt as unknown as { options: { onSubmit(title: string): Promise<void> } }).options.onSubmit("Reading");
    assert.deepEqual(data.collections[0].subjects, []);
    assert.deepEqual(data.collections.at(-1)?.subjects, [file.path]);
    assert.equal(data.collections.at(-1)?.title, "Reading");
  } finally {
    [AddActionModal, CollectionPickerModal, TextPromptModal].forEach((ctor, index) => {
      const original = originals[index];
      if (original) Object.defineProperty(ctor.prototype, "open", original);
      else Reflect.deleteProperty(ctor.prototype, "open");
    });
  }
});

test("WF13 canceling the Collection name prompt or the picker leaves no Collection or membership behind", async () => {
  const { view, data, file } = harness();
  const internals = view as unknown as {
    openAddActions(): void;
    openCollectionPicker(path: string, source?: { headingId: string }, move?: boolean): void;
  };
  const captured: { actions?: AddActionModal; picker?: CollectionPickerModal; prompt?: TextPromptModal } = {};
  const originals = [AddActionModal, CollectionPickerModal, TextPromptModal].map((ctor) => Object.getOwnPropertyDescriptor(ctor.prototype, "open"));
  AddActionModal.prototype.open = function () { captured.actions = this; };
  CollectionPickerModal.prototype.open = function () { captured.picker = this; };
  TextPromptModal.prototype.open = function () { captured.prompt = this; };
  const before = JSON.stringify(data.collections);
  try {
    internals.openAddActions();
    captured.actions?.onChooseItem(captured.actions.getItems().find((action) => action.id === "new-collection")!);
    assert.ok(captured.prompt, "the name prompt opened");
    captured.prompt.close();
    internals.openCollectionPicker(file.path);
    assert.ok(captured.picker, "the picker opened");
    (captured.picker as unknown as { onCreate(): void }).onCreate();
    captured.picker.close();
    assert.equal(JSON.stringify(data.collections), before, "no Collection, heading or membership was written");
    assert.equal(data.collections.some((heading) => heading.subjects.includes(file.path)), false);
  } finally {
    [AddActionModal, CollectionPickerModal, TextPromptModal].forEach((ctor, index) => {
      const original = originals[index];
      if (original) Object.defineProperty(ctor.prototype, "open", original);
      else Reflect.deleteProperty(ctor.prototype, "open");
    });
  }
});

test("failed first-note filing and failed rescue still expose the saved file without recreating it", async () => {
  const { view, file, created, setLiveFile } = harness();
  let organized = 0;
  Object.assign(view.plugin, {
    mutate: async () => { throw new Error("Storage is unavailable"); },
    getRecord: () => null,
    openNoteOrganizer: () => { organized += 1; },
  });
  let options: KnowledgeNoteModalOptions | undefined;
  const captured: { recovery?: CreatedNoteRecoveryModal } = {};
  const noteOpen = Object.getOwnPropertyDescriptor(KnowledgeNoteModal.prototype, "open");
  const recoveryOpen = Object.getOwnPropertyDescriptor(CreatedNoteRecoveryModal.prototype, "open");
  KnowledgeNoteModal.prototype.open = function () { options = (this as unknown as { options: KnowledgeNoteModalOptions }).options; };
  CreatedNoteRecoveryModal.prototype.open = function () { captured.recovery = this; };
  try {
    Notice.messages.length = 0;
    (view as unknown as { startCreateKnowledgeNote(): void }).startCreateKnowledgeNote();
    assert.ok(options);
    await options.onSubmit(options.initial);
    assert.equal(created(), 1);
    assert.ok(captured.recovery, "recovery is available even when both filing and the Index fallback fail");
    assert.match(Notice.messages.at(-1) ?? "", /Notes\/Example.md.*Storage is unavailable/);
    const saved = captured.recovery as unknown as { path: string; openNote(): Promise<void>; organize(): void };
    assert.equal(saved.path, file.path);
    await saved.openNote();
    saved.organize();
    assert.equal(organized, 1);
    setLiveFile(new TFile(file.path));
    await assert.rejects(saved.openNote(), /moved or replaced/);
    assert.throws(() => saved.organize(), /moved or replaced/);
    assert.equal(organized, 1, "a replacement file never receives the recovery operation");
    assert.equal(created(), 1, "recovery opens the original file, not another creation request");
  } finally {
    if (noteOpen) Object.defineProperty(KnowledgeNoteModal.prototype, "open", noteOpen);
    else Reflect.deleteProperty(KnowledgeNoteModal.prototype, "open");
    if (recoveryOpen) Object.defineProperty(CreatedNoteRecoveryModal.prototype, "open", recoveryOpen);
    else Reflect.deleteProperty(CreatedNoteRecoveryModal.prototype, "open");
  }
});

test("empty Collection existing-note action targets the exact nested destination without a second picker", async () => {
  const { view, data, file, beforeMutation } = harness();
  const original = Object.getOwnPropertyDescriptor(VaultFilePickerModal.prototype, "open");
  let choose: ((file: TFile) => Promise<void>) | undefined;
  VaultFilePickerModal.prototype.open = function () {
    choose = (this as unknown as { onChoose: (file: TFile) => Promise<void> }).onChoose;
  };
  try {
    view.startCollectionNote({ headingId: "target", subheadingId: "nested" }, false);
    assert.ok(choose);
    await choose(file);
    assert.deepEqual(data.collections[0].subjects, []);
    assert.deepEqual(data.collections[1].subjects, []);
    assert.deepEqual(data.collections[1].subheadings[0].subjects, [file.path]);
    beforeMutation(() => { data.collections[1].subheadings = []; });
    await assert.rejects(choose(file), /destination no longer exists/);
    assert.deepEqual(data.collections[0].subjects, [], "a removed target cannot fall back to a different collection");
  } finally {
    if (original) Object.defineProperty(VaultFilePickerModal.prototype, "open", original);
    else delete (VaultFilePickerModal.prototype as { open?: () => void }).open;
  }
});

test("fixed Collection create displays its destination, prevents redundant filing, and validates before writing", async () => {
  const { view, data, file, created, beforeMutation } = harness();
  const original = Object.getOwnPropertyDescriptor(KnowledgeNoteModal.prototype, "open");
  let options: KnowledgeNoteModalOptions | undefined;
  KnowledgeNoteModal.prototype.open = function () { options = (this as unknown as { options: KnowledgeNoteModalOptions }).options; };
  try {
    view.startCollectionNote({ headingId: "target", subheadingId: "nested" }, true);
    assert.ok(options);
    assert.match(options.contextNotice ?? "", /Target.*Nested/);
    assert.equal(options.hideCollectionToggle, true);
    assert.equal(options.destination, undefined, "a fixed-target creation does not offer a replacement destination picker");
    await options.onSubmit(options.initial);
    assert.equal(created(), 1);
    assert.deepEqual(data.collections[1].subheadings[0].subjects, [file.path]);
    data.collections[1].subheadings = [];
    assert.match(options.validate(options.initial) ?? "", /destination no longer exists/);
    await assert.rejects(Promise.resolve(options.onSubmit(options.initial)), /destination no longer exists/);
    assert.equal(created(), 1, "no Markdown file is created for a destination deleted while the form was open");
    data.collections[1].subheadings = [{ id: "nested", title: "Nested", subjects: [], collapsed: false }];
    beforeMutation(() => { data.collections[1].subheadings = []; });
    Notice.messages.length = 0;
    await options.onSubmit(options.initial);
    assert.equal(created(), 2);
    assert.match(Notice.messages.at(-1) ?? "", /could not be filed/);
    assert.deepEqual(data.collections[0].subjects, []);
    assert.deepEqual(data.collections[1].subjects, []);
  } finally {
    if (original) Object.defineProperty(KnowledgeNoteModal.prototype, "open", original);
    else delete (KnowledgeNoteModal.prototype as { open?: () => void }).open;
  }
});

test("Collection picker cannot add a deleted or replaced Markdown file, including a queued mutation race", async () => {
  const { view, data, file, setLiveFile, beforeMutation } = harness();
  const original = Object.getOwnPropertyDescriptor(VaultFilePickerModal.prototype, "open");
  let choose: ((file: TFile) => Promise<void>) | undefined;
  VaultFilePickerModal.prototype.open = function () {
    choose = (this as unknown as { onChoose: (file: TFile) => Promise<void> }).onChoose;
  };
  try {
    view.startCollectionNote({ headingId: "target", subheadingId: "nested" }, false);
    assert.ok(choose);
    setLiveFile(undefined);
    await assert.rejects(choose(file), /Markdown note is no longer available/);
    setLiveFile(new TFile(file.path));
    await assert.rejects(choose(file), /Markdown note is no longer available/);
    setLiveFile(file);
    beforeMutation(() => setLiveFile(undefined));
    await assert.rejects(choose(file), /Markdown note is no longer available/);
    assert.deepEqual(data.collections[1].subheadings[0].subjects, [], "stale file objects must not create dangling memberships");
  } finally {
    if (original) Object.defineProperty(VaultFilePickerModal.prototype, "open", original);
    else delete (VaultFilePickerModal.prototype as { open?: () => void }).open;
  }
});

test("Library browsing counts notes and placeholders separately, with explicit Collection badge units", () => {
  const { view, data } = harness();
  const dom = createFakeDom();
  const count = dom.document.body.createDiv();
  view.countEl = asHtmlElement(count);
  view.records = [
    { path: "Notes/Linked.md", libraryId: "references" },
    { path: "kbcc-placeholder:missing", libraryId: "references", isPlaceholder: true },
  ] as VaultRecord[];
  data.activeTab = "library:references";
  view.updateCount(2);
  assert.match(count.textContent, /^2 entries · 1 linked note · 1 placeholder/);
  data.activeTab = "collections";
  data.collections[0].subjects.push("Notes/Linked.md");
  view.updateCount(1);
  assert.match(count.textContent, /^2 collections · 1 entry · 1 linked note · 0 placeholders/);
  const badge = dom.document.body.createSpan();
  view.updateTabCountBadge(asHtmlElement(badge), "collections");
  assert.equal(badge.textContent, "1 member");
  assert.equal(badge.getAttribute("aria-label"), "1 member entry");
  view.updateTabCountBadge(asHtmlElement(badge), "library:references");
  assert.equal(badge.getAttribute("aria-label"), "2 entries");
});

for (const creation of ["normal", "rescue", "quick"] as const) {
  for (const finish of ["choose", "cancel", "new-submit", "new-cancel", "empty-submit", "empty-cancel", "failed-add", "gone-target"] as const) {
    test(`T32 ${creation} creation waits for collection ${finish} before opening once`, async () => {
      const { view, data, file } = harness();
      const events: string[] = [];
      const openDialogs = new Set<object>();
      let releaseSave: (() => void) | undefined;
      let deferSave = false;
      Object.assign(view.plugin, {
        saveViewState: async () => undefined,
        setDirectIndexMembershipState: () => undefined,
        getRecord: () => creation === "rescue" ? null : { path: file.path },
        openFile: async () => { assert.equal(openDialogs.size, 0, "no collection dialog covers the opened note"); events.push("open"); },
        mutate: async (_label: string, action: () => void) => {
          if (deferSave) await new Promise<void>(resolve => { releaseSave = resolve; });
          if (deferSave && finish === "failed-add") throw new Error("Synthetic save failure");
          action();
          if (deferSave) events.push("saved");
        },
      });
      Object.assign(view, { reload: async () => undefined });
      const captured: { form?: KnowledgeNoteModalOptions; picker?: CollectionPickerModal; prompt?: TextPromptModal } = {};
      const classes = [KnowledgeNoteModal, CollectionPickerModal, TextPromptModal];
      const originals = classes.map(ctor => Object.getOwnPropertyDescriptor(ctor.prototype, "open"));
      KnowledgeNoteModal.prototype.open = function () { captured.form = (this as unknown as { options: KnowledgeNoteModalOptions }).options; };
      CollectionPickerModal.prototype.open = function () { captured.picker = this; openDialogs.add(this); this.close = () => close(this); };
      TextPromptModal.prototype.open = function () { captured.prompt = this; openDialogs.add(this); this.close = () => close(this); };
      const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
      // The runtime host stub has no close lifecycle; model Obsidian's onClose hook explicitly.
      const close = (modal: object) => { openDialogs.delete(modal); (modal as { onClose?: () => void }).onClose?.(); };
      try {
        if (finish.startsWith("empty")) data.collections = [];
        if (creation === "quick") (view as unknown as { startQuickCreateNote(): void }).startQuickCreateNote();
        else (view as unknown as { startCreateKnowledgeNote(): void }).startCreateKnowledgeNote();
        assert.ok(captured.form);
        await captured.form.onSubmit({ ...captured.form.initial, addToCollection: true });
        assert.ok(captured.picker || captured.prompt);
        assert.deepEqual(events, [], "the new note stays closed while the collection dialog is open");
        deferSave = true;
        if (finish === "choose" || finish === "failed-add" || finish === "gone-target") {
          assert.ok(captured.picker);
          const target = captured.picker.getItems()[0];
          if (finish === "gone-target") data.collections = [];
          close(captured.picker); // SuggestModal closes before invoking the choice handler.
          captured.picker.onChooseItem(target);
          await settle();
          assert.deepEqual(events, [], "the close hook must not finish a pending choice/save");
          assert.ok(releaseSave);
          releaseSave();
        } else if (finish === "cancel") {
          close(captured.picker!);
        } else {
          if (captured.picker) {
            close(captured.picker);
            (captured.picker as unknown as { onCreate(): void }).onCreate();
          }
          assert.ok(captured.prompt);
          await settle();
          assert.deepEqual(events, [], "handing off to New collection must not open the note");
          if (finish.endsWith("submit")) {
            const submission = (captured.prompt as unknown as { options: { onSubmit(title: string): Promise<void> } }).options.onSubmit("Reading");
            await settle();
            close(captured.prompt); // Closing during a save must still wait for the save.
            await settle();
            assert.deepEqual(events, []);
            assert.ok(releaseSave);
            releaseSave();
            await submission;
          } else close(captured.prompt);
        }
        await settle();
        assert.deepEqual(events, finish === "choose" || finish === "gone-target" || finish.endsWith("submit") ? ["saved", "open"] : ["open"]);
        if (finish === "choose") assert.ok(data.collections[0].subjects.includes(file.path));
        if (finish.endsWith("submit")) assert.ok(data.collections.at(-1)?.subjects.includes(file.path));
        if (captured.picker) close(captured.picker);
        if (captured.prompt) close(captured.prompt);
        await settle();
        assert.equal(events.filter(event => event === "open").length, 1);
      } finally {
        classes.forEach((ctor, index) => {
          const original = originals[index];
          if (original) Object.defineProperty(ctor.prototype, "open", original);
          else Reflect.deleteProperty(ctor.prototype, "open");
        });
      }
    });
  }
}
