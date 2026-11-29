import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { discoverRuntimeSources } from "./runtime-source-guards.mjs";

const VERSION = /^\d+\.\d+\.\d+$/;
const DECLARATIONS = "/kbcc/node_modules/obsidian/obsidian.d.ts";
const OPTIONS = {
  lib: ["lib.dom.d.ts", "lib.es2018.d.ts"], target: ts.ScriptTarget.ES2018,
  module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true, types: [], skipLibCheck: true, noEmit: true,
  useDefineForClassFields: true, esModuleInterop: true,
};
const sourceCache = new Map();

function compare(left, right) {
  const a = left.split(".").map(BigInt);
  const b = right.split(".").map(BigInt);
  for (let i = 0; i < 3; i++) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return 0;
}

function createProgram(files, declarationsText, problems) {
  const contents = new Map(files.map(([name, text]) => [path.posix.resolve("/kbcc/src", name), text]));
  contents.set(DECLARATIONS, declarationsText);
  const host = ts.createCompilerHost(OPTIONS, true);
  const libRoot = path.dirname(ts.getDefaultLibFilePath(OPTIONS));
  // Only TypeScript's own libraries may escape the virtual filesystem.
  const isLib = (name) => path.dirname(name) === libRoot && /^lib\..*\.d\.ts$/.test(path.basename(name));
  host.fileExists = (name) => contents.has(name) || (isLib(name) && ts.sys.fileExists(name));
  host.readFile = (name) => contents.get(name) ?? (isLib(name) ? ts.sys.readFile(name) : undefined);
  host.getSourceFile = (name, target) => {
    const text = host.readFile(name);
    if (text === undefined) return undefined;
    const cached = sourceCache.get(name);
    if ((isLib(name) || name === DECLARATIONS) && cached?.text === text) return cached.source;
    const source = ts.createSourceFile(name, text, target, true);
    if (isLib(name) || name === DECLARATIONS) sourceCache.set(name, { text, source });
    return source;
  };
  host.getCurrentDirectory = () => "/kbcc";
  host.resolveModuleNames = (names, containingFile) => names.map((name) => {
    if (name === "obsidian") return { resolvedFileName: DECLARATIONS, extension: ts.Extension.Dts };
    if (!name.startsWith(".")) return undefined;
    const base = path.posix.resolve(path.posix.dirname(containingFile), name);
    const candidates = [base, `${base}.ts`, `${base}/index.ts`, base.replace(/\.js$/, ".ts")];
    const resolvedFileName = candidates.find((candidate) => contents.has(candidate));
    if (!resolvedFileName) problems.push(`${path.posix.relative("/kbcc/src", containingFile)}: cannot resolve import ${JSON.stringify(name)}`);
    return resolvedFileName ? { resolvedFileName, extension: ts.Extension.Ts } : undefined;
  });
  return ts.createProgram([...contents.keys()], OPTIONS, host);
}

function nameOf(node) {
  if (!node?.name) return undefined;
  return ts.isIdentifier(node.name) || ts.isStringLiteral(node.name) || ts.isNumericLiteral(node.name)
    ? node.name.text : undefined;
}

/** Pure check: paths are relative to src/, source and input files are supplied as text. */
export function checkObsidianApiVersion({ files, manifestText, declarationsText }) {
  const result = { minAppVersion: null, sinceTagCount: 0, findings: [], problems: [] };
  try {
    const manifest = JSON.parse(manifestText ?? "");
    if (typeof manifest?.minAppVersion !== "string" || !VERSION.test(manifest.minAppVersion)) {
      result.problems.push("manifest minAppVersion must be an x.y.z string");
    } else result.minAppVersion = manifest.minAppVersion;
  } catch {
    result.problems.push("manifest.json is unreadable or invalid JSON");
  }
  if (declarationsText === null) result.problems.push("Obsidian declarations not found");
  else {
    result.sinceTagCount = [...declarationsText.matchAll(/@since\s+(\d+\.\d+\.\d+)(?=\s|\*\/|$)/g)].length;
    if (result.sinceTagCount < 100) result.problems.push("fewer than 100 well-formed @since tags in Obsidian declarations");
  }
  if (result.problems.length) return result;
  const program = createProgram(files, declarationsText, result.problems);
  const checker = program.getTypeChecker();
  const unalias = (symbol) => symbol && (symbol.flags & ts.SymbolFlags.Alias) ? checker.getAliasedSymbol(symbol) : symbol;
  const isObsidian = (declaration) => declaration.getSourceFile().fileName === DECLARATIONS;
  const versions = new Map();
  const feature = (declaration) => {
    if (versions.has(declaration)) return versions.get(declaration);
    let since = "0.0.0";
    const names = [];
    const malformed = [];
    for (let current = declaration; current && !ts.isSourceFile(current); current = current.parent) {
      const name = nameOf(current);
      if (name) names.unshift(name);
      for (const tag of ts.getJSDocTags(current)) {
        if (tag.tagName.text !== "since") continue;
        const version = typeof tag.comment === "string" ? tag.comment.trim() : "";
        if (!VERSION.test(version)) malformed.push(`invalid @since ${JSON.stringify(version)}`);
        else if (compare(version, since) > 0) since = version;
      }
    }
    const value = { api: names.join("."), since, malformed };
    versions.set(declaration, value);
    return value;
  };
  const symbolFeatures = (symbol) => (unalias(symbol)?.declarations ?? []).filter(isObsidian).map(feature);
  const unwrap = (node) => ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node;
  const guardVersion = (expression) => {
    const node = unwrap(expression);
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return guardVersion(node.left);
    if (!ts.isCallExpression(node) || node.arguments.length !== 1 || !ts.isStringLiteral(node.arguments[0])) return null;
    const version = node.arguments[0].text;
    if (!VERSION.test(version)) return null;
    const symbol = unalias(checker.getSymbolAtLocation(node.expression));
    return symbol?.declarations?.some((declaration) => isObsidian(declaration) && ts.isFunctionDeclaration(declaration) && nameOf(declaration) === "requireApiVersion") ? version : null;
  };
  const guarded = (node, since) => {
    for (let current = node; current.parent; current = current.parent) {
      const parent = current.parent;
      let test;
      if (ts.isIfStatement(parent) && parent.thenStatement === current) test = parent.expression;
      if (ts.isConditionalExpression(parent) && parent.whenTrue === current) test = parent.condition;
      if (ts.isBinaryExpression(parent) && parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && parent.right === current) test = parent.left;
      const version = test && guardVersion(test);
      if (version && compare(version, since) >= 0) return true;
    }
    return false;
  };
  const seen = new Set();
  const report = (node, features, file) => {
    for (const info of features) {
      for (const problem of info.malformed) result.problems.push(`${file}: ${info.api}: ${problem}`);
      if (compare(info.since, result.minAppVersion) <= 0 || guarded(node, info.since)) continue;
      const line = node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1;
      const key = `${file}:${node.getStart()}:${info.api}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.findings.push({ file, line, api: info.api, since: info.since, minAppVersion: result.minAppVersion });
    }
  };
  const literalValue = (type) => {
    if (type.isStringLiteral() || type.isNumberLiteral()) return type.value;
    if (type.flags & ts.TypeFlags.BooleanLiteral) return checker.typeToString(type) === "true";
    return undefined;
  };
  const contextualMembers = (type, node) => {
    if (!type?.isUnion()) return type ? [type] : [];
    const discriminants = node.properties.filter((property) => {
      if (!ts.isPropertyAssignment(property) || !nameOf(property)) return false;
      const value = property.initializer;
      return ts.isStringLiteral(value) || ts.isNumericLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)
        || value.kind === ts.SyntaxKind.TrueKeyword || value.kind === ts.SyntaxKind.FalseKeyword;
    });
    const members = type.types.filter((member) => discriminants.every((property) => {
      const symbol = checker.getPropertyOfType(member, nameOf(property));
      if (!symbol) return true;
      const propertyType = checker.getTypeOfSymbolAtLocation(symbol, property);
      const alternatives = propertyType.isUnion() ? propertyType.types : [propertyType];
      const values = alternatives.map(literalValue);
      // Only unit literal types constrain a discriminant; broad types remain eligible.
      return values.includes(undefined) || values.includes(literalValue(checker.getTypeAtLocation(property.initializer)));
    }));
    return members.length ? members : type.types;
  };
  const propertyFeatures = (type, key, lowest, members = type?.isUnion() ? type.types : [type]) => {
    if (!type) return [];
    const features = members.flatMap((member) => {
      const symbol = checker.getPropertyOfType(member, key);
      if (!symbol) return [];
      const infos = symbolFeatures(symbol);
      // A local alternative accepting the key makes it safe for contextual unions.
      return infos.length ? infos : [{ api: key, since: "0.0.0", malformed: [] }];
    });
    if (!lowest || !features.length) return features;
    const malformed = features.flatMap((info) => info.malformed);
    const first = features.reduce((a, b) => compare(a.since, b.since) <= 0 ? a : b);
    return [{ ...first, malformed }];
  };
  for (const [file] of files) {
    const source = program.getSourceFile(path.posix.resolve("/kbcc/src", file));
    const visit = (node) => {
      if (ts.isImportDeclaration(node) || ts.isInterfaceDeclaration(node)) return;
      if (ts.isExportDeclaration(node) && node.isTypeOnly) return;
      if (ts.isExportSpecifier(node) && node.isTypeOnly) return;
      // Class extends is a runtime expression; implements and generic arguments are erased.
      if (ts.isHeritageClause(node)) {
        if (node.token === ts.SyntaxKind.ExtendsKeyword) for (const type of node.types) visit(type.expression);
        return;
      }
      if (ts.isTypeNode(node)) return;
      if (ts.isPropertyAccessExpression(node)) report(node.name, symbolFeatures(checker.getSymbolAtLocation(node.name)), file);
      if (ts.isElementAccessExpression(node) && ts.isStringLiteral(node.argumentExpression)) {
        report(node.argumentExpression, propertyFeatures(checker.getTypeAtLocation(node.expression), node.argumentExpression.text, false), file);
      }
      if (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent) && !node.dotDotDotToken) {
        const key = node.propertyName ?? node.name;
        if (ts.isIdentifier(key) || ts.isStringLiteral(key)) report(key, propertyFeatures(checker.getTypeAtLocation(node.parent), key.text, false), file);
      }
      if (ts.isObjectLiteralExpression(node)) {
        const type = checker.getContextualType(node);
        const members = contextualMembers(type, node);
        for (const property of node.properties) {
          const key = nameOf(property);
          if (key) report(property.name, propertyFeatures(type, key, true, members), file);
        }
      }
      if (ts.isIdentifier(node)) {
        const parent = node.parent;
        const declarationName = parent.name === node && !ts.isShorthandPropertyAssignment(parent) && !ts.isExportSpecifier(parent);
        const bindingKey = ts.isBindingElement(parent) && parent.propertyName === node;
        const exportName = ts.isExportSpecifier(parent) && parent.propertyName && parent.name === node;
        if (!declarationName && !bindingKey && !exportName) {
          const symbol = ts.isShorthandPropertyAssignment(parent) ? checker.getShorthandAssignmentValueSymbol(parent) : checker.getSymbolAtLocation(node);
          report(node, symbolFeatures(symbol), file);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  result.findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.api.localeCompare(b.api));
  result.problems = [...new Set(result.problems)];
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const read = async (name) => { try { return await readFile(path.join(root, name), "utf8"); } catch { return null; } };
  try {
    const [files, manifestText, declarationsText] = await Promise.all([
      discoverRuntimeSources(path.join(root, "src")), read("manifest.json"), read("node_modules/obsidian/obsidian.d.ts"),
    ]);
    const result = checkObsidianApiVersion({ files, manifestText, declarationsText });
    if (!files.length) result.problems.push("no runtime source files found");
    const outcome = result.problems.length ? "check incomplete" : `${result.findings.length} findings`;
    process.stdout.write(`obsidian-api: ${files.length} files, ${result.sinceTagCount} @since tags, minAppVersion ${result.minAppVersion ?? "unknown"}, ${outcome}\n`);
    for (const finding of result.findings) process.stderr.write(`obsidian-api: src/${finding.file}:${finding.line} uses ${finding.api} (since ${finding.since}), newer than minAppVersion ${finding.minAppVersion}\n`);
    for (const problem of result.problems) process.stderr.write(`obsidian-api: cannot check: ${problem}\n`);
    if (result.findings.length || result.problems.length) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`obsidian-api: cannot check: ${error.message}\n`);
    process.exitCode = 1;
  }
}
