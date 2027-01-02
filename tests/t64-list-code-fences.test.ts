import assert from "node:assert/strict";
import test from "node:test";
import { insertAttachmentReference } from "../src/attachment.ts";
import { appendFollowUpEntry, FOLLOW_UP_START_MARKER, type FollowUpCategoryInput } from "../src/follow-up.ts";
import { rewriteTopLevelHeading } from "../src/model.ts";

// T64. Code inside a list item was misread: its closing line could count as the
// start of a new code block and hide the rest of the note from every writer.
const category: FollowUpCategoryInput = { id: "questions", label: "Questions", style: "checkbox", includeDate: false };
const append = (content: string, text: string): string => appendFollowUpEntry({ content, category, text, date: "2027-01-02" }).content;
const count = (content: string, part: string): number => content.split(part).length - 1;

const lists: Array<[string, string]> = [
  ["on the marker line", "- ```js\n  const a = 1;\n  ```"],
  ["on a numbered marker line", "1. ```\n   code\n   ```"],
  ["in the second numbered item", "1. a\n2. ```bash\n   x\n   ```"],
  ["after a wrapped list line", "1. Step one\nwrapped line\nand another\n2. ```bash\n   x\n   ```"],
  ["after a deeply indented wrapped line", "1. Step one\n        wrapped line\n2. ```bash\n   x\n   ```"],
  ["in item ten", "9. a\n10. b\n    ```\n    x\n    ```"],
  ["under a numbered item", "10. Step\n    ```\n    code\n    ```"],
  ["with a tab", "- Step\n\t```\n\tcode\n\t```"],
  ["in a nested list", "- One\n  - Two\n    - ```\n      code\n      ```"],
  ["left open when the list ends", "1. Step\n\n    ~~~\n    code"],
  ["with a shorter fence inside", "- ````\n  ```\n  code\n  ````"],
];

for (const [name, list] of lists) {
  test(`T64: Quick Append keeps one managed block around list code ${name}`, () => {
    const first = append(`# Note\n\n${list}\n\nText\n`, "First question");
    const note = `${first}\n${list}\n`;
    const second = append(note, "Second question");
    assert.equal(count(second, FOLLOW_UP_START_MARKER), 1);
    assert.equal(count(second, "First question"), 1);
    assert.equal(count(second, "Second question"), 1);
    // Everything that was there stays, byte for byte and in order.
    let at = 0;
    for (const line of note.split("\n")) {
      const found = second.indexOf(line, at);
      assert.ok(found >= 0, line);
      at = found + line.length;
    }
  });

  test(`T64: Attach finds its heading and the title is renamed after list code ${name}`, () => {
    const note = `${list}\n\n# Title\n\n## Files\n\nOld\n\n${list}\n`;
    assert.equal(
      insertAttachmentReference(note, "![[new.png]]", "heading", "", "Files"),
      // The code belongs to the section, so the link goes after it, as before.
      `${list}\n\n# Title\n\n## Files\n\nOld\n\n${list}\n![[new.png]]\n`,
    );
    assert.equal(rewriteTopLevelHeading(note, "New"), note.replace("# Title", "# New"));
  });
}

test("T64: a marker inside list code is an example, not the place for the file", () => {
  const code = "1. How to\n\n    ```\n    %% files %%\n    ```";
  assert.equal(
    insertAttachmentReference(`${code}\n\n## Files\n\n%% files %%\nEnd\n`, "![[a.png]]", "marker", "%% files %%", ""),
    `${code}\n\n## Files\n\n%% files %%\nEnd\n![[a.png]]\n`,
  );
});

test("T64: notes that were read correctly before are read the same way", () => {
  const same: string[] = [
    "Text\n\n    ```\n    indented code quoting a fence\n\n# Title\n",
    "- a\n\n          ```\n          indented code in a list\n\n# Title\n",
    "- item\n  ```\ncode at the margin\n  ```\n\n# Title\n",
    "The year was\n2024. Then\n    ``` not code\n\n# Title\n",
    "The year\nwas\n2024. Then\n    ``` not code\n\n# Title\n",
    "- a\n\nThe year was\n2024. Then\n    ``` not code\n\n# Title\n",
    "- - -\n    ```\n\n# Title\n",
    "- ``` inline ``` text\n\n# Title\n",
    "---\nlist:\n  - ```\n---\n# Title\n",
  ];
  for (const note of same) {
    assert.equal(rewriteTopLevelHeading(note, "New"), note.replace("# Title", "# New"), note);
    assert.equal(insertAttachmentReference(note, "![[a.png]]", "end", "", "").includes("![[a.png]]"), true);
  }
});

test("T64: an ordinary code block left open is still refused, also after a list", () => {
  for (const note of ["```\nopen\n", "- a\n\n```\nopen\n", "- ```\n  closed\n  ```\n~~~\nopen\n"]) {
    assert.throws(() => append(note, "Question"), /code fence is not closed/u);
    assert.throws(() => insertAttachmentReference(note, "![[a.png]]", "end", "", ""), /unclosed fenced code block/u);
  }
});
