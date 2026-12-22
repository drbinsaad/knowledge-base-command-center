# 0.28.2 device and Sync smoke record

Active candidate: 0.28.2 Saving when a Sync update arrives. Physical iPhone/iPad, native touch/keyboard, VoiceOver and controlled two-device Sync are **Unverified — Unexecuted**. Publication depends on a [maintainer-authorized waiver for 0.28.2 only](0.28.2-iphone.md). This is not a physical-device Pass. No historical approval is reused.

| Flow | Pass criteria | Physical result |
| --- | --- | --- |
| Different bases, two devices | Edits made at the same time are on both devices after Sync settles and after restart. | Unexecuted |
| Same base, two devices | Both devices settle on one version; the other is in a private conflict backup, with a message. | Unexecuted |
| Offline, then reconnect | No edit disappears without a message or a private backup; a refused edit can be made again. | Unexecuted |
| Close after an edit | The edit is there after reopening, or a message or private backup explains it. | Unexecuted |
| Ordinary saves | No refusal, extra copy or new message. | Unexecuted |
| Native input | The new messages are usable with VoiceOver, large text and right-to-left text. | Unexecuted |
| Update news | 0.28.1 upgrade displays 0.28.2 highlights once with its exact release link. | Unexecuted |

The automated gates and the macOS desktop-app checks use synthetic data and a scripted second device; they do not execute these physical rows.

## Historical 0.28.1 device and Sync smoke record

Historical candidate: 0.28.1 Phone layout, saving, right-to-left paths and wording. Physical iPhone/iPad, a folding phone, native touch/keyboard, VoiceOver and controlled two-device Sync are **Unverified — Unexecuted**, under the [maintainer-authorized waiver for 0.28.1 only](0.28.1-iphone.md). This is not a physical-device Pass. No historical approval is reused.

| Flow | Pass criteria | Physical result |
| --- | --- | --- |
| Organize this note | Close button below the status bar and tappable; one frame; Arabic title and path in order. | Unexecuted |
| Window footers | No footer covers a field, button or text in Manage index, Export / import, Portfolio, Library, knowledge-base, topic-form and legacy-review windows; nothing scrolls sideways. | Unexecuted |
| Folding phone | The same windows fit folded and unfolded; "Delete permanently" fits its button. | Unexecuted |
| Right-to-left paths | Mixed Arabic and English paths keep their folder order. | Unexecuted |
| Failed save | An edit whose save cannot be confirmed is undone on screen with a message; no repair write follows that save. | Unexecuted |
| Full storage | With no room for the repair record, the ENT clinical preset's proposal promotion and canonical placement are refused before the note moves. | Unexecuted |
| Native input | Keyboard, VoiceOver, large text, safe areas and orientation keep these flows usable. | Unexecuted |
| Two-device Sync | After a save that could not be confirmed, a data file that arrived is not written over (the changelog's known limit for a file that arrives just as a save finishes still applies); organization data settles safely; unsupported data remains read-only. | Unexecuted |
| Update news | 0.28.0 upgrade displays 0.28.1 highlights once with its exact release link. | Unexecuted |

The automated gates use emulated viewports and a synthetic host; they do not execute these physical rows.

## Historical 0.28.0 device and Sync smoke record

Historical candidate: 0.28.0 Ways into KBCC, opening notes, phone layout, imports and settings. Physical iPhone/iPad, native touch/keyboard, VoiceOver, controlled two-device Sync and a real quit of the Obsidian app are **Unverified — Unexecuted**, under the [maintainer-authorized waiver for 0.28.0 only](0.28.0-iphone.md). This is not a physical-device Pass. No historical approval is reused.

| Flow | Pass criteria | Physical result |
| --- | --- | --- |
| Link and commands | `obsidian://kbcc-open` opens one KBCC tab in front; Open inbox and Open index work; every toolbar command shows an icon. | Unexecuted |
| Optional settings | New tab buttons and Short command names work when on, leave nothing behind when off, and stay on the device that set them. | Unexecuted |
| Already open note | An already open note's own tab comes to the front under all three Open notes choices. | Unexecuted |
| Phone layout | Long titles use the full width; no blank band above the bottom bar; a double-tap on a title activates nothing underneath. | Unexecuted |
| Import and settings | An import dialog cannot be dismissed while it runs; typed settings text survives sending the app to the background and quitting. | Unexecuted |
| Native input | Keyboard, VoiceOver, large text, safe areas and orientation keep these flows usable. | Unexecuted |
| Two-device Sync | Per-device settings stay local; organization data settles safely; unsupported data remains read-only. | Unexecuted |
| Update news | 0.27.3 upgrade displays 0.28.0 highlights once with its exact release link. | Unexecuted |

The Mac-app checks named in the release evidence used a synthetic vault on desktop Obsidian; they and the automated gates do not execute these physical rows.

## Historical 0.27.3 device and Sync smoke record

Historical candidate: 0.27.3 Note opening and damaged data file. Physical iPhone/iPad, native touch/keyboard, VoiceOver and controlled two-device Sync are **Unverified — Unexecuted**, under the [fresh maintainer-authorized waiver](0.27.3-iphone.md). This is not a physical-device Pass. No historical approval is reused.

| Flow | Pass criteria | Physical result |
| --- | --- | --- |
| Opened note in front | A note opened from a Command Center window comes to the front with New tab and Last note tab opening. | Unexecuted |
| Damaged data file with backup | At start-up the automatic backup is restored and the damaged file is kept as a dated copy. | Unexecuted |
| Damaged data file without backup | The plugin stays read-only with a message and keeps a dated copy; nothing is overwritten. | Unexecuted |
| Native input | Keyboard, VoiceOver, large text, safe areas and orientation keep the opened note and recovery message usable. | Unexecuted |
| Two-device Sync | A restore from the automatic backup settles safely; unsupported data remains read-only. | Unexecuted |
| Update news | 0.27.2 upgrade displays 0.27.3 highlights once with its exact release link. | Unexecuted |

The Mac-app checks named in the release evidence used a synthetic vault on desktop Obsidian; they and the automated gates do not execute these physical rows.

## Historical 0.27.2 device and Sync smoke record

Historical candidate: 0.27.2 Settings saving. Physical iPhone/iPad, native touch/keyboard, VoiceOver and controlled two-device Sync are **Unverified — Unexecuted**, under the [fresh maintainer-authorized waiver](0.27.2-iphone.md). This is not a physical-device Pass. No historical approval is reused.

| Flow | Pass criteria | Physical result |
| --- | --- | --- |
| Settings draft at shutdown | Typing on the Settings page, then turning the plugin off or updating it, keeps the typed value after restart. | Unexecuted |
| Save after stop | A save requested after the plugin has stopped is refused and writes nothing. | Unexecuted |
| Native input | Keyboard, VoiceOver, large text, safe areas and orientation keep Settings controls usable. | Unexecuted |
| Two-device Sync | A draft saved at shutdown settles safely; unsupported data remains read-only. | Unexecuted |
| Update news | 0.27.1 upgrade displays 0.27.2 highlights once with its exact release link. | Unexecuted |

No native desktop Obsidian or mobile-emulation workflow was run separately for 0.27.2; the automated gates in the release evidence do not execute these physical rows.

## Historical 0.27.1 device and Sync smoke record

Historical candidate: 0.27.1 Note opening and recovery. Physical iPhone/iPad, native touch/keyboard, VoiceOver and controlled two-device Sync are **Unverified — Unexecuted**, under the [fresh maintainer-authorized waiver](0.27.1-iphone.md). This is not a physical-device Pass. No historical approval is reused.

| Flow | Pass criteria | Physical result |
| --- | --- | --- |
| Foreground and Return | Open the intended note under all three preferences; restore the saved page and position after return/restart. | Unexecuted |
| Dialog navigation | Successful opens close covering dialogs; failures remain retryable. | Unexecuted |
| Attachments and creation | Copying cannot conceal recovery; saved files remain discoverable after later filing/insertion failure. | Unexecuted |
| Panel and native input | Resize without host swipe; keyboard, VoiceOver, safe areas and orientation retain usable controls. | Unexecuted |
| Two-device Sync | Refresh/local edits settle safely; unsupported data remains read-only without discarding local history. | Unexecuted |
| Update news | 0.27.0 upgrade displays 0.27.1 highlights once with its exact release link. | Unexecuted |

Eleven synthetic desktop Obsidian/mobile-emulation workflows passed on the pre-version candidate. Their exact limits are recorded in the release evidence; they do not execute these physical rows.

## Historical 0.26.1 device and Sync smoke record

Historical candidate: 0.26.1 Safety and reliability fixes. Physical iPhone/iPad and controlled two-device Sync are **Unverified — Unexecuted**, under the [candidate-specific maintainer-authorized waiver](0.26.1-iphone.md). The evidence records the exact fresh instruction and its context. No earlier waiver is reused. This is not a physical-device Pass.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| Missing plugin data | A readable, recognized backup is kept as `data.json.bak-kept-<timestamp>` before the first save; an uninspectable backup keeps organization read-only. | Unexecuted |
| Sync clarity | Sync & recovery shows where organization is stored, the per-device Sync settings to check and a neutral external-change fact. | Unexecuted |
| Typed text | Quick Append and Library editors save after an unchanged Sync reload; a real base change is refused. | Unexecuted |
| iPad split view | 44-point targets with touch, Pencil and trackpad; heading indentation kept; readable detail labels. | Unexecuted |
| Two-device Sync | Organization survives controlled delivery and restart on two devices. | Unexecuted |
| Update news | Upgrade shows 0.26.1 news once with its exact release link. | Unexecuted |

Use synthetic notes only. Automated checks are supplemental. Record exact device, application, build and input details if these checks are later performed.

## Historical 0.26.0 device and Sync smoke record

Historical candidate: 0.26.0 Workspace space and attachments. Physical iPhone/iPad and controlled two-device Sync remain **Unverified — Unexecuted**, under the [candidate-specific maintainer-authorized waiver](0.26.0-iphone.md). This is not a physical-device Pass.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| Compact header | Details/Filters stay reachable without taking over browse space; search and actions preserve focus. | Unexecuted |
| Panel sizing | Opt-in wide-tablet split supports touch and keyboard resizing, reset, hide and expand/back without losing selection or scroll. | Unexecuted |
| Attachment links | Linked and embedded files open in supported handlers; missing/syncing files never create notes or trigger remote downloads. | Unexecuted |
| Native accessibility | VoiceOver, large text, RTL, native keyboards, safe areas and orientation changes retain usable controls. | Unexecuted |
| Two-device Sync | Width choices remain local while organization survives controlled concurrent delivery and restart. | Unexecuted |
| Update news | Upgrade shows 0.26.0 news once with its exact release link. | Unexecuted |

Use synthetic notes only. Waived rows remain Unexecuted; automated checks are supplemental. Record exact device, application, build and input details if these checks are later performed.

## Historical 0.25.1 device and Sync smoke record

Historical candidate: 0.25.1 Readable record details. Physical iPhone/iPad and controlled two-device Sync remain **Unverified — Unexecuted**, under the [candidate-specific maintainer-authorized waiver](0.25.1-iphone.md). This is not a physical-device Pass. No note, organization, data-format or network change is included.

Use synthetic notes and the [manual checklist](../manual-iphone-release-checklist.md). Record exact asset checksums, device/OS/Obsidian versions, input method and Sync provider before executing a row.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| Detail text and scrolling | Long titles, backlink filenames and IDs wrap completely; the header stays fixed and content does not shift sideways across portrait, landscape and Split View. | Unexecuted |
| Navigation and input | Touch and keyboard activation open the intended related note or backlink; long selected headings remain readable and Back restores the list and focus. | Unexecuted |
| Accessibility and native chrome | Large text, Arabic/RTL, VoiceOver, software/hardware keyboards and safe areas retain complete labels and reachable 44-point actions. | Unexecuted |
| Controlled two-device Sync | Existing organization survives delayed/concurrent delivery and restart; this patch introduces no data-format or Sync change. | Unexecuted |
| Update news | Upgrade shows the 0.25.1 highlights once and links to the exact immutable release. | Unexecuted |

Waived/skipped rows stay Unexecuted. Automated and native desktop checks are supplemental, not device passes. Historical records follow.

## Historical 0.25.0 device and Sync smoke record

Historical candidate: 0.25.0 Attachments, setup and plain language. Physical iPhone/iPad and controlled two-device Sync remain **Unverified — Unexecuted**, under the [candidate-specific maintainer-authorized waiver](0.25.0-iphone.md). This is not a physical-device Pass. Local-vault covers only; online covers remain excluded.

Use synthetic notes and the [manual checklist](../manual-iphone-release-checklist.md). Record exact asset checksums, device/OS/Obsidian versions, input method and Sync provider before each executed row.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| Multiple attachments | Native file selection, mixed preview/link choices, all placement/storage modes, failures and repeated taps preserve file/link ordering without unintended copies. | Unexecuted |
| Setup ownership | Run setup again opens only for the intended writable Generic base; changing bases or entering protected mode cannot alter an ENT base. | Unexecuted |
| Native input and geometry | Phone/tablet, rotation, Split View, keyboards, safe areas, large text, Arabic/RTL and VoiceOver retain reachable controls and usable reading space. | Unexecuted |
| Collections and organization | Creation, membership changes, scoped searches, return navigation and Undo remain usable without moving or rewriting notes. | Unexecuted |
| Controlled two-device Sync | Both devices run 0.25.0; delayed/concurrent delivery preserves format-17 organization and refuses stale writes. | Unexecuted |
| Regression and news | Local covers and touch arrangement remain usable; update news appears once and links to the exact 0.25.0 release. | Unexecuted |

Waived/skipped rows stay Unexecuted. Desktop browser tests do not execute these physical rows. Historical records follow.

## Historical 0.24.0 device and Sync smoke record

Historical candidate: 0.24.0 Collections and workflow reliability. Physical iPhone/iPad and controlled two-device Sync remain **Unverified — Unexecuted**, under the [fresh maintainer-authorized waiver](0.24.0-iphone.md). This is not a physical-device Pass and does not reuse any earlier authorization. Local-vault covers only; online covers remain excluded.

Use synthetic notes and the [manual checklist](../manual-iphone-release-checklist.md). Record exact asset checksums, device/OS/Obsidian versions, input method and Sync provider before each executed row.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| Collection entry points | Visible New collection/Add notes and row actions work for empty, populated, collapsed and nested destinations. | Unexecuted |
| Active-note organization | Existing checkboxes prefill; search and inline creation are usable. Cancel changes nothing; Save commits structure/membership together; collection-only edits preserve primary placement. | Unexecuted |
| Undo, stale review and restart | Exact Undo/Redo survives restart; renamed notes or changed destinations refuse stale saves without partial mutation. | Unexecuted |
| Scoped search and return | Nested collection members are included; filters survive note return, saved searches and transfer without broadening. | Unexecuted |
| Migration and controlled Sync | Both devices run 0.24.0; format-17 data, portable7/savedViews2 and recovery13 retain scope. Older builds are read-only; delayed/concurrent delivery fails safely. | Unexecuted |
| Creation and recovery | Failed filing offers the existing saved note, never duplicate creation; write failures preserve drafts; recovery discovery handles configured/missing folders. | Unexecuted |
| Native input and geometry | Phone/tablet, portrait/landscape/Split View, keyboards, safe areas, large text, Arabic/RTL and VoiceOver retain reachable controls and usable reading space. | Unexecuted |
| Regression and news | List/Cards, local covers and touch arrangement remain usable; 0.24.0 news is shown once and links to its exact immutable release. | Unexecuted |

Waived/skipped rows stay Unexecuted. Desktop Chromium/WebKit and Mac Obsidian mobile emulation do not execute these physical rows. Historical records follow.

## Historical 0.23.1 device and Sync smoke record

Historical candidate: 0.23.1, including exact-first capitalization-aware cover lookup, local Markdown links and one-item text lists, clearer cover diagnostics, and a persistent Save display footer with explicit draft status. This is not the active smoke record. Online cover loading remains excluded; the original proposal remains deferred and has not completed independent published privacy review. Data and transfer formats are unchanged from 0.23.0.

Status: **Physical iPhone/iPad, VoiceOver, software/hardware keyboards, native safe areas/scrolling and controlled two-device Sync checks are Unexecuted.** After the tested cover update and its physical-device limitation were disclosed, the maintainer explicitly approved publishing this update. The [fresh candidate-specific authorization](0.23.1-iphone.md) applies only to 0.23.1; it is not a device Pass and does not reuse the 0.23.0 waiver.

Use a disposable synthetic vault and the [0.23.1 manual checklist](../manual-iphone-release-checklist.md). For any executed row record exact candidate asset hashes, date, device/OS/Obsidian versions, input method, Sync provider where relevant, and sanitized observations. Desktop Chromium/WebKit and simulated software-keyboard viewports execute none of these physical rows. Final versioned gate and publication results are recorded separately in the candidate evidence; they are not assumed here.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| Cover-property capitalization | Exact property wins, even when empty. A unique capitalization variant works only if exact is absent; ambiguous names require an exact choice. Other visible properties remain exact-match and no property is rewritten. | Unexecuted |
| Local link representations | Existing local raster images load from plain paths, wikilinks, local Markdown link/image wrappers with encoded spaces and one-item text lists. Multiple values and invalid inputs produce a clear explanation. | Unexecuted |
| Diagnostic states | Missing/empty/ambiguous property, invalid value, missing note/metadata/image, unsupported file/link and load failure show distinct useful states without private values, paths, URLs or raw errors. | Unexecuted |
| Remote-cover denial | Raw/wrapped/encoded online links, protocol-relative URLs, supplied resource URLs and other schemes never issue a request. Legacy permissions, imports, restart and Sync cannot enable them; local-image positive control works. | Unexecuted |
| Save footer and scrolling | Save display is visible on entry and at all body scroll positions in phone/tablet portrait, landscape and Split View. Final fields, Close and Reset stay reachable; separate controls remain at least 44 points with no overflow. | Unexecuted |
| Drafts, save failures and protection | Edits do not autosave; section switches preserve drafts and Save. Success persists after reopen, failure/validation retains the draft, close discards an unsaved draft, and stale/read-only states prevent writes. Note hashes remain unchanged. | Unexecuted |
| Software/hardware keyboards | Early/late inputs and forward/reverse focus remain visible with actual keyboard opening/closing, rotation, safe areas, backgrounding and split resizing. The footer remains reachable. | Unexecuted |
| Dynamic Type, RTL and VoiceOver | Large text and Arabic/mixed-direction controls, cover states and unsaved/saving/saved announcements remain readable, correctly ordered and operable without clipping. | Unexecuted |
| Controlled two-device Sync | Both devices run 0.23.1; profiles survive bidirectional handoff, delayed metadata/images, restart and concurrent changes. Stale drafts cannot overwrite changed profiles; Markdown remains unchanged. | Unexecuted |
| Existing Library and navigation behavior | List/Cards hierarchy, local-image sizing, Library lifecycle, section rail, focused detail and explicit Undo remain functional without note changes. | Unexecuted |
| Update announcement | Upgrade to 0.23.1 shows the update once with clear local-only/device limits; actions are reachable and the exact immutable release URL resolves after publication. | Unexecuted |

Skipped or waived rows remain **Unexecuted**. The [0.23.1 candidate evidence](0.23.1-iphone.md) separates automated facts, publication status and unverified device scope. Do not include private test materials or real-vault content in public evidence.

## Historical 0.23.0 device and Sync smoke record

Historical candidate: 0.23.0, including Library List/Cards, local-vault covers, Library management and section-navigation improvements. This is not the active smoke record. Online cover loading was excluded; its original proposal remains deferred and has not completed independent published privacy review.

Status: **Physical iPhone/iPad, VoiceOver, software/hardware keyboards, Pencil/trackpad, native scrolling and controlled two-device Sync checks are Unexecuted.** After requesting publication, the maintainer accepted this local-cover-only release with physical iPhone/iPad testing explicitly unverified. The [fresh candidate-specific authorization](0.23.0-iphone.md) is not a physical-device Pass and reuses no prior waiver.

Use a disposable synthetic vault and the [0.23.0 manual checklist](../manual-iphone-release-checklist.md). For every executed row record the exact asset hashes, date, device/OS/Obsidian versions, input method, Sync provider if relevant, and sanitized observations. Desktop Chromium/WebKit and synthetic-host results execute none of these physical rows.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| iPhone/iPad reading space | Portrait, landscape and Split View retain a useful full-width list, native safe areas and reachable sticky search/navigation; all later content remains reachable. | Unexecuted |
| Library List/Cards | Both layouts, full titles, compact missing covers and image/card options remain clear at narrow/wide sizes; local-vault raster covers load from the selected property. | Unexecuted |
| Remote-cover denial | HTTP/HTTPS properties do not load images; no enable action exists. A legacy private-build allow value, restart, Sync and imports cannot enable loading. Local-vault covers still work. | Unexecuted |
| Library settings and lifecycle | Rename/customize, archive/restore and guarded deletion behave as reviewed, preserve stable identity, do not rewrite notes and support exact Undo/Redo/restart. | Unexecuted |
| All sections and tab rail | Touch/trackpad/keyboard selection reveals the selected section and preserves deep vertical reading position in LTR/RTL, without clipping controls. | Unexecuted |
| Active-note organization | Choose location → Review prefills the intended Index/Library parent; exact breadcrumbs, stale-change rejection, save/restart and Undo preserve the intended location without rewriting Markdown. | Unexecuted |
| Touch arrangement | Grip-only dragging and row-menu alternatives handle nested destinations; normal row scrolling, cancellation and Undo remain correct. | Unexecuted |
| Software/hardware keyboards | Search, native controls, reverse focus traversal and modal actions stay reachable through viewport changes, rotation and split resizing. | Unexecuted |
| Dynamic Type, RTL and VoiceOver | Largest text, Arabic/mixed-direction labels, announcements and focus order remain readable, coherent and operable. | Unexecuted |
| Restart and interruption | Cold start, delayed metadata, backgrounding and cancellation preserve usable routes with no stuck action or unexpected image request. | Unexecuted |
| Controlled two-device Sync | Both devices use 0.23.0 before schema-16 writes; display profiles/identities survive bidirectional handoff, delayed delivery, restart and concurrent-change reconciliation. | Unexecuted |
| Migration, transfer and rollback | Disposable v6 portable, v3 Workspace and v12 recovery operations preserve their reviewed boundaries; downgrade restores matching old plugin assets and pre-upgrade data together. | Unexecuted |
| Update announcement | Upgrade to 0.23.0 shows readable local-only scope/device limits once; actions are reachable and the exact immutable release URL resolves after publication. | Unexecuted |

Skipped or waived rows remain **Unexecuted**. The [candidate evidence](0.23.0-iphone.md) separates local automated facts from physical-device and publication status. Detailed synthetic receipts and private test material must not be included in public evidence.

## Historical 0.22.0 device and Sync smoke record

Historical candidate: 0.22.0, including handle-based touch arrangement and mobile Undo/Redo. This is not the active candidate smoke record; its evidence and authorization remain historical.

Status: **Physical iPhone/iPad, Apple Pencil, device trackpad, VoiceOver, software/hardware keyboard interruptions and controlled two-device Sync checks are Unexecuted.** The maintainer directed **Publish** after this gap was reported. The [candidate-specific authorization](0.22.0-iphone.md) accepts that scope as unverified; no previous waiver is reused and no row becomes a device Pass.

Run the [0.22.0 touch checklist](../manual-iphone-release-checklist.md) in a synthetic vault. Record the exact build hashes, date, device/OS/Obsidian versions, input device and observed results.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| Finger arrangement | Grip-only dragging nests/reorders Index subjects and complete subtrees without sidebar takeover or accidental note opening. Invalid self/descendant targets are refused. | Unexecuted |
| Libraries and Collections | Deep/collapsed destinations, Unplaced Library records and cross-heading placement work; only the dragged Collection membership moves. | Unexecuted |
| Scrolling and other input | Ordinary row swipes scroll, edge auto-scroll stops on release, and iPad trackpad/Pencil input works without disabling normal navigation. | Unexecuted |
| Cancellation | Extra touches, Escape, rotation/Split View resize, backgrounding, stale refresh and release outside the list leave no mutation or stuck gesture. | Unexecuted |
| History and restart | Details → Undo/Redo restores exact organization; restart preserves placement and all Markdown hashes remain unchanged. | Unexecuted |
| Accessibility and keyboards | Large text, RTL, VoiceOver and keyboard menu alternatives remain clear and reachable with separate disclosure/grip/title/menu targets. | Unexecuted |
| Controlled Sync | Two-device delivery and concurrent changes preserve correct organization; a drag based on stale data cancels safely. | Unexecuted |
| Update announcement | The 0.22.0 upgrade appears once, presents readable highlights and links to the exact immutable release. | Unexecuted |

The implementation passed 1,320 runtime tests and 171 browser checks before release metadata. Actual Obsidian desktop mobile emulation verified trusted touch, history/reload, Library placement, normal scrolling and unchanged hashes for 26 synthetic notes. These are supplemental results only. Versioned local and Node 22 release gates are separate from device evidence.

## Historical 0.21.0 device and Sync smoke record

Historical candidate: 0.21.0, including all-width compact iPad browsing and the shorter active-note organization flow with explicit Index parents. It is not the active candidate. Historical 0.20.1 and 0.20.0 observations are retained below and in their separate release records.

Status: **Physical iPhone/iPad, VoiceOver, physical hardware-keyboard, and controlled two-device Sync checks are Unexecuted.** Browser automation and real Mac Obsidian mobile emulation are supplemental only and must not be recorded as device passes.

After the tested candidate and its remaining physical-device gap were explicitly reported, the maintainer directed **“Publish”**. The [0.21.0 candidate-specific waiver](0.21.0-iphone.md) records authorization with that scope unverified. It changes no row to Pass, and no previous release's authorization is reused.

Use only a disposable synthetic vault and the [manual physical-device checklist](../manual-iphone-release-checklist.md), including its 0.21.0 additions. For every executed row, record the exact candidate hash, date, device, operating system, Obsidian version, Sync provider where applicable, and sanitized observations. No physical-device tester or controlled device pair has executed these rows for this candidate.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| iPhone browse space | Real native chrome, safe areas and bottom toolbar leave useful note rows visible; the full list remains reachable without horizontal overflow in portrait and landscape. | Unexecuted |
| iPad and Split View | Above 1050 CSS pixels, in portrait/landscape and Split View, the list stays single-column and full-width; focused detail and Back preserve the exact route, query, selection and scroll. | Unexecuted |
| Sticky controls and Filters | Tabs and Search/Filters stay pinned while the overview/counts scroll away; opening, scrolling and closing Filters does not jump the list or hide focus. | Unexecuted |
| Software and physical hardware keyboards | Search, parent filtering, native selects, reverse traversal and footer actions remain usable through keyboard/viewport changes, rotation and split resizing; focus is not covered. | Unexecuted |
| Short active-note flow | The visible badge/current-note command opens Choose location directly for the exact note; Index/Library placement prefills, another base loads its destinations, and the read-only membership summary remains separate. | Unexecuted |
| Explicit Index parent and root | Full breadcrumbs identify real-note and placeholder parents; lists over 300 can be searched without losing selection; explicit root, exact review/save, no-change close, Undo/Redo and restart retain the intended placement without changing Markdown or unrelated descendants. | Unexecuted |
| Stale and protected destinations | Removed/replaced notes, changed parents/ancestors, unavailable bases and intervening Sync cannot silently change the destination. ENT eligibility, group and protected Library constraints remain enforced. | Unexecuted |
| Bulk and advanced organization | The global/multi-note Notes stage, Collections and additional bases remain operable; exact reviewed transactions and Undo never partially change selected bases. | Unexecuted |
| Dynamic Type and Arabic/RTL | At the largest supported text size, mixed-direction note/base/heading names, tabs, controls and footer actions remain readable without clipping or overlap. | Unexecuted |
| VoiceOver | Names, selected state, stage/busy announcements, control order and focus after refresh, Back, cancellation and close are meaningful in both browse and organization flows. | Unexecuted |
| Cold start and interruption | Restart, delayed metadata, background/foreground and interrupted operations preserve usable routes and do not leave a stuck action. | Unexecuted |
| File picker, export and recovery | Native picker cancellation can be retried without false busy state; synthetic export/recovery boundaries and cancellation remain safe. | Unexecuted |
| Controlled two-device Sync | Verify saved parent/portable identity after handoff in both directions, restart and delayed delivery; test offline concurrent edits and reconciliation/rescue without changing Markdown. | Unexecuted |
| Update announcement | Upgrade to 0.21.0; verify readable highlights, native controls, VoiceOver order, one-time automatic display and the exact `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.21.0` link after publication. | Unexecuted |

Skipped rows remain **Unexecuted**, with reasons recorded; this waiver is not a physical-device Pass. Any later observations must preserve the unverified status at publication authorization.

## 0.21.0 supplemental implementation checks

On 2026-09-12, before assigning 0.21.0 release metadata, the implementation passed 1,226 runtime tests, 141 Chromium/WebKit browser cases, three performance budgets, ten release tests, coverage floors, typecheck, lint/JSON, build, applicable bundle budgets and Community checks. Real Obsidian 1.13.7 on macOS additionally completed ten synthetic-vault checks: wide compact/sticky layout, native choose/review/save, exact Undo/Redo, canonical reload and prefill, independently checked serialized organization, 44-pixel controls and hidden-control footprint. All 26 synthetic Markdown hashes were unchanged, with no captured renderer errors.

Those observations execute none of the physical-device or Sync rows above. The [0.21.0 evidence record](0.21.0-iphone.md) separates implementation evidence from the fresh versioned release gate and publication checks.

The subsequent versioned 0.21.0 local gate on Node 25.8.1 passed 1,229 runtime tests, 141 browser cases (78 Chromium, 63 WebKit), three performance budgets and ten release checks, with no failures or skips and no browser flakes or reported errors. Coverage was 87.72% lines, 81.64% branches and 82.30% functions. Typecheck, zero-warning lint, six JSON validations, build, bundle and Community checks passed; the dependency audit reported zero vulnerabilities. The archive contained exactly the three runtime assets and passed its privacy check. Exact byte measurements and the ZIP checksum are recorded in the candidate evidence. Node 22 CI and publication results were not yet verified; every physical-device and controlled Sync row remains **Unexecuted**.

## Historical 0.20.1 device and Sync smoke record

Historical candidate: 0.20.1, including the final compact sticky toolbar and touch-aware Clear handling. This retained record is not the active candidate; historical 0.20.0 evidence remains in its [separate release record](0.20.0-iphone.md).

Status: **Physical iPhone, VoiceOver, and two-device Sync checks are unexecuted.** Automated Chromium/WebKit results and browser-renderer screenshots must not be recorded as device passes. The historical 0.19.1 evidence remains unchanged.

After the final sticky candidate and its physical-iPhone verification gap were explicitly reported, the maintainer directed **“publish”**. The candidate-specific [0.20.1 waiver record](0.20.1-iphone.md) records publication authorization with the physical scope unverified. No row below is changed to Pass by that authorization, and no earlier release's waiver is reused.

An earlier user-provided physical-iPhone screenshot showed the compact nonsticky build only. It is not final sticky-toolbar sign-off and does not execute any row below. Do not reproduce that screenshot or its private titles in public evidence.

Use this short candidate smoke pass before the full [physical-iPhone checklist](../manual-iphone-release-checklist.md). Use only a disposable synthetic vault. Record the actual build hash, device, operating system, Obsidian version, and Sync provider for each run.

| Flow | Pass criteria | Result |
| --- | --- | --- |
| Browse space before keyboard focus | With Obsidian's real top and bottom chrome, the default portrait list shows at least five complete normal note rows on the intended phone viewport, without body-level horizontal overflow; later notes scroll into view above the bottom toolbar. | Unexecuted |
| Sticky controls and Filters | Scroll deeply with the keyboard closed. Tabs and Search/Filters remain reachable while base/Add/Details/counts scroll away. Open Filters without moving the list; its bounded panel scrolls independently, and closing it or pressing Escape preserves the list and returns usable focus. Repeat after rotation and larger text changes. | Unexecuted |
| Cold start and restart | Open the Generic base, follow a note, return to its KBCC route, restart Obsidian, and confirm the destination remains correct. | Unexecuted |
| Touch and keyboard | Search with the software keyboard open, scroll to a later result, tap the intended note, return with Back, and tap Clear. Verify exact selection, focus and scroll restoration; change scope and availability; all visible actions remain reachable in portrait and landscape. With a hardware keyboard, navigate earlier rows without hiding focus under the pinned toolbar. | Unexecuted |
| Large text and Arabic | With the largest supported Dynamic Type size and Arabic/RTL content, read and activate tabs, results, dialogs, and their footer actions without overlap. | Unexecuted |
| VoiceOver | Navigate tabs, disclosure buttons, Show more, a selected record, Create note, Organizer stages, and recovery controls; verify names, state announcements, order, and focus after refresh/close. | Unexecuted |
| Expanded lists | Expand beyond 300 records, select a later row, then trigger a vault/metadata refresh. Keep the expanded page, selection, scroll position, and usable focus. | Unexecuted |
| Create note | Open and cancel the form, then create one synthetic note; title, path preview, scrolling body, and Save/Cancel remain reachable with the keyboard open. | Unexecuted |
| Organizer | Select notes, prepare destinations, review, apply, and undo a synthetic change; verify both list and modal focus remain usable. | Unexecuted |
| Attachment cancellation | Open Attach file, cancel the system picker, then open it again. No false busy state, file, or link remains after cancellation. | Unexecuted |
| Export/recovery | Export a private same-vault backup, inspect its intended boundary, and restore only into a disposable matching base; cancel a mismatched attempt. | Unexecuted |
| Two-device handoff | On device A, create organization; finish Sync; on B, open/restart and verify it. Repeat in the opposite direction, including initially delayed plugin data. | Unexecuted |
| Concurrent semantic edits | Using disposable copies, make distinct organization edits on both devices before Sync. After reconciliation, verify the deterministic survivor and private rescue preserve the losing change. | Unexecuted |
| Background and interruption | Background during search and a delayed metadata refresh, then foreground; confirm a responsive view and no stuck submission. | Unexecuted |
| Update announcement | Upgrade a disposable existing installation to 0.20.1. Verify readable highlights, reachable controls and VoiceOver order, one-time automatic display, and the exact release link `https://github.com/drbinsaad/knowledge-base-command-center/releases/tag/0.20.1`. | Unexecuted |

For each executed row, add the date, device/build details, observed outcome, and a sanitized evidence path. If a row is skipped, state why and retain **Unexecuted**. Any candidate-specific waiver must be explicitly recorded; earlier release waivers do not carry forward.

The automated production-renderer suite runs the actual `src/view.ts` view and production dialogs in Chromium and desktop WebKit with synthetic notes, native browser DOM, and a narrow Obsidian host adapter. It checks real rendered controls and focus, but does not load Obsidian, a Sync provider, iOS WebKit, or VoiceOver. Its synthetic host supplies theme variables and test icons, so screenshots show the implemented KBCC layout, not exact platform chrome or production icon assets.

## 0.20.1 supplemental implementation checks

On 2026-09-10, before the 0.20.1 metadata was assigned, `npm run review` passed 1,187 runtime tests, three performance budgets and ten release tests, plus its coverage, typecheck, lint/JSON, build, bundle and Community checks. The full browser suite passed 117 cases (66 Chromium, 51 WebKit), with zero failures, skips or flakes. Real Obsidian 1.13.7 desktop mobile emulation additionally passed four viewport and four interaction checks in a disposable synthetic vault; note bytes were unchanged, no renderer errors were captured, and desktop geometry remained identical. These observations do not execute any physical-device or Sync row above. The [0.20.1 evidence record](0.20.1-iphone.md) separates these implementation results from the exact versioned release gate.

The subsequent versioned 0.20.1 local gate passed 1,188 runtime tests, 117 browser cases, three performance budgets and ten release tests, with zero dependency vulnerabilities and unchanged bundle limits. See the [candidate evidence record](0.20.1-iphone.md) for runtime versions and the separate Node 22 publication gate. These results do not execute any physical-device or Sync row above.

## Historical 0.20.0 initial supplemental browser run

On 2026-09-09, Node 25.8.1 with Playwright 1.62.1 on macOS passed all 53 browser cases: 15 existing Chromium geometry cases and 19 production-renderer cases in each of Chromium and WebKit. The 4 empty-Collection cases passed again after their final mobile target-size correction. Coverage includes keyboard focus, scoped search, refresh/disclosure retention, actual dialog interactions, direct Collection creation, readable count semantics, 44px mobile targets, and light/dark metadata contrast in the synthetic themes. These are browser passes only; every physical-device and Sync row above remains **Unexecuted**.

## Historical 0.20.0 follow-up implementation verification

The completed Settings labels, search and spacing follow-ups on the same date passed 83 browser cases (49 Chromium, 34 WebKit), with no failed, skipped or flaky cases. Real Obsidian 1.14.1 additionally verified Settings and search interactions in a disposable synthetic vault, including compact Settings geometry and keyboard management at 320, 390, 900 and 1200px. All six test-note bodies remained unchanged. These are supplemental desktop-runtime observations only; the physical-device and controlled Sync rows remain **Unexecuted**. See the [0.20.0 evidence record](0.20.0-iphone.md) for the release-specific boundary.
