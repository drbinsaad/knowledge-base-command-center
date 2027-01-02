/** Which lines belong to fenced code, and whether an ordinary fence is still open at the end. */
export interface MarkdownFences {
  /** True for the opening line, the content and the closing line of a fence. */
  inside: boolean[];
  unclosed: boolean;
}

const FENCE = /^(`{3,}|~{3,})(.*)$/u;
const LIST_MARKER = /^(?:[-+*]|\d{1,9}[.)])(?=[ \t]|$)/u;
const THEMATIC_BREAK = /^(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/u;

interface OpenFence {
  character: string;
  length: number;
  /** Column where the list item's own text starts; 0 for a fence outside lists. */
  column: number;
}

/** Skip spaces and tabs from `index`; a tab runs to the next column divisible by four. */
function skipIndent(text: string, index: number, column: number): { index: number; column: number } {
  let at = index;
  let width = column;
  for (; text[at] === " " || text[at] === "\t"; at += 1) width += text[at] === "\t" ? 4 - (width % 4) : 1;
  return { index: at, column: width };
}

function openingFence(text: string, column: number): OpenFence | null {
  const match = FENCE.exec(text);
  const run = match?.[1];
  // A backtick fence's info string cannot contain a backtick.
  if (!run || (run.startsWith("`") && (match[2] ?? "").includes("`"))) return null;
  return { character: run[0] ?? "", length: run.length, column };
}

function closesFence(text: string, fence: OpenFence): boolean {
  const run = /^(`{3,}|~{3,})[ \t]*$/u.exec(text)?.[1];
  return run !== undefined && run[0] === fence.character && run.length >= fence.length;
}

/**
 * Find fenced code for the writers that insert into or rewrite a note.
 * A fence may be indented by at most three columns. Inside a list item that is
 * counted from the item's own text, and the fence may start on the marker line
 * ("- ```"); it ends with its closing line or where the item ends.
 * Lines before `bodyStart` (frontmatter) are never read.
 */
export function findMarkdownFences(lines: readonly string[], bodyStart: number): MarkdownFences {
  const inside = lines.map(() => false);
  /** Text columns of the open list items, outermost first. */
  let items: number[] = [];
  let fence: OpenFence | null = null;
  /** Where an open paragraph started. Its wrapped lines may sit outside its list item. */
  let paragraph: "none" | "margin" | "item" = "none";
  for (let index = bodyStart; index < lines.length; index += 1) {
    const text = lines[index] ?? "";
    const indent = skipIndent(text, 0, 0);
    const rest = text.slice(indent.index);
    if (fence) {
      if (!rest || indent.column >= fence.column) {
        inside[index] = true;
        if (indent.column - fence.column <= 3 && closesFence(rest, fence)) fence = null;
        continue;
      }
      fence = null; // The list item ended, and its code with it.
    }
    if (!rest) {
      paragraph = "none";
      continue;
    }
    // A fence this close to the margin needs no list to be one.
    const ordinary = indent.column <= 3 ? openingFence(rest, 0) : null;
    if (ordinary) {
      inside[index] = true;
      fence = ordinary;
      items = items.filter((column) => column <= indent.column);
      paragraph = "none";
      continue;
    }
    items = items.filter((column) => column <= indent.column);
    let base = items[items.length - 1] ?? 0;
    let at = indent;
    let content = rest;
    while (at.column - base <= 3) {
      if (items.length > 0) {
        fence = openingFence(content, base);
        if (fence) break;
      }
      const marker = THEMATIC_BREAK.test(content) ? undefined : LIST_MARKER.exec(content)?.[0];
      // Only a list that starts with 1 may interrupt a paragraph: "… in\n2024. Then".
      if (!marker) break;
      const interrupts = paragraph === "margin" && items.length === 0;
      if (interrupts && (content.length === marker.length || (/^\d/u.test(marker) && Number.parseInt(marker, 10) !== 1))) break;
      const afterMarker = at.column + marker.length;
      const next = skipIndent(text, at.index + marker.length, afterMarker);
      content = text.slice(next.index);
      // Five or more columns after the marker: the item holds indented code.
      base = !content || next.column - afterMarker > 4 ? afterMarker + 1 : next.column;
      items.push(base);
      at = next;
      paragraph = "none";
      if (!content) break;
    }
    if (fence) inside[index] = true;
    if (fence || !content || /^#{1,6}(?:[ \t]|$)/u.test(content) || THEMATIC_BREAK.test(content)) paragraph = "none";
    else if (paragraph === "none") paragraph = at.column - base > 3 ? "none" : items.length > 0 ? "item" : "margin";
  }
  // Text added at the margin ends a list item's fence, so only an ordinary one stays open.
  return { inside, unclosed: fence !== null && fence.column === 0 };
}
