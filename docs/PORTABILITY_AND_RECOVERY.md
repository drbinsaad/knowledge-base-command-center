# Portability and recovery

Knowledge Base Command Center separates portable organization from private same-vault restoration. Read this guide before sharing an export, replacing organization, or restoring recovery data.

Library covers load only from images in your vault. Online loading is not supported, and its [earlier proposal](LIBRARY_DISPLAY_AND_PRIVACY.md#deferred-online-cover-proposal) remains deferred and unapproved.

Two rules apply to everything below:

- **A single-base backup or recovery export covers one knowledge base.** One made from **Back up, export, or import…** (the Export / import center) holds only the base you exported, not sibling or archived bases, notes, or attachments. A multi-base portfolio (**Export or import several knowledge bases…**) carries each base you select, as portable organization only. Full conflict rescues and raw kept stores (`data.json.bak-kept-*`, `data.json`) can carry sibling bases too, so treat them as private. To protect several bases with recovery exports, export each one, and back up the whole vault separately.
- **Recovery restores plugin organization, never note files.** If a note file was deleted, only a vault backup or Obsidian’s own file recovery brings it back.

## Choose the right artifact

| Artifact | Intended use | Path exposure |
| --- | --- | --- |
| **Transfer structure** | Move selected workspace organization to another vault or knowledge base. | Index and Libraries are path-free. Workspace settings can contain configured vault-relative folders; saved queries are literal. |
| **Multi-base portfolio** | Move selected components from as many as 50 available knowledge bases in one bounded bundle, with an independent ordinary portable package for each base. | The same portable boundaries apply independently to every package; private recovery is forbidden. |
| **Same-vault recovery** | Restore one knowledge base in the vault that created it. | Contains exact vault-relative note paths and private plugin organization. |
| **Complete vault backup** | Recover Markdown notes, attachments, Obsidian configuration, and plugin data. | Contains the vault's actual files and should be protected accordingly. |

No plugin export contains Markdown note bodies or attachments.

## Export components

For a single-base package, run **Back up, export, or import…** from the Command palette, or choose **Export / import center…** from the Command Center menu or Index Manager. For a portfolio, run **Export or import several knowledge bases…** from the Command palette, or choose **Multi-base portfolio transfer…** from the Command Center menu.

The single-base center operates on the active knowledge base. A portfolio can include several available bases without switching between them. Archived bases must still be restored temporarily before either kind of export.

| Component | Contents |
| --- | --- |
| **Workspace settings** | Labels, compatible configured folders, base and per-Library creation profiles, Library list/card display profiles, template locations, metadata mappings, behavior, and visual group order. The destination base name and preset do not change. |
| **Index blueprint** | Stable subject identities, titles, groups, nested parent relationships, record kinds, collapse state, and visual order. It contains no source note paths. |
| **Each selected Library** | Stable Library identity, configured labels/icon, subject names, editable headings and nested subheadings, unplaced state, visual order, and portable identities. Doses, note bodies, source paths, and attachments are excluded. |
| **Collections** | Collection heading and nested subheading structure with membership stored by portable subject identity. |
| **Study state** | Pins and the personal Next list stored by portable subject identity. |
| **Saved views** | Named sections, literal search queries, filters, and optional collection scope. A query can contain a path if it was typed. |
| **Same-vault recovery** | Private restoration data for the active base, including exact direct-note memberships, linked-folder rules, exclusions, and other vault-relative paths. |

The default **Transfer structure** preset selects workspace settings, the Index blueprint, every active Library, Collections, study state, and saved views. **Custom selection** expands the included sections. Each Library can be deselected independently, including an empty Library whose identity and hierarchy must be preserved.

Archived Libraries are not offered as portable sections. Confirmed private recovery preserves their definitions and state.

Library display profiles contain only layout choices and property names: no cover URL, property value, image bytes, or permission to contact a server. To transfer them, select **Workspace settings**. Workspace format 3 includes dependency descriptors for every active Library with a display profile, even when that Library's catalog is unselected. Descriptors preserve stable identity without replacing an unselected destination Library's name, archive decision, or headings. Profiles for archived or missing Libraries are omitted from Workspace export. Importing a Library catalog alone leaves destination display settings unchanged. Older Workspace formats 1–2 preserve destination display preferences; format 3 applies the selected Workspace profiles.

Online-image loading is not supported. Display profiles, synced notes, imports, recovery and Undo cannot enable it. The obsolete permission key from private test builds is App-local, inert, and excluded from all transfer formats.

Collections and study state carry only the portable identities they reference. They do not silently select or replace a complete Index or complete Library.

**Back up organization for this vault** adds same-vault recovery. Selecting it does not make that recovery portable. The Export button remains disabled until the separate private-path confirmation is accepted, and the summary names every selected Library before JSON is created. This is not a backup of Markdown note bodies or attachments.

The complete transfer preset is not necessarily path-free. Deselect Workspace settings when configured vault-relative folders should not be shared, and deselect Saved views when literal queries may disclose a private term or path.

The Sync & recovery center leads with local save status, the last recovery export, and next actions. Expand **Technical diagnostics** for semantic fingerprints and device-local details. These are local facts, not proof that Obsidian Sync or another device has finished.

### Offline edits and base deletion

Updated builds record which causal base state a permanent deletion observed. A surviving offline edit that cannot be proven to precede that observed state is preserved in a private conflict-rescue envelope before deletion settles, even if its clock time is earlier. Old timestamp-only tombstones conservatively cause rescue too. If rescue cannot be written, adoption stops in protected read-only mode. This protects organization; deleting a KBCC base still never deletes Markdown notes. Older plugin builds do not gain this logic automatically: update every device that edits the vault's KBCC organization.

In a Generic base, a default new-note or Library creation folder is only a storage setting. It does not become Index membership when Workspace settings are exported or imported. Direct note membership and explicit linked-folder rules are distinct organization state: portable blueprints omit their vault paths, while private same-vault recovery retains them exactly.

## Multi-base portfolio transfer

A portfolio is a small manifest plus one independent, current portable-format package for each selected source base. Each embedded package is created, serialized, and parsed by the same strict portable-package implementation used by the single-base center. The manifest does not introduce another organization schema, and an importer rejects a package whose declared components, preset, byte count, or aggregate counts do not match its parsed contents.

Export chooses available knowledge bases and a component set. Libraries means the complete active Library set in each chosen base, including empty Libraries, empty headings, nested subheadings, placeholders, and intentionally unplaced subjects. Archived Libraries stay excluded. Note bodies, attachments, exact note bindings, and same-vault recovery are never allowed in a portfolio.

Import maps each selected source to either a new compatible knowledge base or one distinct existing compatible destination. A new base is initialized with Merge. For an existing destination, choose Merge or Replace independently and then narrow the source's components or individual Libraries if needed. Two sources cannot target the same destination in one plan.

**Build exact preview** computes the sole immutable mutation plan. The apply action commits that already-computed post-state; it does not rerun matching or rebuild the import. The preview reports these categories, including explicit zero-count sections:

- knowledge bases to add or replace;
- headings to add, rename, or remove;
- subjects to add, move, or leave unplaced;
- Libraries to add or archive;
- identity and naming conflicts;
- unavailable template or folder fallbacks; and
- what will not change.

Large categories initially show 50 entries and expand in bounded 50-entry pages. A stale destination base, active-base selection, complete store snapshot, or externally synced generation invalidates the plan before mutation. The selected portfolio remains unchanged.

Every Replace destination requires the displayed typed phrase. Before any plugin-data mutation, the plugin writes a separate strict same-vault recovery package for every destination that will be replaced. If one recovery write fails, no plan operation is applied. The final multi-base store change uses the existing atomic persistence and rollback path. Every destination's required in-plugin Undo snapshot is staged together in one version-5 causal batch before the primary write. If the exact protected batch cannot fit within the shared 4 MiB device-local limit, the entire plan is rejected before any primary store mutation. After a restart, each destination is promoted only when its committed semantic revision, head, and payload fingerprint match; a mismatched or newer synced base retains its pre-import local history instead.

Cross-vault Merge and new-base initialization retain the normal portable behavior. Cross-vault Replace has an additional acknowledgement because it can remove selected destination organization even though it never changes Markdown files.

## What “path-free” means

The Index blueprint and Libraries can recreate:

- stable subject and Library identities;
- subject names;
- Index nesting;
- Library headings and nested subheadings;
- intentionally unplaced records;
- group labels, collapse state, and visual order; and
- selected Collection and study references.

They do not carry the original Markdown filenames or folder paths. Consequently, a portable Index blueprint carries neither direct note bindings nor linked-folder source paths. Those destination-vault relationships must be created explicitly after import, or restored only from a compatible private same-vault recovery.

Only a valid canonical-format ENT curriculum ID from the preset's fixed clinical mapping is retained. Generic or customized ID-property values are omitted because they may contain a path or private identifier.

Import never creates notes automatically. A subject without a destination note appears as **No note**:

- Generic bases can create an empty note, create from a local template, link an existing note, or keep the placeholder.
- Protected ENT topics offer **Create unverified proposal** and route it to the Inbox.
- Other protected clinical kinds offer Link or Keep only.

Creating or linking preserves the portable identity and its Index/Library placement. A resolved subject can later change its linked note or return to a placeholder. If its linked Markdown file disappears locally, the subject returns to the placeholder queue while retaining the prior path binding; a later file at that same path resolves it automatically. Until then, link another eligible note deliberately or wait for Sync. Linking a note already owned by another portable subject requires confirmation before identities merge.

## Portable format compatibility

Current builds write portable format version 7 with saved-view component format 2, preserving collection scopes (first written by 0.24.0). Workspace format 3 is unchanged. Releases 0.23.0 and 0.23.1 wrote portable format version 6 with Workspace format 3, adding Library display profiles and their stable-ID dependencies. Releases 0.13.0 through 0.22.0 wrote portable version 5. That format added nested Collection and Library subheadings—up to five levels in one branch, counting the top heading as level 1—to version 4’s stable Library definitions and selective Library IDs. Release 0.12.1 wrote portable version 4.

Current builds read portable versions 1–7, saved-view component versions 1–2, and Workspace versions 1–3, so older flat packages still import. Legacy Procedures, Medications, and Syndromes catalogs migrate to reserved stable Library IDs. Non-topic identities in version 1 files are treated conservatively as Collection or study dependencies rather than authoritative complete Libraries. Imported content nested deeper than five levels keeps its records by merging them into the nearest allowed level.

Older plugin builds reject unsupported portable version 7, saved-view component version 2, or recovery version 13 rather than silently dropping a collection scope. An older build that encounters a synced version-17 store with version-17 knowledge-base data preserves it read-only instead of rewriting it. Update every importing and syncing device to 0.24.0 or a newer compatible release before applying a new export or editing organization. Published 0.23.1 cannot edit the newer store. Existing version-15 direct-note and linked-folder provenance remains required and is preserved through version 16 and version 17; these upgrades do not reenroll storage folders.

A collection-scoped saved view imports only when Collections is selected and the destination retains the same collection identity and compatible title. A missing or remapped dependency omits that incoming view instead of widening it. A missing collection scope in current data returns no matches.

A writable downgrade needs matching pre-upgrade organization backups for every affected base and a complete vault backup. Do not lower schema fields, overwrite a live synced store, or install older assets over newer data. Stop edits and coordinate Sync across devices before restoring a compatible pre-upgrade state; rollback can discard organization created after that backup. Keep the current state separately recoverable, and seek help if a coordinated restore is uncertain.

## Review an import

After choosing a JSON file, select only the available sections to apply and choose one behavior:

- **Merge with this vault** adds or updates selected organization while retaining unrelated local organization.
- **Replace selected sections** resets only the selected plugin sections. Notes absent from a replacement Index may be hidden from that Index, but no Markdown note is deleted, moved, overwritten, or rewritten.

For portable sections, **Predicted outcome** runs the same two-phase import against an isolated copy before any mutation. It reports new subjects, existing stable-identity matches, selected incoming subjects still awaiting a local note, the complete before/after placeholder queue split across Index, Libraries, and unplaced blueprint subjects, and how many post-import placeholders have at least one exact normalized title or configured-ID candidate. Candidate discovery scans every eligible Markdown note in the vault, including unindexed notes and notes outside the active base's storage and linked-folder rules. The displayed value counts placeholders with at least one candidate, not the raw number of candidate notes. A candidate is never selected or linked by the preview.

If the prediction leaves 100 or more selected incoming subjects unresolved, a separate large-placeholder-import acknowledgement is required. The outcome is recomputed immediately before mutation, so a stale selection cannot bypass that acknowledgement. After a successful import, the completion screen reports the actual unresolved queue and offers **Open placeholder queue**, **Undo import**, and Close. The queue exposes guarded per-subject create/link actions and never performs a bulk automatic link.

Selecting **Workspace settings** together with Index, any Library, Collections, or Study state is conditionally restricted. If the selected Workspace settings would change fields used to project subject records, the combined preview and Apply are rejected before mutation. Import Workspace settings alone first, let Command Center refresh the vault, then reopen this center and import the subject-catalog sections. The rule applies to single-base and multi-base portfolio imports; the two-step restriction does not apply when those projection fields stay unchanged or the portfolio destination is a new empty base.

When source and destination use different Generic/ENT presets, Workspace settings is automatically excluded. Path-free Index, Library, Collection, and study components can still transfer without changing the destination's name or preset.

Workspace folders and Library-profile paths are validated against the destination vault. They remain creation and workflow settings, not implicit Index sources. A portable workspace includes dependency descriptors for every Library referenced by a creation profile, even when that Library's subject catalog was not selected. An existing local archive decision remains authoritative. Legacy standalone workspace-configuration files cannot declare custom Library dependencies, so import retains only profiles whose stable Library IDs already exist in the destination and reports how many unmatched profiles were omitted. If an imported base or Library template is unavailable, restricted, or outside the configured templates folder, that creation default safely falls back to an empty note inside the same Undo-protected import; an invalid destination folder, including the exports folder, blocks the import. The selected JSON package is not modified.

Workspace settings can disclose Library-specific vault-relative folder and template paths. Deselect **Workspace settings** before sharing when those paths are private. Profiles contain no note bodies or attachments and never cause import to create or rewrite a Markdown note.

Older standalone workspace exports and organization backups remain readable through the same center, subject to their legacy identity checks.

## Desktop and mobile files

Desktop uses the operating system download and file picker.

The plugin itself does not read or write outside the vault. On desktop, the operating-system surfaces place files only where the user chooses.

On desktop, the single-base Export / import center’s notice says **Export started**: the plugin started the download. (The multi-base portfolio flow still says “Exported …”, but the same limit applies to any desktop download.) The plugin cannot see where your browser or operating system put the file, or whether the save finished. Open the file yourself and check it before you rely on it. On iPhone and iPad the file is written inside the vault, so the plugin can confirm the write; it still cannot confirm that Sync has copied it to another device.

On iPhone and iPad, Export writes JSON into the configured Exports folder inside the vault (<code>Knowledge Base Command Center Exports/</code> by default; Settings → Exports folder) so it can sync or be shared through Files. Import uses an in-vault JSON picker and displays the selected vault path during review.

Single-base import and export enforce a 10 MB ceiling plus per-list and aggregate-reference limits. A portfolio is limited to 50 bases and 32 MB total, and also enforces strict aggregate subject, structure, and reference budgets across its already-bounded packages. Export validates the exact serialized JSON before saving, so the plugin does not intentionally create a package its own importer refuses to read. Portable imports also reject text carrying bidirectional control characters, because they could make one record visually impersonate another.

## Same-vault recovery

Same-vault recovery starts unselected when an import file is opened. It must be selected and confirmed separately, is restored by itself, and is never described or executed as a merge with portable sections.

Current version-13 recovery files introduced in 0.24.0 embed:

- source vault identity;
- source knowledge-base ID and name;
- Generic/ENT preset identity;
- dynamic Library definitions and layouts, including nested subheadings;
- Library display profiles, including archived Libraries and profiles in retained settings snapshots;
- direct Index memberships and linked-folder source provenance, including nested organization snapshots;
- exact local note bindings and paths; and
- the base's plugin-owned organization.

Before an Undo snapshot or mutation starts, the plugin verifies that the source vault and knowledge-base identity match the destination.

### Recovery versions

- **Version 13:** current format, introduced in 0.24.0, preserving collection-scoped saved views behind a compatibility barrier while retaining version 12's display profiles and identity protections.
- **Version 12:** introduced in 0.23.0, adding bounded Library display profiles to version 11’s organization and identity protections. Online-image permission is not included or supported.
- **Version 11:** explicit direct Index membership, linked-folder source provenance, nested Collection and Library subheading layouts, dynamic Library definitions, and source vault/base/preset locks. Restoring it preserves destination display profiles for Library IDs that survive restoration.
- **Version 10:** nested Collection and Library subheading layouts, dynamic Library definitions, and source vault/base/preset locks, but no trusted linked-folder provenance. When restored, the destination's linked sources are preserved and legacy membership is migrated conservatively.
- **Version 9:** dynamic Library definitions and layouts plus the same identity locks, but its subheadings stay a single level deep.
- **Version 8:** same identity locks and fixed clinical Library layouts, but predates arbitrary Library definitions.
- **Version 7:** predates nested Library-layout recovery but carries current-style vault/base/preset identity.
- **Versions 1–6:** do not carry a trusted knowledge-base identity or preset and require a separate **base/preset unverified** override.
- **Versions 1–5:** also lack a trusted vault identity and undergo a conservative unique-path preflight.

All recovery formats before version 12 preserve destination display preferences where the restored Library identity still exists. Versions 12–13 restore their own profiles, including an explicitly empty profile map. No display reset or recovery restore can enable online covers or transfer the inert legacy image-permission key.

A current recovery from a different vault or preset is hard-rejected. Restoring into a different base in the same vault is blocked by default. A distinct override must name both source and destination, followed by the normal destructive-restore confirmation, and it is available only when both bases have the same Generic or ENT preset.

For identity-less versions 1–5, at least half of unique referenced paths must exist in the current vault, rounded up. For example, 1 of 722 paths is rejected; 361 of 722 reaches the threshold. Passing is only a compatibility preflight, not proof of origin. A legacy file with no path references can be explicitly confirmed and remains labelled unverified.

Recovery exported from a provisional identity that later lost first-upgrade convergence is intentionally rejected. Export a new recovery after every device has converged.

## Backup and restore

### Back up

1. Let Obsidian Sync or the other sync service finish. Stop editing the same knowledge base elsewhere.
2. Back up the complete vault, including its hidden <code>.obsidian</code> configuration.
3. For an additional raw copy, close Obsidian or disable the plugin before copying <code>.obsidian/plugins/ent-vault-command-center/data.json</code>.
4. Switch to each available knowledge base and open **Export / import center → Export**.
5. Select **Same-vault recovery** or **All + private recovery**, review the counts and exact-path warning, then export.
6. Restore each archived base temporarily and export its own recovery before archiving it again.
7. Store the vault backup, raw <code>data.json</code>, and recovery files securely. Do not publish them.

One base's recovery does not contain sibling or archived bases.

Before a primary plugin-data write, the adjacent <code>data.json.bak</code> is refreshed with known-good previous committed authority. If that prerequisite write or its Sync-generation fence fails, no primary or compensating write is attempted and the unchanged operation remains safe to retry after the underlying issue is fixed. After the primary commits, advancing the backup to the new authority is best effort: a post-commit backup failure does not reject the committed edit and can leave <code>data.json.bak</code> temporarily one commit behind. A failed candidate is never promoted as backup authority. This rotating recovery aid is not a substitute for a complete vault backup or same-vault recovery.

If <code>data.json</code> is damaged and cannot be read, the plugin does not treat it as missing. At start-up it restores its automatic backup from the same device or, when there is no usable backup, stays read-only with a message. The damaged file is first kept as a dated copy, and that copy is never overwritten. If the copy cannot be made, nothing is restored and the plugin stays read-only.

### Restore

1. Work in the original vault and update the plugin on every device. Use a Portable set, not recovery, for intentional cross-vault transfer.
2. Back up the current vault and export a fresh recovery for the destination base.
3. Switch to the exact base that created the recovery.
4. Open **Export / import center → Import** and choose the JSON file. On mobile, place it anywhere inside the vault first.
5. Select **Same-vault recovery** only.
6. Verify the displayed source vault, base, and preset, then complete the destructive-restore confirmation.
7. Choose **Restore private recovery**.
8. Verify the base name, headings, subject count, Libraries, Collections, pins, queues, and saved views.
9. If the result is wrong, use Undo before further organization, then restore the backup from step 2 if needed.

Do not use a different-base or legacy-identity override unless the displayed uncertainty is intentional and understood. Cross-preset recovery is always rejected.

## Kept copies and conflict rescues

The plugin keeps copies of plugin data when it would otherwise risk losing organization. It does not delete them. There are two kinds:

| Kind | Where it is | When it is made |
| --- | --- | --- |
| **Sync conflict rescue** (`knowledge-base-command-center-conflict-*.json`) | Your configured Exports folder | Before the plugin adopts a store that conflicts with local work, or arrives after meaningful local work on a new device. |
| **Kept data backup** (`data.json.bak-kept-*`) | The plugin’s own folder, next to `data.json` | When replacing the rolling `data.json.bak` could have lost content that no other copy holds. |

Both contain plugin organization and exact vault-relative paths, but no note bodies. Keep them private. A full private rescue can also include per-base view and Undo history, and **Clear device-local data…** does not remove existing rescues.

The automatic rolling backup (`data.json.bak`) is a safety net for a failed save. It is not a permanent archive. Permanently deleting a knowledge base does not make an extra backup first, so export that base’s organization before you remove it for good.

### Review kept copies

If your installed version does not show this entry, the copies still exist on disk; only the in-app restore is missing.

Open **Sync & recovery center**, find its **Kept copies** section, and choose **Review kept copies…** (it also works in protected read-only mode, because reviewing writes nothing). The list shows kept data backups and conflict rescues found in the configured Exports folder, the legacy default Exports folder, and the plugin folder. It shows at most 50 files, newest first, and says how many folders were checked. A file name is only a hint: nothing is validated until you choose **Review**. **Choose another file** opens one you pick yourself.

Reviewing a copy shows its source type, date, format, whether it came from this vault, and the knowledge bases inside it. Then:

1. Choose **Restore this base** next to one knowledge base.
2. Give the restored base a name. It becomes a **new** knowledge base with a new identity.
3. Read what is not carried over, then choose **Restore as new base**. The plugin checks again that the file has not changed since the preview.

What this does and does not do:

- It restores one selected base per run, as a new base. It never replaces, merges into, or edits an existing base, and it does not switch your active base. Choose **Open restored base** afterwards if you want to look at it.
- The restored base starts with empty Undo and Redo, its default tab, and a new identity. Old migration backup payloads and the original base’s causal history and archived state stay in the source copy only.
- It writes plugin data only. No Markdown note is created, moved, or changed, so a restored base may show **No note** or missing links until the notes are present.
- A copy that is unreadable, newer than this build understands, from a different vault, or otherwise unsafe is shown as **Preserved, not restorable**. It is left untouched and is not counted as a valid recovery.
- Restoring needs room for another base (at most 50 available and archived bases).
- The list covers only the folders named above. It is not a count of every copy that exists anywhere.

## Known limits of recovery and testing

- Recovery from kept copies restores as a new base only. Restoring over an existing base uses the separate same-vault recovery import described above.
- A single-base backup covers that base only; portfolios and full rescues can hold several bases. A vault backup is the only copy of notes and attachments.
- A desktop export means the download started. The plugin cannot confirm the file was saved, whichever export flow you used.
- The Sync & recovery center shows local facts about this device. It cannot see Obsidian Sync, the network, or other devices, and a missing warning is not proof that a handoff is safe.
- Automated tests do not cover a physical iPhone or iPad, and no automation runs two devices through Obsidian Sync. Those checks are recorded separately in the release evidence and are unverified unless a record says they were run.

## Sync model and conflict handling

Different knowledge bases can merge independently through Obsidian Sync. Current stores carry a per-base semantic revision, head, payload fingerprint, and bounded causal lineage. When two different semantic payloads have no proven ancestor relationship, the plugin treats them as concurrent edits, writes every possible losing complete envelope to private conflict rescue, and only then selects a deterministic whole-base winner. It still does not field-merge simultaneous edits.

An operation that requires Undo stages its exact causal snapshot in the bounded version-5 device-local pending-Undo journal before the primary semantic commit. Existing version-4 journals remain readable. Multi-base portfolio import stages all destination snapshots in one bounded pending-Undo batch. Global Note Organizer Apply is the other author of that multi-base form and stages all affected-base snapshots through the same mechanism; each operation proves every base independently. A user-invoked Undo or Redo stages its exact pre-transition stacks and inverse snapshot in a separate pending Undo/Redo transition journal. On startup, a matching committed semantic revision, head, and payload fingerprint promotes the required snapshot or reconstructs the exact completed history transition; a nonmatching authority discards the staged required Undo or retains the exact pre-transition Undo/Redo stacks. This closes both restart windows between primary commit and normal local-history finalization. If the complete protected journal or aggregate batch cannot be retained within the shared 4 MiB device-local limit, the operation fails closed before primary mutation.

Device-only return navigation separately uses format 2 and reads legacy format 1. Older builds reject the newer route history instead of dropping a collection filter. This convenience history is not synced and is not an organization backup.

Run **Check sync and backup status** for local evidence about the active base, last successful local save, last external plugin-data reload, conflict rescues, recovery age, and any recorded active-base conflict. The center does not inspect Obsidian Sync, a provider queue, the network, or another device. An absent warning is not proof that it is safe to switch devices. Avoid editing the same base on two devices at once, let your provider settle using its supported surface, and keep current recovery exports.

Conflict-rescue counts use only direct export-folder file metadata and the documented <code>knowledge-base-command-center-conflict-*.json</code> name pattern. The bounded scan never opens the JSON. Recovery age comes from a confirmed recovery export on this device or the standalone backup name pattern; the center does not open an arbitrary portable package to infer its selected components.

When a newly enabled device starts before <code>data.json</code> arrives, it does not immediately publish an authoritative empty store. Meaningful local work is written to a private conflict-rescue JSON before an established synced store is adopted.

An unmergeable vault-identity conflict preserves the trusted local store in the private conflict-rescue folder before entering read-only mode whenever the vault is writable. Rescue JSON contains complete plugin organization and exact vault-relative paths, but no Markdown note bodies. Keep it private.

Permanent-deletion tombstones remain in plugin data so an older synced device cannot silently resurrect a deleted knowledge base. Tombstones do not consume the 50-base lifecycle limit.

## Privacy checklist before sharing

- Deselect Workspace settings if folder names should remain private.
- Review every literal Saved-view query.
- Never share Same-vault recovery or conflict-rescue JSON publicly.
- Confirm the summary contains only intended Index and Library sections.
- Do not attach <code>data.json</code> to a public issue.
- Use synthetic subject titles and paths in screenshots or bug reports.
