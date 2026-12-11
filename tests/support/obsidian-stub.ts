import type { FileStats, TAbstractFile as HostAbstractFile, TFile as HostFile, TFolder as HostFolder, Vault } from "obsidian";

export function normalizePath(path: string): string {
  // Mirrors real Obsidian: non-breaking spaces become plain spaces, runs of
  // slashes collapse, edges strip, and an empty result becomes "/" before NFC
  // normalization (verified against the 1.13.7 binary).
  const clean = path.replace(/\u00A0|\u202F/gu, " ").replace(/[\\/]+/g, "/").replace(/^\/+|\/+$/g, "");
  return (clean === "" ? "/" : clean).normalize("NFC");
}

export function parseLinktext(linktext: string): { path: string; subpath: string } {
  const index = linktext.indexOf("#");
  return index === -1 ? { path: linktext, subpath: "" } : { path: linktext.slice(0, index), subpath: linktext.slice(index) };
}

/** Thrown when a test reaches a host capability this fake deliberately does not provide. */
export class TestHarnessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TestHarnessError";
  }
}

function unsupportedHostCapability(capability: string): never {
  throw new TestHarnessError(`The Obsidian test fake does not support ${capability}; supply a bounded test adapter instead.`);
}

export class TAbstractFile {
  parent: TFolder | null = null;

  constructor(public path: string) {}

  /** Derived from the path so it can never disagree with it. */
  get name(): string { return this.path.split("/").at(-1) ?? this.path; }

  /** Not provided by the fake: a test needing a vault supplies its own adapter. */
  get vault(): Vault { return unsupportedHostCapability("TAbstractFile.vault"); }
}

export class TFile extends TAbstractFile {
  extension: string;
  basename: string;
  stat: FileStats = { ctime: 0, mtime: 0, size: 0 };

  constructor(path: string) {
    super(path);
    const name = this.name;
    this.extension = name.includes(".") ? name.split(".").at(-1) ?? "" : "";
    this.basename = this.extension ? name.slice(0, -(this.extension.length + 1)) : name;
  }
}

export class TFolder extends TAbstractFile {
  constructor(path: string, public children: TAbstractFile[] = []) { super(path); }
  isRoot(): boolean { return this.path === ""; }
}

export interface TestFileOptions {
  parent?: TFolder | null;
  stat?: Partial<FileStats>;
}

/** Single place that sets parent, name (derived) and stat consistently. */
export function createTestFile(path: string, options: TestFileOptions = {}): TFile {
  const file = new TFile(path);
  file.stat = { ...file.stat, ...options.stat };
  setTestParent(file, options.parent ?? null);
  return file;
}

export function createTestFolder(path: string, options: { parent?: TFolder | null; children?: TAbstractFile[] } = {}): TFolder {
  const folder = new TFolder(path);
  for (const child of options.children ?? []) setTestParent(child, folder);
  setTestParent(folder, options.parent ?? null);
  return folder;
}

/** The one place that changes a node's parent: detaches from the old folder, attaches once to the new one. */
export function setTestParent(child: TAbstractFile, parent: TFolder | null): void {
  const previous = child.parent;
  if (previous && previous !== parent) {
    const index = previous.children.indexOf(child);
    if (index >= 0) previous.children.splice(index, 1);
  }
  child.parent = parent;
  if (parent && !parent.children.includes(child)) parent.children.push(child);
}

// Compile-time contract: the fakes must stay assignable to the real host
// interfaces. Type-only imports; the real module is never loaded from here.
type MustBeAssignable<Fake extends Host, Host> = Fake;
export type FakeFileMatchesHost = MustBeAssignable<TFile, HostFile>;
export type FakeFolderMatchesHost = MustBeAssignable<TFolder, HostFolder>;
export type FakeAbstractFileMatchesHost = MustBeAssignable<TAbstractFile, HostAbstractFile>;
export type FakeStatMatchesHost = MustBeAssignable<TFile["stat"], FileStats>;

export class Notice {
  static messages: string[] = [];
  constructor(public message: string, public duration?: number) { Notice.messages.push(message); }
}
export class NullValue {
  static value = new NullValue();
  toString(): string { return "null"; }
  isTruthy(): boolean { return false; }
}

export class Plugin {
  app: unknown;
  manifest: unknown;
  loadedData: unknown = null;
  savedData: unknown[] = [];

  constructor(app: unknown = {}, manifest: unknown = {}) {
    this.app = app;
    this.manifest = manifest;
  }

  async loadData(): Promise<unknown> { return this.loadedData; }
  async saveData(value: unknown): Promise<void> { this.savedData.push(structuredClone(value)); }
  registerView(): void {}
  registerHoverLinkSource(): void {}
  addRibbonIcon(): void {}
  addCommand(): void {}
  removeCommand(): void {}
  addSettingTab(): void {}
  registerBasesView(): void {}
  registerEvent(): void {}
  registerDomEvent(): void {}
  register(_callback: () => void): void {}
}

export class ItemView {
  app: unknown;
  contentEl = {};
  constructor(public leaf: unknown) { this.app = (leaf as { app?: unknown })?.app ?? {}; }
}
export class MarkdownView {
  file: TFile | null = null;
  editor = {
    getValue: (): string => "",
    getCursor: (): { line: number; ch: number } => ({ line: 0, ch: 0 }),
    replaceRange: (): void => {},
  };
}
export class Modal {
  app: unknown;
  private readonly modalClasses = new Set<string>();
  modalEl = {
    addClass: (...names: string[]): void => { names.forEach((name) => this.modalClasses.add(name)); },
    classList: { contains: (name: string): boolean => this.modalClasses.has(name) },
  };
  contentEl = {};
  titleEl = {};
  constructor(app: unknown) { this.app = app; }
  open(): void {}
  close(): void {}
}
export class FuzzySuggestModal extends Modal {
  setPlaceholder(): void {}
  setInstructions(): void {}
}
export interface SearchResult {
  score: number;
  matches: Array<[number, number]>;
}
export function prepareFuzzySearch(query: string): (text: string) => SearchResult | null {
  return (text: string): SearchResult | null => {
    if (!query) return { score: 0, matches: [] };
    const matches: Array<[number, number]> = [];
    let cursor = 0;
    let first = -1;
    let previous = -1;
    let gapCost = 0;
    for (const character of query) {
      const index = text.indexOf(character, cursor);
      if (index < 0) return null;
      if (first < 0) first = index;
      if (previous >= 0) gapCost += index - previous - 1;
      matches.push([index, index + 1]);
      previous = index;
      cursor = index + 1;
    }
    return { score: -(first + gapCost), matches };
  };
}

/** Minimal test-side YAML mapping parser for the scalar lock forms exercised
 * by Quick Append. Production uses Obsidian's full parseYaml implementation. */
export function parseYaml(yaml: string): unknown {
  const result: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const rawLine of yaml.split(/\r\n|\n|\r/u)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^("(?:\\.|[^"])*"|'(?:''|[^'])*'|[A-Za-z0-9_-]+)\s*:\s*(.*)$/u.exec(line);
    if (!match) continue;
    const rawKey = match[1] ?? "";
    let key = rawKey;
    if (rawKey.startsWith('"')) {
      const jsonCompatible = rawKey.replace(/\\x([0-9A-Fa-f]{2})/gu, "\\u00$1");
      key = JSON.parse(jsonCompatible) as string;
    } else if (rawKey.startsWith("'")) {
      key = rawKey.slice(1, -1).replace(/''/gu, "'");
    }
    const rawValue = (match[2] ?? "").replace(/\s+#.*$/u, "").trim();
    if (/^false$/iu.test(rawValue)) result[key] = false;
    else if (/^(?:null|~)$/iu.test(rawValue)) result[key] = null;
    else if (/^(?:true|yes|on)$/iu.test(rawValue)) result[key] = true;
    else if (/^(?:no|off)$/iu.test(rawValue)) result[key] = false;
    else if (/^(?:".*"|\[.*\]|\{.*\}|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?)$/u.test(rawValue)) {
      result[key] = JSON.parse(rawValue) as unknown;
    }
    else result[key] = rawValue;
  }
  return result;
}
export class Menu {}
export class Setting {}
export class PluginSettingTab {
  app: unknown;
  containerEl = {};
  constructor(app: unknown, public plugin: unknown) { this.app = app; }
  update(): void {}
  hide(): void {}
}
export class WorkspaceLeaf {}
export class BasesView {}
export class QueryController {}
export const Platform = { isMobile: false, isDesktopApp: true };
const ICON_IDS = [
  "library", "book-open", "book-copy", "folder", "folders", "bookmark", "archive",
  "clipboard-list", "pill", "dna", "stethoscope", "heart-pulse", "brain", "microscope",
  "flask-conical", "syringe", "activity", "graduation-cap", "file-text", "notebook-tabs",
] as const;
export function getIconIds(): string[] { return [...ICON_IDS]; }
export function setIcon(element?: { setAttribute?(name: string, value: string): void }, icon = ""): void {
  element?.setAttribute?.("data-icon", icon);
}
export class App {}
