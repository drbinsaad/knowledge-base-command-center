import { readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const budgets = [
  // Collections workflow + staged creation/Undo, scoped search, write guards,
  // and saved-note recovery add about 18 kB raw / 4.4 kB gzip over 0.23.1.
  // No runtime dependencies, image assets, or network capabilities are added.
  // Multi-file attachments with any-type preview/link choice and pre-copy
  // checks add about 3.7 kB raw / 1.5 kB gzip over 0.24.0 (1,222,306 raw /
  // 321,154 gzip). Plain-language messages, command names, and the Run setup
  // again command add about 1.6 kB raw / 0.5 kB gzip on top of that. The
  // curated 0.25.0 What's new text adds about 1.2 kB raw / 0.45 kB gzip.
  // 0.26.0 adds the cache-only attachment projection, bounded/persisted divider,
  // accessible panel actions and compact disclosures. The initial integrated
  // candidate adds ~15.7 kB raw / 4.1 kB gzip over 0.25.1 (1,229,742 /
  // 323,923). Keep bounded feature headroom, no new runtime dependencies.
  // 0.26.1's reviewed backup, draft-preservation and lifecycle safeguards plus
  // curated release news add 3,530 raw / 1,107 gzip bytes over 0.26.0.
  // The tested build is 1,249,993 raw / 329,622 gzip. The maintainer directed
  // publication after the 122-byte gzip overrun and this bounded adjustment
  // were disclosed; keep 1,007 raw / 378 gzip bytes of headroom.
  // 0.27.0 adds kept-copy preview/restore, bound recovery/history checks and
  // the reviewed setup, attachment, interaction and measured-work fixes.
  // Final Node 22 build: 1,301,829 raw / 344,174 gzip, an increase of
  // 51,836 raw / 14,552 gzip over 0.26.1, with no added runtime dependencies.
  // Preserve the reviewed guards; allow 1,171 raw / 826 gzip bytes headroom.
  // The one-tab-per-open-note fix adds 362 raw bytes (1,303,147), 147 over
  // the previous 1,303,000 raw budget. Owner decision, 11 Dec 2026: raw
  // budget 1,310,000. The gzip budget is unchanged.
  { file: "main.js", raw: 1_310_000, gzip: 345_000 },
  // Touch-sized membership choices/actions and tablet wrapping add ~1.6 kB raw.
  // Compact disclosures, attachment rows and resizing add ~6 kB raw / 1 kB
  // gzip over 0.25.1 (162,088 / 22,375), including safe touch/focus states.
  { file: "styles.css", raw: 170_000, gzip: 23_700 },
];

for (const budget of budgets) {
  const info = await stat(budget.file);
  if (!info.isFile() || info.size === 0) throw new Error(`${budget.file} is missing or empty; run npm run build first.`);
  const gzipBytes = gzipSync(await readFile(budget.file), { level: 9 }).byteLength;
  if (info.size > budget.raw) throw new Error(`${budget.file} is ${info.size} bytes; raw budget is ${budget.raw} bytes.`);
  if (gzipBytes > budget.gzip) throw new Error(`${budget.file} is ${gzipBytes} gzip bytes; gzip budget is ${budget.gzip} bytes.`);
  process.stdout.write(`${budget.file}: ${info.size}/${budget.raw} raw bytes, ${gzipBytes}/${budget.gzip} gzip bytes.\n`);
}
