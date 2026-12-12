// After-release check, run by the release robot only (never by the plugin).
// It reads the published release and reports red or green. It changes nothing:
// no release, tag, asset or setting is created, edited or deleted.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import http from "node:http";
import https from "node:https";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const tag = process.argv[2] || process.env.GITHUB_REF_NAME;
if (!tag) {
  process.stderr.write("A release tag is required: pass it as the first argument or set GITHUB_REF_NAME.\n");
  process.exit(1);
}
const repo = process.env.GH_REPO || process.env.GITHUB_REPOSITORY;
if (!repo) {
  process.stderr.write("GH_REPO (owner/name) is required.\n");
  process.exit(1);
}
const gh = process.env.GH_BIN || "gh";
const server = (process.env.GITHUB_SERVER_URL || "https://github.com").replace(/\/+$/, "");
const attempts = Math.max(1, Number(process.env.RELEASE_CHECK_ATTEMPTS ?? 3));
const delayMs = Math.max(0, Number(process.env.RELEASE_CHECK_DELAY_MS ?? 15000));
const expectedAssets = ["SHA256SUMS.txt", "main.js", "manifest.json", "styles.css"];

class CheckFailed extends Error {}
const fail = (message) => {
  throw new CheckFailed(message);
};
// GitHub can need a few seconds to show a new release or attestation, so each read is retried.
async function retry(label, action) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await action();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(delayMs);
    }
  }
  fail(`${label}: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
}
const run = (args, options = {}) => execFileSync(gh, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...options });
// Only line endings and one final newline are ignored: any other difference is a red result.
const normalize = (text) => String(text).replace(/\r\n/g, "\n").replace(/\n$/, "");

try {
  // 1. The tag address opens.
  const tagUrl = `${server}/${repo}/releases/tag/${encodeURIComponent(tag)}`;
  await retry(`tag address ${tagUrl} did not open`, async () => {
    const status = await new Promise((resolve, reject) => {
      const client = tagUrl.startsWith("https:") ? https : http;
      client.get(tagUrl, { agent: false }, (response) => { response.resume(); resolve(response.statusCode ?? 0); }).on("error", reject);
    });
    if (status !== 200) throw new Error(`HTTP ${status}`);
  });

  // 2. Release facts: published, final, immutable, exactly four files.
  const release = await retry("could not read the release", async () => JSON.parse(run(["api", `repos/${repo}/releases/tags/${encodeURIComponent(tag)}`])));
  if (release.draft !== false) fail("the release is still a draft.");
  if (release.prerelease !== false) fail("the release is marked as a pre-release.");
  if (release.immutable !== true) fail("the release is not marked immutable.");
  const names = (release.assets ?? []).map((asset) => asset.name).sort();
  if (JSON.stringify(names) !== JSON.stringify(expectedAssets)) {
    fail(`the release must have exactly these four files (${expectedAssets.join(", ")}) but has: ${names.join(", ") || "none"}.`);
  }

  // 3. Release notes equal the changelog extract.
  const extract = fileURLToPath(new URL("./extract-release-notes.mjs", import.meta.url));
  let expectedNotes;
  try {
    expectedNotes = execFileSync(process.execPath, [extract, tag], { encoding: "utf8" });
  } catch (error) {
    fail(`could not extract the release notes from CHANGELOG.md: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (normalize(release.body ?? "") !== normalize(expectedNotes)) fail("the release notes differ from the CHANGELOG.md extract.");

  // 4. Download, compare with SHA256SUMS.txt, verify the attestation of all four.
  const dir = await mkdtemp(path.join(os.tmpdir(), "kbcc-published-"));
  try {
    await retry("could not download the release files", async () => run(["release", "download", tag, "--repo", repo, "--dir", dir, "--clobber"]));
    const present = (await readdir(dir)).sort();
    if (JSON.stringify(present) !== JSON.stringify(expectedAssets)) fail(`downloaded files are ${present.join(", ")}.`);
    const sums = new Map();
    for (const line of (await readFile(path.join(dir, "SHA256SUMS.txt"), "utf8")).split("\n")) {
      if (!line.trim()) continue;
      const match = /^([0-9a-f]{64}) [ *](\S+)$/.exec(line.trim());
      if (!match) fail(`SHA256SUMS.txt has a line that is not "<sha256>  <file>": ${line}`);
      if (sums.has(match[2])) fail(`SHA256SUMS.txt lists ${match[2]} more than once.`);
      sums.set(match[2], match[1]);
    }
    if (sums.size !== 3) fail(`SHA256SUMS.txt must list exactly main.js, manifest.json and styles.css but lists ${[...sums.keys()].join(", ")}.`);
    for (const name of ["main.js", "manifest.json", "styles.css"]) {
      const digest = createHash("sha256").update(await readFile(path.join(dir, name))).digest("hex");
      if (sums.get(name) !== digest) fail(`${name} does not match SHA256SUMS.txt.`);
    }
    for (const name of expectedAssets) {
      await retry(`attestation of ${name} did not verify`, async () => run(["attestation", "verify", path.join(dir, name), "--repo", repo, "--signer-workflow", `${repo}/.github/workflows/release.yml`, "--source-ref", `refs/tags/${tag}`, "--deny-self-hosted-runners"]));
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  process.stdout.write(`After-release check passed for ${tag}: tag address opens, four files, checksums match, four attestations verify, notes match the changelog, not a draft, not a pre-release, immutable.\n`);
} catch (error) {
  if (!(error instanceof CheckFailed)) throw error;
  process.stderr.write(`::error::After-release check failed for ${tag}: ${error.message}\n`);
  process.exitCode = 1;
}
