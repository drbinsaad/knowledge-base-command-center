import { spawnSync } from "node:child_process";
import process from "node:process";

const tag = process.env.GITHUB_REF_NAME || process.argv[2];
const mainReference = process.argv[3] || "refs/remotes/origin/main";
if (!tag) throw new Error("A release tag is required through GITHUB_REF_NAME or the first argument.");

function git(arguments_) {
  const result = spawnSync("git", arguments_, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const stderr = result.stderr?.trim();
  if (result.error) throw new Error(stderr || result.error.message);
  return { status: result.status, output: result.stdout.trim(), details: stderr ? `\n${stderr}` : "" };
}

function resolveCommit(reference) {
  const resolved = git(["rev-parse", "--verify", "--quiet", "--end-of-options", `${reference}^{commit}`]);
  if (resolved.status !== 0 || !resolved.output) throw new Error(`Unable to resolve ${reference} to a commit.${resolved.details}`);
  return resolved.output;
}

const commit = resolveCommit(`refs/tags/${tag}`);
const mainCommit = resolveCommit(mainReference);
if (commit !== mainCommit) {
  const ancestry = git(["merge-base", "--is-ancestor", commit, mainCommit]);
  if (ancestry.status === 1) throw new Error(`Release tag ${tag} points to ${commit}, which is not reachable from ${mainReference}.${ancestry.details}`);
  if (ancestry.status !== 0) throw new Error(`Unable to verify ${tag} against ${mainReference}.${ancestry.details}`);
  throw new Error(`Release tag ${tag} points to ${commit}, which is an older commit of ${mainReference}; a release tag must point at the newest ${mainReference} commit ${mainCommit}.`);
}
process.stdout.write(`Verified ${tag} commit ${commit} equals ${mainReference}.\n`);
