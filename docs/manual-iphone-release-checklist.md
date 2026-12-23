# Manual real-iPhone release checklist

Complete this checklist on a physical iPhone before tagging a release that changes search, navigation, modals, import/export, Sync handling, or mobile styles. Simulator and automated DOM results may accompany this record but do not replace it.

All per-release device records are in [release-evidence/](release-evidence/). Each publishing authorization is specific to one candidate and does not reuse an earlier waiver.

## 0.28.2 Saving when a Sync update arrives

Status: **Unverified — not executed on a physical iPhone or iPad.** Publication of 0.28.2 depends on a maintainer-authorized waiver for 0.28.2 only, recorded in the [0.28.2 evidence](release-evidence/0.28.2-iphone.md). Automated checks and checks in the Obsidian desktop app on macOS supplement, but do not execute, these physical rows. No earlier waiver is reused.

Use a synthetic vault only, with KBCC 0.28.2 on both devices.

1. On two devices with Obsidian Sync, edit different knowledge bases at the same time. Verify both edits are on both devices after Sync settles, and after both apps are restarted.
2. Edit the same knowledge base on both devices at the same time. Verify both devices settle on one version, the other version is in a private conflict backup, and a message says so.
3. Take one device offline, edit on both, reconnect. Verify no edit disappears without a message or a private backup, and that an edit KBCC refuses can be made again.
4. Close Obsidian straight after an edit on iPhone and iPad and reopen it. Verify the edit is there, or a message or private backup explains it.
5. Verify ordinary edits on iPhone and iPad save without a refusal, an extra copy or a new message.
6. Verify the new messages can be read with VoiceOver, large text and right-to-left text.
7. Upgrade from 0.28.1 and verify four highlights, reachable actions, no replay after reload and exactly https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.28.2 in What's new.

All physical rows remain **Unexecuted**. This is not a physical-device Pass.

## Historical 0.28.1 Phone layout, saving, right-to-left paths and wording

Status: **Maintainer-authorized waiver for 0.28.1 only — Unverified — not executed on a physical iPhone, iPad or folding phone.** On 13 December 2026 the maintainer authorized publication of 0.28.1, naming the scope and waiving the untested physical checks for 0.28.1 only; the exact words are in the [0.28.1 evidence](release-evidence/0.28.1-iphone.md). Automated checks in emulated phone, folded-phone and tablet sizes supplement, but do not execute, these physical rows. No earlier waiver is reused.

1. On iPhone, open **Organize this note** and verify the close button sits below the status bar and can be tapped, the window has one frame, and an Arabic note title starts from the right with its folder and name in order.
2. On iPhone and on a folding phone, folded and unfolded, open Manage index, the Export / import center, Multi-base portfolio transfer, Creation defaults, Manage knowledge bases, New knowledge base, Manage libraries, the ENT clinical topic form and Review legacy index source. Verify no footer covers a field, a button or text, nothing scrolls sideways, tabs and icons can be tapped, and "Delete permanently" fits its button.
3. Verify paths that mix Arabic and English folder names keep their folder order in pickers, previews and details, and that counts, "Quick append", "Linked index folders" and **Keep where it is now** read as written in the changelog.
4. Start **Create note** and **Quick append** and verify the close X is dimmed while the save runs. Verify Cancel has one look in Attach file, Creation defaults, Export / import and Portfolio transfer, and that rows without a note show a dashed edge.
5. With no room left in the device's storage for Obsidian, verify the ENT clinical preset's proposal promotion and canonical placement are refused before the note moves, and that an edit whose save cannot be confirmed is undone on screen with a message. Use a synthetic vault only.
6. Verify VoiceOver, native keyboard, large text, safe areas, RTL, orientation and touch target usability on physical iPhone/iPad, and with two devices that after a save that could not be confirmed no repair write lands on a data file that arrived through Sync. The known limit in the changelog, for a file that arrives just as a save finishes, still applies.
7. Upgrade from 0.28.0 and verify four highlights, reachable actions, no replay after reload and exactly https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.28.1 in What's new.

All physical rows remain **Unexecuted**. This is not a physical-device Pass.

## Historical 0.28.0 Ways into KBCC, opening notes, phone layout, imports and settings

Status: **Maintainer-authorized waiver for 0.28.0 only — Unverified — not executed on a physical iPhone or iPad.** On 11 December 2026 the maintainer authorized publication of 0.28.0, naming the scope and waiving the untested physical checks for 0.28.0 only; the exact words are in the [0.28.0 evidence](release-evidence/0.28.0-iphone.md). Automated checks and Mac-app checks supplement, but do not execute, these physical rows. No earlier waiver is reused.

1. On iPhone and iPad, open KBCC with an Apple Shortcut that uses `obsidian://kbcc-open`, and verify one KBCC tab comes to the front. Run **Open inbox** and **Open index** from the mobile toolbar and verify every KBCC toolbar command shows an icon.
2. Turn on **New tab buttons**, open a New tab and verify **Knowledge base** and **Quick entry** work; turn it off and verify the buttons are gone. Turn on **Short command names** and verify the command list shows KBCC commands with the short "KBCC" prefix (a long command name can still take two lines); turn it off. Verify the tab title reads KBCC.
3. Open a note that is already open and verify its own tab comes to the front, with New tab, Last note tab and Vertical split. Create a note with **Add to collection** ticked and verify the note opens after the picker is finished.
4. In portrait and landscape, verify the list uses the full width with long titles, no blank band above the bottom bar, and that a double-tap on a title does not activate anything in the details page.
5. Start an import and verify its dialog cannot be dismissed by swipe or outside tap until the import finishes. Type in a KBCC settings box, send Obsidian to the background at once, reopen it and verify the text is kept.
6. Verify VoiceOver, native keyboard, large text, safe areas, RTL, orientation and touch target usability on physical iPhone/iPad, and that the two per-device settings are not carried to a second device by Sync.
7. Upgrade from 0.27.3 and verify four highlights, reachable actions, no replay after reload and exactly https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.28.0 in What's new.

All physical rows remain **Unexecuted**. This is not a physical-device Pass.

## Historical 0.27.3 Note opening and damaged data file

Status: **Maintainer-authorized waiver for 0.27.3 only — Unverified — not executed on a physical iPhone or iPad.** On 11 December 2026 the maintainer wrote **“Publish 0.27.3”**, naming the scope and stating that physical iPhone/iPad testing, VoiceOver and two-device Sync stay untested. Automated checks and Mac-app checks supplement, but do not execute, these physical rows. See the [0.27.3 evidence](release-evidence/0.27.3-iphone.md). No earlier waiver is reused.

1. On iPhone and iPad, show the Command Center, open a note from a Command Center window such as Manage index, and verify the note comes to the front with both New tab and Last note tab opening.
2. With a damaged plugin data file and an automatic backup present, start the plugin and verify the organization is restored and a dated copy of the damaged file is kept. Use a synthetic vault only.
3. With a damaged plugin data file and no usable backup, verify the plugin stays read-only with a message, writes nothing over the damaged file and keeps a dated copy.
4. Verify Sync, read-only and newer-data protection across two devices after a restore from the automatic backup, including delayed delivery and restart.
5. Verify VoiceOver, native keyboard, large text, safe areas, RTL, orientation and touch target usability on physical iPhone/iPad.
6. Upgrade from 0.27.2 and verify two highlights, reachable actions, no replay after reload and exactly https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.27.3 in What's new.

All physical rows remain **Unexecuted**. This is not a physical-device Pass.

## Historical 0.27.2 Settings saving

Status: **Maintainer-authorized waiver for 0.27.2 only — Unverified — not executed on a physical iPhone or iPad.** On 29 November 2026 the maintainer replied **“Publish 0.27.2”** to the explicit 0.27.2 release question covering physical iPhone/iPad, VoiceOver, native touch/keyboard and controlled two-device Sync limitations. Automated checks supplement, but do not execute, these physical rows. See the [0.27.2 evidence](release-evidence/0.27.2-iphone.md). No earlier waiver is reused.

1. On iPhone and iPad, type into a Settings text field and, before leaving it, turn the plugin off or update it. After the plugin starts again, the typed value is kept.
2. After the plugin has stopped, a further save request is refused and no data is written.
3. Verify Sync, read-only and newer-data protection across two devices while a Settings draft is saved at shutdown, including delayed delivery and restart.
4. Verify VoiceOver, native keyboard, large text, safe areas, RTL, orientation and touch target usability on physical iPhone/iPad.
5. Upgrade from 0.27.1 and verify two highlights, reachable actions, no replay after reload and exactly https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.27.2 in What's new.

All physical rows remain **Unexecuted**. This is not a physical-device Pass.

## Historical 0.27.1 Note opening and recovery

Status: **Maintainer-authorized waiver for 0.27.1 only — Unverified — not executed on a physical iPhone or iPad.** On 26 November 2026 the maintainer replied **“Publish”** to the explicit 0.27.1 release question covering physical iPhone/iPad, VoiceOver, native touch/keyboard and controlled two-device Sync limitations. Desktop Obsidian and mobile-emulation checks supplement, but do not execute, these physical rows. See the [0.27.1 evidence](release-evidence/0.27.1-iphone.md). No earlier waiver is reused.

1. With Obsidian's focus-new-tab preference off, open an indexed note from details using all three plugin opening preferences. Verify foreground, intended tab/split destination and Return restoring selection, search and scroll; repeat after restart.
2. Open notes through Index Manager, nested Taxonomy Health and saved-note recovery. Success uncovers the intended note; a failed open keeps the dialog retryable.
3. Use the native file picker and all attachment placements. During copying, attempt Escape, close, Cancel and backdrop dismissal. After insertion failure, verify persistent copied paths, no duplicate batch submission and reachable Close above the software keyboard.
4. Exercise proposal/canonical creation failures before and after the file write. After a successful write, recovery must identify the saved file instead of offering duplicate creation.
5. On wide-tablet split view, resize using touch/Pencil/trackpad without starting workspace navigation. Ordinary scrolling/swipes and keyboard resizing remain usable.
6. Verify Sync refresh alongside local edits and future-data read-only protection across two devices, including delayed delivery and restart. Preserve synthetic Undo history and recovery journals.
7. Verify VoiceOver, native keyboard, large text, safe areas, RTL, orientation and touch target usability on physical iPhone/iPad.
8. Upgrade from 0.27.0 and verify four highlights, reachable actions, no replay after reload and exactly https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.27.1 in What's new.

All physical rows remain **Unexecuted**. This is not a physical-device Pass.

## Historical 0.27.0 Recovery and workflow reliability

Status: **Maintainer-authorized waiver for 0.27.0 only — Unverified — not executed on a physical iPhone or iPad.** The maintainer directly instructed **“Publish”** after the candidate-specific testing limits and documented size increase were disclosed. Native desktop workflows, physical-device checks and controlled two-device Sync remain unverified, not passed. Browser emulation does not execute these rows. See the [0.27.0 evidence](release-evidence/0.27.0-iphone.md) for the exact decision; no earlier authorization is reused.

1. Review kept copies in portrait/landscape and wide-tablet Split View: discover and explicitly choose supported copies, inspect long names, change base choice, cancel during load, and verify malformed/oversize/foreign copies cannot restore. Restore one base as new; the original base and source file stay unchanged. Open the new base separately. Repeat read-only and stale-review cases.
2. Re-run Generic setup with an Inbox change and affected synthetic notes. Review the effects, cancel back to the retained draft, apply once and use organization Undo. Change the base or reviewed input before Apply and confirm refusal without partial plugin-data changes.
3. Create a note with root/Unicode destinations and invalid hidden/empty names. Confirm destination and field feedback, and that rejected names create nothing. Separately verify Inbox/Index/Library placement; a storage folder alone does not imply Index membership.
4. Attach mixed files with Cursor, end/heading and each storage policy. Switch away from the owning editor before copying; verify correction/retry. Simulate a later insertion failure after copied files exist and confirm persistent paths, no duplicate batch retry and usable Close. Check long paths and the native file picker above the software keyboard.
5. Test repeated filenames, case/Unicode-equivalent siblings and a destination race without overwriting an existing attachment. Open an existing non-Markdown attachment and confirm the new-tab policy and return behavior. Device-specific handlers are reported separately.
6. Link/unlink imported entries and choose add-separately. Verify effects preview, retained identities, notes unchanged, stale-review refusal and Undo in the affected bases. Exercise existing Collection create/add/organize routes.
7. Use touch/Pencil/trackpad moves through harmless refresh and changed-destination cases; compose text in filters; check selection, page and focus in the custom Bases view. Verify covers and attachment expansion with long/mixed-direction labels.
8. Check native keyboard/software keyboard, VoiceOver, large text, safe areas, RTL, orientation and 44-point controls on physical iPhone/iPad. Use pop-out/windows only where actually supported; browser viewports do not execute this row.
9. Controlled two-device Sync/restart: organization arrives independently of note files; no-op reload preserves valid drafts; changed shared state invalidates stale reviews/history safely; supported old local histories reset with notice without changing notes or organization. Use synthetic recovery/rename fixtures for interrupted-operation checks.
10. Upgrade once and verify exactly https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.27.0 in What's new, four highlights, reachable actions and no replay after reload.
11. Check the three Undo commands: **Undo last organizer batch (all affected bases)**, **Undo last organization change in this base**, and **Quick append: Undo last note append**. Review Index removal and placement reset, then verify the stated effects and applicable Undo.

## Historical 0.26.1 Safety and reliability fixes

Status: **Maintainer-authorized waiver — Unverified — Unexecuted on a physical iPhone or iPad.** The owner directed publication of 0.26.1 after the remaining physical-device and two-device Sync limitations were disclosed; see the exact instruction and context in the [0.26.1 evidence](release-evidence/0.26.1-iphone.md). This is not a physical-device Pass, and no earlier waiver is reused. Automated Chromium/WebKit tests do not execute these rows.

Use a disposable synthetic vault and record exact asset checksums, device/OS/Obsidian versions and input method before executing these checks:

1. With plugin data missing at startup and a readable, recognized `data.json.bak` present, confirm one notice names the kept `data.json.bak-kept-<timestamp>` copy and that the backup bytes are unchanged after the first edit. With an unreadable backup, organization stays read-only.
2. Open **Sync & recovery** and confirm the always-visible text says organization is stored in plugin data, not notes, and names Settings → Sync → Vault configuration sync → Active community plugin list and Installed community plugin list; the "Last time plugin data changed outside this session" fact is shown without interpretation.
3. Type into Quick Append and a Library editor, let an unchanged Sync reload settle, then save: the text is saved. A real knowledge-base change is still refused.
4. On a wide iPad with split view enabled, check 44-point row menus, disclosures, rows, header buttons, Undo/Pin, related notes and the resize bar with touch, Pencil and trackpad; heading levels stay indented; detail labels are readable in light and dark themes.
5. Press Enter twice quickly in a name or confirmation dialog: the action runs once.
6. Upgrade once and verify news links exactly to https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.26.1.

All physical-device and controlled two-device Sync checks for 0.26.1 are **Unexecuted** unless this section is later updated with exact device evidence.

## Historical 0.26.0 Workspace space and attachments

Status: **Maintainer-authorized waiver — Unverified — not executed on a physical iPhone or iPad.** After the screenshot/code review and device-test limitation were disclosed, the maintainer instructed implementation, testing and publication unattended. The [0.26.0 evidence](release-evidence/0.26.0-iphone.md) records this candidate-specific instruction; it is not a physical-device Pass.

1. Verify the unchanged phone/full-width tablet default, fixed detail header, native keyboard and safe areas, orientation changes, large text, RTL and VoiceOver.
2. On a wide iPad explicitly enable split view, resize using touch/Pencil/trackpad and accessible controls, expand/hide/reset, and return to full-width browsing. Selection, filters, scroll and focus must survive.
3. Open local attachments linked in body text, embeds and properties; check missing/late-synced files, renamed files, long filenames and opening in the device's supported handler.
4. Verify per-device width preferences stay independent through controlled two-device Sync and restart; ordinary notes and organization remain unchanged.
5. Upgrade once and verify news links exactly to https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.26.0.

All physical checks remain **Unexecuted**. Automated Chromium/WebKit tests do not execute these rows.

## Historical 0.25.1 Readable record details

Status: **Maintainer-authorized waiver — Unverified — not executed on a physical iPhone or iPad.** After the implemented fix, automated checks, native desktop smoke result, and remaining physical-device gap were disclosed, the maintainer directed **Publish**. The [0.25.1 evidence](release-evidence/0.25.1-iphone.md) records this fresh authorization; it is not a device Pass or reuse of the 0.25.0 waiver.

Use synthetic notes and record exact asset checksums, device/OS/Obsidian versions and input method before executing these checks:

1. Open a record containing long spaced, unbroken and Arabic/mixed-direction linked-note titles, backlink filenames and IDs. Confirm complete readable rows, vertical-only content scrolling and a fixed detail header in phone/tablet portrait, landscape and Split View.
2. Follow a long-title note and return; verify its full detail heading, exact selection, list position and keyboard focus. Open an external backlink and confirm the intended note opens. Check 44-point touch targets, VoiceOver and large text with native safe areas and software/hardware keyboards.
3. Verify one-time update news and the exact release URL after publication: `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.25.1`.

All physical-device and controlled two-device Sync checks remain **Unexecuted**. Browser and Mac Obsidian results do not execute these rows.

## Historical 0.25.0 Attachments, setup and plain language

Status: **Maintainer-authorized waiver — Unverified — not executed on a physical iPhone or iPad.** The maintainer directed **publish** without device testing. The [0.25.0 evidence](release-evidence/0.25.0-iphone.md) is candidate-specific and does not mark any physical check as Pass.

When checks are run later, use a disposable synthetic vault and record exact asset checksums, device/OS/Obsidian versions and input method:

1. Run Attach file to current note… and choose several files of mixed types (PDF, image, audio, Word, PowerPoint) from Files and Photos. Confirm the file list, Show in note choices, embedded previews of PDF/image/audio/video, links for other types, and that all links arrive together in order.
2. Confirm the renamed commands in the Command palette and on an existing mobile toolbar entry, and that Run setup again… opens the wizard for a Generic knowledge base.
3. Verify one-time update news and the exact release URL after publication: `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.25.0`.

## 0.24.0 Collections and workflow reliability

Status: **Maintainer-authorized waiver — Unverified — not executed on a physical iPhone or iPad.** The maintainer directed **publish** after the remaining device and controlled two-device Sync gap was disclosed. The [fresh 0.24.0 evidence](release-evidence/0.24.0-iphone.md) is candidate-specific and does not mark any physical check as Pass.

Use a disposable synthetic vault and the [active smoke record](release-evidence/next-release-smoke.md). Record exact asset checksums, device/OS/Obsidian versions, input method and Sync provider before running these checks:

1. Create a collection from the visible My Collections action, global Add menu and existing destination picker. Add notes to populated/collapsed collections and nested subheadings; verify full destination breadcrumbs and unchanged Markdown.
2. Organize an open note using searchable membership checkboxes and inline new collections/subheadings. Cancel creates nothing; Review → Save commits the structure and membership atomically. Collection-only edits preserve existing Index/Library placement. Unchanged reviews close with Done.
3. Undo/Redo the whole change, restart and confirm persisted organization. Change a destination or rename a selected note before Save; the stale review must be refused without partial changes.
4. Search a collection with nested members, add filters, open a note and Return to KBCC. Save/import the search and confirm it never silently broadens. Update both devices to 0.24.0 before editing format-17 data; confirm old builds protect it read-only. Test rollback only with matching older assets and complete pre-upgrade organization data.
5. Exercise note creation, saved-but-unfiled recovery, Quick Append, templates and attachments in synthetic fixtures. A filing retry must not create a second note; failed writes preserve the draft.
6. Repeat phone/tablet portrait, landscape and Split View with software and hardware keyboards, native safe areas, VoiceOver, large text and Arabic/RTL. Verify reachable sticky controls, 44-point actions, footer scrolling, List/Cards/local covers and touch arrangement.
7. In a controlled device pair, test delayed delivery, restart, concurrent organization changes and stale-save protection. The recovery center reports local observations, not remote Sync completion.
8. Verify one-time update news and the exact release URL after publication: `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.24.0`.

All these physical-device and controlled Sync checks remain **Unexecuted**. Automated browser geometry and Mac Obsidian emulation do not execute them. Earlier sections below are historical, not current sign-off.

## Historical 0.23.1 cover setup, diagnostics and persistent Save

Status: **Maintainer-authorized waiver — Unverified — not executed on a physical iPhone or iPad.** After the tested cover update and its remaining physical-device gap were disclosed, the maintainer explicitly approved publishing this update. The [fresh 0.23.1 record](release-evidence/0.23.1-iphone.md) applies only to this candidate. It does not reuse the 0.23.0 waiver or mark any device check as Pass. Online covers remain excluded; no online-cover review or approval is added.

Use a disposable synthetic vault and the active [0.23.1 device and Sync smoke record](release-evidence/next-release-smoke.md). Before executing a row, record exact candidate asset hashes, date, device/OS/Obsidian versions, input method and Sync provider where relevant. All rows below remain **Unexecuted**; simulated viewport and desktop Chromium/WebKit results are not physical-device results. Final versioned gate results belong in the separate evidence record, not an assumed checklist pass.

| Flow | Physical-device check | Result |
| --- | --- | --- |
| Cover-property capitalization | Verify exact `cover` takes priority over `Cover`, including an empty exact value. A unique case variant works only when exact is absent; multiple variants require an exact choice. Unrelated visible metadata keeps exact matching. No note property is rewritten. | Unexecuted |
| Local links and one-item lists | Render existing local raster images from vault paths, wikilinks, simple local Markdown links/images with encoded spaces, and a list containing exactly one text link. Multi-item lists and invalid values show an explanation without guessing. | Unexecuted |
| Cover diagnostics | Distinguish missing, empty and ambiguous properties, wrong value types, missing note/metadata/image, unsupported format/link and load failure. Confirm labels and accessibility descriptions expose no property value, private path, image URL or raw error. | Unexecuted |
| Remote-cover denial | Raw, Markdown-wrapped and encoded HTTP/HTTPS, protocol-relative, supplied resource and other scheme URLs remain blocked with no request or enable control. Legacy permission values, restart, import and Sync cannot enable them. Confirm a local-image positive control still loads. | Unexecuted |
| Persistent Save footer | In iPhone/iPad portrait, landscape and Split View, Save display is visible before scrolling and at the form's top/middle/end. Body content and final fields scroll clear of the footer; Close, Reset and Save retain separate 44-point targets and no horizontal overflow. | Unexecuted |
| Draft and failure state | Editing shows Unsaved changes without saving; section switches preserve the draft and save action. Save success shows Display saved and survives reopen. Invalid/failed saves retain the draft; closing without saving discards it. Stale or read-only drafts cannot write. Compare synthetic Markdown hashes before and after. | Unexecuted |
| Keyboard, focus and safe areas | With software and physical hardware keyboards, focus early/late fields and traverse forward/backward. Repeat after rotation, keyboard changes, background/foreground and Split View resizing; focused fields and footer actions must stay reachable within the native safe area. | Unexecuted |
| Large text, RTL and VoiceOver | Repeat with largest supported Dynamic Type and Arabic/mixed-direction names. Read cover diagnostics and draft/saving/saved announcements; ensure natural traversal, separate actions, complete labels and no clipping. | Unexecuted |
| Controlled two-device Sync and restart | Run 0.23.1 on both synthetic installations. Verify display choices after handoff, delayed metadata/image arrival, restart and concurrent edits; stale save attempts must fail safely without rewriting notes. Schema and transfer formats remain those introduced in 0.23.0. | Unexecuted |
| Update announcement | Upgrade a disposable installation to 0.23.1. Verify one-time display, readable local-only scope/device limits, reachable actions and exactly `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.23.1` after publication. | Unexecuted |

Skipped or waived rows stay **Unexecuted**, not Pass. Keep any future observations distinct from the unverified status at publication authorization. No physical-device tester has signed this candidate.

## Historical 0.23.0 Library Cards, local covers and navigation

Status: **Maintainer-authorized waiver — Unverified — not executed on a physical iPhone or iPad.** After requesting publication, the maintainer accepted releasing the UI, Cards and local-vault images with online loading excluded and real iPhone/iPad testing explicitly unverified. The [fresh 0.23.0 record](release-evidence/0.23.0-iphone.md) applies for this candidate only; it is not a physical-device Pass and no earlier waiver is reused. The deferred online-cover proposal has not completed independent published privacy review and is not included in this release.

This section and its authorization are historical, not 0.23.1 sign-off. Use the historical 0.23.0 section of the [device and Sync smoke record](release-evidence/next-release-smoke.md), a disposable synthetic vault and the exact candidate hashes. Record device, operating-system and Obsidian versions before executing any row. In addition to the retained checklist below:

1. On iPhone and iPad in portrait, landscape and Split View, switch a Library between List and Cards. Verify full titles, compact missing-cover cards, configured card/image sizes and local-vault PNG/JPEG/WebP/GIF/AVIF/BMP covers. Scroll deeply; native chrome, sticky controls and modal footers must not hide the intended content or focus.
2. Use a synthetic note with an HTTP/HTTPS image property and, separately, a fixture containing the old private-build image allow value. Confirm no image request, online-enable action or remote cover appears, including after restart, Sync delivery and import. Verify a local-vault image still renders and private notes are not changed.
3. Open Library settings through both the visible button and menus; rename/customize, archive/restore, and cancel each destructive confirmation. Test guarded deletion only in a disposable fixture. Stable Library identity, record placement and unrelated notes must survive restart and Undo/Redo.
4. Use **All sections** and the horizontal section rail with touch, trackpad and hardware-keyboard focus in LTR and Arabic/RTL. Deep vertical reading position must stay stable when selecting a Library, and the selected section must become visible without a clipped action or obstructive scrollbar.
5. Repeat the active-note Choose location → Review flow and nested Index/Library arrangement. Verify exact destination breadcrumbs, grip-only touch behavior, usable menu alternatives, cancellation, stale-change refusal and Undo without changing Markdown.
6. Repeat with the largest Dynamic Type, VoiceOver, software and hardware keyboards, safe-area changes, rotation, background/foreground and split resizing. Record actual device results rather than inferring them from desktop browser geometry.
7. In a controlled disposable device pair, update both installations to 0.23.0 before writing schema-16 data. Verify Library display profiles and stable identities after Sync handoff, restart and concurrent changes. Test portable v6, Workspace v3 and recovery v12 boundaries. Check downgrade only by restoring matching old plugin assets and the pre-upgrade plugin-data snapshot together; older code alone is not rollback.
8. Upgrade a disposable existing installation to 0.23.0. Verify the announcement appears once, local-only cover scope and device-testing limits are readable, and Continue is reachable. **Read complete release notes** must use exactly `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.23.0`; check availability after publication.

Every physical-device and controlled two-device Sync row remains **Unexecuted** until an actual tester records it. The historical release-specific records below are retained as historical, not current sign-off.

## 0.22.0 touch arrangement

Status: **Maintainer-authorized waiver — not executed on a physical iPhone or iPad.** After the remaining physical-device gap was explicitly reported, the maintainer directed **Publish** for this candidate. The [0.22.0 evidence record](release-evidence/0.22.0-iphone.md) records this authorization without marking any device check as Pass. No prior release waiver is reused. Record the exact build hashes and device details before executing these checks in a synthetic vault.

1. On iPhone and iPad (portrait, landscape, and Split View), enter Arrange. Finger-drag a subject by its 44px grip under another subject, above/below a sibling, and onto a group heading. Verify the complete subtree follows and cannot move into itself or a descendant.
2. Drag Library records into a heading and through nested subheadings, including a collapsed destination and an Unplaced record. Verify the Library identity and destination breadcrumb persist after restart. Rearrange Collection memberships and confirm copies in other Collections stay untouched.
3. Repeat using an iPad trackpad and Apple Pencil when available. Swipe outside grips to scroll normally; hold a drag near each list edge to auto-scroll, keeping the search rail usable. Releasing must immediately stop scrolling.
4. Check no-op grip taps, release outside the list, Escape, a second finger, rotation/Split View resize, backgrounding, and an organization refresh during a drag. Each cancellation must leave organization unchanged with no stuck highlight or gesture.
5. After a successful move use Details → Undo, then Redo, and restart. Verify exact organization and unchanged Markdown bytes. Repeat during a controlled two-device Sync change; stale drags must cancel, not apply to newer organization.
6. Verify VoiceOver can use the labelled row-menu alternatives and that large text/RTL layouts preserve separate, reachable disclosure, grip, title, and menu controls.
7. Upgrade a disposable installation to 0.22.0. Verify the announcement appears once, its highlights and Continue action stay reachable, and the release link is exactly `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.22.0`.

Do not use private notes, patient information, or copyrighted source material in screenshots, recordings, logs, or issue attachments.

For 0.22.0, begin with the shorter [iPhone/iPad, VoiceOver, hardware-keyboard, and two-device Sync smoke record](release-evidence/next-release-smoke.md) and its [candidate-specific evidence and authorization](release-evidence/0.22.0-iphone.md). Its physical-device rows remain explicitly unexecuted. The historical release records below remain unchanged.

## 0.21.0 candidate record and sign-off

- Candidate version and commit: 0.21.0 / the release commit intended for tag `0.21.0`; recorded before tagging
- Date: 2026-09-12
- Physical-device tester: None for this candidate
- Physical iPhone/iPad, iOS/iPadOS, portrait/landscape and Split View, touch, software and physical hardware keyboards, Dynamic Type, VoiceOver, Arabic/RTL, safe areas, interruption, device performance, and controlled two-device Sync: **Unverified — not executed**
- Supplemental implementation evidence: 1,226 runtime tests, 141 Chromium/WebKit browser cases, three performance budgets and ten release tests passed before 0.21.0 metadata was assigned. Real Obsidian 1.13.7 desktop mobile emulation completed ten checks covering wide single-column browsing, sticky controls, the native single-note choose/review/save flow, exact Undo/Redo, canonical reload/prefill, unchanged hashes for all 26 synthetic Markdown files, and no captured renderer errors. None is a physical-device result.
- Versioned local release gate: On Node 25.8.1, 1,229 runtime tests, 141 browser cases, three performance budgets and ten release checks passed, with enforced coverage, typecheck, zero-warning lint/JSON, build, bundle and Community checks. The audit found zero vulnerabilities and the three-file archive passed privacy checks. Exact measurements and archive checksum are in the [candidate evidence](release-evidence/0.21.0-iphone.md). Node 22 CI and publication results were not yet verified; no physical-device row is executed by these local results.
- Authorization: After this candidate's results and remaining physical-device gap were explicitly reported, the maintainer directed **“Publish”**. This candidate-specific waiver applies only to 0.21.0; no earlier waiver is reused.
- Final physical-device result: Maintainer-authorized waiver — the physical iPhone/iPad matrix and controlled two-device Sync remain **Unverified**, not a device Pass
- Tester signature or initials: Unsigned — no physical-device tester

## 0.21.0 iPad and single-note organization additions

Status: **Unverified — not executed on a physical iPhone or iPad.** Record device/build details and an observed Pass or Fail only after execution. These additions do not replace the broader checklist or make historical results current.

1. On a physical iPad, test landscape above 1050 CSS pixels, portrait, and Split View. Confirm one full-width browse column remains at every width, selecting a record opens focused detail, and **Back to main page** restores the intended row, query, scroll position and visible focus. The compact layout must not become the desktop two-column inspector just because the tablet is wide.
2. On both iPhone and iPad, scroll deeply with the keyboard closed. Confirm tabs and Search/Filters remain pinned while base/Add/Details and statistics scroll away. Exercise Filters, rotation and split resizing; then repeat with the software keyboard and a physical hardware keyboard, including reverse focus traversal. No focused row or primary action may be hidden by the toolbar or native chrome.
3. Open a single existing note through its editor organization badge, current-note command, and supported context menu. Confirm **Choose location → Review** starts directly with that exact note and its current Index or Library placement. The full global/multi-note Organizer must retain its Notes stage. Confirm the separate membership-summary command still opens a read-only all-base summary.
4. Choose an Index heading and a nested real-note or unresolved-placeholder parent using full breadcrumbs. Use **Find a heading or note** in a list longer than 300 choices; filtering must retain the chosen location, and **Directly under this index heading** must explicitly select root. Cancel without change; then review and save one synthetic leaf move. Verify unrelated children remain unchanged, Markdown hashes are unchanged, Undo/Redo restore exact organization, and restart prefills the saved location. An unchanged review must close with **Done — no changes needed** without a write.
5. Switch knowledge bases and use **More options: Collections and other bases**. Confirm each chosen base's current destinations load, existing Library headings and nested subheadings prefill correctly, and ambiguous placement is not silently resolved. Remove or replace the selected note or parent between review and save, and deliver a controlled Sync update while the modal is open; each stale attempt must fail safely rather than choose another note or root. Verify ENT source eligibility and group constraints remain authoritative.
6. Repeat the short flow in portrait and landscape with the largest Dynamic Type, Arabic/RTL, VoiceOver, software keyboard and a physical hardware keyboard. Confirm native selects, search, stage controls and footer actions are reachable, labels and state announcements are coherent, selected values remain readable, hidden advanced controls take no space, and touch targets remain at least 44 × 44 points.
7. In a controlled synthetic device pair, save an explicit Index parent, finish Sync, and verify the same parent and portable identity on the other device after restart. Repeat in the opposite direction, with delayed delivery and offline concurrent organization edits. Verify reconciliation, rescue and Undo behavior without changing Markdown; automated tests do not execute this row.
8. Upgrade a disposable existing installation to 0.21.0. Verify the update window's highlights, focus, scrolling and actions with VoiceOver and large text; it appears automatically once and can be reopened without stacking. Its release link must be exactly `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.21.0`; verify availability after publication.

## 0.20.1 candidate record and sign-off

- Candidate version and commit: 0.20.1 / the merged commit carrying release tag `0.20.1`
- Date: 2026-09-10
- Physical-device tester: None; no final sticky-header build was tested on a physical iPhone
- Physical iPhone, Dynamic Type, VoiceOver, Arabic/RTL, touch, software keyboard, safe areas, background/interruption, iOS performance and controlled two-device Sync: Unverified — not executed on a physical iPhone or controlled device pair
- Supplemental implementation evidence: A disposable synthetic Mac Obsidian vault exercised four viewport sizes and four interaction checks; Chromium/WebKit automation covered sticky navigation/search, bounded Filters, browse space, Back/Clear, focus, and desktop geometry. These are not physical-device results. Fresh versioned release checks are recorded separately in the candidate evidence file.
- Evidence boundary: The maintainer's earlier iPhone screenshot predates the final sticky-toolbar change and is not final-build sign-off.
- Update-window check: the candidate links to exactly `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.20.1`; its physical-device behavior remains unverified.
- Authorization: After the tested local sticky-header build and the unverified physical-device scope were reported, the maintainer directed **“publish”**. This maintainer-authorized waiver applies to 0.20.1 only and must not be reused.
- Final result: Maintainer-authorized waiver — physical-iPhone matrix not executed; physical-device and two-device Sync status remains **Unverified**, not a physical-device Pass
- Tester signature or initials: Unsigned — no physical-device tester

## 0.20.0 candidate record and sign-off

- Candidate version and commit: 0.20.0 / the merged commit carrying release tag `0.20.0`
- Date: 2026-09-09
- Physical-device tester: None; no physical iPhone was connected
- Physical iPhone, Dynamic Type, VoiceOver, Arabic/RTL, touch, software keyboard, safe areas, background/interruption, iOS performance and controlled two-device Sync: Unverified — not executed on a physical iPhone or controlled device pair
- Supplemental evidence: Real Obsidian 1.14.1 in a disposable synthetic vault verified Settings labels, safe confirmation cancellation, search correctness/cancellation, and compact Settings geometry at 320, 390, 900 and 1200px. Automated Chromium/WebKit checks complement these desktop-runtime observations; none is a physical-device Pass.
- Update-window check: the candidate links to exactly `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.20.0`; its physical-device behavior remains unverified.
- Authorization: After these specific untested scopes were reported with the tested local candidate, the maintainer directed **“publish”**. This maintainer-authorized waiver applies to 0.20.0 only and must not be reused.
- Final result: Maintainer-authorized waiver — physical-iPhone matrix not executed; physical-device and two-device Sync status remains **Unverified**, not a physical-device Pass
- Tester signature or initials: Unsigned — no physical-device tester

## 0.19.1 candidate record

- Candidate version and commit: 0.19.1 / the merged commit containing this record and carrying release tag `0.19.1`
- Date: 2026-08-29
- Physical-device tester: None; no physical iPhone is connected
- Physical iPhone / iOS / Obsidian Mobile / Sync method: Unverified
- Physical Dynamic Type, VoiceOver, Arabic right-to-left, touch, software-keyboard, safe-area, and performance results: Unverified — not executed on a physical iPhone
- Supplemental Mac run: Real Obsidian 1.13.7 on macOS exercised the built candidate in a synthetic disposable vault. A forced stale startup projection recovered at the initial metadata-resolution boundary, the open Command Center refreshed to linked Library notes, and no false **No linked note** placeholder badge remained for the linked fixture records. The repaired state was checked after reloading the plugin and reopening the disposable vault, with no captured runtime or error-level console errors. This desktop Electron run is not a physical-iPhone Pass.
- Supplemental automation: The clean release bundle passed under Node 22.22.0 with 1,124/1,124 runtime tests, the enforced coverage floors, all 3 performance budgets, and all 15 Playwright layout variants. Bundle budgets and the three-file archive privacy check also passed. Automated results are not a physical-iPhone Pass.
- Evidence boundary: no physical result may be inferred from Mac Electron testing, Playwright, synthetic DOM tests, or an earlier release's screenshots.

After this explicitly unverified scope and the Mac-testing limits were reported, the maintainer directed **“Release and publish”** in response to the candidate-specific 0.19.1 authorization request. That authorization is recorded in the 0.19.1 sign-off and evidence file; it cannot be inherited by another release.

## 0.19.0 candidate record

- Candidate version and commit: 0.19.0 / the merged commit containing this record and carrying release tag `0.19.0`
- Date: 2026-08-28
- Physical-device tester: None; no physical iPhone is connected
- Physical iPhone / iOS / Obsidian Mobile / Sync method: Unverified
- Physical Dynamic Type, VoiceOver, Arabic right-to-left, touch, software-keyboard, safe-area, and performance results: Unverified — not executed on a physical iPhone
- Supplemental Mac run: Real Obsidian 1.13.7 on macOS exercised the built candidate in a synthetic disposable vault at 400 × 1267 portrait and 1267 × 400 landscape with mobile/coarse-pointer emulation. A nested custom-Library subheading exposed **Create note here…**, created and placed one synthetic note under its fixed breadcrumb, and showed the result. The adjacent Return/Home and organization actions measured 44 × 44 CSS pixels; saved-page restoration survived plugin reload, an unrelated note opened clean Home, and Obsidian captured no runtime or error-level console errors. This desktop Electron run is not a physical-iPhone Pass.
- Supplemental automated layouts: Pass on Node 22.23.2 for all 15 real-Chromium variants, including phone-width LTR/RTL, enlarged text, and coarse-pointer 1267 × 400 landscape. Automated layouts are not a physical-iPhone Pass.
- Evidence boundary: no physical result may be inferred from Mac Electron emulation, Chromium, synthetic DOM tests, or an earlier release's screenshots.

The historical 0.18.0 and 0.17.0 records remain below. After this explicitly unverified scope and the Mac-emulation limits were reported, the maintainer supplied separate candidate-specific authorization for 0.19.0. That authorization is recorded in the 0.19.0 sign-off and evidence file; it cannot be inherited by another release.

## 0.18.0 candidate record

- Candidate version and commit: 0.18.0 / the merged commit containing this record and carrying release tag `0.18.0`
- Date: 2026-08-15
- Physical-device tester: None; no physical iPhone was connected
- Physical iPhone / iOS / Obsidian Mobile / Sync method: Unverified
- Physical Dynamic Type, VoiceOver, Arabic right-to-left, touch, software-keyboard, safe-area, and performance results: Unverified — not executed on a physical iPhone
- Supplemental Mac run: Obsidian 1.13.7 on macOS with `app.emulateMobile(true)`, at 400 × 1267 portrait and 1267 × 400 landscape. The Organizer's Notes, selection tray, Destinations, cross-base destination cards, exact Review, active-note indicator, and membership dialog were inspected. A landscape footer defect found in that run was fixed and the 1267 × 400 Review was retested with its before/after content and actions reachable. Apply was not used and no Markdown was changed.
- Supplemental automated layouts: Pass for the Organizer's LTR 1267 × 400 and RTL 844 × 390 coarse-pointer landscape variants, alongside the remaining real-Chromium layout matrix.
- Evidence boundary: the Mac Electron emulation and Chromium layouts are useful regression evidence, but they are not iOS WebKit, a physical-device touch pass, Dynamic Type, or VoiceOver and do not complete this checklist.

The historical 0.17.0 test record and sign-off below are retained unchanged. The 0.18.0 authorization and unverified scope remain recorded separately under **0.18.0 sign-off**.

## Test record

- Candidate version and commit: 0.17.0 / the merged commit containing this record and carrying release tag `0.17.0`
- Date: 2026-08-14
- Tester: No physical-device tester; release record prepared by Codex
- iPhone model: Unverified — no physical iPhone was connected
- iOS version: Unverified
- Obsidian version: Unverified on physical iPhone
- Sync method: Unverified
- Vault note count: Unverified
- Knowledge-base count: Unverified
- Dynamic Type settings tested: Unverified
- Portrait CSS viewport width(s) tested: Unverified
- Landscape CSS viewport width(s) tested (include at least one width between 844 and 1024 px): Unverified
- Portrait result: Unverified — not executed on a physical iPhone
- Landscape result: Unverified — not executed on a physical iPhone

## Prerequisites

- Use a disposable or backed-up vault containing at least 8,000 Markdown notes.
- Configure at least two available knowledge bases, with a uniquely named searchable note-backed record in the second base, plus one archived base.
- Prepare a new Generic base whose default new-note folder already contains one synthetic Markdown note, a different folder that can be linked and unlinked, one note added directly from elsewhere, and a disposable pre-v15 Generic-data fixture whose former `primaryFolder` contains a note.
- Include Index, Inbox, Collections, the built-in Procedures/Medications/Syndromes Libraries where the profile supports them, and at least two custom Libraries with distinct icons and long names.
- Prepare a synthetic multi-base portfolio with at least two source bases, more than 50 preview rows in one category, an empty Library, an empty heading, a depth-3 nested subheading, a placeholder, an unplaced subject, one unavailable template, and one unavailable destination folder. Keep a second-vault copy for the cross-vault gate cases.
- Prepare a single-base portable package that adds fewer than 100 unresolved subjects, another that adds at least 100, and local notes that provide exact title, exact configured-ID, ambiguous, and already-portable-owned candidates. Put at least one eligible candidate outside every active-base storage or linked-folder rule and leave it unindexed. Also prepare one linked portable subject whose synthetic Markdown file can be removed locally and later restored at the same path. No fixture may contain private note content.
- Export a same-vault recovery for every test base and make a complete vault backup before starting.
- Test portrait and landscape at default Dynamic Type and the largest accessibility text size. Record the CSS viewport width shown by the test device in each orientation; landscape coverage must include a width above the former 620 px phone breakpoint (current iPhones commonly report 844–956 px).

## Manual release gate

Record **Pass**, **Fail**, or **Not applicable** plus a short observation for every item. A relevant Fail blocks the release until it is fixed and retested on the physical device.

1. Open the Command Center from Obsidian's mobile **Open** menu. Confirm the header, knowledge-base switcher, tabs, and search field fit without body-level horizontal scrolling.
2. In both portrait and landscape, focus search with the software keyboard visible. Confirm the results pane retains useful nonzero height, the search field remains below the visible top edge when iOS pans the viewport, and the first result appears above the keyboard.
3. Search `laryn`, `laryngo`, and `laryngomalacia`, clearing between terms. Confirm no blank frame appears and record the perceived typing latency.
4. Enter a broad one-letter query. Confirm the app remains responsive, the full count is visible, no more than 300 result rows are rendered, and the interface says **Showing the first 300 of _N_ results.** when capped. Clear search, open an Index or Library containing more than 300 records, confirm the first browse page stays responsive, then use **Show 300 more** and verify the count advances without jumping to a different section.
5. Confirm results are grouped by knowledge base and then library section. The active base must appear first; other available bases must be ordered by workspace name; the archived base must not appear.
6. Select the uniquely named note-backed result from the other available base. Confirm every open Command Center view switches to that base, the record is selected, and its focused inspector opens.
7. Use **Back to main page** from the record inspector. Confirm the previous search and scroll position remain usable, then dismiss the keyboard and confirm the active tab scrolls back into view.
8. Open **Manage index…**. First verify the explicit-membership contract: the note merely stored under the new base's default new-note folder must remain Available rather than Indexed; adding it explicitly must create durable direct membership that survives moving the file to another eligible folder; linking the prepared folder must add its eligible descendants; and a linked-folder-only descendant must appear in both Indexed and Available with guidance that Available can add durable direct membership. Add that direct membership from Available, then unlink the folder and confirm the note stays Indexed while a folder-only peer leaves. Upgrade the pre-v15 fixture and confirm its former `primaryFolder` appears as a removable legacy linked source without moving or rewriting a note. Confirm the persistent legacy warning and row provenance labels are visible, then open **Review…**. Verify all source-only notes are selected by default; search, paging, Select all, and Clear selection preserve the intended choices; deselect a synthetic `README.md`; and confirm **Apply review & unlink** remains disabled until the unchecked Sync-completeness acknowledgement is enabled. Confirm a missing or not-yet-synced source blocks Apply without calling the folder empty. Exercise **Not now**, **Keep linked**, Apply, and Undo; verify Apply preserves only the selected notes as direct members, removes the warning, never changes Markdown, and Undo restores the source, exclusions, and direct memberships atomically. Then record initial-render time and the response while typing five characters; confirm Indexed, Available, Hidden, Groups, and Diagnostics remain usable. Finally open an Obsidian `.base` using **Knowledge hierarchy** and confirm it neither creates a Command Center knowledge base nor changes membership.
9. Open **Create note…** with the keyboard visible. Confirm every field and action button is reachable by scrolling inside the modal.
10. Create notes with an Arabic title and with literal replacement characters such as `$&` and `` $` ``. Confirm filenames and `{{title}}` substitutions preserve the intended text and do not overwrite an existing note.
11. Enter Arrange mode and use the row **…** menu to Move under, Indent, Outdent, Move up/down, and Make top-level. Confirm each action works by touch and ordinary arrangement does not move or rewrite the Markdown file.
12. Open a custom Library. Use **Add → Add existing note** to classify a disposable Index topic, confirm it leaves the active base's Knowledge Index, then use the record **…** menu to move it to another custom Library and back. Confirm the Markdown path, file contents, Collection membership, pin, and Next status do not change. Repeat once with a valid built-in clinical destination where the source kind permits it.
13. Open **Manage libraries**. Create a custom Library, edit its plural/singular labels and icon, reorder it, archive it, and restore it. In that Library create a heading and nested subheading, rename and reorder both, move a record between them, then use **Add subheading** on the subheading to create a depth-3 subheading, counting the heading as level 1. Move a record onto the depth-3 subheading—drag it there where drag-and-drop is available, otherwise use the record **…** menu—and confirm pickers show it with its full path, such as **Heading / Sub / Sub-sub**. Collapse the depth-3 subheading, leave and reopen the Library, and confirm the collapse state and placement persist. Then, from the depth-3 subheading's **…** menu, use **Move under…** to move it beneath a different subheading — confirm the destination list shows full paths, omits the subheading itself and anything inside it, and that the move carries its records and nested subheadings — and use **Outdent one level** to lift it back, confirming that action is unavailable directly under the heading. Remove the depth-3 subheading and confirm its records and any child subheadings move up under its parent, then delete the non-empty heading. Confirm the record remains under the explicit Unplaced section after leaving and reopening Arrange. Archive the Library again and verify permanent deletion requires an explicit record destination. Repeat the menu actions at the largest Dynamic Type setting and confirm nested subheading titles and their **…** menus keep 44 × 44 point targets at every depth.
14. For the current 0.23.0 candidate, export a portable format v6 package containing two selected custom Libraries, one unselected Library, an empty Library, empty headings, nested subheadings including one depth-3 branch, placed records, an unplaced record, and Library display profiles. Import it into another disposable base using Merge and then Replace; confirm only the selected Library IDs, exact layouts and applicable display profiles change and the nested branch arrives at the same depth. Export and restore a same-vault recovery v12 on the source base; confirm both files land under `Knowledge Base Command Center Exports/` and privacy warnings are visible. Earlier release records do not establish execution of this updated format check.
15. With base A active on the phone and base B active on desktop, make one organization edit in each after Sync is settled. Confirm both survive the next Sync. Do not use this test to imply that simultaneous edits to the same base are field-merged.
16. Open base management, archive and restore a disposable base, and confirm long names, confirmations, safe areas, and the 50-base-limit message do not clip.
17. Use Accessibility Inspector to confirm interactive controls meet a 44 × 44 point target, including Library tabs, Library-manager controls, the legacy-folder review actions and checkboxes, heading/subheading titles at every nesting depth, and their **…** menus; labels and modal focus are meaningful, the review's visual and VoiceOver focus order agree, busy state is announced, and layout remains operable at the largest Dynamic Type setting.
18. In a disposable synced copy, remove only the plugin's local mobile `data.json` while the plugin is disabled (preserve the desktop copy and all backups), then enable the candidate on iPhone before Sync redelivers that file. Open the view once, let Sync finish, and confirm the established bases, headings, and subjects are adopted instead of an empty store. Repeat with one disposable local organization edit before delivery; confirm a private `knowledge-base-command-center-conflict-*.json` appears under `Knowledge Base Command Center Exports/` before the established store is adopted. Verify that the rescue contains plugin organization and paths but no Markdown note bodies.
19. Open the **Add** chooser from the Command Center header and Quick Entry from its command or Obsidian's mobile **Open** menu. Confirm both fit in portrait and landscape, every action remains reachable at the largest Dynamic Type setting, and dismissing any picker makes no change.
20. Under **Settings → Mobile → Manage toolbar options**, scroll to the bottom, choose **Add global command**, search for **Quick entry**, and add the hub plus one focused Quick Entry command. Run both toolbar actions, confirm their icons and labels are meaningful, and confirm the plugin installed no default hotkey.
21. In a custom Library that has headings and nested subheadings, use Quick Entry to create a note, add the current note, and add an existing note. For each action choose a specific nested subheading, confirm the picker shows its full path, such as **Heading / Sub / Sub-sub**, and confirm the resulting record appears only at that placement without moving or rewriting Markdown. Repeat in an empty custom Library; create the requested first heading, cancel the following action, and confirm only the empty heading was created and Undo removes it.
22. Create an Apple Shortcut using **Open URLs** for each exact Quick Entry URL: `obsidian://kbcc-quick-entry`, `obsidian://kbcc-create-subject`, `obsidian://kbcc-create-heading`, `obsidian://kbcc-create-subheading`, `obsidian://kbcc-create-note`, `obsidian://kbcc-add-current-note`, and `obsidian://kbcc-add-existing-note`. Confirm each opens only its matching blank guarded hub/form/picker and that current-note capture uses the note active in Obsidian. Then add `?title=Private`, `?path=Private/Note.md`, `?content=Private`, and one unknown query key to every URL; confirm each modified URL fails closed without opening a form, creating or classifying a note, or exposing its value in a notice or log.
23. Open Quick Entry, leave its destination picker open, then cause a same-base Sync reload from another device. Confirm the stale picker cannot create, classify, or switch anything. Repeat by switching the active knowledge base from another Command Center view, then confirm an explicitly reopened base picker can still perform one deliberate switch.
24. Add **Quick append: Add to current note…** and **Quick append: Choose a note…** to the mobile toolbar. In portrait and landscape, open each with the keyboard visible, choose Questions, Sources, and Lectures to watch, and confirm the category, text field, optional date, Cancel, and Append actions remain reachable at default and largest Dynamic Type.
25. Append two Questions, then one Source, then another Question to a synthetic note. Confirm there is one **Follow-up notes** heading, one Questions heading containing all three questions in order, and one Sources heading. Run **Quick append: Undo last note append**, confirm only the latest question is removed, then edit the note manually and confirm stale undo refuses to rewrite it.
26. Create an Apple Shortcut for each exact URL: `obsidian://kbcc-quick-append-current` and `obsidian://kbcc-quick-append-existing`. Confirm they open blank forms only. Add `?title=Private`, `?path=Private/Note.md`, and `?content=Private`; confirm every modified URL fails closed without opening a form or exposing a value in a notice or log.
27. Open **Settings → Libraries → Library creation profiles** in portrait and landscape. Configure one active and one archived Library, test Inherit and explicit folder/template choices, and confirm every control and the three footer actions remain reachable above the software keyboard at the largest Dynamic Type setting. Verify all touch targets are at least 44 × 44 points and no body-level horizontal scrolling appears.
28. While a Library profile editor is open, replace the same base's plugin data through Sync from another device. Confirm **Save profile** and **Reset to inherit** refuse the stale form until it is closed and reopened. Then save a valid profile, create a note from its Library, override the resolved folder once in the Create note form, and confirm neither existing notes nor attachments move or change.
29. With a disposable Library template, render every contextual token using hostile-but-nonprivate values containing a colon, `#`, quotes, Arabic text, and a line break. Confirm `{{yaml:title}}`, `{{yaml:id}}`, `{{yaml:category}}`, `{{yaml:parent}}`, `{{yaml:library}}`, and `{{yaml:type}}` produce valid quoted YAML scalars, unavailable values become `""`, and plain `{{id}}` remains unchanged.
30. In a disposable note, run **Attach file to current note…** from the mobile toolbar, the record inspector, and an Apple Shortcut using exactly `obsidian://kbcc-attach-current`. Test Follow Obsidian, fixed folder, note-local folder, and Ask each time with a small synthetic image or text file. Confirm the file picker, storage summary, insertion selector, Cancel, and Attach file controls fit in portrait and landscape at the largest Dynamic Type setting. Verify cursor, marker, heading, and end-of-note insertion; name collisions create a new file instead of overwriting; ordinary paste still follows Obsidian; an <code>ai_lock: true</code> note and an immutable source-book note are refused; and no attachment binary appears in portable or recovery JSON. Replace the active note at the same path, enter plugin read-only mode, and open a non-Markdown file; confirm the Shortcut refuses each target with the same generic notice. Add `?title=Private`, `?path=Private/Note.md`, `?content=Private`, and an unknown query key to the attachment URL and confirm each fails closed before the picker without exposing the value.
31. Add two **Open Library: …** commands to the mobile toolbar and choose one as Obsidian's Quick Action. Confirm each opens its exact active Library. Rename one Library and archive the other; after the Command Center refreshes, confirm the renamed command label updates, the archived command disappears, and an already-open stale command cannot navigate to an unavailable Library.
32. Open **Multi-base portfolio transfer** on the physical iPhone in portrait and landscape, at default and largest Dynamic Type, with the software keyboard both hidden and visible. Select at least two bases and toggle every component. Confirm tabs, base names, descriptions, toggles, Export, and Cancel remain reachable inside one scrolling modal; controls stack at landscape widths through 1024 CSS px, every control is at least 44 × 44 points, no body-level horizontal scrolling appears, and focusing a select or confirmation field does not zoom or hide the action.
33. Export the prepared two-base portfolio. Confirm it is written under `Knowledge Base Command Center Exports/`, the completion notice names two independent packages, and the UI says note bodies, attachments, and exact paths are excluded. Import that same file, disable one source, map the other to a new base, then reopen and map both sources to distinct existing bases. Toggle multiple components and individual Libraries in sequence; confirm an earlier toggle does not revert when a later one changes. Cancel at every stage once and verify cancellation mutates neither destination.
34. Build the exact preview with more than 50 changes. Confirm every category is present—bases add/replace, headings add/rename/remove, subjects add/move/unplaced, Libraries add/archive, conflicts, unavailable folder/template fallbacks, and **Will not change**—including **None** for empty categories. Use **Show 50 more**, confirm only the requested rows are appended without losing scroll position, rotate the phone both ways, and verify long Arabic/Latin names wrap without horizontal overflow.
35. Apply a same-vault Merge and verify the previewed post-state exactly, including empty Libraries/headings, the placeholder, and the unplaced subject; confirm no Markdown body or attachment changed. Then prepare Replace for two existing bases. Confirm the Apply action stays disabled until the displayed phrase is typed with exact case, a recovery JSON for each destination is written before plugin data changes, extra destination Libraries are archived only when the complete Library set is selected, and one Undo per destination restores the prior organization.
36. From the second-vault copy, confirm Merge and new-base initialization remain available but Replace is blocked until the separate cross-vault acknowledgement is enabled. While a valid preview is open, change one destination through Sync from another device and confirm Apply rejects the stale plan without a partial mutation. Repeat with a simulated or safely induced storage-write failure in the disposable vault and verify every destination rolls back; recovery files already written may remain. Finally, reopen the unchanged portfolio and confirm it still parses and previews identically.
37. Run **Check sync and backup status** from the mobile toolbar or Command palette and from **Manage index → Diagnostics**. In portrait, landscape, and largest Dynamic Type, confirm the modal has one internal scroll owner, both footer actions remain at least 44 points high, no full path or stable identifier appears, and the local-only/Not-live-Sync limitation remains visible. Confirm initial VoiceOver focus announces the modal context rather than jumping to the footer; activate **Recheck local facts**, verify **Local facts rechecked** is announced, and confirm focus returns to Recheck. Repeat after a same-base reload and in protected read-only mode; a stale open modal must close and require reopening.
38. Open **Taxonomy health center** with enough synthetic findings to require **Show 200 more**. In portrait, landscape, and largest Dynamic Type, confirm the findings list is the only scrolling region and the toolbar/footer remain reachable. Open **Review repair…** and verify the repair details scroll independently while Cancel and Apply repair remain visible, wrap without clipping, and stay at least 44 points high. Cancel once, then apply one disposable repair and confirm Undo reverses only plugin-owned organization.
39. Open **Settings → Quick Append → Manage categories** in portrait and landscape at default and largest Dynamic Type. Add, edit, archive, restore, reorder, and reset disposable categories. Confirm labels, entry-style controls, and every footer action wrap without horizontal overflow; Cancel changes nothing; saving with no active category is refused; and all controls have meaningful VoiceOver names and 44-point targets.
40. Turn on VoiceOver and set the iPhone language/layout direction to Arabic for a pass across Quick Entry, Quick Append and its category manager, the legacy-folder review, Taxonomy health and repair preview, Multi-base portfolio transfer, and Sync & recovery. Confirm dialog titles and explanatory context are announced before footer actions, tab arrow/swipe order is coherent, dynamic Arabic/Latin names use their own readable direction, logical start/end accents mirror, descriptions wrap instead of ellipsizing, and focus remains on the source toggle, review checkbox or paging control, destination selector, cross-vault acknowledgement, or Show more control after each rerender.
41. Upgrade a disposable existing installation to 0.17.0 in portrait and landscape, then repeat at the largest Dynamic Type size with VoiceOver. Confirm the **What’s new** title and context are announced before its actions, all five highlights wrap without horizontal overflow, and the scroll region and both 44-point actions remain reachable. Close What's New and confirm exactly one legacy-folder review follows without stacking; dismiss it and confirm the persistent warning remains. Before tagging, confirm **Read complete release notes** navigates to the exact `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.17.0` URL and returns safely to Obsidian; an unavailable/404 page is expected until that tag exists. Reload the plugin twice and confirm the automatic windows do not repeat; run **Open what’s new** and **Review folder that adds notes automatically…** and confirm each manual window opens without stacking duplicates. In a separate fresh disposable vault, enable 0.17.0 and confirm neither automatic window appears. After tagging, repeat the link action and confirm that exact URL resolves to the published 0.17.0 release.
42. On a direct member, a linked-folder member, a note with both authorities, a protected ENT topic, an imported placeholder, and a hidden/excluded fixture, open **Why this appears** from the row menu and inspector. Confirm every applicable authority is named without choosing one as the winner, storage location is visibly separate, long Arabic/Latin labels wrap, and the read-only explanation remains available in compatibility mode. Open **Manage index → Why included** and verify its direct, linked, protected, placeholder, hidden, and location-only totals agree with the fixtures; a missing linked folder must be labelled unavailable rather than empty.
43. Open plugin settings in portrait and landscape. Confirm **Index membership**, **Note storage and creation**, and **Portable blueprint and link progress** are separate reachable groups and their descriptions never imply that placing a note in a storage folder enrolls it. Verify read-only mode leaves explanatory text and current values readable while disabling every mutation control.
44. Open Smart queues → **Imported placeholders needing notes** and compare its Index, Library, and unplaced subjects with the imported fixtures. Confirm candidate discovery finds the eligible unindexed note outside the active base's folder rules, exact normalized title/configured-ID candidates are reported but never auto-linked, and the displayed total counts unresolved subjects with at least one candidate rather than raw matching notes. Ambiguous and already-owned candidates require deliberate review. Remove the prepared subject's linked Markdown file locally and confirm the subject returns to this queue with its prior path retained; restore a file at the same path and confirm it resolves automatically. Run **Create or link the next imported topic…** repeatedly, cancel once without a change, link one synthetic note explicitly, and confirm the next queue item advances while Markdown content and paths stay unchanged.
45. Import the below-100 single-base package and verify **Predicted outcome** reports additions, identity matches, incoming unresolved subjects, complete post-import placement counts, and the exact number of unresolved subjects with at least one eligible vault-wide candidate before Apply. Select Workspace settings with a subject-catalog section while changing a record-projection field and confirm preview/Apply requires the documented two-step flow; import Workspace settings alone, let Command Center refresh, reopen the center, and import the catalog. Repeat with only a non-projection Workspace change and confirm the combined path remains allowed. Import the 100-or-more package and confirm Apply stays disabled until the separate large-import acknowledgement is checked. After applying, confirm **Import complete** offers **Open placeholder queue**, **Undo import**, and Close. Fully restart Obsidian before using Undo and confirm the required Undo remains available and restores the exact prior plugin organization without modifying Markdown.
46. At default and largest Dynamic Type, in portrait, landscape, and Arabic right-to-left layout, inspect long note-backed and placeholder rows. Confirm title/metadata, membership badges, one **No linked note** status, and the action control occupy distinct non-overlapping regions; every interactive target remains at least 44 points; keyboard, VoiceOver, high-contrast/theme colors, and compatibility read-only state keep labels and controls understandable.

## 0.18.0 Global Note Organizer additions

Status: **Unverified — not executed on a physical iPhone.** These items apply to 0.18.0 and remain under the candidate-specific maintainer-authorized waiver recorded below. The supplemental Mac and automated layout runs do not make any item a physical-device Pass.

47. Open the Global Note Organizer from the Command palette, the active-note command, the File Explorer menu for one note, a supported multi-selection, a folder, and the editor menu. Complete Notes → Destinations → Review using touch only in portrait and landscape at default and largest Dynamic Type. Confirm the modal stays within safe areas, uses one intentional scrolling region per stage, exposes every action without body-level horizontal scrolling, and keeps every interactive target at least 44 × 44 points.
48. In a disposable vault with more than 300 eligible Markdown notes, search and page through the vault-shaped Notes tree. Confirm paging controls remain reachable, expanding and selecting a folder creates only a current one-time snapshot, the software keyboard does not cover search or primary actions, and a supported hardware keyboard can move and select without trapping focus.
49. With VoiceOver enabled, confirm the modal title and current stage are announced before controls, Notes/Destinations/Review changes and busy states are announced, tree disclosure and selection state are meaningful, and the review's changed/unchanged/skipped rows are read in a sensible order. Verify the editor indicator distinctly announces current-base organization, Collections-only organization, other-base-only organization, ordinary unorganized state, and broken persisted organization without relying on color.
50. Repeat the Organizer and membership-summary flow with Arabic right-to-left layout and mixed Arabic/Latin note, base, Library, heading, and Collection names. Confirm logical start/end layout mirrors, user-supplied names retain a readable direction, text wraps instead of clipping, focus order remains coherent, and danger/red is used only for a named broken state.
51. Apply one reviewed batch across at least two disposable bases and confirm the result matches every before/after row while no Markdown file is created, moved, renamed, deleted, or rewritten. In a controlled disposable run, force-quit while the Apply busy state is visible, relaunch, and confirm pending-journal reconciliation yields either the complete causally verified result with durable per-base Undo or the preserved pre-transaction state—never a partial cross-base result.
52. After a successful multi-base Apply, use the session-wide batch Undo and Redo before restart. Then fully restart Obsidian and confirm each affected base retains its own durable Undo. Repeat after an unrelated organization edit makes the session batch stale; confirm the coordinated command refuses safely, becomes unavailable, and directs the tester to the per-base Undo fallback instead of showing a raw error.
53. Treat text-path drag/drop as not applicable on iPhone. Verify that the Command palette, active-note command, File Explorer single/multi/folder menus, editor menu, and Organizer tree together provide the supported mobile entry points and that canceling each one changes nothing.
54. In a large disposable vault with several Markdown panes open, switch active notes and rearrange panes rapidly. Confirm each editor indicator updates to the correct textual state without visible jank, opens one membership summary, and returns cleanly to the note after closing or choosing **Organize…**.
55. Leave the Organizer open, run **Clear device-local data**, and confirm the stale modal is dismissed or becomes explicitly read-only before another Apply can be prepared. Reopen only when allowed and confirm the reset did not change Markdown or synced KBCC organization.
56. Exercise the documented bounds with synthetic data: confirm a 5,001-note selection and a review requiring more than 20,000 effective note/base directives are refused with an actionable smaller-batch message. Prepare an otherwise valid multi-base Apply whose exact aggregate required-Undo snapshots exceed the shared 4 MiB device-local history budget; confirm it fails closed before any primary plugin-store mutation and leaves every base unchanged.
57. Upgrade a disposable existing installation from 0.17.0 to 0.18.0 in portrait and landscape, then repeat at the largest Dynamic Type size with VoiceOver. Confirm the five 0.18.0 highlights wrap without horizontal overflow, the scroll region and both 44-point actions remain reachable, and **Read complete release notes** uses the exact `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.18.0` URL. Confirm the automatic window appears once for an existing installation, never for a fresh installation, and **Open what’s new** can reopen one non-stacking window deliberately.

The 0.18.0 outcome is recorded in `docs/release-evidence/0.18.0-iphone.md`. Never mark these additions as Pass without executing them on the stated physical device. This release's explicit authorization is candidate-specific and must not be reused as evidence or authorization for a later version.

## 0.18.0 sign-off

- Blocking failures and issue links: No physical iPhone was connected, so the physical-iPhone, Dynamic Type, VoiceOver, touch, software-keyboard, safe-area, and iOS performance matrix remains unexecuted. The landscape defect found through supplemental Mac Obsidian mobile emulation was fixed and retested there.
- Retest evidence: Real Obsidian 1.13.7 on macOS passed the documented 400 × 1267 portrait and 1267 × 400 landscape inspections after the fix; automated real-Chromium LTR 1267 × 400 and RTL 844 × 390 variants passed. These are explicitly supplemental and not a physical-device retest.
- Authorization: After the remaining physical-device gap and evidence boundary were explicitly reported, the maintainer directed release. That authorization accepts the stated unverified scope for 0.18.0 only.
- Final result: Maintainer-authorized waiver — physical-iPhone status remains **Unverified**, not a device Pass
- Tester signature or initials: Unsigned — no physical-device tester

## 0.19.0 in-place creation and return-navigation additions

Status: **Unverified — not executed on a physical iPhone.** These items apply to 0.19.0 only. Mac and automated responsive checks may supplement this record but cannot make any item a physical-device Pass.

58. In a writable custom Library, use a heading **…** menu and nested subheading **…** menus at every supported depth to choose **Create note here…**. Confirm the normal creation form shows the exact fixed Library/heading breadcrumb, resolves the Library creation profile, keeps folder/template overrides reachable above the software keyboard, creates one synthetic note at the chosen placement, and expands every ancestor so the new row is visible. Confirm every menu and action target remains at least 44 × 44 points.
59. Reopen **Create note here…**, then separately remove the destination subheading, archive or delete the Library, switch the active base, and enter compatibility read-only mode before confirming creation. Each stale attempt must stop before Markdown creation with an actionable notice. Confirm protected built-in clinical sections omit or disable the action and canceling the form changes neither Markdown nor KBCC organization.
60. Open organized, Collections-only, other-base-only, ordinary unorganized, and broken-reference Markdown notes. Confirm a separately labelled **Return to KBCC** action appears directly beside the organization indicator in every editor header, remains distinguishable without color, has a 44 × 44-point target, and receives a meaningful VoiceOver label without duplicating either action.
61. From KBCC, open a note in the same tab, a new tab, and a split after setting a non-default base, Library tab, nested selected row, search query, compact detail, and scrolled list/detail positions. Activate **Return to KBCC** and confirm the matching origin is restored. Repeat after a complete Obsidian restart, after renaming the note, and after renaming its parent folder. Open an unrelated note outside KBCC and confirm the action opens clean KBCC Home instead of borrowing another note's route; make the saved base or Library stale and confirm the same safe Home fallback. Run **Clear device-local data**, reopen the note, and confirm the former return destination is gone without changing Markdown or synced organization.
62. Repeat items 58–61 in portrait and landscape, default and largest Dynamic Type, Arabic right-to-left layout, and VoiceOver, with the software keyboard shown where applicable. Confirm safe areas, focus order, labels, touch targets, list/detail scrolling, and return restoration remain operable without body-level horizontal scrolling or covered primary actions.
63. Upgrade a disposable existing installation from 0.18.0 to 0.19.0. Confirm the five 0.19.0 highlights wrap in portrait and landscape, both actions and the scroll region remain reachable at largest Dynamic Type with VoiceOver, the automatic window appears once only for the existing installation, and **Read complete release notes** uses exactly `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.19.0`.

The 0.19.0 outcome belongs in `docs/release-evidence/0.19.0-iphone.md`. Never mark these additions as Pass without executing them on the stated physical device, and never reuse an authorization recorded for another candidate.

## 0.19.0 sign-off

- Blocking failures and issue links: No physical iPhone is connected, so the complete physical-iPhone, Dynamic Type, VoiceOver, touch, software-keyboard, safe-area, right-to-left, and iOS performance matrix remains unexecuted.
- Retest evidence: Real Obsidian 1.13.7 on macOS exercised the synthetic disposable vault at 400 × 1267 and 1267 × 400, confirmed nested **Create note here…**, 44 × 44 paired editor actions, plugin-reload route persistence, and clean Home fallback with zero captured errors. All 15 real-Chromium layouts passed. These results are supplemental and not a physical-device retest.
- Authorization: After the physical-device gap and evidence boundary were explicitly reported, the maintainer authorized enabling the disposable local candidate and releasing/tagging 0.19.0. Acceptance is for 0.19.0 only and must not be reused.
- Final result: Maintainer-authorized waiver — physical-iPhone status remains **Unverified**, not a device Pass
- Tester signature or initials: Unsigned — no physical-device tester

## 0.19.1 startup linked-note recovery additions

Status: **Unverified — not executed on a physical iPhone.** These items apply to 0.19.1 only. Mac Obsidian and automated checks may supplement this record but cannot make any item a physical-device Pass.

64. In a disposable Sync vault upgraded from 0.19.0, open a Library containing explicitly linked notes immediately after a complete Obsidian Mobile restart, while plugin organization is restored but synced Markdown discovery is still incomplete. Let Sync and initial metadata resolution finish without reloading the plugin. Confirm every temporary **No linked note** row whose Markdown file arrived becomes its linked Library record, the already-open Command Center refreshes, the active-note organization indicator updates, the linked note opens normally, and genuinely unresolved imported subjects remain placeholders.
65. Repeat item 64 with the app backgrounded and resumed during Sync, then in portrait and landscape, at largest Dynamic Type, with VoiceOver, and with Arabic right-to-left layout. Confirm recovery causes no duplicate rows, stale badge, focus trap, horizontal overflow, or covered primary action. Upgrade a disposable existing installation from 0.19.0 to 0.19.1 and confirm **Read complete release notes** uses exactly `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.19.1`.

The 0.19.1 outcome belongs in `docs/release-evidence/0.19.1-iphone.md`. Never mark these additions as Pass without executing them on the stated physical device, and never reuse an authorization recorded for another candidate.

## 0.19.1 sign-off

- Blocking failures and issue links: No physical iPhone is connected, so the complete physical-iPhone, Obsidian Mobile Sync, Dynamic Type, VoiceOver, touch, software-keyboard, safe-area, right-to-left, interruption, and iOS performance matrix remains unexecuted.
- Retest evidence: Real Obsidian 1.13.7 on macOS exercised a synthetic disposable vault, recovered a forced stale placeholder projection at metadata resolution, refreshed the restored Command Center with no false placeholder badge remaining for the linked fixture records, and retained the repaired result after reloading the plugin and reopening the disposable vault with no captured errors. The clean Node 22.22.0 release bundle passed with 1,124/1,124 runtime tests, coverage floors, all 3 performance budgets, all 15 Playwright layouts, bundle budgets, and the three-file archive privacy check. These results are supplemental and not a physical-device retest.
- Authorization: After the candidate-specific physical-device gap and evidence boundary were explicitly reported, the maintainer directed **“Release and publish.”** This accepts the stated unverified scope for 0.19.1 only and must not be reused.
- Final result: Maintainer-authorized waiver — physical-iPhone status remains **Unverified**, not a device Pass
- Tester signature or initials: Unsigned — no physical-device tester

## 0.17.0 sign-off

- Blocking failures and issue links: The physical-iPhone matrix was not executed because no physical iPhone was connected. After being told this strict gate remained, the maintainer directed release and tag with the physical-device scope explicitly waived and unverified.
- Retest evidence: No physical-device retest exists. After publication, the tagged commit's GitHub Actions checks, release attestations, and <code>SHA256SUMS.txt</code> are separate automated evidence; they do not substitute for any item in this matrix.
- Final result: Maintainer-authorized waiver — physical-iPhone status remains **Unverified**, not a device Pass
- Tester signature or initials: Unsigned — no physical-device tester
