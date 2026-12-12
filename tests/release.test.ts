import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import os from "node:os";
import test, { type TestContext } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { localPathPattern } from "../scripts/local-path-pattern.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = async (name: string): Promise<Record<string, unknown>> => JSON.parse(await readFile(path.join(root, name), "utf8")) as Record<string, unknown>;

test("release metadata is internally consistent and mobile-compatible", async () => {
  const manifest = await readJson("manifest.json");
  const packageJson = await readJson("package.json");
  const versions = await readJson("versions.json");
  assert.equal(manifest.version, packageJson.version);
  assert.equal(versions[String(manifest.version)], manifest.minAppVersion);
  assert.equal(versions["0.8.1"], undefined, "the unreleased 0.8.1 must not be advertised as an installable version");
  assert.equal(manifest.isDesktopOnly, false);
  assert.equal(manifest.id, "ent-vault-command-center");
  assert.equal(packageJson.license, "MIT");
});

test("the manifest release has curated one-time news and an exact immutable GitHub tag link", async () => {
  const manifest = await readJson("manifest.json");
  const version = String(manifest.version);
  const announcement = await readFile(path.join(root, "src", "update-announcement.ts"), "utf8");
  const main = await readFile(path.join(root, "src", "main.ts"), "utf8");
  const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const exactUrl = `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/${version}`;
  const escapedUrl = exactUrl.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  assert.match(
    announcement,
    new RegExp(`version:\\s*"${escapedVersion}"[\\s\\S]*?releaseUrl:\\s*"${escapedUrl}"`, "u"),
    "every published manifest version must carry curated news linked to its exact immutable release tag",
  );
  assert.match(main, /id: "open-whats-new"/u);
  assert.match(main, /maybeShowUpdateAnnouncement\(initialLoad\)/u);
  assert.doesNotMatch(announcement, /\b(?:fetch|XMLHttpRequest|WebSocket|requestUrl|sendBeacon)\b/u);
});

test("public repository metadata is present", async () => {
  const manifest = await readJson("manifest.json");
  const license = await readFile(path.join(root, "LICENSE"), "utf8");
  const readme = await readFile(path.join(root, "README.md"), "utf8");
  const changelog = await readFile(path.join(root, "CHANGELOG.md"), "utf8");
  const iphoneChecklist = await readFile(path.join(root, "docs", "manual-iphone-release-checklist.md"), "utf8");
  const currentIphoneEvidence = await readFile(
    path.join(root, "docs", "release-evidence", `${String(manifest.version)}-iphone.md`),
    "utf8",
  );
  const released017IphoneEvidence = await readFile(
    path.join(root, "docs", "release-evidence", "0.17.0-iphone.md"),
    "utf8",
  );
  const userGuide = await readFile(path.join(root, "docs", "USER_GUIDE.md"), "utf8");
  const security = await readFile(path.join(root, "SECURITY.md"), "utf8");
  const packageJson = await readFile(path.join(root, "package.json"), "utf8");
  assert.match(license, /MIT License/);
  assert.match(readme, /Privacy and permissions/);
  assert.match(readme, /enumerates whole-vault Markdown file paths/);
  assert.match(readme, /enumerates all loaded vault entries before retaining folder paths/);
  assert.match(readme, /enumerates all vault file paths before retaining JSON packages/);
  assert.match(readme, /never reads clipboard contents/);
  assert.match(readme, /direct BRAT install link/);
  assert.match(readme, /### Updating on iPhone and iPad/);
  assert.match(readme, /### Uninstall/);
  assert.match(readme, /Visual movement on iPhone/);
  assert.match(readme, /## Backup and recovery/);
  assert.match(readme, /## Known limitations/);
  assert.match(readme, /every available, non-archived knowledge base/);
  assert.match(readme, /Showing the first 300 of _N_ results/);
  assert.match(readme, /Two additional ENT-only workflows can change selected files/);
  assert.match(readme, /Quick append is a deliberate generic exception/);
  assert.match(readme, /stable internal ID `ent-vault-command-center`/);
  // The README must state the versions the code actually writes, so a format
  // bump cannot silently leave the public documentation behind.
  const portability = await readFile(path.join(root, "src", "portability.ts"), "utf8");
  const portableVersion = /export const PORTABLE_EXPORT_VERSION = (\d+) as const/u.exec(portability)?.[1];
  assert.ok(portableVersion, "src/portability.ts must declare PORTABLE_EXPORT_VERSION");
  const model = await readFile(path.join(root, "src", "model.ts"), "utf8");
  const backupVersion = /export interface PersonalBackup extends PersonalOrganizationState \{[\s\S]*?\n {2}version: (\d+);/u.exec(model)?.[1];
  const dataVersion = /export const DATA_VERSION = (\d+);/u.exec(model)?.[1];
  const storeVersion = /export const STORE_VERSION = (\d+);/u.exec(model)?.[1];
  const deviceLocalVersion = /export const DEVICE_LOCAL_STATE_VERSION = (\d+);/u.exec(model)?.[1];
  assert.ok(backupVersion, "src/model.ts must declare the PersonalBackup version");
  assert.ok(dataVersion, "src/model.ts must declare DATA_VERSION");
  assert.ok(storeVersion, "src/model.ts must declare STORE_VERSION");
  assert.ok(deviceLocalVersion, "src/model.ts must declare DEVICE_LOCAL_STATE_VERSION");
  const recoveryGuide = await readFile(path.join(root, "docs", "PORTABILITY_AND_RECOVERY.md"), "utf8");
  const gettingStarted = await readFile(path.join(root, "docs", "GETTING_STARTED.md"), "utf8");
  const troubleshooting = await readFile(path.join(root, "docs", "TROUBLESHOOTING.md"), "utf8");
  for (const localDataGuide of [readme, gettingStarted, troubleshooting, userGuide]) {
    assert.match(localDataGuide, /rename-recovery journal/iu);
    assert.match(localDataGuide, /vault identity[^.]*old\/new vault-relative paths/iu);
    assert.match(localDataGuide, /return-navigation history/iu);
    assert.match(localDataGuide, /up to 24 opened-note paths/iu);
    assert.match(localDataGuide, /literal search text/iu);
    assert.match(localDataGuide, /search text can itself be sensitive/iu);
    assert.match(localDataGuide, /all five plugin-owned App-local values/iu);
  }
  assert.match(security, /bounded vault-scoped rename-recovery journal/iu);
  assert.match(security, /vault identity plus the old and new vault-relative paths/iu);
  assert.match(security, /return-navigation history/iu);
  assert.match(security, /up to 24 opened-note paths/iu);
  assert.match(security, /literal search text/iu);
  assert.match(security, /search text can itself be sensitive/iu);
  assert.match(security, /all five plugin-owned App-local values/iu);
  assert.match(readme, new RegExp(`Portable packages created by version .* use format version ${portableVersion}`, "iu"));
  assert.match(readme, new RegExp(`Current v${backupVersion} (?:snapshots|files)`, "iu"));
  assert.match(recoveryGuide, new RegExp(`Current version-${backupVersion} recovery files`, "iu"));
  assert.match(recoveryGuide, new RegExp(`\\*\\*Version ${backupVersion}:\\*\\* current format`, "iu"));
  assert.match(gettingStarted, new RegExp(`version-${storeVersion} store and schema-${dataVersion} knowledge-base data`, "iu"));
  assert.match(recoveryGuide, new RegExp(`version-${storeVersion} store with version-${dataVersion} knowledge-base data`, "iu"));
  assert.match(troubleshooting, new RegExp(`version-${storeVersion} store with schema-${dataVersion} knowledge-base data`, "iu"));
  assert.match(userGuide, new RegExp(`version-${deviceLocalVersion} device-local pending-Undo journal`, "iu"));
  assert.match(recoveryGuide, new RegExp(`version-${deviceLocalVersion} device-local pending-Undo journal`, "iu"));
  assert.match(userGuide, /pending Undo\/Redo transition journal/iu);
  assert.match(recoveryGuide, /pending Undo\/Redo transition journal/iu);
  assert.match(userGuide, /multi-base portfolio import stages[^.]*required Undo[^.]*one bounded causal batch/iu);
  assert.match(recoveryGuide, /all destination snapshots[^.]*one bounded pending-Undo batch/iu);
  assert.match(userGuide, /Global Note Organizer Apply[^.]*other multi-base author[^.]*same mechanism/iu);
  assert.match(recoveryGuide, /Global Note Organizer Apply[^.]*other author[^.]*multi-base form[^.]*same mechanism/iu);
  assert.match(recoveryGuide, /exact protected batch cannot fit[^.]*4 MiB[^.]*rejected[^.]*before any primary store mutation/iu);
  for (const organizerCommand of [
    "Organize notes…",
    "Organize this note…",
    "Where is this note organized?",
    "Undo last organizer batch (all affected bases)",
    "Redo last organizer change",
  ]) {
    assert.match(userGuide, new RegExp(`^- ${organizerCommand.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}$`, "mu"),
      `the commands appendix must include ${organizerCommand}`);
  }
  const currentChangelogStart = changelog.indexOf(`## ${String(manifest.version)}`);
  assert.notEqual(currentChangelogStart, -1, "the current release must have a changelog section");
  const nextChangelogStart = changelog.indexOf("\n## ", currentChangelogStart + 1);
  const currentChangelog = changelog.slice(currentChangelogStart, nextChangelogStart < 0 ? undefined : nextChangelogStart);
  assert.ok(currentChangelog.trim().length > `## ${String(manifest.version)}`.length, "the current release must contain curated notes, not only a version heading");
  const released020Start = changelog.indexOf("## 0.20.0");
  assert.notEqual(released020Start, -1, "the 0.20.0 release record must remain in the changelog");
  const released020End = changelog.indexOf("\n## ", released020Start + 1);
  const released020Changelog = changelog.slice(released020Start, released020End < 0 ? undefined : released020End);
  assert.match(released020Changelog, /explicit search scope/iu);
  assert.match(released020Changelog, /pagination[^.]*keyboard focus[^.]*refresh/iu);
  assert.match(released020Changelog, /Settings[^.]*labels/iu);
  assert.match(released020Changelog, /import[- ]completion/iu);
  assert.match(released020Changelog, /Settings[^.]*spacing/iu);
  assert.match(released020Changelog, /unseen offline edits[^.]*conflict rescue/iu);
  const released0191Start = changelog.indexOf("## 0.19.1");
  assert.notEqual(released0191Start, -1, "the published 0.19.1 release record must remain in the changelog");
  const released0191End = changelog.indexOf("\n## ", released0191Start + 1);
  const released0191Changelog = changelog.slice(released0191Start, released0191End < 0 ? undefined : released0191End);
  assert.match(released0191Changelog, /false \*\*No linked note\*\* placeholders/iu);
  assert.match(released0191Changelog, /workspace layout ready/iu);
  assert.match(released0191Changelog, /initial metadata scan finishes/iu);
  assert.match(released0191Changelog, /does not change synced KBCC organization/iu);
  assert.match(released0191Changelog, /configured per device/iu);
  const released019Start = changelog.indexOf("## 0.19.0");
  assert.notEqual(released019Start, -1, "the published 0.19.0 release record must remain in the changelog");
  const released019End = changelog.indexOf("\n## ", released019Start + 1);
  const released019Changelog = changelog.slice(released019Start, released019End < 0 ? undefined : released019End);
  assert.match(released019Changelog, /Create note here/iu);
  assert.match(released019Changelog, /Return to KBCC/iu);
  assert.match(released019Changelog, /survives Obsidian restarts/iu);
  assert.match(released019Changelog, /at most 24 vault-scoped note routes[^.]*256 KiB/iu);
  const released018Start = changelog.indexOf("## 0.18.0");
  assert.notEqual(released018Start, -1, "the published 0.18.0 release record must remain in the changelog");
  const released018End = changelog.indexOf("\n## ", released018Start + 1);
  const released018Changelog = changelog.slice(released018Start, released018End < 0 ? undefined : released018End);
  assert.match(released018Changelog, /version-4 device-local journals/iu);
  assert.match(released018Changelog, /user-invoked Undo\/Redo restart-durable/iu);
  assert.match(released018Changelog, /multi-base portfolio import stages every destination's required Undo[^.]*one causally verified batch/iu);
  const released017Start = changelog.indexOf("## 0.17.0");
  assert.notEqual(released017Start, -1, "the published 0.17.0 release record must remain in the changelog");
  const released017End = changelog.indexOf("\n## ", released017Start + 1);
  const released017Changelog = changelog.slice(released017Start, released017End < 0 ? undefined : released017End);
  assert.match(released017Changelog, /500,000-record performance budget, seven real-Chromium row-layout variants/iu);
  assert.doesNotMatch(released017Changelog, /Organizer (?:performance )?budget/iu);
  assert.match(readme, /at most 5,000 selected Markdown notes[^.]*20,000 effective note\/base destinations/iu);
  assert.match(userGuide, /up to 5,000 selected Markdown notes[^.]*one review/iu);
  assert.match(userGuide, /at most 20,000 effective note\/base directives/iu);
  assert.match(readme, /aggregate required-Undo snapshots[\s\S]{0,220}4 MiB[\s\S]{0,220}rejected before any primary plugin-store mutation/iu);
  assert.match(userGuide, /aggregate snapshots[^.]*4 MiB[^.]*whole Apply is refused/iu);
  assert.match(readme, /vault-qualified `obsidian:\/\/open`[^.]*including one naming the current vault/iu);
  assert.match(userGuide, /vault-qualified `obsidian:\/\/open` URI is rejected[^.]*current vault/iu);
  assert.match(readme, /every eligible Markdown note in the vault[^.]*including unindexed notes and notes outside/iu);
  assert.match(recoveryGuide, /counts placeholders with at least one candidate, not the raw number of candidate notes/iu);
  assert.match(recoveryGuide, /Import Workspace settings alone first[^.]*refresh the vault[^.]*import the subject-catalog sections/iu);
  assert.match(troubleshooting, /previously linked Markdown file[^.]*temporarily missing[\s\S]*retains the prior path binding/iu);
  assert.match(readme, /known-good previous committed authority[\s\S]*post-commit backup failure[\s\S]{0,220}one commit behind/iu);
  assert.match(recoveryGuide, /prerequisite write[^.]*Sync-generation fence fails, no primary or compensating write is attempted/iu);
  assert.doesNotMatch(readme, /Every save maintains a parseable twin of the last successfully committed `data\.json`/u);
  assert.doesNotMatch(recoveryGuide, /safety twin of the last successfully committed plugin state/iu);
  assert.match(readme, /obsidian:\/\/kbcc-open/);
  assert.match(readme, /obsidian:\/\/kbcc-quick-entry/);
  assert.match(readme, /obsidian:\/\/kbcc-create-subject/);
  assert.match(readme, /obsidian:\/\/kbcc-create-heading/);
  assert.match(readme, /obsidian:\/\/kbcc-create-subheading/);
  assert.match(readme, /obsidian:\/\/kbcc-create-note/);
  assert.match(readme, /obsidian:\/\/kbcc-add-current-note/);
  assert.match(readme, /obsidian:\/\/kbcc-add-existing-note/);
  assert.match(readme, /obsidian:\/\/kbcc-quick-append-current/);
  assert.match(readme, /obsidian:\/\/kbcc-quick-append-existing/);
  assert.match(readme, /obsidian:\/\/kbcc-attach-current/);
  assert.match(readme, /Quick append follow-up notes/);
  assert.match(readme, /Settings → Mobile → Manage toolbar options/);
  assert.match(readme, /Return to KBCC[^.]*beside/iu);
  assert.match(readme, /Create note here/iu);
  assert.match(userGuide, /Return to KBCC/iu);
  assert.match(userGuide, /path-bound destination survives Obsidian restarts/iu);
  assert.match(userGuide, /browse-row and structural-section limits are each capped at 10,000/iu);
  assert.match(userGuide, /Create note here/iu);
  assert.match(userGuide, /immediately before Markdown creation/iu);
  const latestChangelogVersion = /^##\s+(\d+\.\d+\.\d+)\s*$/m.exec(changelog)?.[1];
  assert.equal(latestChangelogVersion, manifest.version, "the first changelog release must match the release manifest");
  assert.match(changelog, /Version 0\.8\.1 was not published as a tag or GitHub release/);
  assert.doesNotMatch(changelog, /^## 0\.8\.1$/m);
  assert.match(iphoneChecklist, /physical iPhone/);
  assert.match(iphoneChecklist, /no more than 300 result rows are rendered/);
  assert.match(iphoneChecklist, /grouped by knowledge base and then library section/);
  assert.match(iphoneChecklist, /Taxonomy health center/);
  assert.match(iphoneChecklist, /Manage categories/);
  assert.match(iphoneChecklist, /Turn on VoiceOver/);
  assert.match(iphoneChecklist, /What’s new/);
  assert.match(iphoneChecklist, /0\.18\.0 Global Note Organizer additions/);
  assert.match(iphoneChecklist, /0\.19\.0 in-place creation and return-navigation additions/iu);
  assert.match(iphoneChecklist, /Unverified — not executed on a physical iPhone/);
  assert.match(iphoneChecklist, /Notes → Destinations → Review using touch only/);
  assert.match(iphoneChecklist, /5,001-note selection[^.]*more than 20,000 effective note\/base directives/iu);
  assert.match(iphoneChecklist, /aggregate required-Undo snapshots exceed[^.]*4 MiB/iu);
  assert.match(iphoneChecklist, /Create note here/iu);
  assert.match(iphoneChecklist, /Return to KBCC/iu);
  assert.match(iphoneChecklist, /Obsidian restart/iu);
  const escapedManifestVersion = String(manifest.version).replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  assert.match(iphoneChecklist, new RegExp(`releases/tag/${escapedManifestVersion}`, "u"));
  assert.match(currentIphoneEvidence, new RegExp(`Candidate version:\\s*${escapedManifestVersion}`, "u"));
  assert.doesNotMatch(currentIphoneEvidence, /\bPending\b/iu);
  assert.doesNotMatch(
    currentIphoneEvidence,
    /FINAL_LOCAL_[A-Z0-9_]+/u,
    "candidate evidence must contain exact final local results before release",
  );
  assert.doesNotMatch(
    currentIphoneEvidence,
    /(?:_Record\b|complete before tag|must be replaced with the clean Node 22 gate facts)/iu,
    "candidate evidence must not retain prose staging placeholders before release",
  );
  assert.match(released017IphoneEvidence, /maintainer-authorized waiver/iu);
  assert.match(released017IphoneEvidence, /physical-iPhone matrix not executed/iu);
  assert.doesNotMatch(released017IphoneEvidence, /^\s*-?\s*(?:Status|Final result):\s*\*\*?Pass\b/imu);
  const explicitPhysicalPass = /^\s*-?\s*(?:Status|Final result):\s*\*\*?Pass\b/imu.test(currentIphoneEvidence);
  const executedPhysicalMatrix = /physical-iPhone matrix executed/iu.test(currentIphoneEvidence);
  const explicitWaiver = /maintainer-authorized waiver/iu.test(currentIphoneEvidence);
  const unexecutedPhysicalMatrix = /physical-iPhone matrix not executed/iu.test(currentIphoneEvidence);
  assert.notEqual(
    explicitPhysicalPass && explicitWaiver,
    true,
    "a candidate cannot claim a physical-device Pass and a waiver at the same time",
  );
  assert.ok(
    (explicitPhysicalPass && executedPhysicalMatrix && !explicitWaiver && !unexecutedPhysicalMatrix)
      || (explicitWaiver && unexecutedPhysicalMatrix && !explicitPhysicalPass),
    "current physical-device evidence must record either an executed Pass or an explicit maintainer-authorized unexecuted waiver",
  );
  if (explicitPhysicalPass) {
    assert.match(currentIphoneEvidence, /physical-iPhone matrix executed/iu);
    assert.doesNotMatch(currentIphoneEvidence, /maintainer-authorized waiver|matrix not executed/iu);
  } else {
    assert.match(currentIphoneEvidence, /not Passed|not a (?:device|physical-device) Pass/iu);
    assert.match(currentIphoneEvidence, /(?:for this candidate|for 0\.\d+\.\d+ only|must not be reused)/iu);
    assert.doesNotMatch(currentIphoneEvidence, /^\s*-?\s*(?:Status|Final result):\s*\*\*?Pass\b/imu);
  }
  if (manifest.version === "0.17.0") {
    assert.equal(currentIphoneEvidence, released017IphoneEvidence);
  }
  if (manifest.version === "0.18.0") {
    assert.match(currentIphoneEvidence, /Obsidian 1\.13\.7 on macOS/iu);
    assert.match(currentIphoneEvidence, /400 × 1267 portrait/iu);
    assert.match(currentIphoneEvidence, /1267 × 400 landscape/iu);
    assert.match(currentIphoneEvidence, /LTR 1267 × 400/iu);
    assert.match(currentIphoneEvidence, /RTL 844 × 390/iu);
    assert.match(currentIphoneEvidence, /Every applicable item[\s\S]{0,300}remains unexecuted on a physical device/iu);
    assert.match(currentIphoneEvidence, /Dynamic Type[^.]*VoiceOver/iu);
  }
  assert.doesNotMatch(iphoneChecklist, /recorded by the release workflow/iu);
  const commandAppendix = userGuide.slice(userGuide.indexOf("\n## Commands\n"), userGuide.indexOf("\n## Safety boundary\n"));
  for (const command of [
    "Quick append: Add to current note…",
    "Quick append: Choose a note…",
    "Quick append: Undo last note append",
    "Show imported topics without notes",
    "Create or link the next imported topic…",
    "Review folder that adds notes automatically…",
  ]) assert.match(commandAppendix, new RegExp(command.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")));
  assert.match(userGuide, /Any focused Quick Entry or Quick Append command/);
  assert.match(userGuide, /Open Library: _Library name_/);
  assert.match(packageJson, /node scripts\/run-runtime-tests\.mjs/);
  assert.doesNotMatch(packageJson, /tests\/(?:follow-up|update-announcement|view-provenance)\.test\.ts/, "runtime tests must be discovered instead of manually enumerated");
});

test("manual release surface contains the three required nonempty assets", async () => {
  for (const asset of ["main.js", "manifest.json", "styles.css"]) {
    const info = await stat(path.join(root, asset));
    assert.equal(info.isFile(), true);
    assert.ok(info.size > 0, `${asset} should not be empty`);
  }
});

test("release assets do not embed a local absolute workspace path", async () => {
  for (const asset of ["main.js", "manifest.json", "styles.css"]) {
    const content = await readFile(path.join(root, asset), "utf8");
    assert.doesNotMatch(content, localPathPattern);
  }
});

test("the shared local-path pattern catches runner, temp, home and file URL paths", async () => {
  for (const leaked of [
    "/home/runner/work/x/src/main.ts",
    "/tmp/x",
    "/private/var/x",
    "/var/folders/x",
    "file:///x",
    "/root/x",
    "/Users/someone/x",
    "/Volumes/Disk/x",
    'path: "C:\\Users\\x"',
    "(D:/work/x)",
    "file://localhost/work/private-document",
    "file://private-host/share/document",
    '"/Users/x"',
    "C:\\x",
    "see=/home/runner/x",
  ]) assert.match(leaked, localPathPattern, `${leaked} should be detected as a leaked local path`);
  for (const fine of ["https://example.com/a/b", "relative/path/x.ts", "a:b", "https://example.com/home/guide", "relative/home/file"]) {
    assert.doesNotMatch(fine, localPathPattern, `${fine} should not be flagged`);
  }
  const packager = await readFile(path.join(root, "scripts", "package-release.mjs"), "utf8");
  assert.match(packager, /from "\.\/local-path-pattern\.mjs"/);
  assert.doesNotMatch(packager, /\\\/Users\\\//, "package-release.mjs must use the shared pattern, not its own copy");
});

async function releaseRepo(t: TestContext) {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "kbcc-release-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  // Keep the fixture independent of the caller's Git settings and GitHub event.
  const env = {
    PATH: process.env.PATH,
    GIT_CONFIG_GLOBAL: os.devNull,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "Release Test",
    GIT_AUTHOR_EMAIL: "release@example.invalid",
    GIT_COMMITTER_NAME: "Release Test",
    GIT_COMMITTER_EMAIL: "release@example.invalid",
  };
  function git(...args: string[]) {
    return execFileSync("git", ["-c", "commit.gpgsign=false", ...args], { cwd, env, encoding: "utf8" }).trim();
  }
  function verify(...args: string[]) {
    const script = path.join(root, "scripts", "verify-tag-ancestry.mjs");
    const result = spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: "utf8" });
    assert.ifError(result.error);
    assert.notEqual(result.status, null, result.signal ?? "Missing exit status");
    return result;
  }
  git("init", "-b", "main");
  for (const message of ["A", "B", "C"]) git("commit", "--allow-empty", "-m", message);
  const main = git("rev-parse", "HEAD");
  git("update-ref", "refs/remotes/origin/main", main);
  return { git, verify, main };
}

test("a lightweight release tag on the newest main commit passes", async (t) => {
  const { git, verify, main } = await releaseRepo(t);
  git("tag", "1.0.0");
  const result = verify("1.0.0", "origin/main");
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`Verified 1.0.0 commit ${main} `));
});

test("release verification defaults to the remote-tracking ref for main", async (t) => {
  const { git, verify, main } = await releaseRepo(t);
  git("tag", "2.0.0");
  const result = verify("2.0.0");
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`Verified 2.0.0 commit ${main} equals refs/remotes/origin/main.`));
});

test("a tag named origin/main cannot hide the real main commit", async (t) => {
  const { git, verify } = await releaseRepo(t);
  git("checkout", "-q", "-b", "side", "HEAD^");
  git("commit", "--allow-empty", "-m", "D");
  git("tag", "origin/main");
  git("tag", "2.0.0");
  const result = verify("2.0.0");
  assert.notEqual(result.status, 0, result.stdout);
  assert.ok(result.stderr.includes("not reachable from refs/remotes/origin/main"));
});

test("a branch with the release name cannot stand in for a missing tag", async (t) => {
  const { git, verify } = await releaseRepo(t);
  git("branch", "2.0.0");
  const result = verify("2.0.0");
  assert.notEqual(result.status, 0, result.stdout);
  assert.ok(result.stderr.includes("Unable to resolve refs/tags/2.0.0"));
});

test("a release tag on an older main commit fails and names both commits", async (t) => {
  const { git, verify, main } = await releaseRepo(t);
  const older = git("rev-parse", "HEAD^");
  git("tag", "1.0.0", older);
  const result = verify("1.0.0", "origin/main");
  assert.notEqual(result.status, 0, result.stdout);
  assert.ok(result.stderr.includes(older));
  assert.ok(result.stderr.includes(`is an older commit of origin/main; a release tag must point at the newest origin/main commit ${main}`));
});

test("a release tag on a side branch fails as unreachable from main", async (t) => {
  const { git, verify } = await releaseRepo(t);
  git("checkout", "-q", "-b", "side", "HEAD^");
  git("commit", "--allow-empty", "-m", "D");
  git("tag", "1.0.0");
  const result = verify("1.0.0", "origin/main");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /not reachable from origin\/main/);
});

test("an annotated release tag on main resolves to the commit", async (t) => {
  const { git, verify, main } = await releaseRepo(t);
  git("tag", "-a", "1.0.0", "-m", "Release");
  const result = verify("1.0.0", "origin/main");
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(`Verified 1.0.0 commit ${main} `));
});

test("a release tag cannot be verified without origin/main", async (t) => {
  const { git, verify } = await releaseRepo(t);
  git("tag", "1.0.0");
  git("update-ref", "-d", "refs/remotes/origin/main");
  const result = verify("1.0.0", "origin/main");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /origin\/main/);
});

test("release verification requires a tag argument or GITHUB_REF_NAME", async (t) => {
  const { verify } = await releaseRepo(t);
  const result = verify();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /A release tag is required/);
});

test("the release job verifies SHA256SUMS.txt after download and before attesting", async () => {
  const workflow = await readFile(path.join(root, ".github", "workflows", "release.yml"), "utf8");
  const releaseJob = workflow.slice(workflow.indexOf("\n  release:\n"));
  const download = releaseJob.indexOf("actions/download-artifact@");
  const verify = releaseJob.indexOf("sha256sum -c SHA256SUMS.txt");
  const attest = releaseJob.indexOf("actions/attest-build-provenance@");
  assert.ok(download >= 0, "release job must download the assets");
  assert.ok(verify >= 0, "release job must run `sha256sum -c SHA256SUMS.txt`");
  assert.ok(attest >= 0, "release job must attest the assets");
  assert.ok(download < verify, "verification must come after the download");
  assert.ok(verify < attest, "verification must come before attestation");
  assert.doesNotMatch(releaseJob.slice(verify, verify + 40), /--ignore-missing/, "verification must fail on a missing file");
});

test("the workflow checks main before installing and again before publishing a draft", async () => {
  const workflow = await readFile(path.join(root, ".github", "workflows", "release.yml"), "utf8");
  const [buildJob, releaseJob] = workflow.split("\n  release:\n");
  assert.ok(releaseJob, "the release job must exist");
  const fetch = buildJob.indexOf("refs/heads/main:refs/remotes/origin/main");
  const verify = buildJob.indexOf("node scripts/verify-tag-ancestry.mjs");
  const install = buildJob.indexOf("npm ci");
  assert.ok(fetch >= 0 && fetch < verify && verify < install, "fetch main, verify the tag, then install dependencies");

  const steps = releaseJob.split(/\n {2}\S/, 1)[0].split("\n      - name: ");
  const checksum = steps.findIndex((step) => step.includes("sha256sum -c SHA256SUMS.txt"));
  const attest = steps.findIndex((step) => step.includes("actions/attest-build-provenance@"));
  const recheck = steps.findIndex((step) => step.startsWith("Verify the tag is still the newest main commit\n"));
  const publish = steps.findIndex((step) => step.startsWith("Publish release\n"));
  assert.ok(checksum >= 0 && checksum < attest && attest < recheck && recheck < publish,
    "verify checksums, attest, recheck main, then publish");
  assert.ok(steps[recheck].includes('gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq .object.sha'));
  assert.match(steps[recheck], /if \[\[ "\$main_sha" != "\$GITHUB_SHA" \]\]; then\s+echo "::error::.*"\s+exit 1\s+fi/);

  const publishStep = steps[publish];
  const create = publishStep.indexOf('gh release create "$GITHUB_REF_NAME"');
  const edit = publishStep.indexOf('gh release edit "$GITHUB_REF_NAME" --draft=false');
  assert.ok(create >= 0 && create < edit, "create a draft before publishing it");
  const beforeCreate = publishStep.slice(0, create);
  const lookup = `gh api "repos/$GITHUB_REPOSITORY/releases" --paginate --jq '.[] | select(.draft == true and .tag_name == env.GITHUB_REF_NAME) | .id'`;
  const guard = `if ! draft_ids=$(${lookup}); then`;
  assert.ok(beforeCreate.includes(guard), "check for leftover drafts for this tag before creating a release");
  const afterLookup = beforeCreate.split(guard)[1];
  assert.match(afterLookup, /^\s+echo "::error::.*"\s+exit 1\s+fi/);
  assert.match(afterLookup, /if \[\[ -n "\$draft_ids" \]\]; then\s+echo "::error::Delete the leftover draft.*"\s+exit 1\s+fi/);
  const draft = publishStep.slice(create, edit);
  assert.ok(draft.includes("main.js manifest.json styles.css SHA256SUMS.txt"));
  assert.match(draft, /\s--draft\s/);
  assert.match(draft, /\s--verify-tag\s/);
  assert.match(draft, /--notes-file release-notes\.md/);
  assert.doesNotMatch(publishStep, /--prerelease/);
});

test("mobile flows keep primary actions visible and empty states actionable", async () => {
  const view = await readFile(path.join(root, "src/view.ts"), "utf8");
  const manager = await readFile(path.join(root, "src/index-manager.ts"), "utf8");
  const modals = await readFile(path.join(root, "src/modals.ts"), "utf8");
  const followUpModal = await readFile(path.join(root, "src/follow-up-modal.ts"), "utf8");
  const libraryModal = await readFile(path.join(root, "src/library-modal.ts"), "utf8");
  const libraryFormModals = await readFile(path.join(root, "src/library-form-modals.ts"), "utf8");
  const styles = await readFile(path.join(root, "styles.css"), "utf8");
  assert.match(view, /Add existing \$\{settings\.itemPlural\}/);
  assert.match(view, /ent-cc-history-action/);
  // The count binding was renamed when the list became lazy; pin the button
  // label, not the local variable's name.
  assert.match(manager, /Browse \$\{available[A-Za-z]*\} available/);
  assert.match(manager, /aria-selected/);
  assert.match(styles, /grid-auto-flow: column/);
  assert.match(styles, /\.ent-cc-header-actions\s*\{[^}]*overflow-x: auto/s);
  assert.match(styles, /\.ent-cc-quick-entry-button\s*\{[^}]*min-width: 44px/s);
  assert.match(styles, /scroll-snap-type: x proximity/);
  assert.match(styles, /height: calc\(100dvh - 16px\)/);
  assert.match(styles, /ent-cc-manager-bulk-actions\.is-idle/);
  assert.match(modals, /visualViewport/);
  assert.match(modals, /calculateModalViewportLayout/);
  assert.match(libraryModal, /Manage libraries/);
  assert.match(libraryFormModals, /Archive this library before permanently deleting it|Delete library/);
  assert.match(libraryFormModals, /setDestructive\(\)/);
  assert.match(styles, /ent-cc-library-manager-action/);
  assert.match(styles, /ent-cc-knowledge-note-content/);
  assert.match(styles, /--ent-cc-modal-visual-height/);
  assert.match(styles, /\.ent-cc-knowledge-note-modal > \.modal-content\.ent-cc-knowledge-note-content\s*\{[^}]*flex: 1 1 0;[^}]*height: 0;/s);
  assert.match(styles, /scroll-padding-block: 12px 88px/);
  assert.match(modals, /handleViewportFocus/);
  assert.match(modals, /\[0, 60, 180, 420\]/);
  assert.match(modals, /--keyboard-height/);
  assert.match(followUpModal, /calculateModalViewportLayout/);
  assert.match(followUpModal, /--keyboard-height/);
  assert.match(followUpModal, /\[0, 60, 180, 420\]/);
  assert.match(followUpModal, /ent-cc-modal-footer/);
  assert.match(styles, /\.ent-cc-follow-up-modal textarea\s*\{[^}]*width: 100%;/s);
  assert.match(styles, /\.ent-cc-follow-up-category-manager/);
  assert.match(modals, /setName\(this\.options\.placeholder\)/);
  assert.match(modals, /setAttribute\("aria-label", this\.options\.placeholder\)/);
  assert.match(modals, /ent-cc-action-suggestion-title[\s\S]*?attr: \{ dir: "auto" \}/);
  assert.match(modals, /ent-cc-action-suggestion-description[\s\S]*?attr: \{ dir: "auto" \}/);
  assert.match(styles, /\.ent-cc-action-suggestion-description\s*\{[^}]*font-size:\s*var\(--font-ui-small\);[^}]*overflow-wrap:\s*anywhere;[^}]*white-space:\s*normal;/s);
  assert.doesNotMatch(styles, /\.ent-cc-action-suggestion-description\s*\{[^}]*(?:font-size:\s*10px|text-overflow:\s*ellipsis|white-space:\s*nowrap)/s);
  assert.match(styles, /\.ent-cc-catalog-context\s*\{[^}]*border-inline-start:/s);
  assert.match(view, /const backLabel = "Back to main page"/);
  assert.match(view, /"aria-label": backLabel, title: backLabel/);
  assert.match(view, /createSpan\(\{ text: backLabel \}\)/);
  assert.match(view, /aria-modal/);
  assert.match(view, /handleMobileInspectorKeydown/);
  assert.match(styles, /ent-cc-inspector\.is-mobile-open/);
  assert.match(styles, /ent-cc-shell\.is-inspector-route/);
  assert.match(styles, /min-width: 118px/);
  assert.match(styles, /\.ent-cc-subject-row \{\s*grid-template-columns: 44px minmax\(0, 1fr\) max-content 44px;\s*grid-template-rows: 44px/);
  assert.match(styles, /\.ent-cc-subject-row \.ent-cc-disclosure,\s*\.ent-cc-subject-row \.ent-cc-record-icon \{\s*grid-column: 1;\s*grid-row: 1/);
  assert.match(styles, /\.ent-cc-curriculum-row \.ent-cc-record-icon \{\s*display: none/);
  assert.match(styles, /\.ent-cc-view \.ent-cc-subject-row button\.ent-cc-subject-title \{\s*grid-row: 1;\s*min-height: 44px/);
  assert.match(styles, /\.ent-cc-subject-row \.ent-cc-row-badges \{\s*grid-column: 3;\s*grid-row: 1/);
  assert.match(styles, /\.ent-cc-subject-row \.ent-cc-row-more \{\s*display: inline-grid;\s*grid-column: 4;\s*grid-row: 1/);
  assert.match(styles, /calc\(112px \+ var\(--safe-area-inset-bottom, env\(safe-area-inset-bottom, 0px\)\)\)/);
  assert.match(styles, /overscroll-behavior-y: contain/);
  assert.match(view, /resetSearchScrollPosition/);
  assert.match(view, /calculateSearchViewportLayout/);
  assert.match(view, /matchingKnowledgeBaseRecords/);
  assert.match(view, /visualViewport/);
  assert.match(view, /Clear search/);
  assert.match(styles, /ent-cc-shell\.is-search-focused/);
  assert.match(styles, /--ent-cc-search-visual-height/);
  for (const selector of [
    ".ent-cc-view .ent-cc-subject-row button.ent-cc-subject-title {",
    ".ent-cc-shell.is-search-focused {",
  ]) {
    const selectorIndex = styles.indexOf(selector);
    assert.notEqual(selectorIndex, -1, `missing responsive selector: ${selector}`);
    const mediaIndex = styles.lastIndexOf("@media", selectorIndex);
    assert.equal(
      styles.slice(mediaIndex, mediaIndex + "@media (max-width: 1024px)".length),
      "@media (max-width: 1024px)",
      `${selector} must remain active at modern iPhone landscape widths`,
    );
  }
  assert.match(styles, /\.ent-cc-search-box input \{\s*height: 44px;[\s\S]*?font-size: 16px;/);
  assert.match(styles, /translate: 0 var\(--ent-cc-search-visual-shift, 0px\)/);
  assert.match(styles, /min-height: max\(100%, 180px\)/);
  assert.match(styles, /overflow-anchor: none/);
  assert.match(styles, /font-size: 16px/);
});

test("runtime source satisfies blocking Obsidian review rules", async () => {
  const main = await readFile(path.join(root, "src/main.ts"), "utf8");
  const settings = await readFile(path.join(root, "src/settings.ts"), "utf8");
  const discoverRuntimeSources = async (directory: string): Promise<string[]> => {
    const entries = await readdir(directory, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      if (entry.name.startsWith("._")) continue;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) files.push(...await discoverRuntimeSources(absolute));
      else if (entry.isFile() && entry.name.endsWith(".ts")) files.push(absolute);
    }
    return files;
  };
  const runtimePaths = await discoverRuntimeSources(path.join(root, "src"));
  const runtimeSources = await Promise.all(runtimePaths.map((file) => readFile(file, "utf8")));
  const runtime = runtimeSources.join("\n");
  // The unload, settings-heading and getSettingDefinitions rules are all-source
  // guards in scripts/runtime-source-guards.mjs (fixtures in runtime-source-guards.test.ts).
  assert.match(main, /onunload/);
  assert.match(settings, /getSettingDefinitions\(\): SettingDefinitionItem\[\]/);
  assert.doesNotMatch(runtime, /\bdisplay\(\): void/);
  assert.doesNotMatch(runtime, /\.flatMap\(/);
  assert.doesNotMatch(runtime, /\.setWarning\(/);
  assert.doesNotMatch(runtime, /\.setDynamicTooltip\(/);
});

test("review and release automation is reproducible and least-privilege", async () => {
  const packageJson = await readJson("package.json");
  const scripts = packageJson.scripts as Record<string, string>;
  for (const name of [
    "typecheck", "lint", "test", "test:coverage", "test:performance", "test:layout", "verify-release",
    "verify-community", "verify-bundle-size", "audit:high", "review", "check", "release:checksums", "release:bundle",
  ]) {
    assert.equal(typeof scripts[name], "string", `missing npm script ${name}`);
  }
  const buildIndex = scripts.review.indexOf("npm run build");
  const bundleSizeIndex = scripts.review.indexOf("npm run verify-bundle-size");
  const communityIndex = scripts.review.indexOf("npm run verify-community");
  assert.notEqual(buildIndex, -1, "review must build main.js");
  assert.notEqual(bundleSizeIndex, -1, "review must enforce the bundle budget");
  assert.notEqual(communityIndex, -1, "review must run Community verification");
  assert.ok(buildIndex < bundleSizeIndex, "review must build main.js before measuring it");
  assert.ok(buildIndex < communityIndex, "review must build main.js before Community verification scans it");
  assert.match(scripts.review, /npm run test:coverage/);
  assert.match(scripts.review, /npm run test:performance/);
  assert.match(scripts.check, /npm run test:layout/);
  assert.match(scripts["release:bundle"], /npm run check/);
  const runtimeRunner = await readFile(path.join(root, "scripts", "run-runtime-tests.mjs"), "utf8");
  assert.match(runtimeRunner, /entry\.name\.endsWith\("\.test\.ts"\)/);
  assert.match(runtimeRunner, /entry\.name !== "release\.test\.ts"/);
  assert.match(runtimeRunner, /--test-coverage-lines=80/);
  assert.match(runtimeRunner, /--test-coverage-branches=75/);
  assert.match(runtimeRunner, /--test-coverage-functions=70/);
  assert.match(runtimeRunner, /--test-coverage-include=src\/\*\*\/\*\.ts/);
  assert.doesNotMatch(runtimeRunner, /--test-coverage-include=src\/(?:model|view)\.ts/);
  const bundleVerifier = await readFile(path.join(root, "scripts", "check-bundle-size.mjs"), "utf8");
  assert.match(bundleVerifier, /main\.js/);
  assert.match(bundleVerifier, /gzipSync/);
  const layoutTest = await readFile(path.join(root, "tests", "layout", "index-row-geometry.spec.ts"), "utf8");
  assert.match(layoutTest, /readFile\(stylesPath/);
  assert.match(layoutTest, /metadata must not collide with its badges/);
  assert.match(layoutTest, /phone-width RTL at 125% text/);
  const communityVerifier = await readFile(path.join(root, "scripts", "verify-community.mjs"), "utf8");
  assert.match(communityVerifier, /readFile\(path\.join\(root, "main\.js"\)/);
  assert.match(communityVerifier, /built main\.js must not require external module/);
  assert.match(communityVerifier, /checkRuntimeSources\(sources\)/);
  assert.match(communityVerifier, /discoverRuntimeSources\(path\.join\(root, "src"\)\)/);
  const [ciWorkflow, releaseWorkflow, securityWorkflow] = await Promise.all(
    ["ci.yml", "release.yml", "security-audit.yml"].map((name) => readFile(path.join(root, ".github", "workflows", name), "utf8")),
  );
  const workflow = `${ciWorkflow}\n${releaseWorkflow}\n${securityWorkflow}`;
  const actionReferences = [...workflow.matchAll(/^[ \t]*uses:[ \t]*([^\s#]+)/gm)].map((match) => match[1]);
  assert.ok(actionReferences.length > 0, "workflows must contain pinned actions");
  for (const reference of actionReferences) assert.match(reference, /^[^@\s]+@[0-9a-f]{40}$/, `action must use a full commit SHA: ${reference}`);
  const pins = {
    setupNode: "actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0",
    upload: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2",
    download: "actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2",
  };
  const countOf = (text: string, needle: string) => text.split(needle).length - 1;
  for (const [text, setup, upload, download] of [[ciWorkflow, 1, 1, 0], [releaseWorkflow, 1, 2, 1], [securityWorkflow, 1, 0, 0]] as const) {
    assert.equal(countOf(text, pins.setupNode), setup);
    assert.equal(countOf(text, pins.upload), upload);
    assert.equal(countOf(text, pins.download), download);
  }
  assert.doesNotMatch(workflow, /setup-node@820762786026740c76f36085b0efc47a31fe5020|upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a|download-artifact@3e5f45b2cfb9172054b4087a40e8e0b5a5461e7c|# v7\.0\.0|# v8\.0\.1/);
  assert.equal((ciWorkflow.match(/^permissions:/gm) ?? []).length, 1);
  assert.equal((ciWorkflow.match(/^[ \t]+permissions:/gm) ?? []).length, 0);
  assert.match(ciWorkflow, /^permissions:\n {2}contents: read\n\nconcurrency:/m);
  assert.match(ciWorkflow, /cancel-in-progress: true/);
  assert.match(ciWorkflow, /npm run audit:high/);
  assert.match(ciWorkflow, /playwright install --with-deps chromium/);
  assert.equal((releaseWorkflow.match(/^permissions:/gm) ?? []).length, 0);
  assert.deepEqual(releaseWorkflow.match(/^ {4}permissions:\n(?:^ {6}[\w-]+: (?:read|write)\n)+/gm), [
    "    permissions:\n      contents: read\n",
    "    permissions:\n      contents: write\n      id-token: write\n      attestations: write\n",
    "    permissions:\n      contents: read\n      attestations: read\n",
  ]);
  assert.match(releaseWorkflow, /fetch-depth: 0/);
  assert.match(releaseWorkflow, /verify-tag-ancestry\.mjs/);
  assert.match(releaseWorkflow, /refs\/heads\/main:refs\/remotes\/origin\/main/);
  assert.match(releaseWorkflow, /SHA256SUMS\.txt/);
  assert.match(releaseWorkflow, /npm run audit:high/);
  assert.match(workflow, /--notes-file release-notes\.md/);
  assert.match(workflow, /GH_REPO: \$\{\{ github\.repository \}\}/);
  assert.match(workflow, /attest-build-provenance@[0-9a-f]{40}/);
  assert.match(securityWorkflow, /^ {2}schedule:/m);
  assert.match(securityWorkflow, /^ {2}workflow_dispatch:/m);
  assert.match(securityWorkflow, /^permissions:\n {2}contents: read/m);
  assert.match(securityWorkflow, /npm ci --ignore-scripts/);
  assert.match(securityWorkflow, /npm run audit:high/);
});

test("public issue intake prevents accidental private-vault disclosure", async () => {
  const template = await readFile(path.join(root, ".github", "ISSUE_TEMPLATE", "bug_report.yml"), "utf8");
  assert.match(template, /Do not attach private notes/);
  assert.match(template, /patient information/);
  assert.match(template, /copyrighted source/);
});

test("mobile-affecting pull requests require a physical-iPhone sign-off", async () => {
  const template = await readFile(path.join(root, ".github", "PULL_REQUEST_TEMPLATE.md"), "utf8");
  assert.match(template, /physical-iPhone release checklist/);
  assert.match(template, /Checklist result and tester/);
  assert.match(template, /Device \/ iOS \/ Obsidian versions/);
  assert.match(template, /Evidence or follow-up issue link/);
});

// GH57b: the after-release check is the last job of the release robot.
const checkoutPin = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1";

test("the release robot ends with a read-only job that verifies the published release", async () => {
  const workflow = await readFile(path.join(root, ".github", "workflows", "release.yml"), "utf8");
  const jobs = workflow.split("\n  verify-published:\n");
  assert.equal(jobs.length, 2, "release.yml must have exactly one verify-published job");
  const [before, job] = jobs;
  assert.ok(before.includes("\n  release:\n"), "verify-published comes after the release job");
  assert.doesNotMatch(job, /^ {2}\S/m, "verify-published must be the last job");
  assert.match(job, /^ {4}needs: release$/m);
  assert.match(job, /^ {4}permissions:\n {6}contents: read\n(?: {6}attestations: read\n)?(?! {6}\S)/m, "least permissions: read only");
  assert.doesNotMatch(job, /: write|continue-on-error|if: always\(\)|actions\/(?!checkout@)/, "no write permission, no softened failure, no extra action");
  const uses = [...job.matchAll(/^[ \t]*uses:[ \t]*(.+)$/gm)].map((match) => match[1].trim());
  assert.deepEqual(uses, [checkoutPin], "only the checkout action, pinned like the existing one");
  assert.match(job, /GH_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(job, /GH_REPO: \$\{\{ github\.repository \}\}/);
  assert.match(job, /run: node scripts\/verify-published-release\.mjs "\$GITHUB_REF_NAME"/);
  assert.doesNotMatch(job, /gh release (?:edit|delete|create|upload)|gh api[^\n]*(?:-X|--method)|git push|git tag/, "a red result must change nothing in the release");
});

test("the plugin source makes no request to the release page", async () => {
  const script = await readFile(path.join(root, "scripts", "verify-published-release.mjs"), "utf8");
  assert.match(script, /gh attestation verify|"attestation", "verify"/);
  const source = await readFile(path.join(root, "src", "update-announcement.ts"), "utf8");
  assert.doesNotMatch(source, /verify-published-release|attestation/);
});

const releaseFiles = {
  "main.js": "console.log('built');\n",
  "manifest.json": '{"id":"x","version":"1.2.3"}\n',
  "styles.css": ".a{color:red}\n",
};
const notes = "### Added\n\n- Something new.";

async function publishedCheck(t: TestContext, options: { drop?: string; extra?: boolean; corrupt?: string; body?: string; draft?: boolean; prerelease?: boolean; immutable?: boolean; failAttest?: string; badTagPage?: boolean; redirectTagPage?: boolean; dupSums?: boolean } = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "kbcc-published-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { createHash } = await import("node:crypto");
  const { createServer } = await import("node:http");
  const { mkdir, writeFile, copyFile, chmod } = await import("node:fs/promises");
  const work = path.join(dir, "work");
  const assetsDir = path.join(dir, "assets");
  await mkdir(path.join(work, "scripts"), { recursive: true });
  await mkdir(assetsDir);
  await writeFile(path.join(work, "manifest.json"), '{"version":"1.2.3"}\n');
  await writeFile(path.join(work, "CHANGELOG.md"), `# Changelog\n\n## 1.2.3\n\n${notes}\n\n## 1.2.2\n\n- Old.\n`);
  await copyFile(path.join(root, "scripts", "extract-release-notes.mjs"), path.join(work, "scripts", "extract-release-notes.mjs"));
  const sums: string[] = [];
  for (const [name, text] of Object.entries(releaseFiles)) {
    sums.push(`${createHash("sha256").update(text).digest("hex")}  ${name}`);
    await writeFile(path.join(assetsDir, name), name === options.corrupt ? `${text}tampered` : text);
  }
  if (options.dupSums) sums.push(sums[0].replace(/^[0-9a-f]{64}/, "0".repeat(64)));
  await writeFile(path.join(assetsDir, "SHA256SUMS.txt"), `${sums.join("\n")}\n`);
  const names = ["main.js", "manifest.json", "styles.css", "SHA256SUMS.txt"].filter((name) => name !== options.drop);
  if (options.extra) names.push("extra.txt");
  const release = {
    draft: options.draft ?? false,
    prerelease: options.prerelease ?? false,
    immutable: options.immutable ?? true,
    tag_name: "1.2.3",
    body: options.body ?? `${notes}\n`,
    assets: names.map((name) => ({ name })),
  };
  await writeFile(path.join(dir, "release.json"), JSON.stringify(release));
  const gh = path.join(dir, "gh");
  await writeFile(gh, `#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const args = process.argv.slice(2);
const dir = ${JSON.stringify(dir)};
fs.appendFileSync(path.join(dir, "calls.log"), args.join(" ") + "\\n");
if (args[0] === "api") { process.stdout.write(fs.readFileSync(path.join(dir, "release.json"), "utf8")); process.exit(0); }
if (args[0] === "release" && args[1] === "download") {
  const out = args[args.indexOf("--dir") + 1];
  for (const name of fs.readdirSync(path.join(dir, "assets"))) fs.copyFileSync(path.join(dir, "assets", name), path.join(out, name));
  process.exit(0);
}
if (args[0] === "attestation" && args[1] === "verify") {
  if (path.basename(args[2]) === ${JSON.stringify(options.failAttest ?? "")}) { console.error("no attestation found"); process.exit(1); }
  process.exit(0);
}
console.error("unexpected gh call: " + args.join(" ")); process.exit(2);
`);
  await chmod(gh, 0o755);
  const server = createServer((request, response) => {
    response.statusCode = !options.badTagPage && request.url === "/drbinsaad/example/releases/tag/1.2.3" ? (options.redirectTagPage ? 302 : 200) : 404;
    if (options.redirectTagPage) response.setHeader("location", "/missing");
    response.end("page");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }));
  const port = (server.address() as { port: number }).port;
  const run = (tag = "1.2.3") => new Promise<{ status: number | null; stdout: string; stderr: string }>((resolve) => {
    const child = spawn(process.execPath, [path.join(root, "scripts", "verify-published-release.mjs"), tag], {
      cwd: work,
      env: { ...process.env, GITHUB_REF_NAME: "", GITHUB_REPOSITORY: "", GH_BIN: gh, GH_REPO: "drbinsaad/example", GITHUB_SERVER_URL: `http://127.0.0.1:${port}`, RELEASE_CHECK_ATTEMPTS: "1", RELEASE_CHECK_DELAY_MS: "0" },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += String(chunk); });
    child.stderr.on("data", (chunk) => { stderr += String(chunk); });
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
  return { run, dir };
}

test("the published-release check passes when every fact matches", async (t) => {
  const { run, dir } = await publishedCheck(t);
  const result = await run();
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const calls = await readFile(path.join(dir, "calls.log"), "utf8");
  for (const name of ["main.js", "manifest.json", "styles.css", "SHA256SUMS.txt"]) assert.match(calls, new RegExp(`attestation verify \\S*${name.replace(".", "\\.")} --repo drbinsaad/example --signer-workflow drbinsaad/example/\\.github/workflows/release\\.yml --source-ref refs/tags/1\\.2\\.3 --deny-self-hosted-runners`));
});

for (const [label, options, message] of [
  ["a missing asset", { drop: "styles.css" }, /exactly these four files/],
  ["an extra asset", { extra: true }, /exactly these four files/],
  ["a changed downloaded file", { corrupt: "main.js" }, /main\.js.*SHA256SUMS\.txt/],
  ["a missing attestation", { failAttest: "styles.css" }, /attestation.*styles\.css/],
  ["notes that differ from the changelog", { body: "Edited by hand\n" }, /release notes/],
  ["a draft release", { draft: true }, /draft/],
  ["a pre-release", { prerelease: true }, /pre-release/],
  ["a release that is not immutable", { immutable: false }, /immutable/],
  ["a tag address that does not open", { badTagPage: true }, /tag address/],
  ["a tag address that only redirects", { redirectTagPage: true }, /tag address/],
  ["notes with extra leading spaces", { body: `  ${notes}\n` }, /release notes/],
  ["a repeated line in SHA256SUMS.txt", { dupSums: true }, /more than once/],
] as const) {
  test(`the published-release check fails on ${label}`, async (t) => {
    const { run } = await publishedCheck(t, options);
    const result = await run();
    assert.notEqual(result.status, 0, "must fail");
    assert.match(result.stderr, message);
  });
}

test("the published-release check requires a tag argument", async (t) => {
  const { run } = await publishedCheck(t);
  const result = await run("");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /A release tag is required/);
});
