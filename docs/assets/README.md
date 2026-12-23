# Documentation asset provenance

These assets have different evidentiary roles. Captions and reuse must preserve that distinction.

| File | Type and provenance | What it can show | What it must not imply |
| --- | --- | --- | --- |
| <code>hero.png</code> | AI-generated abstract concept artwork, 2172 × 724 pixels. It was created with OpenAI image generation on 2026-08-10 from a project-authored, text-free knowledge-card prompt and no reference image. It is not a screenshot of Obsidian or Knowledge Base Command Center. Kept for history; no longer shown on the project page. | The general idea of interconnected, organized knowledge cards. | Actual product layout, a shipped feature, real user data, or usability evidence. |
| <code>how-it-works.svg</code> | Project-authored vector diagram, hand-written SVG in this repository. It is a schematic, not a capture of any interface. | How the plugin relates to a vault: files stay in place while structure lives in plugin data, including nested collection levels. | Actual product layout, real user data, or usability evidence. |
| <code>generic-browser-desktop.png</code> | Chromium screenshot captured on 2026-09-09 at 1440 × 960 pixels from the production view renderer and stylesheet during the implementation later versioned as 0.20.0. The version was not assigned at capture time. <code>tests/browser/view-harness.ts</code> supplies a synthetic Generic base; <code>obsidian-browser.ts</code> and <code>host.css</code> supply native host helpers, theme variables, and test icons. Kept for history; no longer shown on the project page. | The implemented Generic workspace layout, scoped search, availability controls, Libraries grouping, and collapsed workspace options. | Real user notes, an Obsidian app capture, exact platform chrome/icon assets, or physical-device/VoiceOver/Sync evidence. |
| <code>workspace-desktop.png</code> | Historical real, sanitized desktop capture of the version-0.10.0 interface, cropped to the plugin workspace, 1320 × 650 pixels. Kept for history; no longer shown on the project page. | The optional ENT preset's Medications Library, tab navigation, grouped placeholder records, search field, and desktop density. | A current Generic-profile default, resolved medication notes, clinical approval, or comprehensive desktop testing. |
| <code>search-mobile.png</code> | Historical real, sanitized iPhone portrait capture of the version-0.10.0 interface, 1206 × 2622 pixels. Kept for history; no longer shown on the project page. | One portrait search state with the software keyboard visible, a live result count, compact rows, No note badges, and row action menus. | A current-build capture, a completed physical-iPhone release checklist, or verification of landscape, broad-query paging, destructive fresh-device recovery, the full touch import/export matrix, every Dynamic Type setting, or Android behavior. |
| <code>command-center-light.png</code>, <code>command-center-dark.png</code> | Real Obsidian app capture, 2300 × 2130 pixels: a 1194 × 1090 window at two pixels per CSS pixel, with the left ribbon and the empty status bar cropped. Captured on 2026-12-23 from the released Knowledge Base Command Center 0.28.2 build in the Obsidian 1.15.1 desktop app on macOS, with a made-up practice vault (invented notes, people and book titles; plain locally drawn covers). Light and dark show the same state. | The Knowledge Index with three headings and one nested group, and the tabs for Collections, Queues and a Library. | Real user notes, or device, VoiceOver or Sync testing. |
| <code>organizer-review-light.png</code>, <code>organizer-review-dark.png</code> | Real Obsidian app capture, 1120 × 860 pixels, cropped to the Organize vault notes window at one pixel per CSS pixel. Captured on 2026-12-23 from the released Knowledge Base Command Center 0.28.2 build in the Obsidian 1.15.1 desktop app on macOS, with a made-up practice vault (invented notes, people and book titles; plain locally drawn covers). Light and dark show the same state. | The review step: three notes with their before and after places, the zero-file-moves line and the Apply organization button. The change was then cancelled, not applied. | A completed or saved change, real user notes, or device, VoiceOver or Sync testing. |
| <code>library-cards-light.png</code>, <code>library-cards-dark.png</code> | Real Obsidian app capture, 1156 × 790 pixels, cropped from a 1200 × 820 window at one pixel per CSS pixel. Captured on 2026-12-23 from the released Knowledge Base Command Center 0.28.2 build in the Obsidian 1.15.1 desktop app on macOS, with a made-up practice vault (invented notes, people and book titles; plain locally drawn covers). Light and dark show the same state. | A Reading Library in Cards view: six cards, each with a cover and the author and reading_status properties. | Real books, authors or cover art, that the plugin creates or downloads covers, that Cards is the default view, or device, VoiceOver or Sync testing. |
| <code>phone-preview-light.png</code>, <code>phone-preview-dark.png</code> | Real Obsidian app capture, 780 × 1600 pixels: a 390 × 844 window at two pixels per CSS pixel, with the empty top strip cropped and a 2-pixel grey border added so the edge shows on a white page. Two headings were collapsed. Phone layout from Obsidian's own mobile emulation on a computer. Captured on 2026-12-23 from the released Knowledge Base Command Center 0.28.2 build in the Obsidian 1.15.1 desktop app on macOS, with a made-up practice vault (invented notes, people and book titles; plain locally drawn covers). Light and dark show the same state. | How the Knowledge Index lays out at phone width in the emulation. | An iPhone, iPad or Android capture, real touch, keyboard or safe-area behaviour, or any physical-device, VoiceOver or two-device Sync result; these are Unexecuted for 0.28.2. |

Since the 0.28.2 page update, <code>hero.png</code>, <code>generic-browser-desktop.png</code>, <code>workspace-desktop.png</code> and <code>search-mobile.png</code> are kept for history and are not shown on the project page; <code>how-it-works.svg</code> is shown in Getting started.

The screenshots contain no visible patient identifiers, private note bodies, credentials, local filesystem paths, or recovery data. The Generic preview uses invented research-note titles. Clinical terms visible in the historical captures are interface records, not patient information or medical advice.

These documentation assets are distributed with the repository under the
[MIT License](../../LICENSE). Obsidian names, interface elements, and trademarks
visible in real product captures remain the property of their respective
owners; this project is not endorsed by Obsidian.

## Required captions

When reused in project documentation:

- describe <code>hero.png</code> as abstract AI-generated artwork;
- label <code>how-it-works.svg</code> as a diagram rather than a screenshot;
- describe <code>generic-browser-desktop.png</code> as a production-renderer preview in a synthetic browser host, not a real Obsidian capture;
- describe the two older screenshots as historical real, sanitized version-0.10.0 captures;
- identify <code>workspace-desktop.png</code> as the optional ENT preset rather than a Generic default;
- link mobile claims to [the 0.10.0 iPhone evidence note](../release-evidence/0.10.0-iphone.md);
- describe <code>command-center</code>, <code>organizer-review</code> and <code>library-cards</code> as desktop captures from KBCC 0.28.2 with a made-up practice vault;
- caption <code>phone-preview</code> as a phone-size preview made on a computer, never as an iPhone capture; and
- never convert the existence of a screenshot into a checklist pass or broader test claim.

## Suggested alt text

- <code>hero.png</code>: “Abstract illustration of interconnected knowledge cards.”
- <code>generic-browser-desktop.png</code>: “KBCC Generic workspace production renderer showing synthetic research notes, scoped search, and workspace options.”
- <code>workspace-desktop.png</code>: “Knowledge Base Command Center desktop view showing the Medications Library.”
- <code>search-mobile.png</code>: “Knowledge Base Command Center search results above the iPhone keyboard.”
- <code>how-it-works.svg</code>: “Diagram: an unchanged vault of Markdown notes on the left, and the plugin’s own data on the right holding the index, nested collections, libraries and queues.”
- <code>command-center-light.png</code> / <code>-dark.png</code>: “Knowledge Index with three headings of practice notes and a nested group, and tabs for Collections, Queues and a Library.”
- <code>organizer-review-light.png</code> / <code>-dark.png</code>: “Organize vault notes review step showing three notes before and after, and zero files moved.”
- <code>library-cards-light.png</code> / <code>-dark.png</code>: “Reading Library in Cards view with six invented books on plain covers.”
- <code>phone-preview-light.png</code> / <code>-dark.png</code>: “Phone-size preview of the Knowledge Index, made on a computer.”

## Captions for the 0.28.2 pictures

- <code>command-center</code>: “Your notes under headings, with Collections, Queues and Libraries one tab away (made-up practice vault). KBCC 0.28.2 in Obsidian on a Mac.”
- <code>organizer-review</code>: “Review every change before you apply it. Your files do not move. KBCC 0.28.2 on a Mac, made-up practice vault.”
- <code>library-cards</code>: “A Library in Cards view. KBCC 0.28.2 on a Mac, made-up practice vault; titles, people and covers are invented.”
- <code>phone-preview</code>: “Phone-size preview made on a computer with Obsidian’s mobile emulation, not a phone capture.”

Do not replace the screenshots with generated mockups while continuing to label them as real captures.

## Reproducing the Generic preview

Run <code>npm run test:layout:install</code>, then set <code>KBCC_BROWSER_SCREENSHOT_DIR</code> to an absolute directory outside this repository and run <code>npm run test:layout</code>. The production-renderer tests capture desktop/mobile light/dark states and dialogs. <code>generic-browser-desktop.png</code> is an unchanged copy of <code>chromium-generic-desktop-light.png</code>; do not substitute a hand-written HTML recreation. Record a new capture date and candidate version whenever the image is refreshed.

## Adding more screenshots later

The page does not depend on further captures. If you do add one, put the PNG in this folder, add a provenance row above describing exactly what it shows and what it must not imply, and reference it from the README with a caption that matches that row. Never label a generated image as a real capture.
