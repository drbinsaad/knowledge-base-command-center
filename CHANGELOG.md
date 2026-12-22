# Changelog

## 0.28.2

### Sync and saving

- A save that was confirmed on disk is no longer undone when a Sync update arrives as it finishes. This closes the known limit named in 0.28.1.
- Before saving, KBCC checks whether another device changed its data file and the change is not read yet. If so, it does not save over it: it reads the change first and asks you to make your edit again.
- If the change arrives just as KBCC writes, KBCC keeps a copy of it and merges it with your edit. If both changed the same knowledge base, one version is kept, the other is saved as a private conflict backup, and a message says so.
- If the data file on disk is damaged, KBCC keeps an exact copy of it before saving. If that copy cannot be kept, a message says so.
- A data file from a newer KBCC version is put back if a save replaced it, and knowledge bases become read-only. If the file cannot be checked at that moment, a message says so and KBCC tries again at the next Sync update. Known limit: if Obsidian closes before the file is put back, only a private copy remains and KBCC starts with the older data.
- Known limit: a change written by another program (not Obsidian itself), or one KBCC could not read at the moment of saving, can still be replaced without a message.
- These checks run in automated tests with a simulated vault. The main cases were also run in the Obsidian desktop app on macOS, on the build before the version change, in practice vaults with made-up notes, where a script played the other device. They were not run on a physical iPhone or iPad, or with two-device Sync.

### Maintenance

- Minimum Obsidian remains 1.13.0. The plugin ID, command IDs and data formats are unchanged. No runtime dependencies or network access are added.
- The maintainer raised the JavaScript raw size limit for these changes to 1,330,000 bytes (was 1,320,000). The other size limits are unchanged.
- Physical iPhone/iPad, VoiceOver, native touch/keyboard and two-device Sync remain **unverified** for 0.28.2. See the [0.28.2 evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.28.2/docs/release-evidence/0.28.2-iphone.md).

## 0.28.1

### Phone and narrow-window layout

- **Organize this note** on a phone: the close button sits below the status bar and is big enough to tap, the window uses the full width with one frame instead of frames inside frames, and an Arabic note title starts from the right with its folder and name in the right order.
- **Manage index**: on a phone the "Why included" page no longer prints its explanation lines over each other or behind Close; it scrolls as one column. On phones and tablets the tabs and the Open icons are big enough to tap.
- **Export / import center** and **Multi-base portfolio transfer**: the Export buttons no longer cover the note about archived Libraries, and on phones and tablets the tabs are big enough to tap. On a very narrow phone, such as a folded folding phone, the Export preview fits without sideways scrolling.
- **Creation defaults**, **Manage knowledge bases** and **New knowledge base**: on phones the footer no longer covers a field or a button. In **Manage libraries** on a very narrow phone, "Delete permanently" fits its button. In **Library creation profiles**, the Configure button of an archived Library is no longer dimmed.
- The topic form of the optional ENT clinical preset, and **Review legacy index source**: on phones the buttons at the bottom no longer cover form fields, the topic form no longer scrolls sideways, and the page buttons no longer sit over the last rows of the list.
- **Organize vault notes** uses the width of a small phone better, so more of each note path is visible.
- Rows that have no note now show their dashed edge, so they are easier to tell apart from rows that have a note.
- In the windows that draw their own button rows, such as Attach file, Creation defaults, Export / import and Portfolio transfer, Cancel now has one look and the rows have one spacing. Other windows keep Obsidian's own Cancel button.
- These layouts were checked in phone-size, folded-phone-size and tablet-size test browsers, not on a physical iPhone, iPad or folding phone.

### Saving

- After a save of the plugin's data file, KBCC now reads the file back. If the save of an edit cannot be confirmed, for example because the device dropped it, the file came out cut short or another device's file arrived at the same moment, the edit is undone on screen and a message says so. After a save it could not confirm, KBCC writes no repair copy, so in that case it does not write over a file it has not read. In rare cases knowledge bases then stay read-only until Obsidian is restarted, and the message says so. If a save made at startup or after a Sync merge cannot be confirmed, knowledge bases stay read-only until Obsidian is restarted.
- The two actions of the optional ENT clinical preset that move a note, **Promote active topic proposal** and **Edit active canonical topic placement**, now first make a small test write, and are refused before the move if this device's storage does not keep it. The test does not guarantee that KBCC's whole repair record fits. A change that must first store an Undo record, including one that covers several knowledge bases, is refused before the knowledge-base data is written if that record cannot be stored. A portfolio import writes its recovery files first; those stay in the vault.
- A rename made in Obsidian itself cannot be refused, because Obsidian has already moved the file. If KBCC then cannot save its repair record, the warning now really appears.
- While **Create note** or **Quick append** is saving, the close X is dimmed like the other buttons. Before, it looked active but did nothing.
- Known limit, as before this release: if KBCC's own save was confirmed and a Sync update arrives in the moment that save is finishing, an edit that was already saved can be rolled back and you are asked to make it again, and KBCC's repair write can then replace the copy that Sync just delivered.
- These save checks run in automated tests with a simulated vault and simulated storage. They were not run in the Obsidian app, on a device with real full storage, or with two-device Sync.

### Right-to-left text and wording

- Paths that mix Arabic and English folder names keep their folders in the right order instead of being scrambled, in pickers, previews and details.
- Counts read correctly, for example "1 group" and "2 groups", "1 destination selected" and "1 finding".
- In Settings and in Quick entry, the names "Quick append" and "Linked index folders" now use one spelling. Some messages still say "Quick Append".
- In **Organize this note**, "Keep current primary placement" is now **Keep where it is now**.
- The summary line of **Review legacy index source** says plainly how many notes stay in the Index after you unlink the folder, and the empty organizer says what to do when the vault has no Markdown note.
- The health check shows a Library's or heading's name instead of an internal key.
- When a new note cannot be filed in its Library and KBCC removes the unused file, the message now says the file was removed using your Obsidian deletion settings instead of "moved to Obsidian's trash". If the file cannot be removed it is kept and the message says so, as before. This closes the known limit named in 0.28.0.

### Maintenance

- Minimum Obsidian remains 1.13.0. The plugin ID, command IDs and data formats are unchanged. No runtime dependencies or network access are added.
- The maintainer raised the size limits for these changes: CSS to 180,000 raw / 26,000 gzip bytes (was 175,000 / 23,700) and the JavaScript gzip limit to 355,000 bytes (was 350,000). The JavaScript raw limit stays 1,320,000 bytes.
- Release process: a release tag must now point at the newest commit on `main`, the release is published through a draft, and a last read-only step checks the published release (four files, checksums, attestations, notes, not a draft, immutable). Version tags are protected, and from this release on the files and tag of a published release cannot be changed. This release is the first to run these steps on this repository.
- Physical iPhone/iPad, a folding phone, VoiceOver, native touch/keyboard and two-device Sync remain **unverified** for 0.28.1, and no check of this release was run in the Obsidian app itself: the layouts were checked in test browsers and the save handling in automated tests. See the [0.28.1 evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.28.1/docs/release-evidence/0.28.1-iphone.md).

## 0.28.0

### Getting to KBCC

- New link `obsidian://kbcc-open` opens KBCC, for example from an Apple Shortcut on the Home Screen. The link accepts no extra data.
- New commands **Open inbox** and **Open index** go straight to those pages. Every KBCC command now has an icon, so the phone toolbar no longer shows "?" for them.
- New setting **New tab buttons**, under Navigation and behavior, adds **Knowledge base** and **Quick entry** buttons to Obsidian's New tab page. It is off by default and set per device. If Obsidian changes that page, no buttons are added and no error is shown.
- The KBCC tab is now titled **KBCC**, so the title is no longer cut off. The plugin's public name is unchanged.
- New setting **Short command names** shows "KBCC" instead of the full plugin name in front of KBCC commands in the command list. It is off by default and set per device. Typing "kbcc" finds the commands either way, and command IDs are unchanged.

### Opening notes

- A note that is already open now comes to the front in its own tab instead of opening a second copy. This works with all three **Open notes** choices; if the note is open in several tabs, the most recently used one is shown.
- The **Open notes** choice "Current tab" is renamed **Last note tab**, which is what it does: it reuses the last note tab, not the KBCC tab. Your saved choice is kept.
- When **Add to collection** is ticked while creating a note, the new note now opens after the collection picker is finished, so the picker no longer sits on top of it.
- On a phone or a narrow pane, the second click of a double-click on a title no longer lands on something else in the details page that opened under it. A single tap still shows the details first.

### Phone layout

- On iPhone the KBCC list uses the full width: no double margin at the edges, no empty column beside note titles and no blank band above the bottom bar, so longer titles fit. Checked in phone-size test browsers, not on a physical iPhone.

### Imports and settings

- Both import windows can no longer be closed while an action is still running, so you always see the result and the Undo summary.
- When a new note cannot be filed in its Library and Obsidian does not move it to the trash, KBCC now says the note was kept instead of "moved to trash". Known limit, as before this release: when Obsidian is set to delete files permanently instead of using a trash, the message still says "moved to trash".
- Text typed in a KBCC settings box is saved when Obsidian goes to the background. When Obsidian quits, it waits for this save for at most 3 seconds; if a long save is already running, those 3 seconds can end before the text is written. A quit during start-up, before the layout is ready, is not covered.

### Maintenance

- Minimum Obsidian remains 1.13.0. The plugin ID, existing command IDs and data formats are unchanged. The two new settings are stored on each device, not in synced data. No runtime dependencies or network access are added.
- The maintainer raised the size limits for these changes: JavaScript to 1,320,000 raw / 350,000 gzip bytes (was 1,303,000 / 345,000) and CSS to 175,000 raw bytes (was 170,000). The CSS gzip limit stays 23,700 bytes.
- Physical iPhone/iPad, VoiceOver, native touch/keyboard, two-device Sync and a real quit of the Obsidian app remain **unverified** for 0.28.0. See the [0.28.0 evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.28.0/docs/release-evidence/0.28.0-iphone.md).

## 0.27.3

### Note opening

- A note opened from a Command Center window, for example from Manage index, now comes to the front. Before, it could load in a hidden tab, so nothing seemed to happen. Showing the Command Center also makes it the current tab.

### Damaged data file

- If the plugin's data file (`data.json`) is damaged and cannot be read, the plugin no longer treats it as missing and starts a fresh setup over it. At start-up it restores its automatic backup from the same device, or, when there is no usable backup, stays read-only with a message. The damaged file is first kept as a dated copy, and that copy is never overwritten. If the copy cannot be made, nothing is restored and the plugin stays read-only.
- A data file that is truly missing is handled as before. A damaged file that arrives through Sync while the plugin is running is not covered by this change.

### Maintenance

- One development tool (cross-spawn) was updated in the lock file. No runtime dependencies were added.
- Minimum Obsidian remains 1.13.0. Plugin and command IDs, data formats, CSS and size limits are unchanged. No network access is added.
- Physical iPhone/iPad, VoiceOver, native touch/keyboard and two-device Sync remain **unverified** for 0.27.3. See the [0.27.3 evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.27.3/docs/release-evidence/0.27.3-iphone.md).

## 0.27.2

### Settings saving

- If the Settings page is open with unsaved typing when the plugin stops, for example when it is turned off or updated, that typing is now saved. Before, it could be undone and the old value shown again. This also covers iPhone, where Obsidian closes the Settings page after the plugin stops (automated tests only; not checked on a physical device).
- Saves asked for after the plugin has stopped are still refused. Sync, read-only and newer-data safeguards are unchanged.

### Maintenance

- Development tools updated, including eslint 10. No runtime dependencies were added.
- Export and import selection code was tidied with no change in behaviour. Export files keep the same contents.
- Release workflow actions moved to newer pinned versions.
- A new release check confirms the plugin uses no Obsidian feature newer than its minimum version, 1.13.0.
- Minimum Obsidian remains 1.13.0. Plugin and command IDs, data formats, CSS and size limits are unchanged. No network access is added.
- Physical iPhone/iPad, VoiceOver, native touch/keyboard and two-device Sync remain **unverified** for 0.27.2. See the [0.27.2 evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.27.2/docs/release-evidence/0.27.2-iphone.md).

## 0.27.1

### Note opening and recovery

- Explicit **Open note** actions bring the selected note to the foreground, even when Obsidian normally opens new tabs in the background. The shared opener retains the configured current-tab, new-tab or split preference.
- Index Manager, nested Taxonomy Health and saved-note recovery dialogs close after successful opening. Failed opens show feedback and keep their action available to retry.
- Attachment dialogs stay open while files are being copied. If link insertion fails afterward, copied-file locations stay visible and the same batch cannot be submitted again.
- A note saved before filing or refresh fails is presented through saved-note recovery, avoiding an invitation to create the file again. Failures before the file is written remain retryable.
- The workspace resize handle opts out of Obsidian's mobile workspace swipe handling; ordinary content gestures remain available.

### Sync and compatibility

- Sync refresh retains edit-admission ownership through its complete refresh interval, avoiding a queue deadlock between reloading data and newly admitted local changes.
- Newer or unsupported data is checked before device-local Undo/history side effects. A later supported reload can recover retained history without downgrading unknown data.
- Minimum Obsidian remains 1.13.0. Plugin and command IDs, data formats, dependencies, CSS and size budgets are unchanged. No runtime network access or online-cover loading is added.
- Automated gates and synthetic native-desktop workflows are separate from physical-device evidence. Physical iPhone/iPad, native touch/keyboard, VoiceOver and controlled two-device Sync remain **unverified** under a fresh maintainer-authorized waiver. See the [0.27.1 evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.27.1/docs/release-evidence/0.27.1-iphone.md) for the exact scope.

## 0.27.0

### Recovery and organization

- Open **Sync & recovery center → Review kept copies…** to inspect a retained rescue or data backup and restore one knowledge base as a new base. Existing bases and the retained copy stay unchanged; opening the restored base is a separate choice.
- Strengthened backup preservation, conflict-copy verification and interrupted rename recovery. Restores refuse changed source copies or stale reviews before applying a change.
- Undo/Redo now checks that its history matches the organization on this device. Older or mismatched history may reset after updating; notes and organization stay unchanged. New organization changes also have more reliable history recovery across restart.
- Adding an existing note offers a clear choice when it matches an imported entry. Link and unlink reviews explain their organization effects before confirmation.

### Setup, notes and attachments

- Changing an existing base's Inbox during setup previews the effect on Inbox membership before confirmation. Cancel keeps the setup draft; Apply rechecks the reviewed state and saves the setup as one undoable organization change. Folder descriptions distinguish note storage from Index membership.
- New-note names that would be hidden or empty are rejected before a file is created, with feedback beside the name.
- Attachment dialogs show their destination and only offer cursor insertion when the intended note owns the editor. Recoverable errors keep the draft open. If files were copied but their links could not be inserted, their paths remain visible and the dialog prevents copying the same batch again.
- Attachment names are checked for case and Unicode-equivalent collisions. Numbered names and bounded exclusive-create retries avoid overwriting existing files; unrelated storage failures are not retried as name collisions.
- Existing non-Markdown attachments opened from the Command Center use a new tab. Obsidian and the device determine which file types they can display.

### Everyday interaction

- Folder organization menus defer note enumeration until the action is chosen and reject selections renamed, removed or replaced in the meantime. Backlinks update the changed sources without rebuilding the whole graph during ordinary link resolution, with a refreshed view when a full rebuild is needed.
- Edits unrelated to Generic search results no longer restart the search. Related note changes and clinical proposal discovery still invalidate results; an empty unresolved-placeholder queue avoids building unused note candidates.

- Index removal and placement-reset messages explain when custom placement and sibling order are discarded, and that adding a note back does not recreate that arrangement. Undo commands distinguish an Organizer batch across affected bases, organization in the current base, and the latest Quick append.

- Attachment lists distinguish files with the same name and describe unresolved references without assuming a Sync failure. Expanded attachment details and relevant focus survive harmless refreshes.
- Touch rearrangement tolerates unrelated display refreshes while retaining stale-destination checks. Text composition in filters is more stable, and the Obsidian Bases view better preserves its page and focus.
- Clearer keyboard focus, text contrast, touch controls and accessible cover status improve everyday navigation.
- Development checks now typecheck runtime and browser tests and guard the emitted runtime import graph. Library icons use one shared definition without changing their choices or order.

### Compatibility and limits

- The reviewed recovery, history, setup, attachment and interaction changes produce a 1,301,829-byte JavaScript build (344,174 gzip), up 51,836 raw / 14,552 gzip bytes from 0.26.1. Explicit JavaScript limits are now 1,303,000 raw / 345,000 gzip bytes; CSS limits remain unchanged. No runtime dependencies are added.
- Minimum Obsidian version remains 1.13.0. The plugin ID, command IDs, shared organization format 17 and portable package format 7 are unchanged. No runtime dependencies, network access or analytics are added; covers remain local-vault-only.
- Older or mismatched device-local Undo history may reset once after updating. Returning through an older version can discard its verification and trigger another reset. Local rename recovery uses an updated journal; an older plugin encountering unfinished newer rename recovery can enter protected recovery mode.
- Restoring a kept copy creates a new knowledge base; it does not restore missing Markdown notes or attachments. Full retained copies can include multiple bases, private paths and history. **Clear device-local data** does not delete those files.
- Automated browser checks are separate from native Obsidian, physical iPhone/iPad, VoiceOver and controlled two-device Sync checks. See the [0.27.0 release evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.27.0/docs/release-evidence/0.27.0-iphone.md) for the exact executed scope and remaining limitations.

## 0.26.1

### Safer organization data

- If `data.json` is missing when Obsidian starts but an earlier same-device backup (`data.json.bak`) can be read and recognised, KBCC now keeps an exact copy of that backup (`data.json.bak-kept-<timestamp>`) before anything new is saved, and says where it is. If the backup cannot be inspected or copied, organization stays read-only instead of overwriting it. A missing, unreadable or malformed backup is not copied. The backup is never loaded automatically.
- The Sync & recovery center says plainly that organization is stored in this plugin's data, not in notes, and how to check sync on each device (Settings → Sync → Vault configuration sync → **Active community plugin list** and **Installed community plugin list**). It shows a neutral "Last time plugin data changed outside this session" fact without interpreting it.
- Troubleshooting explains the kept-backup copy, and that a conflict-rescue file cannot be imported through the Import center yet.

### Fewer lost edits

- Quick Append and the Library editors keep your typed text after an unchanged Sync reload instead of refusing to save. A real knowledge-base change is still refused, and a reload in progress asks you to try again with your text still open.
- Simple name, confirmation and group dialogs run their action once even if Enter or the button is pressed twice.
- Closing the command center while it is still loading no longer leaves it rendering or listening in the background.
- ENT promote and re-place actions only rewrite the real top-level heading, never a `# ` line inside frontmatter or a code block, and keep every line ending as it was.

### iPad and readability

- With **Split view on wide screens** on an iPad, rows, row menus, disclosures, header buttons, Undo/Pin, related notes and the resize bar keep 44-point touch targets, and heading levels keep their indentation.
- Note detail labels and section headings use a more readable text colour.

### Release safety

- Development-only dependencies were updated so the high-severity dependency audit passes. 13 moderate development-dependency findings remain, with no non-breaking fix; none are in the plugin file.
- The release workflow now verifies downloaded assets against `SHA256SUMS.txt` before attesting and publishing, and the leaked-local-path check covers Linux, temporary and `file://` paths.
- The reviewed safeguards and release news add 3,530 raw / 1,107 gzip bytes over 0.26.0. After disclosure of the 122-byte gzip overrun, the maintainer directed publication; the JavaScript size limits are now 1,251,000 raw / 330,000 gzip bytes. The tested build remains 1,249,993 / 329,622 bytes, with no new runtime dependencies.

### Compatibility

- Minimum Obsidian version stays 1.13.0. Data formats, command IDs and the plugin ID are unchanged. No dependencies, network access or analytics are added.
- Physical iPhone/iPad and controlled two-device Sync were **not tested** for 0.26.1; publication follows the maintainer's candidate-specific instruction. Automated browser tests and the synthetic Mac Obsidian check are supplemental, not physical-device passes. See the [0.26.1 release evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.26.1/docs/release-evidence/0.26.1-iphone.md).

## 0.26.0

### More room to browse

- Use a compact desktop header with the base switcher and primary actions. Workspace title, description and statistics live under **Details**, while advanced search and saved-search actions live under **Filters** with visible active-filter counts. Index and note details retain independent scrolling.
- Resize the index/detail divider with a pointer or keyboard, expand or hide details, and reset the preferred width. Width preferences stay on this device, not in synced organization. Narrow screens keep full-width details; wide iPads may opt into split view.

### Attachments within reach

- Show files linked or embedded in a selected note directly beneath its main actions, including recognized property links and local cover references. File links wrap, duplicates are combined, and unavailable files are distinguished from an empty list.
- Open existing attachments through Obsidian without rewriting notes, reading file contents for previews, downloading remote files, or creating missing notes. File opening support depends on Obsidian and the device.
- Move ordinary metadata under **Note details**, keeping safety information visible and attachments easier to reach.

### Compatibility and verification

- Minimum Obsidian version stays 1.13.0. Synced organization, portable/recovery formats, command IDs, dependencies, network permissions and local-only cover policy are unchanged.
- Bounded feature budgets cover the new attachment and adjustable-workspace code: JavaScript 1,250,000 raw / 329,500 gzip bytes, CSS 170,000 raw / 23,700 gzip bytes. Test and coverage thresholds are unchanged.
- Physical iPhone/iPad and controlled two-device Sync remain **unverified**, under this candidate's maintainer-authorized publication instruction. Automated browser checks are supplemental, not physical-device passes. See [0.26.0 release evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.26.0/docs/release-evidence/0.26.0-iphone.md).

## 0.25.1

- Wrap long linked-note titles, backlink filenames, and IDs in record details instead of letting them push the panel sideways. Rows grow with their text, and IDs move below titles when space is limited, including the narrow desktop inspector. The phone/tablet detail header stays fixed.
- Keep long selected-note headings readable after following a related note. Preserve touch targets, keyboard activation, mixed-direction text, and Back navigation.
- Add twelve Chromium/WebKit relationship-row regression cases across six phone, tablet, split-view, and desktop layouts, including long unbroken text and fixed-height host buttons.
- No note content, organization data, data format, dependency, network permission, or online-cover behavior is changed. Minimum Obsidian version remains 1.13.0.
- Physical iPhone/iPad and controlled two-device Sync remain **unverified**, under a fresh maintainer-authorized publication waiver. Automated browser tests and the synthetic Mac Obsidian wrapping smoke check are supplemental only. See the [0.25.1 release evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.25.1/docs/release-evidence/0.25.1-iphone.md).

## 0.25.0

### Attach files of any type

- **Attach file to current note…** accepts up to 20 files per action, each up to 100 MB, of any type: PDF, Word, PowerPoint, Excel, images, audio, video, ZIP and more. The form lists each file with its size and whether it will preview, and refuses oversized selections before copying.
- New **Show in note** choice: by default, images, PDFs, audio and video are embedded so they display inside the note, and other types become ordinary links. You can also embed every file or link every file. All links from one action are inserted together, in selection order.
- A note that cannot take the links (for example, an unclosed code block) is refused before any file is copied. If links fail after copying, the message gives the reason and the form closes so a retry cannot duplicate files. Opened from the Command Center, a cursor default starts at the end of the note.

### Easier to use

- Saving a setting no longer skips the setup wizard. **Run setup again…** (command, and **Settings → Setup wizard**) reopens it for Generic knowledge bases; ENT bases and paused editing are refused with a notice. The wizard asks for your own name and names the next step when it finishes.
- Plain-language command names, such as **Organize notes…**, **Where is this note organized?**, **Check sync and backup status**, **Back up, export, or import…** and **Create note…**. Command IDs are unchanged, so hotkeys and mobile toolbar entries keep working.
- About fifteen technical notices are rewritten in plain words with the same safety guidance. Organizer labels use "command center" instead of "KBCC". Header counts use the singular for one item and hide zero counts.
- On desktop, **Arrange** (**Edit** in Collections) and **Undo** sit in the header beside Add and Organize; the remaining controls are under **More**. Phone and tablet layouts are unchanged.

### Fixes and review safeguards

- Creating a note or attachment at the vault root no longer fails with "Folder already exists".
- Attachment headings such as `C#`, and headings indented by up to three spaces, are found instead of duplicated. Attachments and Quick append now agree on backtick code blocks.
- An attachment submission stays locked while copying, preventing repeated Attach actions from duplicating files even if the selection or destination changes.
- Setup rechecks the original knowledge base after opening and before saving; it never changes an ENT base to Generic. A pending Sync check keeps the draft open, and a settled unchanged reload saves into the current settings rather than an obsolete copy.
- Desktop Undo remains visible in narrow and compact panes as well as wide windows.
- Edits outside a knowledge base still refresh the open Command Center, because external backlinks and in-flight searches depend on them. The proposed redraw-skipping optimization was withdrawn after independent regression review.

### Compatibility and verification

- No data-format, dependency, network or online-cover change. Store/base 17, portable package 7 and recovery 13 are unchanged from 0.24.0.
- JavaScript budget raised by the measured size of these changes to 1,231,000 raw / 324,000 gzip bytes.
- The maintainer explicitly directed **publish** without physical iPhone/iPad or two-device Sync checks. These remain **unverified**, not passed. See the [0.25.0 release evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.25.0/docs/release-evidence/0.25.0-iphone.md).

## 0.24.0

### Collections made easier

- Show **New collection** and **Add notes** directly in My Collections. The global Add menu and destination picker can create another collection even when collections already exist.
- Offer **Add notes here** and **Create note here** from collection and subheading menus, including collapsed and populated destinations, with exact destination breadcrumbs.
- Show current Collection memberships as searchable checkboxes in **Organize this note**. Create collections and nested subheadings inline; Review → Save commits their structure and memberships together. Cancel creates nothing, and one protected Undo restores the previous state.
- Preserve primary Index/Library placement for collection-only edits. Close unchanged reviews with enabled **Done — no changes needed**; reject stale or unavailable destinations safely.

### Workflow reliability

- Search a collection and its nested members, retaining search filters on return from opened notes and cross-base navigation. Unresolvable imported collection-scoped saved searches are omitted rather than broadened.
- Require recoverable Undo for destructive organization changes and refuse stale desktop drag destinations before removing a membership.
- If note creation succeeds but filing fails, offer **Open saved note** and **Organize saved note** without recreating the file. Recheck write eligibility at note/template/append/attachment boundaries and preserve Quick Append drafts on failure.
- Find recovery exports across configured export folders plus the legacy location using a bounded metadata-only scan. Distinguish unavailable folders from empty results.
- Hide empty smart queues with an option to show them. Retain touch-sized Collection controls, wrap tablet pagination and use a single-row tablet organizer footer when space permits.

### Safety and verification

- Ordinary organization does not move or rewrite Markdown. No dependency, analytics, online-cover support or network-permission change is introduced.
- Protect Collection-scoped saved searches with store/base format 17, portable package 7 (saved views component 2), recovery 13, device-local history 5 and return-navigation history 2. Workspace remains version 3. Older supported formats remain readable, including version-4 pending Undo journals. Older builds reject newer packages and protect newer organization read-only instead of silently broadening a search. Update every syncing device to 0.24.0; a writable downgrade requires matching older plugin assets and a complete pre-upgrade organization backup.
- Importing a saved search now replaces its optional filters exactly, so an existing Collection scope or availability filter cannot leak into a different imported search.
- Explicit feature budgets are 1,225,000 raw / 322,000 gzip JavaScript bytes and 163,000 raw / 22,600 gzip CSS bytes. Existing automated coverage is supplemented by a disposable-vault native Obsidian smoke pass; exact final versioned checks are recorded separately.
- After physical iPhone/iPad and controlled two-device Sync limitations were disclosed, the maintainer explicitly directed **publish** for this candidate. These device checks remain **unverified**, not passed. This fresh 0.24.0 authorization does not reuse earlier waivers.
- See the [0.24.0 release evidence](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.24.0/docs/release-evidence/0.24.0-iphone.md) for versioned validation and limits. Local-vault images remain the only supported covers.

## 0.23.1

### Cover setup and mobile Library settings

- Keep Save display visible outside the scrolling settings form, including short viewports, with explicit unsaved/saving/saved feedback. Drafts remain available across settings sections and after a failed save; notes are never changed automatically.
- Resolve a uniquely matching capitalized cover property (such as `Cover` when the setting is `cover`). An exact name always takes priority; ambiguous case variants require an exact selection.
- Accept a single-item image-link list and simple local Markdown image links, alongside vault paths and wikilinks. Remote URLs remain blocked, including URLs encoded inside Markdown links.
- Replace ambiguous missing-cover labels with specific guidance for missing/empty properties, unavailable notes or images, unsupported values, and loading errors. Diagnostics never expose the property value or private path.
- No data-schema, dependency, online-image permission, or note-content changes.
- The responsive settings footer adds 1,930 raw / 256 gzip CSS bytes over 0.23.0; bounded CSS limits are now 160,500 raw / 22,500 gzip bytes. JavaScript limits remain unchanged.

### Verification and release boundary

- After the physical-device limitation was disclosed, the maintainer explicitly approved publishing this tested update. Physical iPhone/iPad, native keyboard, safe-area, VoiceOver and controlled two-device Sync remain unverified; this is authorization for 0.23.1 only, not a physical-device Pass.
- The [0.23.1 evidence record](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.23.1/docs/release-evidence/0.23.1-iphone.md) separates automated synthetic-host validation from unexecuted device checks. Online-cover support remains excluded.

## 0.23.0

### Library Cards and local covers

- Configure each Library independently with List or Cards, a cover property, Small/Medium/Large cards, Portrait/Square/Landscape proportions, whole-image fitting or cropping, and up to six visible note properties.
- Preserve headings, nested subheadings, ordering and note actions in Cards. Missing covers use compact placeholders, long English/Arabic titles remain readable, and Arrange keeps its list presentation.
- Open Library settings directly from the toolbar or Manage libraries. Rename, customize, archive and restore Libraries; permanent deletion of archived custom Libraries uses guarded record reassignment. Built-in Library source classification remains protected.
- Load covers only from existing raster images in the vault. **Online covers are excluded from this release**, with no opt-in or remote-image loading path. Any image permission retained from a private test build is inert and can be removed by Clear device-local data. The earlier online-cover proposal remains deferred and unapproved; this release does not claim its privacy review is complete.

### Navigation and compatibility

- Replace the thick horizontal tab scrollbar with a clean scrollable strip and an always-reachable All sections picker. Preserve vertical reading position when revealing a tab, support right-to-left keyboard navigation, and keep Library settings reachable on narrow layouts.
- Preserve compact phone/tablet browsing, readable Cards and focus when opening record details. Ordinary Library and organization actions never move or rewrite Markdown notes.
- Store Library display profiles by stable identity with guarded Save/Reset, Undo and transfer. Organization uses store/base format 16, portable package 6, Workspace 3 and recovery 12. Update every syncing/importing device; older public builds protect newer data read-only rather than dropping display settings. A writable downgrade requires a complete compatible pre-upgrade snapshot.

### Verification and release boundary

- The maintainer explicitly accepted publishing this local-cover-only candidate with physical iPhone/iPad and controlled two-device Sync testing unverified. This is a fresh decision for 0.23.0 only, not a physical-device Pass and not a reused waiver.
- Exact final versioned validation belongs in the [0.23.0 evidence record](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.23.0/docs/release-evidence/0.23.0-iphone.md). Browser automation and Mac Obsidian checks do not establish physical touch, VoiceOver, software-keyboard, safe-area, image-memory or Sync behavior.

## 0.22.0

### Touch arrangement

- Add dedicated 44px drag grips on iPad and iPhone in Index and Library **Arrange**, and Collection **Edit**. Nest an Index subject under another subject, reorder siblings, move a subtree into another allowed group, or place Library and Collection records under headings and deep subheadings.
- Preview the destination with a highlight and release-to-place message. Scroll normally outside the grip; hold a drag near the list's top or bottom edge to auto-scroll. Desktop native dragging and labelled menu alternatives remain available.
- Exempt only the drag grip from Obsidian's sidebar-swipe recognizer, preventing diagonal subject drags from opening the drawer. No global touch gestures are disabled.
- Make **Undo** and **Redo** reachable in mobile **Details**. Every new drag move requires a protected Undo transaction. Index moves preserve descendants; Library moves preserve identity and classification while keeping the destination group consistent; Collection moves affect only the dragged membership.
- Cancel stale or interrupted gestures on refresh, Sync changes, rotation/resizing, backgrounding, extra touches, Escape, or release outside a valid target. Reject self/descendant nesting and recheck source and destination inside the queued transaction.
- Keep Markdown content, paths and frontmatter unchanged. No schema changes, dependencies, telemetry or network behavior were added.

### Verification

- The implementation passed 1,320 runtime tests, 171 Chromium/WebKit browser checks, three performance budgets and ten release checks, including the production build, coverage floors, lint, bundle and privacy-oriented static checks. The versioned release gate is recorded separately.
- The final versioned local gate passed 1,323 runtime tests, all 171 browser cases, three performance budgets and ten release checks, with enforced coverage, typecheck, zero-warning lint, production build and archive privacy checks. The dependency audit found zero vulnerabilities. Node 22 CI and the tag workflow repeat the gate before publication.
- Actual Obsidian 1.13.7 desktop mobile emulation verified trusted touch nesting without sidebar takeover, deep Library mouse/trackpad-style placement, exact Undo/Redo, reload persistence and normal row scrolling. All 26 synthetic Markdown hashes were unchanged, with no captured renderer errors. These checks are not physical-device passes.
- JavaScript limits are 1,175,000 raw / 309,000 gzip bytes; CSS limits are 153,000 raw / 21,100 gzip bytes, explicitly accounting for the new gesture controller and safety guards.
- After the remaining physical iPad/iPhone testing gap was explicitly reported, the maintainer directed **Publish** for this candidate. Physical touch/Pencil/trackpad, iOS/iPadOS, VoiceOver and controlled two-device Sync remain unverified. See the [0.22.0 evidence record](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.22.0/docs/release-evidence/0.22.0-iphone.md).

## 0.21.0

### iPad workspace

- Keep the compact, single-column mobile layout on iPad at every width, including landscape and Split View. The Index fills the available width instead of sharing a small pane with the desktop inspector.
- Keep tabs and Search/Filters pinned while the overview and counts scroll away. Desktop wide-pane layouts remain unchanged.

### Easier note organization

- Open an existing note's KBCC editor action or current-note command directly into **Choose location → Review**. Current Index or Library placement prefills the controls where available.
- Choose an exact Index heading and nested indexed-note or unresolved-placeholder parent. Breadcrumbs distinguish destinations; large parent lists offer local search with at most 300 matching choices while retaining the current selection.
- Review the exact before/after placement and **Save organization** in one Undo-protected transaction. An unchanged placement offers **Done — no changes needed**. **More options** keeps Collections and additional knowledge bases available; the full bulk workflow remains supported.
- Recheck the selected note, target parent, ancestor chain, base state, and Sync generation before and inside the save transaction. Stale or incompatible destinations cannot silently fall back to the root. Explicit parent changes move only the selected leaf, never its dependent subtree; protected ENT source classification remains authoritative.
- Preserve focus through asynchronous base changes and refuse review/save if the original note disappears. Fix hidden simple-mode controls occupying space and give native dropdowns an explicit 44px height.
- Organization changes remain in plugin data: no Markdown files are created, moved, renamed, deleted, or rewritten by this workflow. Existing data formats and the stable plugin ID are unchanged.

### Verification

- Add iPad landscape, portrait, Split View, rotation, sticky controls, and desktop-preservation regressions, plus single-note entry, searchable nested placement, exact Save/Undo/Redo, prefill, stale-target, and focus checks.
- The pre-versioned implementation passed 1,226 runtime tests, 141 Chromium/WebKit browser cases, three performance budgets, and ten release checks. A disposable Obsidian 1.13.7 desktop mobile-emulation run verified real UI Save, exact Undo/Redo, reload/prefill, and unchanged hashes for all 26 synthetic Markdown files. Versioned release checks are recorded separately in the candidate evidence.
- The versioned local gate passed 1,229 runtime tests, 141 Chromium/WebKit browser cases, all three performance budgets, ten release tests, coverage floors, typecheck, lint, bundle limits, and the three-file archive privacy check. The dependency audit found zero vulnerabilities. Local validation used Node 25.8.1; GitHub Actions repeats the complete gate on the required Node 22 before publishing.
- Keep the small feature budget explicit: JavaScript limits are 1,160,000 raw / 305,000 gzip bytes; CSS limits are 150,000 raw / 20,600 gzip bytes. No dependencies were added.
- After the physical iPad/iPhone verification gap was explicitly reported, the maintainer directed **Publish** for this candidate. This candidate-specific waiver leaves physical touch, software keyboard, Dynamic Type, VoiceOver, and controlled two-device Sync unverified; automation and desktop emulation are not physical-device passes. See the [0.21.0 evidence record](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.21.0/docs/release-evidence/0.21.0-iphone.md).

## 0.20.1

### Mobile browsing

- Replace the large overview in compact mobile views with a base switcher, Add, and Details. Keep the title, statistics, Organize, and secondary actions available inside Details, leaving more space for notes.
- Keep section tabs and Search/Filters visible while browsing. The overview and result statistics scroll away; desktop layouts remain unchanged. Focused search reduces the pinned controls further to leave room for the keyboard.
- Open Filters in a bounded, independently scrollable panel below the toolbar without moving the note list. Keep keyboard-focused rows clear of the toolbar and leave bottom clearance for Obsidian's navigation controls.
- Preserve the intended search result, query, list position, and keyboard focus through inspector Back and same-page refreshes. Fix touch Clear activation after returning from a result, and clean up pointer, scroll, and resize listeners across view changes.
- This update changes presentation and interaction only; it does not change the stored data format or move, rename, delete, or rewrite notes and organization.

### Verification

- Add production-renderer Chromium/WebKit regressions for mobile browse space, sticky controls, bounded Filters, touch/mouse search and Back/Clear, keyboard focus, enlarged text, and unchanged desktop geometry. Release checks enforce existing coverage, performance, bundle, privacy, and metadata gates without raising their limits.
- The versioned local gate passed 1,188 runtime tests, 117 Chromium/WebKit browser cases, all three performance budgets, ten release tests, coverage floors, typecheck, lint, dependency audit, bundle limits, and the three-file archive privacy check. GitHub Actions repeats the release gate on Node 22 before publishing.
- After the untested physical-iPhone, VoiceOver, and controlled two-device Sync scope was explicitly reported, the maintainer directed publication. This candidate-specific maintainer-authorized waiver leaves those checks unverified for 0.20.1 only; desktop Obsidian and Chromium/WebKit emulation do not establish a physical-device Pass. See the [0.20.1 evidence record](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.20.1/docs/release-evidence/0.20.1-iphone.md).

## 0.20.0

### Safety

- Permanent base deletion now records the causal state that the deleting device observed. Unseen offline edits are preserved in conflict rescue before deletion, regardless of wall-clock ordering. Legacy timestamp-only tombstones rescue conservatively; a failed rescue blocks adoption. Upgrade every editing device to receive the corrected merge behavior.
- Identical external reloads preserve open Organizer drafts and prepared reviews. Relevant changes keep selected notes and destination choices, invalidate Apply, and offer a fresh review. Pending reloads still fence writes, including the presentation phase. Removed destinations are never silently replaced.
- Reconcile accepted external metadata inside the reload's existing operation before rendering, avoiding a nested-save queue stall and keeping newly rendered controls valid after cleanup.
- Attachment heading and marker insertion now excludes BOM-aware YAML frontmatter and shares the same body-boundary parser as Quick Append.

### Workspace

- Preserve pagination, selection, scrolling, and keyboard focus across same-route refreshes and disclosures. Show-more focus remains on a live control or the first newly revealed row.
- Separate entry counts from linked notes and placeholders, group Library navigation, and provide explicit search scope, availability, and linked-first controls. Saved searches and note-return routes preserve filters; older saved routes keep their original broad-search defaults.
- Add comfortable/compact density, readable status text, actionable empty Collections, and an inspector that stays collapsed until needed.
- Simplify create-note and first-run forms with optional details, and organize export around transfer, private backup, and custom-selection purposes. Recovery status and next actions precede technical diagnostics.
- Restore readable Settings, recovery, and import-completion button labels that native icons previously replaced. Compact Settings spacing now fits its controls instead of reserving a 320px-tall blank area; selectors and Manage buttons retain 44px mobile touch targets.

### Engineering and verification

- Chunk and cancel cold-search inventory preparation before expensive work; extract search inventory, view focus/state, presentation guards, and shared operation queues into independently tested helpers.
- Use elapsed-time search checkpoints and bounded projection retention to reduce unnecessary timer waits and allocations. In the synthetic Chromium 250,000-note / 50-base benchmark, cold searches improved from 9.92–10.06 seconds to 2.33–2.61 seconds, and repeat searches from 3.69–3.75 seconds to 1.20–1.32 seconds, with identical counts and results. These measurements exclude real vault I/O and physical-device performance.
- Update development dependency resolutions for `fast-uri` and `js-yaml`; preserve browser failure artifacts in CI and include nested runtime modules in coverage.
- Add real production-renderer browser tests alongside the existing layout fixtures, with desktop/phone-sized light/dark checks, focus, refresh, scoped search, and modal interaction regressions.
- The final local 0.20.0 gate passed 1,176 runtime tests, 87 Chromium/WebKit browser cases, all three performance budgets, ten release tests, coverage floors, typecheck, lint, dependency audit, bundle limits and the three-file archive privacy check. GitHub Actions repeats the release gate on Node 22 before publishing.
- Raise the measured JavaScript bundle ceilings to 1,140,000 raw bytes / 300,000 gzip bytes to cover this feature set with a small integration margin; retain the stylesheet ceilings.
- After the untested physical-iPhone, VoiceOver, and controlled two-device Sync scope was explicitly reported, the maintainer directed publication. This candidate-specific maintainer-authorized waiver leaves those checks unverified for 0.20.0 only; desktop Obsidian and Chromium/WebKit emulation do not establish a physical-device Pass. See the [0.20.0 evidence record](https://github.com/drbinsaad/knowledge-base-command-center/blob/0.20.0/docs/release-evidence/0.20.0-iphone.md).

## 0.19.1

### Fixed

- Reconciled KBCC's derived record caches when Obsidian reports the workspace layout ready and again when its initial metadata scan finishes. On a Mac opening a newly synced vault, this prevents already linked Markdown notes from remaining displayed as false **No linked note** placeholders merely because KBCC projected records before Obsidian's metadata cache was ready. A genuinely unavailable Markdown file remains an unresolved placeholder.
- The reconciliation refreshes derived display state only. It does not move, rename, create, delete, or rewrite Markdown, and it does not change synced KBCC organization or its durable note-path bindings.

### Documentation

- Clarified that Obsidian Sync's **Active community plugin list** and **Installed community plugin list** settings are configured per device and must be enabled on each Mac where those settings should sync. KBCC's plugin files and plugin data must finish syncing before cross-device organization is expected to match.

### Verification

- Added startup-order regressions for both layout readiness and initial metadata readiness, including a delayed cross-Mac-style metadata cache where linked records first project as placeholders and then reconcile without changing Markdown or KBCC organization.
- The physical-iPhone Sync-startup, Dynamic Type, VoiceOver, iOS safe-area, software-keyboard, and physical-touch matrix was not executed. After that gap and the limits of the supplemental Mac Obsidian and automated responsive checks were explicitly reported, the maintainer authorized the 0.19.1 release with this scope waived and unverified for this candidate only. This release does not claim a physical-device Pass.

## 0.19.0

### Added

- Added **Create note here…** to every writable custom-Library heading and nested subheading menu. The existing Library creation profile, editable folder/template form, and safe Markdown creator are reused, while the selected heading path stays fixed and visible in the form. The action works at every supported nesting depth on desktop and touch menus; protected built-in clinical Libraries and compatibility read-only state remain unavailable.
- Added a **Return to KBCC** action beside the active-note organization indicator. When the current note path has a matching route captured as KBCC opened it, the action returns to that originating knowledge base, tab or Library, selected record, search, compact detail route, and list/detail position. The destination is saved before same-tab note navigation and survives Obsidian restarts. Without a matching path-bound route, it opens a clean KBCC Home instead of inheriting a different note's route.

### Safety and privacy

- Library destination IDs are re-resolved when the menu is used and again immediately before Markdown creation. A removed heading/subheading, archived or deleted Library, changed knowledge base, or read-only transition detected before creation writes no file. If placement fails after creation starts, only the exact file created by that operation is moved to Obsidian's recoverable trash, and only after its content is proved unchanged; otherwise the file is preserved and its path is reported. After successful deep placement, every owning ancestor expands so the created note is immediately reachable; unrelated Markdown is never moved or rewritten.
- Return history is a separate, bounded App-local value: at most 24 vault-scoped note routes and at most 256 KiB. It can contain the vault identity, note and selected-record paths, the KBCC base/tab, literal search text entered in KBCC, compact-detail state, bounded browse limits, and scroll positions; it is never written to synced <code>data.json</code>. Restored browse-row and structural-section limits are each capped at 10,000. KBCC does not read or copy note bodies into this history, but user-entered search text can itself be sensitive. Note and folder renames repair matching routes, deleted paths are pruned, malformed or foreign-vault state is ignored, stale bases or Libraries fall back to Home, and **Clear device-local data** removes this value with the other plugin-owned local state.

### Verification

- Added parser/bounds, same-tab durability, restart, foreign-note Home fallback, rename, clear, stale-destination, deep-nesting, paired editor-action lifecycle, accessibility, and wide/compact restoration regressions. The release remains gated by TypeScript, zero-warning lint and JSON validation, automatically discovered runtime tests and coverage floors, large-vault performance budgets, real-Chromium layout variants, production bundle budgets, Community static verification, dependency audit, release metadata, tag ancestry, checksums, and provenance attestations.
- The physical-iPhone, Dynamic Type, VoiceOver, iOS safe-area, software-keyboard, and physical-touch matrix was not executed. After that remaining gap and the limits of supplemental Mac Obsidian mobile emulation and automated responsive tests were explicitly reported, the maintainer authorized release with this scope waived and unverified for 0.19.0 only. This release does not claim a physical-device Pass.

## 0.18.0

### Added

- Added the **Global Note Organizer**, a three-step Notes → Destinations → Review workflow for organizing one or many existing Markdown notes across one or many KBCC knowledge bases. Shared destinations can be overridden or skipped per note; each targeted base keeps one primary Index or Library placement while Collections remain additive. Untargeted knowledge bases and memberships are preserved.
- Added vault-tree selection, one-time folder snapshots, File Explorer and editor context-menu actions for single notes, multi-selections, and folders, plus a progressive text-path drop target on the Command Center's **Organize** button. Folder snapshots include only current eligible Markdown descendants and never become linked-folder rules; unsupported drops fall back to the vault browser or context menu.
- Added an active-note organization indicator and read-only all-base membership detail. Its icon, label, tooltip, and accessible name distinguish current-base organization, Collection-only organization, other-base organization, ordinary unorganized state, and broken persisted references; red is reserved for broken state and color is never the only signal.

### Safety

- The organizer changes KBCC plugin organization only: it never moves, renames, creates, deletes, or rewrites a Markdown file and never changes linked-folder rules. Here **knowledge base** means an independent KBCC knowledge base, not an Obsidian `.base` file.
- Apply is available only after an exact before/after review and revalidates the selected file identities, destination state, and Sync generation. A stale review aborts before any partial organization change. Every affected base receives durable per-base Undo; the newest organizer batch also has in-session **Note organizer: Undo last multi-base change** and **Redo last multi-base change** commands.
- Kept required Undo protection and user-invoked Undo/Redo restart-durable with bounded version-4 device-local journals. Multi-base portfolio import stages every destination's required Undo together in one causally verified batch; the Global Note Organizer now stages every affected base through the same multi-base mechanism. If the Organizer's exact aggregate required-Undo snapshots cannot fit within the shared 4 MiB device-local budget, Apply fails closed before any primary plugin-store mutation.
- One Organizer review accepts at most 5,000 selected Markdown notes and 20,000 effective note/base directives. Its optional drop parser rejects every vault-qualified `obsidian://open` URI, including one that names the current vault; use an unqualified vault-relative path, a public context-menu action, or the Organizer's vault tree instead.
- Added a bounded, vault-scoped App-local rename-recovery journal so an interrupted Markdown rename can resume its KBCC path repair after restart. It may temporarily contain the vault identity and old/new vault-relative paths; **Clear device-local data** removes it together with the route/history and update-announcement records.
- ENT destinations retain protected eligibility, source-kind Library constraints, and canonical clinical Index grouping unless the existing profile setting explicitly permits visual cross-domain movement. The organizer rejects an incompatible clinical placement during preparation rather than weakening the preset.

### Verification

- The release candidate adds the maximum 5,000-note × four-base Organizer performance budget and Organizer real-Chromium layout variants to the existing automated gates. Real Obsidian 1.13.7 on macOS was also exercised with mobile emulation at 400 × 1267 portrait and 1267 × 400 landscape; a landscape footer defect found there was fixed and retested.
- The physical-iPhone, Dynamic Type, and VoiceOver matrix was not executed. After that remaining gap was explicitly reported, the maintainer authorized release with the physical-device scope waived and unverified; this release does not claim a physical-device Pass, and the Mac emulation is supplemental evidence rather than a substitute.

## 0.17.0

### Added

- Added **Why this appears** to Index row menus and record inspectors. The read-only explanation names every applicable authority independently—direct membership, each linked folder, protected ENT source, imported placeholder, exclusion, Library placement, Collections, pin/Next state—and displays a Markdown path only as storage location, never as an implied membership rule.
- Added **Manage index → Why included**, a base-wide summary that separates direct memberships, linked folders, protected sources, imported placeholders, hidden overrides, and location-only creation/storage folders. Inherited pre-v15 folder links can be opened in the existing review flow from the same surface.
- Added **Imported placeholders needing notes** as the first Smart Queue, plus **Open imported placeholder queue** and **Resolve next imported placeholder…** commands. Exact normalized title or configured-ID candidates are found across every eligible Markdown note in the vault, including unindexed notes and notes outside the active base's folder rules; the plugin never selects or links a candidate automatically and identifies any existing portable owners before confirmation.
- Added a same-engine predicted outcome to single-base portable import: new subjects, existing identity matches, incoming subjects still awaiting notes, complete before/after placeholder counts, placement totals, and the number of unresolved placeholders with at least one exact local candidate—not the raw number of matching notes. An import predicted to leave 100 or more selected subjects unresolved needs an additional acknowledgement.
- Added an import-completion handoff with the resulting unresolved count, **Open placeholder queue**, and immediate **Undo import** actions.

### Changed

- Reorganized Generic settings into three explicit concepts: **Index membership**, **Note storage and creation**, and **Portable blueprint and link progress**. Folder location no longer reads like automatic enrollment authority.
- Separated membership explanation, placeholder-queue construction, and portable-import simulation into independently tested runtime seams. Runtime tests are now discovered automatically, with enforced source coverage, large-vault performance, real-Chromium layout variants, bundle-size, dependency-audit, tag-ancestry, and release-checksum gates.
- Improved read-only behavior, keyboard/focus semantics, screen-reader context, bidirectional text, theme compatibility, and compact/desktop control reachability across the affected Index and import surfaces.

### Fixed

- Prevented long Index metadata, membership badges, placeholder status, and row actions from colliding or rendering duplicate **No linked note** text at desktop, narrow-pane, enlarged-text, and right-to-left widths.
- Made <code>data.json.bak</code> hold known-good previous committed authority before the primary write. A failed prerequisite backup or Sync fence performs no primary or compensating write and remains retryable; after a successful primary commit, backup advancement is best effort and may temporarily leave the backup one commit behind.
- Made required Undo protection and user-invoked Undo/Redo restart-durable with bounded version-4 device-local journals. Required operations stage the exact prior snapshot; Undo and Redo stage their exact pre-transition stacks plus the inverse snapshot needed to reconstruct the new stacks. Multi-base portfolio import stages every destination's required Undo together in one causally verified batch. Startup applies a staged result only when each committed semantic revision, head, and payload fingerprint matches; otherwise it preserves the exact pre-transaction history independently for each base. The operation fails closed before the primary write when that guarantee cannot fit within 4 MiB, including repair, restore, bulk removal, single-base or portfolio import, Undo, and Redo paths.
- Kept a previously linked portable subject in the placeholder queue when its Markdown file is temporarily missing while retaining the prior path binding, so the same path can resolve automatically when Sync delivers it again.
- Rejected a combined Workspace-settings and subject-catalog import when the incoming Workspace fields would change record projection. Single-base and multi-base portfolio review both direct users to import Workspace settings alone, let the vault refresh, then reopen the center and import Index, Libraries, Collections, or Study state; harmless combined imports whose projection fields are unchanged remain allowed.
- Kept portable subject identities stable across portfolio construction and later serialization instead of regenerating an identity after the bundle was prepared.
- Treated a successful Markdown-file create as the commit boundary: a later view-refresh failure now reports the exact created path instead of falsely presenting the whole create as failed and inviting a duplicate retry.

### Verification

- The release candidate is gated by TypeScript, zero-warning ESLint and JSON validation, automatically discovered runtime tests with coverage floors, a 500,000-record performance budget, seven real-Chromium row-layout variants, production build and bundle budget, Obsidian Community static verification, high-severity dependency audit, release metadata checks, tag ancestry, and SHA-256 release checksums.
- The physical-iPhone matrix was not executed. The maintainer explicitly authorized release with that scope waived and unverified; this release does not claim a physical-device Pass.

## 0.16.1

### Added

- Upgraded Generic bases with a preserved `legacy-primary-folder` source now show a persistent review warning in the Command Center and Settings. Once per active knowledge base in each Obsidian App session, the plugin offers the source-only Markdown notes currently available on the device for review: preserve any selected notes as durable direct members and unlink the folder in one Undo-protected transaction, intentionally **Keep linked**, or choose **Not now** without changing anything. Unlink requires an explicit confirmation that Obsidian Sync and the local folder contents are complete; a missing non-root folder blocks Apply instead of being mistaken for an empty source. The review never edits, moves, renames, or deletes Markdown.
- Index rows now explain their membership provenance with **Direct**, **Linked folder**, **Imported placeholder**, or **Protected source** labels, including compact and screen-reader equivalents.

### Fixed

- Legacy-folder review revalidates the exact source, folder availability, candidate list, metadata, vault paths, active base, Sync generation, and read-only state before commit. A stale or not-yet-synced review aborts without partial plugin-data changes, and unlinking does not accidentally unhide a separately direct member.

## 0.16.0

### Changed

- Generic Index membership is now explicit. A new base starts with no folder-authoritative Index source: the default new-note folder controls storage only, and neither it nor an Inbox, template, attachment, export, or per-Library creation folder enrolls notes merely because they are stored there.
- **Add existing note to Index**, the current-note action, and explicit Index creation persist direct membership for the exact note. That intent remains distinct even when the note also sits below a linked folder, so unlinking the folder cannot silently remove a note the user added directly.
- Folder-derived membership now exists only through a named linked-folder rule that the user deliberately creates and can remove. Hiding a matched note records a plugin-owned exclusion. Unlinking a rule changes membership only; it never moves, deletes, renames, or rewrites Markdown.
- Generic bases loaded from pre-v15 data convert the former `primaryFolder` behavior into one deterministic, removable `legacy-primary-folder` source. This preserves the pre-upgrade result set without keeping a storage setting authoritative. Historical snapshots and private same-vault recovery retain the source provenance.
- Generic grouping, nesting, Libraries, Collections, pins, queues, and membership remain plugin-data operations only. Obsidian `.base` files remain a separate read-only query-view integration and never become Command Center knowledge bases or membership rules.

### Fixed

- Startup and recovery now preserve the exact corrupt `data.json` bytes and compare them again at the queued write boundary. A readable replacement arriving through Sync wins over an older backup; any changed primary cancels restoration into protected read-only mode; primitive or array-shaped plugin data fails closed instead of being replaced with defaults; and both primary-save paths recheck Sync generation after their awaited backup write.
- Membership provenance is now enforced through version-15 synced data, version-11 recovery, and version-3 device-local Undo/Redo history. Pre-version-15 folder scope—including the legacy vault-root case—and older recovery/history are converted conservatively; portable `indexed` flags are migrated where needed but no longer act as a third Generic membership authority; and vault-root grouping retains the original top-level-folder behavior.
- Workspace and portfolio imports now reject restricted `exportsFolder` paths, and the final JSON write boundary validates the configured folder again before creating any directory or recovery/conflict file.
- ENT proposal-promotion and canonical-placement rollback now compares the exact same `TFile` content against the operation's last known write. If Sync or an editor changed that file, rollback preserves both the newer content and its current path and reports explicit recovery guidance instead of overwriting the concurrent edit.
- **Repair safe issues** now carries the exact reviewed preview through confirmation and rechecks it at the transaction boundary. Repair, bulk Index removal, and restore refuse to start unless every planned plugin-data change can be recorded for Undo.
- **Manage index** tabs now expose their tab/panel relationships and support arrow, Home, and End keys. Folder **Browse** in Settings now commits correctly when Settings is open in an Obsidian pop-out window.
- Cold cross-base search now reads metadata only for paths eligible for at least one Generic base; view-only saves no longer clone and serialize the full semantic graph three times; and inactive Manage index note lists stay lazy while large heading and diagnostic lists render in explicit 300-row pages.
- Late layout readiness can no longer attach listeners to an unloaded plugin instance. Attachment commands handle case-variant `.MD` extensions consistently, modal focus stays in its owning pop-out window, and the custom Obsidian Bases view follows the configured note-opening behavior.

> Older numbered release entries below describe the behavior of those published versions. References there to an “indexed folder” or “automatic folder scope” are historical and do not describe the 0.16.0 explicit-membership contract above.

## 0.15.0

### Added

- The **Exports folder** is now a setting. JSON backups, portable exports on mobile, and sync-conflict rescues previously always went to a fixed top-level `Knowledge Base Command Center Exports` folder; that stays the default, but it can now live anywhere — for example `KB/Exports`. Existing export files are not moved, and like every plugin folder it follows vault renames automatically.
- The setup wizard gains **"Keep everything in one folder"**: type one parent folder and press Apply, and every plugin folder nests under it — `KB/Inbox`, `KB/Knowledge Base`, `KB/Templates`, `KB/Exports` — keeping each folder's own name. Every field stays editable afterwards, so it is a starting point, not a constraint. With this, the plugin can run entirely inside a single folder of your vault instead of claiming several top-level folders.

## 0.14.2

### Added

- Changing the **Inbox folder** or the **Indexed notes folder** in Settings now commits on Enter, leaving the field, or Browse — and when the change would make notes stop appearing anywhere in the plugin, it first asks with the real count: "N notes in 'X' will leave the Inbox and no longer appear anywhere in this plugin." Cancelling leaves the setting untouched. Previously the change applied silently, and every note in the old folder vanished from all tabs and search without a word.
- Importing workspace settings now names any referenced folder that does not exist in this vault — "The imported Inbox folder “X” does not exist in this vault yet, so the Inbox will be empty until it is created or the setting is changed" — instead of silently importing a configuration whose views come up empty. The import itself is unchanged: referencing a not-yet-created folder is legitimate for a fresh vault.
- The setup wizard hints inline when a typed folder does not exist yet ("it will be created empty, and existing notes will not be indexed until they live inside it") and now requires an Inbox folder, matching the Settings rule.
- Diagnostics **Repair safe issues** now distinguishes "this note is gone" from "this note has not synced to this device yet". When registered notes are missing from this device, it lists them (up to 8, then a count) and asks before repairing, because the repair removes their index memberships, collection memberships, and pins — and that removal syncs everywhere. If nothing would be pruned, repair runs immediately with no dialog, exactly as before.
- A clinical custom-library placeholder now refuses **Create empty note / Create from template** up front when linking the created note would fail its compatibility checks, showing the exact reason instead of creating a file and then failing to link it. The same rules now live in one place for both the preflight and the real linking step, so they cannot drift apart.

## 0.14.1

### Fixed

- A note created through the new Inbox-default form could disappear from the plugin entirely — present in the vault but shown in no tab and found by no search — whenever it ended up outside the folder configured as the Inbox (for example when that setting names a different folder than expected, is empty, or the destination folder was edited in the form). Inbox membership is derived purely from the note living inside the configured Inbox folder, and a note outside it, outside the indexed folder, and not manually indexed belongs to nothing. The form now refuses to create an Inbox-destination note whose folder is not inside the configured Inbox folder and explains exactly what to change; the form's context line names the real folder; and if drift the form cannot see still lands the file elsewhere (a mid-form synced settings change, or a case-insensitive filesystem merging differently-cased folders), the note is added to the Index with an explanatory notice instead of vanishing.
- If you already created a note that vanished this way, the file is intact in your vault: either move it into the folder your Inbox setting names, or use **Add existing note** to index it.
- A follow-up audit of every create-and-file flow closed the same trap everywhere it existed, not just in the new form. The Inbox tab's own empty-state **Create note** button now opens the guarded form instead of the legacy one that bypassed the folder check. In the clinical profile, the plain **Create note from template or empty note** command previously seeded the ENT default note folder `01 Inbox` — which no clinical view ever shows (the clinical Inbox is a subfolder of it) — so every note created that way was invisible from the start; it now starts in the real clinical Inbox and refuses folders no clinical view would show. If filing fails *after* the file exists — the chosen collection or library vanished through Sync while the form was open, or the knowledge base switched mid-save — the note is registered in the Index (generic profile) or its exact path is named in the message, so a created note can never again silently belong to nothing.
- Adding or moving a note into a collection whose heading was deleted in the meantime no longer reports success while doing nothing — and a move whose target vanished keeps the note where it was instead of removing it from its source. Settings now refuses an empty Inbox folder, which would have made Inbox capture impossible.

## 0.14.0

### Added

- Creating a note now opens one unified form that files into the **Inbox by default** — type a title, press Create, done. A new **Destination** row at the top of the form shows where the note will go, and **Change…** re-targets the same form at the **Index** (choose a visual group), a **Collection** heading or subheading (chosen by full path, with a prompt to create the first heading when none exist), or any **Library** (choosing its heading or subheading first, exactly as before). Switching the destination re-seeds the folder, content mode, and template with that destination's own defaults, and every field stays editable for a one-note exception. Collections join note creation for the first time — previously a note could only be added to a Collection after it existed.
- If a synced change removes the chosen Collection or Library while the form is open, the note is still created and a notice explains it was left unfiled, rather than placing it under the wrong heading or failing after the file already exists.

### Changed

- **Quick entry: Create note…**, **Add → Create note**, **Create note from template or empty note…**, and the `obsidian://kbcc-create-note` URL all open the unified form directly in the generic profile; none of them ask for a destination up front anymore. The ENT clinical profile is unchanged: its protected proposal workflow and native-library restrictions are untouched.
- The separate **Create in Inbox** entry was removed from the Add menu because Create note now defaults to the Inbox. The empty-Index call to action still creates directly into the Index, where filing into the Inbox would look like nothing happened.

### Fixed

- Pasting very long text into a settings field or importing a workspace configuration containing one could persist a value the loader refuses, making the entire multi-base store open read-only on the next launch — on every synced device. Every writer now clamps user-editable text to the same 10,000-character bound the loader enforces, applied once more immediately before each save so no entry path can slip past it.
- Restored the plugin's older-web-view compatibility a second time. The bundle called the platform's `structuredClone` in 84 places; that API needs Chrome 98 / iOS 15.4, above the floor release 0.13.1 deliberately restored, and one call ran while the plugin class was still being constructed — so on an older Android web view the plugin failed to load at all. All call sites now use an in-house ES2018 clone helper, and the community verification script fails the build if `structuredClone` reappears in either the source or the bundle, closing the enforcement gap that let a DOM-declared global bypass the pinned compiler baseline.
- Every ordering that reaches persisted bytes or decides a cross-device tiebreak now compares strings by code units instead of locale collation. Two devices with different system locales could order the same tied library names, group titles, or provisional vault identities differently, which changed semantic fingerprints, reset sync ancestry, or made each device prefer its own copy indefinitely. Display-only sorts keep natural locale collation.
- A rejected write during the one-time startup migration or repair no longer aborts plugin loading. Previously the plugin was left enabled but with no view, no commands, and no settings tab — so the recovery guidance in its own warning was unreachable. It now degrades to the designed read-only state with the warning visible and the Sync & Recovery Center available.
- After a synced change was merged, the automatic view refresh ran while the reload guard was still armed, so the refresh's own bookkeeping saves were rejected and the open Command Center kept showing the pre-merge tree with an alarming notice. The guard now lowers once the merge is committed, immediately before the refresh, and re-arms for any change that arrives mid-refresh.
- The Manage index Diagnostics tab recomputes after membership and group changes made inside the modal instead of serving the list and count captured when the tab was first opened.
- Editing an extension topic's placement can no longer select one of its own descendants as parent, which would have created a hierarchy cycle that detached the branch from every root. The picker filters descendants out and validation refuses them at any depth.
- Folder fields now refuse the characters note titles already fold away (`\ : * ? " < > | # ^ [ ]`, trailing periods or spaces, and Windows-reserved names), which previously broke the wikilinks Obsidian builds from the full path.
- Portable exports order subjects with a consistent comparator; a subject with no parent previously compared inconsistently against its neighbors, so the exported order could depend on input order and JavaScript engine.
- Removed the unreachable legacy workspace import/export path inside Manage index (about 150 lines); the Export/Import center owns that flow and validates strictly more.
- The documentation no longer tells mixed-device fleets to install "0.12.x", which can no longer edit the current store format; upgrade guidance is now version-neutral, the troubleshooting cross-link points at the section that actually exists, and the What's new window description matches the real trigger rule.

## 0.13.3

Maintenance release. Nothing changes in how the plugin behaves; every message, command, and stored format is exactly as in 0.13.2.

### Changed

- Consolidated error-message handling. The same expression that turns a failure into readable text was written out in about fifty places, so improving one message meant editing all of them. It now lives in one helper. Every message you can see is byte-for-byte unchanged, including the five places that show a specific sentence rather than the raw failure text — that was verified by comparing every text literal in the source before and after.
- Documented moving a subheading itself on touch devices in the user guide, the troubleshooting notes, and the manual iPhone checklist. The feature shipped in 0.13.2, but the documentation still described moving records only, which is what made it look absent on iPhone in the first place.
- Updated the author contact on the project page.

## 0.13.2

### Fixed

- Restored the ability to rearrange nested subheadings on iPhone, iPad, and other touch devices. Nesting arrived in 0.13.0, but touch devices use labelled row action menus instead of drag-and-drop, and the subheading menu only ever offered moves between siblings — so a subheading could be created inside another one but never moved into or out of one without a desktop. Both the Collection and Library subheading menus now offer **Move under…**, which lists every valid destination by its full path together with an explicit top-level entry, and **Outdent one level** for the common case. Both actions also appear on desktop, where a precise menu move is often easier than a drag.
- A subheading move carries its notes and every nested subheading with it, in order. A destination is offered only when it is neither the subheading itself nor anything already inside it, and only when the moved branch still fits the five-level limit — so a tall branch is correctly refused a destination that a single subheading is offered. If a synced change replaces the layout while the destination list is open, the move is refused rather than applied to the wrong place, and if nothing qualifies the plugin explains why instead of showing an empty list.

## 0.13.1

### Fixed

- Restored compatibility with older mobile web views. The plugin declares a 2018 JavaScript baseline, but the bundler rewrites newer *syntax* only and never newer *library methods*, so four newer methods were reaching devices unpolyfilled. The most serious, `Array.prototype.at`, is used while classifying note paths and requires iOS Safari 15.4 or Chrome 92; below that it raised a type error instead of loading the knowledge base. The remaining three (`Object.fromEntries` twice in settings and sync merging, and `String.prototype.trimEnd` in Quick append parsing) require iOS 12.2 or Chrome 73. All five call sites now use equivalents inside the declared baseline, with identical behaviour for every input.
- Made the declared JavaScript baseline enforceable. The compiler configuration named no explicit type packages, so an installed dependency silently raised the effective language level and even declared one of those newer methods without providing it at run time. The baseline is now pinned, and a build fails if any newer method is reintroduced.

### Changed

- Updated build and development tooling: the bundler, the Obsidian API type definitions, the test runner, Node type definitions, and TypeScript. None of these change plugin behaviour; the compiler upgrade also retired two deprecated configuration options.

## 0.13.0

### Added

- Subheadings can now contain further subheadings, up to five levels including the heading, in both Collections and Libraries. **Add subheading** appears on any heading or subheading below that depth, pickers and Quick Entry label every destination by its full path (`Board review / Airway / Emergencies`), and removing a nested subheading promotes both its notes and its child subheadings to the parent rather than discarding them.
- Added a starter template pack under `templates/` covering study topics, source notes, projects, meeting or case logs, and a question inbox, each using the creation-time YAML-safe tokens, plus a guide explaining which token resolves where.
- Added a dedicated Apple Shortcuts guide documenting all ten fixed action-only URLs, why every query parameter is rejected, and how to build a Shortcut for the Home Screen, share sheet, or Back Tap.

### Changed

- Editing an indexed note no longer re-enumerates the vault. A vault or metadata event now rebuilds only the affected note's record and splices it into the cached ordering, instead of discarding the whole projection and re-scanning every Markdown file. Renames continue to take the full path deliberately, because a rename reprojects every stored path.
- Searching in **Manage index** builds only the active tab's list and reuses it between keystrokes, so typing no longer enumerates the vault once per character, and hidden tabs never pay for a list they do not display.
- Bulk **Remove from index**, **Restore to index**, and Library adoption resolve records and portable subjects through per-base maps instead of scanning every record for every selected note.
- Startup deep-copies the knowledge-base store once instead of three times before the plugin finishes loading.
- Collections and Libraries now render through one recursive structure renderer instead of two parallel implementations that had drifted apart; the Libraries tab regains the repair guidance its missing-count indicator had lost.
- Advanced knowledge-base data to version 14 and the multi-base store to version 15 so that nested layouts cannot be silently flattened by an older build; older versions display existing data read-only instead of writing a truncated copy back through Sync.
- Advanced portable packages to format version 5 and same-vault recovery packages to version 10. Older packages still import unchanged, and layouts nested deeper than five levels keep their notes by merging them into the nearest allowed level rather than dropping them.
- The external-Sync reload handler was restructured behind a typed per-capture outcome record. Behaviour is unchanged and verified as such; the goal is that a future branch cannot forget to record a rescue payload without failing to compile.

### Fixed

- Made canonicalization agree across the plugin. Sync winner selection, migration equality, and portfolio guard tokens previously used three separate implementations that disagreed about a literal `__proto__` key, so the same store could be canonicalized differently depending on which one asked.
- Made Unicode validation agree between Quick append and portable export. Text ending in an unpaired surrogate was accepted when written and rejected later during transfer validation; it is now rejected at entry.
- Enforced the ten-megabyte import ceiling on the two remaining desktop import paths, workspace configuration import and organization backup import, which read and parsed a chosen file without checking its size.
- Stopped the Taxonomy Health Center from repeating its stale-knowledge-base notice, and made every manager dialog share one staleness guard rather than six variants with different checks.
- Made guarded dialog timers resolve the window that created them, so a dialog in a pop-out window is no longer cancelled through the focused window.
- Removed unused exported functions and redirected tests that exercised wrappers the plugin never calls onto the code paths it actually runs.

## 0.12.1

### Fixed

- Prevented a permanent freeze when switching or creating a knowledge base while the Command Center was open. A view refresh could wait on the very transaction that started it, and because the stalled operation held an App-wide barrier, disabling and re-enabling the plugin did not recover it. Refreshes that run inside a base or organization transaction now save through that transaction instead of queueing behind it.
- Stopped Sync from silently discarding work when a knowledge base deleted on one device had been restored and edited on another. A base whose edits are newer than the deletion is now preserved in a private conflict rescue before the deletion is adopted; unedited copies still disappear quietly.
- Added an automatic same-device backup of plugin data. Obsidian rewrites `data.json` in place, so an interrupted write could leave no readable copy of any knowledge base. Every save now refreshes a parseable twin first, startup restores from it when `data.json` cannot be parsed, and the unreadable file is kept beside it for inspection.
- Preserved an already-merged synced update that was followed by an identity-less payload from an older build. That combination entered protected read-only mode without keeping the merged organization, which was then lost at the next restart.
- Stopped note titles containing `$&`, `` $` ``, `$'`, or `$$` from corrupting generated frontmatter through the YAML-safe creation-time template tokens. A title could previously inject a premature `---` line and break the note's properties.
- Stopped an empty configured topic-proposal folder from reclassifying every resolved note as a proposal during startup repair, which dropped manual index entries and rehomed subjects. An empty setting once again means the proposal folder is simply unset.
- Restored drag-and-drop arranging in Library tabs on desktop. Drop targets read their payload during `dragover`, where browsers deliberately withhold it, so drops were never accepted.
- Kept saved manual ordering intact when a group name is entered or stored with different capitalization. The move could previously replace an entire group's arrangement with the single moved record and leave the destination collapsed.
- Stopped a parent topic whose `curriculum_id` is stored in lower or mixed case from being reported as a permanent placement conflict in **Needs my decision**.
- Refreshed the record inspector after a vault or Sync change that arrives while the search box is focused, instead of leaving a deleted or renamed note's details on screen.
- Kept device-local Undo/Redo history, routes, and collapse state when a portable package legitimately contains collection headings whose stable IDs use an underscore or non-Latin characters.
- Made Index health resolve parent links exactly as the hierarchy does, so an accent, tatweel, or Unicode-normalization difference is reported instead of silently flattening the tree while the report claims there is nothing to fix.
- Migrated group aliases, ordering, collapse state, and manual arrangements when a folder outside the primary folder is renamed.
- Neutralized Windows-reserved device names that carry an extension, such as `con.jpg`, when attaching files. Such an attachment could not be created on Windows and made a vault carrying it unsyncable to Windows devices.
- Made the one-time envelope identity fingerprint independent of the device's language collation. Two devices with different system languages could otherwise compute different fingerprints for identical data and permanently reject a legitimate same-vault Sync; fingerprints written by earlier builds are still accepted.
- Allowed a manually repaired `data.json` to load into protected read-only mode instead of preventing the plugin from being enabled at all, which had blocked even read-only export of the surviving data.
- Cancelled the pending refresh timer on the window that created it, so unloading the plugin while a pop-out window has focus no longer leaves orphaned **Open Library** commands in the palette.
- Allocated portable subject identities once and saved them before a portfolio export, so re-importing a portfolio matches existing subjects instead of duplicating every linked subject.
- Stopped **Attach file** from rewriting every line ending in a note that mixes line-ending styles, and from refusing notes that quote a fenced code block inside an indented block.
- Kept the Quick append category editor open, with the typed draft intact, when a duplicate category name is rejected.
- Preserved the caret position while typing in the Taxonomy Health Center filter.
- Added the same stale-data guard the other manager dialogs use to **Manage knowledge bases**, so a rename or archive cannot act on a list that Sync replaced while the dialog was open.
- Made the bulk selection button in **Manage index** do what its label says, and cleared a stale selection when the search query changes.
- Stamped export and backup filenames with the local date instead of the UTC date.
- Set automatic text direction on every Settings text field so right-to-left names, including Arabic, are typed and displayed correctly.
- Buffered the **Recent changes limit** slider so dragging it saves once at rest instead of rewriting the entire plugin store on every step.
- Removed `versions.json` entries for versions 0.1.0 through 0.7.0, which have no published release. Obsidian 1.5 to 1.9 installations resolved those entries and failed with an opaque download error instead of a clear compatibility message.

## 0.12.0

### Added

- Added a one-time, device-local **What’s new** window after an existing installation upgrades to 0.12.0. It summarizes the release with an explicit, safe link to the exact GitHub release page; the plugin makes no request to GitHub, never shows the window on a truly fresh install, and also provides **Open what’s new** for deliberate reopening.
- Expanded the stable **Knowledge hierarchy** view for Obsidian `.base` files into a configurable Generic view. Title, ID, fallback group, status, priority, page size, and group counts can be set through native Bases view options; native Base grouping, formulas, limits, and user sort remain authoritative.
- Added bounded multi-base portfolio export/import for up to 50 available knowledge bases. Each bundle contains a strict manifest and independent existing-format portable packages per base, with source-to-destination mapping, per-base Merge/Replace, and per-source component and Library selection.
- Added an exact dry-run portfolio plan used verbatim by apply, with categorized base, heading, subject, Library, conflict, folder/template fallback, and explicit will-not-change previews. Replace requires typed confirmation and writes a same-vault recovery for every affected destination before mutation.
- Added a path-safe **Sync & recovery center** command and an entry under **Manage index → Diagnostics**. It reports the active base, semantic revision and shortened head, local save/reload history, bounded conflict-rescue counts and ages, confirmed recovery age, protection reason, device-local profile context, and active-base concurrent-edit evidence using local public APIs only.
- Added Quick append for the active or a chosen Markdown note. Users can file repeated follow-up items beneath configurable Questions, Lectures to watch, Sources, Thoughts, To read, Other, or custom category headings without duplicating the managed section.
- Added base-specific category management with stable marker IDs, rename/reorder/archive/restore, bullet or checkbox style, and optional dates, plus focused commands and fixed action-only Apple Shortcut URLs for current-note and note-picker entry.
- Added six fixed action-only Apple Shortcut URLs for the focused Quick Entry flows and <code>obsidian://kbcc-attach-current</code> for the locally active eligible Markdown note. All use the same guarded blank handlers as their commands and reject every query parameter before opening a hub, picker, or form.
- Added optional note-creation profiles for active and archived Libraries. Each profile inherits the knowledge base defaults field by field or overrides its destination folder, Empty/Template mode, and template; the resolved Create note form remains editable per note.
- Added explicit creation-time YAML-safe template tokens for Library context: `{{yaml:title}}`, `{{yaml:id}}`, `{{yaml:category}}`, `{{yaml:parent}}`, `{{yaml:library}}`, and `{{yaml:type}}`. Missing values become a quoted empty scalar, while legacy `{{title}}`, `{{date}}`, and `{{time}}` behavior remains unchanged.
- Added an explicit **Attach file to current note…** command with per-knowledge-base storage policies: follow Obsidian, fixed vault folder, note-local folder, or ask each time. Generated links can be inserted at the editor cursor, a configured marker or heading, or the end of the note.
- Added guarded binary import through Obsidian's vault APIs, including a 100-megabyte per-file ceiling, collision-safe filenames, immutable-source and <code>ai_lock</code> protection, replaced-note detection, and clear partial-success reporting when the file was copied but its link could not be inserted.
- Added a Taxonomy Health Center for duplicate and visually confusable names, case/hyphen variants, parent or cycle problems, empty or unreachable structure, unavailable configured folders/templates, duplicate note bindings, and unresolved placeholders that may match local notes. Findings are read-only by default; the two deterministic parent-edge repairs require an explicit preview and are saved as one Undo-protected plugin-state transaction.
- Added one stable **Open Library** command per active Library for user-assigned hotkeys, the mobile toolbar, and Obsidian Quick Action. Commands are refreshed after Library or base changes and revalidate the active base before opening.

### Changed

- Advanced the multi-base store to version 14 and separated semantic organization revisions from device-local view state. Selection, active tabs, live collapse state, and Undo/Redo history no longer advance Sync conflict ordering, while existing version 11–13 stores migrate with a zero semantic baseline and newer stores remain read-only in older builds.
- Bound device-local state to the exact vault identity and moved legacy version 11–13 routes, collapse state, and the newest Undo/Redo history into a four-megabyte App-local profile before neutralizing synced data. Legacy unbound profiles are discarded; a valid profile for another identity is retained but never applied unless that exact established vault arrives after a temporarily missing store.
- Advanced standalone Workspace settings exports to version 2 so older builds reject settings they do not understand instead of silently dropping Quick append, attachment, or Library-profile configuration; version 1 remains importable.

### Fixed

- Made the Command Center respond to its actual Obsidian leaf width, including stacked tabs and pop-out windows. Compact mode now begins below 1050 px of leaf width (not window width); compact and narrow leaves use a focused record-details route, scroll-safe header actions, and bounded tabs/search instead of retaining the wide two-column dashboard from the surrounding window.
- Kept Create Note and library-specific creation forms inside the visible iPhone viewport while the software keyboard is open. The modal now reconciles Obsidian's native keyboard inset with the browser visual viewport, keeps the action footer visible, and makes the form body the only scrolling region.
- Resynchronized focused fields throughout the iOS keyboard animation and scrolled the active control into view without retaining listeners or timers after the modal closes.
- Kept custom Bases headings, row metadata, and pagination inside narrow panes, with 44-pixel row and pager targets at compact widths and visible keyboard focus.
- Made the multi-base portfolio modal a labelled keyboard-operable tab interface with a persistent Cancel action, logical focus restoration after source/destination/acknowledgement/preview paging changes, and owner-window iOS keyboard geometry that keeps typed confirmation reachable.
- Gave taxonomy repair previews a single bounded scrolling body with fixed, wrapping 44-point actions; made Quick Entry descriptions scale and wrap with bidirectional text; and gave text prompts persistent visible and programmatic labels.
- Kept initial Sync & Recovery focus on the modal context, then announced each explicit local recheck and restored focus to its action.
- Added a confirmed **Clear device-local data** command and Sync & Recovery action that removes this plugin's route, collapse, Undo/Redo, Quick append Undo, local recovery facts, and update-announcement history without changing Markdown, attachments, exports, or synced organization. Pending view saves and recovery recorders remain suppressed until restart so an uninstall-session reset cannot recreate either local value.
- Kept portfolio preview announcements concise instead of making the full rich preview a live region, kept taxonomy repair preview focus on its title and context, and revalidated an exact taxonomy repair again at the queued mutation boundary.
- Rewrote every compatible older same-vault envelope to the current outer and inner store versions after external Sync delivery, including equal-semantics and incoming-winning merges.
- Buffered attachment folder, marker, and heading text settings before persistence, avoiding a full plugin-data rewrite and Sync revision on every keystroke.
- Required Quick append Undo to target the exact original note object, so a deleted-and-recreated same-path note cannot receive an older note's rollback.
- Rejected workspace imports that would leave Quick append with no active category, and validated imported fixed attachment folders before applying settings.
- Extended Taxonomy Health checks to fixed attachment folders and effective per-Library creation folders and templates.
- Preserved empty Libraries and headings, portable placeholders, and intentionally unplaced subjects across portfolio transfer; added stale base/store/Sync guards, cross-vault Replace acknowledgement, bounded mobile previews, and atomic rollback through the existing store transaction path.
- Preserved Library creation profiles through settings exports, portable workspace dependency descriptors, settings-bearing named snapshots and Undo/Redo entries, Library renames/archives, and vault folder/template renames; permanent Library deletion removes its profile atomically.
- Made workspace imports reset unavailable, restricted, or out-of-folder Library templates to Empty inside the same Undo-protected transaction while still rejecting invalid destination folders; legacy standalone workspace imports report and omit profiles without a matching destination Library ID.
- Kept the Library-profile editor inside the iPhone visual viewport during keyboard animation, with 44-point controls, safe-area padding, explicit effective-value summaries, and stale Sync/base guards.
- Repair duplicate, missing, or unsafe collection, subheading, and saved-view IDs deterministically during ordinary plugin-data loading, so damaged synced data cannot make edits target the wrong item or remove multiple saved views at once.
- Keep collection and Library heading identities globally unique across hierarchy levels during import and recovery, preserving existing local identities and making repeated Merge imports stable across reloads.
- Replaced the four-base cross-base-search cache with a scan-resistant 50,000-record working set, retained unaffected projections across path-scoped vault changes, and restricted each uncached projection to its configured folders plus explicit references. Large multi-base vaults no longer rescan every Markdown path for every inactive base on each keystroke.
- Prevented a newer selection-only or collapse-only save from replacing structural work made on another device. Sync now compares monotonic per-base semantic revisions, overlays this device's view state by stable heading/subheading IDs, and clears stale local history only when remote semantic organization replaces it.
- Detected equal-revision divergent semantic edits explicitly, wrote every possible losing complete envelope to a private in-vault conflict rescue before adoption, and failed closed without selecting a winner when that rescue could not be created.
- Added a fenced view-state save path that waits for base, transaction, Sync, and adapter queues and copies only the explicit device-local whitelist onto the last committed semantic snapshot, preventing navigation saves from carrying unsaved organization changes.

### Performance

- Replaced the custom Bases view's synchronous whole-result metadata projection and sort with generation-safe 250-entry grouping slices and bounded 25–300-row pages. A 10,000-entry result keeps only the configured page in the DOM while **Previous** and **Next** replace that page.

### Security

- Kept portfolios free of note bodies, attachments, exact note bindings, and private recovery; rejected malicious IDs, paths, mismatched manifests, oversized packages, and aggregate budget overruns through the existing strict portable parser.
- Kept Sync and Recovery diagnostics device-local and telemetry-free. The center does not probe Obsidian Sync or the network, read export JSON or Markdown bodies, or display vault/base identifiers, custom configuration names, export filenames, or full paths; artifact inspection is capped at 2,000 direct export-folder entries.
- Made Quick append atomic and fail-closed: it checks <code>ai_lock</code> inside the write transaction, preserves all text outside the strict managed block, enforces bounded input and entry counts, and keeps only compact in-memory fingerprints for a five-minute exact undo. Note bodies and appended text are never stored in plugin data.
- Shared one strict fail-closed <code>ai_lock</code> parser between Quick append and attachment writes. Duplicate, escaped, nested, merged, or malformed declarations are refused before a binary or Markdown write; only an absent key or one explicit false/null declaration is writable.

### Verification

Automated release checks passed on this candidate: 670 runtime tests, 10 release tests, TypeScript, ESLint, JSON validation, production build, Community static verification, and dependency audits with zero findings, plus an independent review that reproduced and confirmed the store version 14 Sync fixes against the previously published defects. The physical-iPhone checklist for 0.12.0 — including item 41 for the post-update What's new window — was explicitly waived by the maintainer for this release and was not executed on a physical device. This release does not claim that the manual device matrix passed; the full matrix is inherited by the next release that changes mobile behavior.

## 0.11.1 (unpublished; folded into 0.12.0)

This candidate was never tagged or released. Its completed iPhone, stacked-pane, and configurable Bases work is included in 0.12.0.

## 0.11.0

### Added

- Added Quick entry from a dedicated desktop ribbon action (shown in Obsidian's **Open** menu on mobile) and the Command Center header, plus seven icon-bearing commands that users can assign under Hotkeys or add to Obsidian's mobile toolbar. No default key combinations are installed.
- Added focused Quick entry flows to switch knowledge bases, create transactional No note subjects, create Index/Collection/Library headings and subheadings, choose note groups and templates, and add the current or an existing Markdown note. Library capture now requires an explicit heading or subheading and can create the first heading when the Library is empty.
- Bound every delayed Quick Entry menu and picker to the knowledge-base ID and data epoch that opened it, while preserving the base picker as an explicit guarded switch.
- Added the action-only <code>obsidian://kbcc-quick-entry</code> route for Apple Shortcuts. It opens only the hub; any query parameter fails closed and cannot prefill or submit a title, path, content value, or other data.
- Added project artwork, real desktop and iPhone screenshots, focused getting
  started, user, portability/recovery, and troubleshooting guides, and an
  explicit 0.10.0 physical-iPhone evidence record.
- Added support and conduct policies, structured feature-request intake,
  pull-request privacy/mobile checklists, and Dependabot configuration.

### Changed

- Reworked the public README around installation, the product model, common
  workflows, privacy boundaries, known limitations, and recovery.
- Added complete package metadata for the project homepage, author, topics, and
  supported development runtime.

## 0.10.0

### Added

- Added user-defined Libraries to every knowledge base. Create any top-level category, choose its name, singular item label, and icon, then organize its subjects with the same editable headings, nested subheadings, ordering, and unplaced state used by the built-in clinical libraries.
- Added a searchable **Manage libraries** surface in plugin settings and the command center. Libraries can be renamed, reordered, archived, restored, and—after archival—permanently removed with an explicit destination for every remaining subject. These actions change plugin organization only and never delete, move, rename, or rewrite Markdown notes.
- Added direct Create, Add existing note, Add current note, search-result classification, and Move to another section actions for arbitrary libraries. A subject has one primary Index/Library section per knowledge base; Collections remain the reusable cross-library lists.
- Added portable-package format version 4 with stable library definitions, arbitrary selected library IDs, exact nested layouts, empty libraries, and intentionally unplaced subjects. Selective Merge or Replace applies only to the chosen Index and Libraries, while imports from versions 1–3 remain supported.
- Added dynamic-library coverage for desktop drag-and-drop, touch menus, iPhone compact rows and focused search, Undo/Redo, Sync reloads, saved views, same-vault recovery, and cross-vault placeholder creation/linking.

### Changed

- Replaced the fixed Procedures/Medications/Syndromes navigation model with stable dynamic Library tabs. The ENT preset still supplies and protects those three built-in semantic libraries, while Generic and ENT bases can add independent custom libraries without changing their preset.
- Advanced plugin data to schema version 12 and the multi-base store to version 13. Older builds recognize the newer store and open it read-only rather than overwriting custom-library data.
- Made portable export summaries and component selection use each library's configured label instead of hard-coded clinical categories.

### Fixed

- Prevented a newly enabled device whose plugin data has not synced yet from publishing an authoritative empty store. Fresh-device state stays provisional, harmless first-open saves yield to an established synced store in either Sync direction, meaningful offline work receives a private in-vault conflict rescue, and temporarily missing Markdown files retain their bindings.
- Serialized adapter reads and writes across old and replacement plugin instances during reload so the replacement cannot read stale data or let an older in-flight write land last.
- Allowed first-upgrade identities with the same legacy origin to converge when exactly one copy was edited, while continuing to reject two independently edited copies; repeated duplicate-name merges no longer nest generated `(synced N)` suffixes.
- Bounded ordinary browse rendering to 300 record rows and 300 structural sections per page, retained prior results while a replacement search runs, added an explicit retryable error state, preserved focused mobile queries across safe same-base reloads, and cached a bounded set of inactive-base search projections between keystrokes.
- Made search and every fuzzy picker fold clinical apostrophes, wrapper quotes, Arabic alef wasla, lam-alef presentation forms, diacritics, and existing Arabic/Persian keyboard variants consistently.
- Recovered portable subjects whose group was missing into a deterministic Ungrouped section, repaired invalid/cyclic parent links without dropping bindings, enforced hierarchy depth independent of input order, bounded imported history by UTF-8 bytes, and rejected malformed or visually spoofed portable titles.
- Validated retained v1/v2 migration backups, limited each to 2 MiB and at most one of each per store, and stopped new or duplicated knowledge bases from copying historical recovery payloads.
- Prevented title-only portable matching from conflating distinct resolved same-title notes; weak title matching remains available for unresolved placeholders.
- Routed Index Manager Add/Restore through the guarded membership API, kept Library-assigned records out of misleading Available/Hidden lists, and preserved group collapse state through rename and merge.
- Made direct settings controls restore their prior in-memory value and report a clear notice when Sync or an adapter rejects the save.
- Raised mobile tabs, chips, paging, and retry controls to 44-point targets, replaced the smallest fixed-pixel labels with scalable units, and made subject alignment direction-aware.
- Made local release ZIP creation use PATH-resolved tools with a PowerShell fallback on Windows and verify archive entries directly in Node.
- Preserved custom library identity and hierarchy across export/import even when another library has the same visible name, and kept an explicitly selected empty library authoritative during Replace.
- Prevented deleting a non-empty library without first choosing Index, another active Library, or Unassigned as the subject destination.
- Kept archived or deleted library tabs out of active navigation and redirected stale active/default tabs safely to the Knowledge Index.
- Made repeated registry synchronization and export idempotent, including same-title Index and Library groups, and preserved unselected empty Index or Library heading identities during selective Replace.
- Captured incoming Sync data before any in-flight local save can overwrite it; overlapping local organization edits now roll back clearly and the authoritative merged envelope is written back safely.
- Included navigation-only Library dependencies in mandatory import Undo snapshots, sanitized unavailable imported Library tabs and saved views, and kept legacy v1–v3 navigation dependencies compatible without inventing unknown identities.
- Made Library names and heading/group matching locale-invariant across devices, including Turkish and Azeri host locales.

## 0.9.0 (unpublished; folded into 0.10.0)

This development version was not tagged or released. Its completed catalog-management work is included in 0.10.0.

### Added

- Added full Procedures, Medications, and Syndromes catalog management to generic knowledge bases: create headings and nested subheadings, rename/delete/reorder them, and place or reorder records with desktop drag-and-drop or touch-friendly row menus.
- Added direct **Create**, **Add existing note**, and **Add current note** flows for each library. A note can also move between the Knowledge Index and any library without moving, renaming, or rewriting its Markdown file.
- Added editable adoption of the ENT preset's existing clinical libraries. Entering Arrange creates stable path-free identities and visual headings in one Undo-safe transaction while keeping clinical source classification protected.
- Added path-free nested library layouts to portable-package format version 3 and same-vault recovery format version 8. Imported catalogs preserve headings, subheadings, record order, intentionally unplaced records, and empty structure without exposing note paths or bodies.

### Changed

- Made catalog classification, display names, layouts, and Undo history independent for every knowledge base, so the same Markdown note can remain a topic in one base and a medication, procedure, or syndrome in another.
- Kept empty configured library tabs visible and made catalog actions contextual to the active tab on desktop, iPhone, and iPad.
- Advanced plugin data to schema version 11 and the multi-base store to version 12. Older builds recognize the newer store and open it read-only instead of overwriting it.

### Fixed

- Prevented a note added to Medications, Procedures, or Syndromes from remaining in the active base's Knowledge Index unless it is intentionally moved back there.
- Made deletion of a non-empty library heading durable: its records remain explicitly unplaced, and reopening Arrange does not recreate the deleted heading.
- Prevented local and native clinical records from exposing imported-placeholder unlink controls that could leave a duplicate placeholder beside the original note.
- Preserved catalog kind and placement across portable merges, identity merges, Sync reloads, file/folder renames, Undo/Redo, and same-title groups used by different libraries.
- Prevented selected-section imports from reclassifying unselected dependencies or bypassing the ENT preset's fixed clinical source classification.
- Kept large-catalog projection and placement lookup bounded with indexed subject-to-heading maps instead of repeated full-layout scans.

## 0.8.3

### Added

- Added grouped cross-base search across every available, non-archived knowledge base. The active base appears first, other bases are ordered by workspace name, and each base is subdivided by library section; activating a result switches to its base, then selects the note-backed record or opens a placeholder's create/link actions.
- Added a required manual physical-iPhone release checklist plus explicit mobile-update, per-base backup/restore, privacy, advanced ENT file-change, and known-limitations documentation.
- Added dependency-free fake-DOM integration tests for iPhone keyboard viewport sizing, search scroll reset, mobile drag-control suppression, and the 300-row search render cap; real-device iPhone behavior still requires the release checklist.

### Changed

- Rebuilt cross-base search as a cancellable, time-sliced scan with an exact-count bounded collector: only the 300 strongest matches are retained and sorted, results are regrouped in active-first visual order, and every base's full match count remains visible.
- Built cross-base search from one shared Markdown/frontmatter snapshot while retaining only the active base's full record cache; file events cancel stale searches and invalidate only affected record caches, including clinical proposals outside their configured Inbox, while active-base link lookup remains correct.
- Replaced repeated array membership and position scans in Index Manager, organization diagnostics, and repair paths with stable set-based lookups for large indexes.
- Extended Community-policy verification to inspect the built `main.js` bundle as well as TypeScript source, added Obsidian network-API and external-module checks, and made the review sequence build before that bundle check.
- Corrected the path-enumeration disclosure to distinguish whole-vault Markdown paths, the all-entry pass used to derive folder-picker choices, and the all-file pass used to list in-vault JSON packages.

### Fixed

- Disabled and guarded organization-snapshot saving in compatibility read-only mode before changing in-memory state, preventing a false success notice when `data.json` cannot be written.
- Cleaned up only newly created, still-empty destination folders after failed note creation, mobile export, proposal promotion, or canonical placement; pre-existing and non-empty folders remain untouched.
- Hardened ENT proposal-promotion and canonical-placement rollback to track the exact file object moved by the operation, so a destination created concurrently by Sync is never selected or overwritten; rollback failures now surface an explicit recovery error.
- Made search normalization locale-invariant, removed Arabic tatweel, unified Arabic/Persian ya and kaf variants, treated `ة`/`ه` as equivalent lookup forms, and normalized Arabic/Persian digits; this also prevents Turkish/Azeri host locale from changing indexed keys.
- Kept focused search responsive at iPhone-class mobile landscape widths through 1024 CSS pixels and compensated for iOS visual-viewport panning when the software keyboard moves below the command-center shell; the physical-device release gate remains required.

## 0.8.2

Version 0.8.1 was not published as a tag or GitHub release. Its completed work was folded into 0.8.2 and is included below.

### Added

- Added independent portable-export and import choices for Procedures, Medications, and Syndromes. Each selected library transfers only path-free names, group labels, record kinds, and stable identities; no Markdown paths, note bodies, doses, or attachments are included.
- Added automatic Procedures, Medications, and Syndromes tabs in generic destination bases whenever those portable libraries are present. Missing notes remain actionable placeholders that can create or link a local note without changing the destination preset.

### Fixed

- Made non-empty search queries cover every record in the active knowledge base instead of only the last selected tab. Results are grouped by library and rank title, alias, ID, and path matches ahead of broad group or domain matches.
- Kept focused iPhone search results inside the keyboard-reduced visual viewport, retained a nonzero results pane, disabled WebKit scroll anchoring for that route, and reset all result scroll owners again after layout settles.
- Restored the selected tab to view after leaving focused mobile search, so a previously selected off-screen library tab is visible again.
- Kept a created or linked generic library note bound to its imported procedure, medication, or syndrome identity after cache rebuild, reload, restart, and Sync instead of reverting to a false placeholder or disappearing.
- Kept library-only groups out of the topic index and made Replace operate only on the selected portable catalogs, preserving unrelated local topic and library identities.
- Added portable-package format version 2 with explicit catalog provenance. Older plugin builds reject the new format safely; the current importer still reads version 1 and treats its non-topic records as dependencies rather than complete catalogs.
- Prevented collection- or study-only imports from replacing unrelated local libraries, made selected empty catalogs replaceable, and isolated conflicting group renames from unselected catalogs.
- Preserved the imported group and library role when a generic placeholder is linked to a local Markdown note, including after registry synchronization and re-export.
- Kept iPhone search results visible above the software keyboard by switching focused mobile search to compact chrome, resetting retained result scroll positions, and exposing a live result count plus a 44-point clear control.

## 0.8.0

### Added

- Added multiple independent knowledge bases inside one plugin installation. ENT, research, another specialty, and other subjects can each keep separate index scope, labels, headings, memberships, collections, templates, study state, snapshots, and Undo history while referencing the same vault notes safely.
- Added a header switcher, searchable settings control, management screen, and commands to create, switch, rename, duplicate, archive, and restore knowledge bases. The active base is shared by every open Command Center view.
- Added base-local subject display labels and index-heading aliases. Renaming in the index never renames a Markdown file, heading, or frontmatter title.
- Added restorable removal of individual subjects or complete non-empty index headings in both generic and protected ENT presets. Removal changes only active-base membership and visual organization; Markdown notes and other bases remain untouched.
- Added permanent deletion for archived knowledge bases with exact-name confirmation, a recovery-export recommendation, and an archived-only API. It removes plugin organization only, never Markdown notes, and frees one of the 50 base slots.

### Changed

- Wrapped existing v1–v10 plugin data into a single-base v11 store on first load, preserving the previous organization exactly. Archived bases remain recoverable and at least one available base is always retained.
- Made file and folder rename reconciliation update every active and archived base, while direct saves remain bound to their call-time base and synchronized base/reload operations cannot cross-contaminate sibling bases.
- Coalesced external `data.json` reloads from Obsidian Sync or other programs with queued local writes. An overlapping local action is rejected with a retry message instead of replaying an opaque stale base over newly synced collections or settings.
- Reworked mobile index-heading controls into one labelled 44-point Actions menu and made base-management actions, validation, long names, safe-area layout, and reversible archive messaging touch-friendly.
- Standardized visible counts as index entries and clarified that plugin knowledge bases are independent index profiles, not Obsidian `.base` files or saved Workspace layouts.
- Kept portable export/import scoped to the active base. Switch bases to export each one separately; Markdown note bodies and attachments remain excluded.
- Kept each base's preset immutable after creation, protected the ENT canonical index scope, and made new generic bases suggest a distinct folder with an explicit overlap warning.
- Hard-locked newly generated v7 exact-path recovery files to the vault, knowledge-base ID/name, and Generic/ENT preset that created them. Same-preset cross-base recovery requires a distinct source/destination override plus the destructive confirmation; cross-preset recovery is always rejected. Version 1–6 files remain base/preset-unverified, and identity-less v1–v5 files also undergo the conservative at-least-half unique-path preflight. The path-free Index blueprint remains the supported cross-vault or cross-preset transfer.
- Replaced deterministic legacy-migration vault IDs with random persisted provisional IDs. Obsidian Sync can converge only pristine single-base copies that carry the same legacy fingerprint, including a late third device or an interim deterministic-ID copy; any real edit closes that exception. Recovery exported before first-upgrade identity convergence must be exported again after Sync settles.
- Invalidated open export/import dialogs when the active base data is reloaded by Sync, preventing a reviewed package from being applied to a newer same-base state.
- Kept permanent deletion durable across Obsidian Sync with bounded, validated base-ID tombstones. Deleted IDs are never reused or silently evicted, stale devices cannot resurrect deleted bases, and a merge that would leave no available base is rejected without discarding local data.
- Updated installation guidance now that Knowledge Base Command Center is available directly from the Obsidian Community Plugins directory; BRAT remains supported for beta and release testing.

## 0.7.12

### Added

- Added one **Export / import center** for component-aware transfers. Users can select workspace settings, an index blueprint, collections, study state, saved views, same-vault recovery, or a preset; Collections and Study state automatically include their portable subject catalog.
- Added a path-free portable index blueprint with stable subject identities, titles, groups, nested hierarchy, record kinds, and visual order. Portable collections, pins, and the Next list reference those identities instead of exposing source Markdown paths.
- Added unresolved **No note** placeholders when an imported subject has no local Markdown file. Generic workspaces can create an empty note, create from a local template, link an existing note, or keep the placeholder while retaining its imported placement. The clinical preset offers a safety-gated unverified proposal instead of direct topic creation and visibly routes the result to the Inbox.
- Added conflict-aware **Change linked note** and **Unlink note** controls to row menus and the mobile inspector. Already-bound notes remain selectable, but merging two portable identities requires confirmation; unlinking restores the placeholder without changing either Markdown note.
- Added per-import section selection, a summary of the selected data, and explicit **Merge with this vault** or **Replace selected sections** behavior. Both modes change plugin-owned organization only and never delete, move, overwrite, or rewrite Markdown notes.
- Added iPhone and iPad portable-package export to `Knowledge Base Command Center Exports/` plus in-vault JSON import; desktop keeps download and file-picker behavior. All imports enforce the 10 MB limit, bounded list/reference counts, and validation of supported versions, hierarchy integrity, identifiers, folders, and template availability.

### Changed

- Kept older workspace JSON and organization backups importable through the new center, and advanced plugin data to schema version 10 for stable portable identities and local note bindings.
- Distinguished the default cross-vault **Portable set** from **Everything**, which also includes same-vault recovery. The interface and documentation now warn that recovery JSON contains exact vault-relative note paths, require a separate export confirmation, and display the selected import filename or vault path during review.
- Made recovery an explicit, confirmed, standalone restore; portable sections remain selected by default while recovery starts off. Undo now covers portable bindings and named snapshots when those components change.
- Kept the index blueprint path-free by omitting generic user-configurable ID-property values while retaining only valid, canonical-format ENT curriculum IDs from the fixed clinical mapping. Workspace paths and literal saved-query text remain separately selectable and disclosed.
- Reworked registry synchronization and import matching to stay linear on large indexes, preserve unselected local references, reject ambiguous matches, and require confirmation before portable identities are merged.
- Kept note bodies and attachments out of every export option. A missing, restricted, or out-of-folder destination template now falls back to Empty note without changing any Markdown file.
- Enforced the same 10 MB ceiling on export and import and validate the exact serialized package before saving it, so the plugin never hands out an export its own importer rejects.

## 0.7.11

### Fixed

- Kept selected mobile index subjects in a single compact 48-point row instead of allowing curriculum icons, status badges, and the actions menu to auto-place into a tall multi-row card.

## 0.7.10

### Fixed

- Replaced the ambiguous mobile × control with a labelled 44-point **Back to main page** button, giving the focused record view an obvious and accessible return path to the command center.

## 0.7.9

### Improved

- Replaced the inline phone inspector with a focused record-detail view, so selecting a note no longer leaves its identity and primary actions below the command-center header.
- Kept the selected note title and a 44-point Close control visible while the details scroll independently, with enough safe-area clearance for Obsidian's floating mobile navigation.
- Preserved the index scroll position and restored focus to the selected row after Close or Escape; Tab and Shift+Tab remain contained in the mobile detail view.
- Kept the existing desktop split view unchanged.

## 0.7.8

### Improved

- Reworked the iPhone Create note sheet so its form scrolls independently and the primary action remains above the software keyboard.
- Hid the inactive template section for empty notes, removed the redundant mobile Cancel button, and added accessible control labels plus Return-to-create behavior for the title field.

## 0.7.7

### Fixed

- Replaced the two overlapping iPhone notifications after workspace or organization export with one concise confirmation that keeps the Index Manager controls visible.

## 0.7.6

### Improved

- Kept Add, Manage, Arrange, and the overflow menu visible together on narrow iPhone screens; Undo and Redo remain available in the overflow menu.
- Made the main and Index Manager tab bars touch-scrollable, keyboard-described, and automatically reveal the active tab.
- Replaced the generic empty-index dead end with a direct path to available existing notes, including the available count and an explicit no-file-movement guarantee.
- Compressed idle bulk controls in the Index Manager, placed mobile workspace import and export side by side, and preserved enough list height for useful results.
- Prevented Index Manager tabs from being flex-compressed out of view and accounted for iOS dynamic viewport and bottom navigation space.
- Added a mobile layout regression check covering primary actions, actionable empty states, tab overflow, viewport sizing, and compact bulk controls.

## 0.7.5

### Fixed

- Made bulk “add matching records” actions use the search text currently visible in the input, including during the 120 ms render debounce.
- Re-measured and re-bounded snapshots after file or folder renames mutate stored paths, preventing stale cached sizes from letting organization history exceed its data budget.
- Preserved existing canonical filenames when a placement edit changes only non-path metadata, so newer filename-sanitization rules cannot silently rename a legacy note.
- Disclosed hierarchy depth limiting in both the curriculum view and Index Manager diagnostics without modifying note metadata, and kept this informational condition out of safe-repair actions.
- Awaited pending and in-flight selection persistence when the view closes, cleared detached Index Manager controls, refreshed backlink-dependent UI after any Markdown link change, and surfaced remaining user-action failures as Obsidian notices.
- Stopped `buildCurriculumTree` from exhausting the call stack on a long parent chain. Nesting deeper than `MAX_CURRICULUM_DEPTH` is now re-rooted the same way cycles are broken, and sibling sorting is iterative, so an accidental chain degrades the layout instead of leaving the view blank.
- Indexed configured-parent resolution by group, title, basename, and alias. Building the tree for 10,000 notes that all use the parent property went from about 54.6 s to about 0.12 s.
- Kept every record visible in the Procedures, Medications, and Syndromes sections. Grouping read one map key and wrote another, so all but the last record without a group value were dropped from the list while the count still reported them.
- Treated note titles as literal text when rewriting a promoted or re-placed note's top-level heading. A title containing `$&`, `` $` `` or `$'` previously corrupted the heading.
- Kept the plugin loadable when `data.json` cannot be parsed. It now opens in read-only compatibility mode and never overwrites the damaged file, instead of failing during `onload`.
- Surfaced failures from pin, next-list, undo, redo, drag-and-drop, reorder, and visual-move actions instead of discarding them. In read-only mode these previously did nothing with no explanation.
- Replaced characters that are filesystem-legal but break Obsidian wikilinks (`#`, `^`, `[`, `]`) in generated filenames, and suffixed reserved Windows device names such as `CON`.
- Reported collection counts that match the rows actually rendered, with a separate indicator for references whose notes no longer exist.
- Kept safety-critical, AI-lock, and pin indicators visible on narrow phone screens.

### Performance

- Replaced linear membership scans inside the vault enumeration loop with set lookups. Building records for 10,000 files with 5,000 manual members went from about 1.0 s to about 0.15 s.
- Parsed the search query once per render and memoized each record's normalized search text. Three match passes over 10,000 records went from about 467 ms to about 9 ms, and keystrokes are debounced.
- Replaced copy-on-append accumulation in the backlink index, descendant walk, library grouping, and Bases view; a 10,000-entry group went from about 69 ms to under 1 ms.
- Cached child order on the curriculum tree so drags and menu moves no longer rebuild it, and cached snapshot sizes so bounded history stops re-serializing the whole stack.
- Stopped rewriting the whole plugin data file on every row selection; selection is now debounced and flushed when the view closes.

### Changed

- Removed personal and vault-specific references from shipped code: generated note bodies no longer name an individual reviewer, the default selection no longer targets a specific curriculum ID, and the clinical Base shortcuts appear only when those files exist in the vault.
- Announced expanded and collapsed state on every disclosure control, and let the browser resolve text direction for note titles, identifiers, and paths so right-to-left titles render correctly.
- Kept focus on the checkbox when selecting notes in the Index Manager instead of rebuilding the dialog.
- Warned when the plugin data budget, rather than the count limit, shortened saved snapshot history.
- `npm run lint` now fails on warnings as well as errors.

## 0.7.4

- Prevented versionless modern plugin data from being misclassified as legacy ENT data; recognizable generic settings, collections, pins, and hierarchy now migrate safely, while unrecognized data opens read-only and is never overwritten.
- Preserved every plugin-owned descendant reference across file and folder renames, including memberships, visual parents and order, pins, hidden/manual index entries, snapshots, undo/redo history, selection, and collapsed nodes.
- Replaced quadratic index diagnostics, visual-placement checks, related-note resolution, and backlink scans with cached maps and sets; added 10,000-note performance regressions and deferred diagnostics until its tab is opened.
- Bounded undo and snapshot history by serialized size as well as count, reduced unnecessary record rescans, and restricted metadata-property suggestions to a capped indexed-note sample.
- Added iPhone/iPad-native workspace and organization JSON export/import through the vault, persistent collapse state, 44-point touch controls, safe-area spacing, and menu-based visual hierarchy movement without relying on drag-and-drop.
- Fixed template replacement strings containing `$`, Unicode/diacritic search, control and bidirectional filename characters, case-insensitive protected-folder validation, prototype-key imports, non-Markdown current-file handling, drag cleanup, duplicate DOM IDs, filter-chip focus loss, and generic-profile source-folder assumptions.
- Added an in-memory Obsidian runtime test boundary, destructive-migration regressions, full-repository lint/JSON validation, Community-policy verification, exact Obsidian dependency pinning, and reproducible release-note extraction.
- Pinned every GitHub Action to a full commit SHA, separated read-only build permissions from release permissions, and retained signed build-provenance attestations.
- Documented BRAT installation and updates, mobile portability, manual updates, uninstall data behavior, troubleshooting, exact commands and filters, and the stable legacy plugin ID retained for upgrade continuity.

## 0.7.3

- Adopted Obsidian 1.13's declarative settings API so every setting is available to Settings search on desktop and mobile.
- Added explicit type boundaries for Obsidian metadata and removed deprecated or scanner-unsafe source patterns.
- Normalized the two legacy command identifiers and labels flagged by the Community Plugins review.
- Clarified that whole-vault Markdown enumeration powers the index and that user-triggered copy actions only write plugin-generated text to the clipboard.

## 0.7.2

- Preserved user-arranged workspace leaves when the plugin unloads.
- Removed the redundant plugin-name heading from settings.
- Adopted Obsidian element helpers, explicit configuration-directory validation, and review-compatible asynchronous event handling.
- Added a tag-driven release workflow that publishes only supported assets with GitHub build-provenance attestations.

## 0.7.1

- Added reproducible three-file release packaging with version, mobile-compatibility, privacy, archive-content, and checksum validation.
- Documented the safe standalone-repository boundary so the private ENT vault and copyrighted source history are never published with the plugin.
- Added MIT licensing, public contribution and security guidance, and continuous integration for the standalone repository.
- Hardened moved-file validation and rollback writes to use Obsidian's recommended vault APIs.
- Removed runtime inline styling from curriculum indentation for Community Plugins review compatibility.

## 0.7.0

- Added a dedicated Index Manager for searching, selecting, and bulk-organizing indexed notes.
- Added generic-profile bulk controls for adding existing notes, removing memberships, restoring hidden notes, and assigning visual groups.
- Added visual group creation, renaming, merging, deletion, and ordering without moving Markdown files or rewriting frontmatter.
- Added organization diagnostics for missing note references, duplicate memberships, broken visual parents, orphaned group overrides, and invalid visual parent relationships, plus a safe plugin-state repair action.
- Added portable workspace configuration export/import for labels, folders, metadata mappings, behavior settings, and group order without exporting note contents or note-specific personal organization.
- Added an opt-in ENT setting for visual cross-domain movement while retaining protected canonical clinical metadata and paths; it remains off by default.
- Extended snapshots, organization backups, rename handling, migrations, and automated tests for index group order; plugin data schema is now version 8.

## 0.6.0

- Added manual membership so an existing Markdown note anywhere in the eligible vault can join the generic index without moving files.
- Added safe hide, remove, and restore controls for index membership.
- Added visual movement across groups, including new group creation, desktop drag-and-drop, and touch-friendly menu controls.
- Made notes created through the primary generic Create action join the index even when saved outside the indexed folder.
- Added searchable folder, frontmatter-property, and default-template pickers in Obsidian settings.
- Extended undo/redo, snapshots, JSON backups, rename handling, and migration coverage to the new organization state; plugin data schema is now version 7.

## 0.5.0

- Rebranded the visible plugin as Knowledge Base Command Center while retaining the legacy plugin ID for safe upgrades.
- Added a generic profile for any folder-based knowledge base.
- Added a complete first-run setup wizard and configurable workspace terminology, folders, and metadata properties.
- Added empty or template-based note creation with per-note template and destination choices.
- Added generic index scanning, Inbox handling, queues, inspector actions, and interface labels.
- Preserved the original ENT clinical workflow as an optional preset and automatic migration target for existing users.
- Added migration and generic helper coverage; plugin data schema is now version 6.
