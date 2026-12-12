import assert from "node:assert/strict";
import test from "node:test";
import EntVaultCommandCenterPlugin from "../src/main.ts";
import { migrateData } from "../src/model.ts";
import { TFile } from "./support/obsidian-stub.ts";

async function failedPlacement(trashResult: boolean | undefined): Promise<string> {
  const data = migrateData(null);
  const file = new TFile("Sample.md");
  const removed: TFile[] = [];
  // Exercise the real filing and pristine-file rollback branches with an in-memory vault.
  const plugin: EntVaultCommandCenterPlugin = Object.assign(Object.create(EntVaultCommandCenterPlugin.prototype), {
    data,
    app: {
      vault: {
        getConfig: () => "none",
        create: async (path: string) => { assert.equal(path, file.path); return file; },
        getAbstractFileByPath: (path: string) => path === file.path ? file : null,
        read: async () => "",
      },
      fileManager: { trashFile: async (target: TFile) => { removed.push(target); return trashResult; } },
    },
    validateGenericNote: () => null,
    resolveLibraryKnowledgeNoteCreationTarget: () => ({ labelFingerprint: "sample" }),
    captureNoteWriteGuard: () => () => undefined,
    captureCreationTemplateGuard: () => () => undefined,
    ensureFolder: async () => undefined,
    assignRecordToLibrary: async () => { throw new Error("sample filing failure"); },
  });
  const failure: unknown = await plugin.createKnowledgeNoteInLibrary({
    title: "Sample", folder: "", mode: "empty", templatePath: "", addToCollection: false,
  }, "reading", { headingId: "sample" }, {
    openedData: data, openedBaseId: "sample", openedDataEpoch: 0, openedExternalChangeGeneration: 0,
  }).catch((error: unknown) => error);
  assert.ok(failure instanceof Error);
  assert.deepEqual(removed, [file]);
  return failure.message;
}

for (const result of [undefined, true]) {
  test(`T49 successful rollback (${String(result)}) makes no promise about the deletion destination`, async () => {
    const message = await failedPlacement(result);
    assert.doesNotMatch(message, /trash/iu);
    assert.equal(message, "The note could not be filed under the selected Library destination (sample filing failure). The unchanged Markdown file was removed using your Obsidian deletion settings.");
  });
}

test("T49 refused trash keeps the full recovery message unchanged", async () => {
  assert.equal(await failedPlacement(false), "The note was created at Sample.md, but it could not be filed (sample filing failure). It was kept in the vault because Obsidian could not move it to the trash; use Add existing note to place it.");
});
