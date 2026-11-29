import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { ESLint } from "eslint";
import { checkObsidianApiVersion } from "../scripts/check-obsidian-api-version.mjs";

const root = path.resolve(import.meta.dirname, "..");
const script = path.join(root, "scripts/check-obsidian-api-version.mjs");
const declarationsText = readFileSync(path.join(root, "node_modules/obsidian/obsidian.d.ts"), "utf8");
const manifestText = JSON.stringify({ minAppVersion: "1.13.0" });
const imports = 'import { TExternalFile, Setting, Notice, requireApiVersion, type SettingDefinitionItem, type SettingControl } from "obsidian";\n';
const check = (code: string) => checkObsidianApiVersion({ files: [["probe.ts", imports + code]], manifestText, declarationsText });

const failures: Array<[string, string, string, string]> = [
  ["secret control discriminant", 'const c: SettingControl = { type: "secret", key: "a" };', "SettingSecretControl.type", "1.13.2"],
  ["nested secret control discriminant", 'const items: SettingDefinitionItem[] = [{ name: "A", control: { type: "secret", key: "a" } }];', "SettingSecretControl.type", "1.13.2"],
  ["instanceof", "let f: unknown; f instanceof TExternalFile;", "TExternalFile", "1.14.4"],
  ["constructor", "new TExternalFile();", "TExternalFile", "1.14.4"],
  ["class value", "const kinds = [TExternalFile];", "TExternalFile", "1.14.4"],
  ["method", "declare const setting: Setting; setting.addDisplayValue(() => {});", "Setting.addDisplayValue", "1.13.1"],
  ["destructuring", "declare const file: TExternalFile; const { getRealPath } = file;", "TExternalFile.getRealPath", "1.14.4"],
  ["renamed destructuring", "declare const file: TExternalFile; const { getRealPath: real } = file;", "TExternalFile.getRealPath", "1.14.4"],
  ["aliased import", 'import { TExternalFile as External } from "obsidian"; let f: unknown; f instanceof External;', "TExternalFile", "1.14.4"],
  ["contextual key", 'const items: SettingDefinitionItem[] = [{ type: "page", name: "A", displayValue: "x", items: [] }];', "SettingDefinitionPage.displayValue", "1.13.1"],
  ["low guard", 'if (requireApiVersion("1.13.1")) { null instanceof TExternalFile; }', "TExternalFile", "1.14.4"],
  ["else", 'if (requireApiVersion("1.14.4")) {} else { null instanceof TExternalFile; }', "TExternalFile", "1.14.4"],
  ["element access", 'declare const setting: Setting; setting["addDisplayValue"](() => {});', "Setting.addDisplayValue", "1.13.1"],
  ["runtime re-export", 'export { TExternalFile } from "obsidian";', "TExternalFile", "1.14.4"],
  ["class extends", "class Child extends TExternalFile {}", "TExternalFile", "1.14.4"],
  ["argument", "declare function take(x: unknown): void; take(TExternalFile);", "TExternalFile", "1.14.4"],
  ["shorthand", 'const displayValue = "x"; const item: SettingDefinitionItem = { type: "page", name: "A", displayValue };', "SettingDefinitionPage.displayValue", "1.13.1"],
  ["object method", 'const item: SettingDefinitionItem = { type: "page", name: "A", displayValue() { return "x"; } };', "SettingDefinitionPage.displayValue", "1.13.1"],
  ["object getter", 'const item: SettingDefinitionItem = { type: "page", name: "A", get displayValue() { return "x"; } };', "SettingDefinitionPage.displayValue", "1.13.1"],
  ["object setter", 'const item: SettingDefinitionItem = { type: "page", name: "A", set displayValue(x: string) {} };', "SettingDefinitionPage.displayValue", "1.13.1"],
  ["local fake guard", 'function probe() { function requireApiVersion(v: string) { return true; } if (requireApiVersion("1.14.4")) { new TExternalFile(); } }', "TExternalFile", "1.14.4"],
  ["early return", 'function f() { if (!requireApiVersion("1.14.4")) return; new TExternalFile(); }', "TExternalFile", "1.14.4"],
  ["nonliteral guard", 'const v = "1.14.4"; if (requireApiVersion(v)) new TExternalFile();', "TExternalFile", "1.14.4"],
  ["malformed guard", 'if (requireApiVersion("1.14")) new TExternalFile();', "TExternalFile", "1.14.4"],
  ["OR guard", 'if (requireApiVersion("1.14.4") || true) new TExternalFile();', "TExternalFile", "1.14.4"],
  ["ternary alternate", 'requireApiVersion("1.14.4") ? null : new TExternalFile();', "TExternalFile", "1.14.4"],
];
for (const [label, code, api, since] of failures) {
  test(`reports ${label}`, () => {
    const result = check(code);
    assert.deepEqual(result.problems, []);
    assert.deepEqual(result.findings, [{ file: "probe.ts", line: 2, api, since, minAppVersion: "1.13.0" }]);
  });
}

const passes: Array<[string, string]> = [
  ["toggle control discriminant", 'const c: SettingControl = { type: "toggle", key: "a" };'],
  ["type re-export", 'export type { TExternalFile } from "obsidian"; export { type DisplayValueComponent } from "obsidian";'],
  ["type positions", 'import type { TExternalFile as External } from "obsidian"; function f(file: TExternalFile) {} type X = typeof TExternalFile; interface Y extends TExternalFile {} class Z implements TExternalFile {} export type { External };'],
  ["if guard", 'if (requireApiVersion("1.14.4")) { new TExternalFile(); const kinds = [TExternalFile]; declare const f: TExternalFile; f.getRealPath(); }'],
  ["ternary guard", 'requireApiVersion("1.14.4") ? new TExternalFile() : null;'],
  ["AND guard", 'requireApiVersion("1.14.4") && new TExternalFile();'],
  ["AND condition", 'if (requireApiVersion("1.14.4") && true && true) new TExternalFile();'],
  ["aliased guard", 'import { requireApiVersion as supported } from "obsidian"; if (supported("1.14.4")) new TExternalFile();'],
  ["older APIs", 'new Notice("x"); declare const setting: Setting; setting.addText(() => {}); const items: SettingDefinitionItem[] = [{ type: "page", name: "A", items: [] }];'],
  ["unrelated names", 'const groupOrder = []; const obj = { match: true, placeholder: "x", type: "search" };'],
  ["inherited member", 'declare const file: TExternalFile; file.basename;'],
  ["override declaration", 'class Child extends Setting { addDisplayValue() { return this; } }'],
  ["union shared keys", 'const items: SettingDefinitionItem[] = [{ type: "secret", name: "A", key: "a" }];'],
];
for (const [label, code] of passes) {
  test(`allows ${label}`, () => {
    const result = check(code);
    assert.deepEqual(result.problems, []);
    assert.deepEqual(result.findings, []);
  });
}

const invalidInputs: Array<[string, string | null, string | null]> = [
  ["unreadable manifest", null, declarationsText],
  ["invalid JSON", "{", declarationsText],
  ["missing version", "{}", declarationsText],
  ["nonstring version", '{"minAppVersion":113}', declarationsText],
  ["short version", '{"minAppVersion":"1.13"}', declarationsText],
  ["prefixed version", '{"minAppVersion":"v1.13.0"}', declarationsText],
  ["missing declarations", manifestText, null],
  ["too few tags", manifestText, "/** @since 1.13.0 */ export class X {}"],
];
for (const [label, manifest, declarations] of invalidInputs) {
  test(`fails closed: ${label} (pure and CLI)`, () => {
    const result = checkObsidianApiVersion({ files: [], manifestText: manifest, declarationsText: declarations });
    assert.ok(result.problems.length > 0);
    // Replace only CLI input reads in this child process; no on-disk fixtures or repo mutations.
    // The real declarations stay on disk: Linux caps one command-line argument at 128 KiB.
    const replacements = { manifest, declarations: declarations === declarationsText ? undefined : declarations };
    const preload = `import fs from 'node:fs/promises'; import { syncBuiltinESMExports } from 'node:module';
      const original = fs.readFile; const inputs = ${JSON.stringify(replacements)};
      fs.readFile = async function(file, ...args) {
        const name = String(file); let value;
        if (name.endsWith('/manifest.json')) value = inputs.manifest;
        else if (name.endsWith('/obsidian/obsidian.d.ts')) value = inputs.declarations;
        if (value === undefined) return original.call(this, file, ...args);
        if (value === null) throw new Error('synthetic unreadable input'); return value;
      }; syncBuiltinESMExports();`;
    const preloadUrl = `data:text/javascript,${encodeURIComponent(preload)}`;
    assert.ok(preloadUrl.length < 128 * 1024, "preload must fit in one Linux command-line argument");
    const cli = spawnSync(process.execPath, ["--import", preloadUrl, script], { cwd: os.tmpdir(), encoding: "utf8" });
    assert.equal(cli.status, 1, cli.stderr);
    assert.match(cli.stderr, /obsidian-api: cannot check:/);
    assert.doesNotMatch(cli.stdout, /0 findings/);
  });
}

test("used malformed since fails closed, unused malformed since does not", () => {
  const changed = declarationsText.replace(/@since 1\.14\.4/g, "@since next");
  const run = (code: string) => checkObsidianApiVersion({ files: [["probe.ts", imports + code]], manifestText, declarationsText: changed });
  assert.ok(run("new TExternalFile();").problems.some((problem) => /@since/.test(problem)));
  assert.deepEqual(run('new Notice("x");').problems, []);
});

test("installed declarations have the expected since coverage", () => {
  assert.equal(check("").sinceTagCount, 869);
  assert.equal([...declarationsText.matchAll(/@since (1\.13\.[1-9]\d*|1\.14\.\d+)/g)].length, 16);
});

test("ESLint keeps no-unsupported-api at error", async () => {
  const eslint = new ESLint({ cwd: root });
  const config = await eslint.calculateConfigForFile(path.join(root, "src/main.ts")) as { rules: Record<string, unknown> };
  const rule = config.rules["obsidianmd/no-unsupported-api"];
  const level: unknown = Array.isArray(rule) ? rule[0] : rule;
  assert.ok(level === 2 || level === "error");
});

test("real CLI succeeds from outside the repo", () => {
  const result = spawnSync(process.execPath, [script], { cwd: os.tmpdir(), encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /obsidian-api: [1-9]\d* files, 869 @since tags, minAppVersion 1\.13\.0, 0 findings/);
});

test("nested contextual keys inherit their enclosing feature version", () => {
  const result = check('const item: SettingDefinitionItem = { type: "group", search: { placeholder: "Find", match() { return true; } } };');
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.findings.map(({ api, since }) => ({ api, since })), [
    { api: "SettingDefinitionGroup.search", since: "1.13.1" },
    { api: "SettingDefinitionGroup.search.match", since: "1.13.1" },
    { api: "SettingDefinitionGroup.search.placeholder", since: "1.13.1" },
  ]);
});

test("fails closed on an unresolved relative import", () => {
  const result = check('import { x } from "./missing";');
  assert.deepEqual(result.problems, ['probe.ts: cannot resolve import "./missing"']);
});

test("follows local imports and sorts findings by file and line", () => {
  const result = checkObsidianApiVersion({ manifestText, declarationsText, files: [
    ["z.ts", 'import { External } from "./types";\nnew External();\nnew External();'],
    ["types.ts", 'export { TExternalFile as External } from "obsidian";'],
    ["a.ts", imports + 'new TExternalFile();'],
  ] });
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.findings.map(({ file, line, api }) => ({ file, line, api })), [
    { file: "a.ts", line: 2, api: "TExternalFile" },
    { file: "types.ts", line: 1, api: "TExternalFile" },
    { file: "z.ts", line: 2, api: "TExternalFile" },
    { file: "z.ts", line: 3, api: "TExternalFile" },
  ]);
});

test("contextual union chooses the oldest declaration accepting a key", () => {
  const declarations = declarationsText + `
    /** @since 1.14.4 */ export interface NewShape { shared: string; fresh: string; }
    /** @since 1.12.0 */ export interface OldShape { shared: string; }
    export type Shape = NewShape | OldShape;
  `;
  const result = checkObsidianApiVersion({ manifestText, declarationsText: declarations, files: [["probe.ts",
    'import type { Shape } from "obsidian";\nconst item: Shape = { shared: "yes", fresh: "new" };',
  ]] });
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.findings, [{ file: "probe.ts", line: 2, api: "NewShape.fresh", since: "1.14.4", minAppVersion: "1.13.0" }]);
});

for (const [label, oldType, newType, value] of [
  ["number", "1", "2 | 3", "3"],
  ["true", "false", "true", "true"],
  ["false", "true", "false", "false"],
  ["template literal", '"old"', '"new" | "other"', "`new`"],
]) {
  test(`narrows contextual unions by ${label} discriminants`, () => {
    const declarations = declarationsText + `
      /** @since 1.14.4 */ export interface NewShape { type: ${newType}; }
      /** @since 1.12.0 */ export interface OldShape { type: ${oldType}; }
      export type Shape = NewShape | OldShape;
    `;
    const result = checkObsidianApiVersion({ manifestText, declarationsText: declarations, files: [["probe.ts",
      `import type { Shape } from "obsidian";\nconst item: Shape = { type: ${value} };`,
    ]] });
    assert.deepEqual(result.problems, []);
    assert.deepEqual(result.findings, [{ file: "probe.ts", line: 2, api: "NewShape.type", since: "1.14.4", minAppVersion: "1.13.0" }]);
  });
}

test("version comparison is numeric and includes enclosing declarations", () => {
  const declarations = declarationsText + `
    /** @since 1.14.10 */ export class Future {
      /** @since 1.2.0 */ inherited(): void;
      /** @since 2.0.0 */ later(): void;
    }
  `;
  const result = checkObsidianApiVersion({ manifestText: '{"minAppVersion":"1.14.9"}', declarationsText: declarations, files: [["probe.ts",
    'import { Future, requireApiVersion } from "obsidian";\ndeclare const f: Future; f.inherited();\nif (requireApiVersion("1.14.10")) f.later();',
  ]] });
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.findings, [
    { file: "probe.ts", line: 2, api: "Future.inherited", since: "1.14.10", minAppVersion: "1.14.9" },
    { file: "probe.ts", line: 3, api: "Future.later", since: "2.0.0", minAppVersion: "1.14.9" },
  ]);
});

test("CLI exits 1 and describes a synthetic runtime finding", () => {
  const preload = `import fs from 'node:fs/promises'; import { syncBuiltinESMExports } from 'node:module';
    const original = fs.readFile;
    fs.readFile = async function(file, ...args) {
      if (String(file).endsWith('/src/main.ts')) return 'import { TExternalFile } from "obsidian";\\nnew TExternalFile();';
      return original.call(this, file, ...args);
    }; syncBuiltinESMExports();`;
  const result = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(preload)}`, script], { cwd: os.tmpdir(), encoding: "utf8" });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /src\/main\.ts:2 uses TExternalFile \(since 1\.14\.4\), newer than minAppVersion 1\.13\.0/);
});
