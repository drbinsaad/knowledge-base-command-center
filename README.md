# Knowledge Base Command Center

**Give any Obsidian vault a real structure. Organizing never moves, renames or rewrites your notes.**

[![CI](https://github.com/drbinsaad/knowledge-base-command-center/actions/workflows/ci.yml/badge.svg)](https://github.com/drbinsaad/knowledge-base-command-center/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/drbinsaad/knowledge-base-command-center)](https://github.com/drbinsaad/knowledge-base-command-center/releases/latest)
[![MIT License](https://img.shields.io/github/license/drbinsaad/knowledge-base-command-center)](LICENSE)
[![Obsidian 1.13+](https://img.shields.io/badge/Obsidian-1.13%2B-7c3aed)](https://obsidian.md/)

**To install:** in Obsidian, open **Settings → Community plugins → Browse** and search for **Knowledge Base Command Center**.

[Install](#install) · [Is my data safe?](#privacy-and-permissions) · [Known limitations](#known-limitations) · [Getting started](docs/GETTING_STARTED.md)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/command-center-dark.png">
    <img src="docs/assets/command-center-light.png" alt="Knowledge Index with three headings of practice notes and a nested group, and tabs for Collections, Queues and a Library.">
  </picture>
</p>

<p align="center"><sub>Your notes under headings, with Collections, Queues and Libraries one tab away (made-up practice vault). KBCC 0.28.2 in Obsidian on a Mac. <a href="docs/assets/README.md">About the pictures</a>.</sub></p>

<a id="how-it-works"></a>
<a id="current-generic-workspace"></a>
<a id="historical-real-app-captures"></a>

## Is it for me?

Your folders say where a note is stored. Knowledge Base Command Center (KBCC) lets you decide where it *belongs*. It is a free Obsidian plugin for research, study, courses and projects, and it keeps that structure in its own data, separate from your notes. You do not need to reorganize your vault first.

- **See your subjects in one place.** Build an index by adding notes yourself or linking a folder.
- **Keep separate work separate.** One vault can hold several [independent knowledge bases](docs/GETTING_STARTED.md#understand-the-structure), each with its own index, Libraries and Collections. (A knowledge base here is not an Obsidian `.base` file.)
- **Use one note in many places.** Libraries sort by category. Collections gather notes for a purpose, with no copies.
- **Know what needs work.** Queues show topics without a note, your Inbox and your Next list.
- **Find it again.** Search all your knowledge bases together. Search also matches common Arabic spelling variants.

<a id="generic-and-ent-profiles"></a>

Ear, nose and throat clinicians can choose an optional [ENT study preset](docs/GETTING_STARTED.md#choose-a-profile) when they create a knowledge base. It is not medical advice, a medical record or clinical decision support.

<a id="feature-tour"></a>
<a id="global-note-organizer"></a>

## See what it does

### Organize many notes, check, then save

Pick one note, several notes or a folder.
You see the before and after first. No file moves, and you can undo it on the same device.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/organizer-review-dark.png">
    <img src="docs/assets/organizer-review-light.png" alt="Organize vault notes review step showing three notes before and after, and zero files moved.">
  </picture>
</p>

<p align="center"><sub>Review every change before you apply it. Your files do not move. KBCC 0.28.2 on a Mac, made-up practice vault.</sub></p>

<a id="custom-libraries"></a>

### Libraries you can browse like a shelf

Make a Library for papers, books, courses or projects.
View it as a list, or as cards with a cover from your own vault.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/library-cards-dark.png">
    <img src="docs/assets/library-cards-light.png" alt="Reading Library in Cards view with six invented books on plain covers.">
  </picture>
</p>

<p align="center"><sub>A Library in Cards view. KBCC 0.28.2 on a Mac, made-up practice vault; titles, people and covers are invented.</sub></p>

<a id="mobile-iphone-and-ipad"></a>

### A layout made for small screens

Phones get a single-column view of your index.
This has [not been tested on a real phone](#known-limitations) in the current version.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/phone-preview-dark.png">
    <img src="docs/assets/phone-preview-light.png" width="280" alt="Phone-size preview of the Knowledge Index, made on a computer.">
  </picture>
</p>

<p align="center"><sub>Phone-size preview made on a computer with Obsidian’s mobile emulation, not a phone capture.</sub></p>

## Install

You need Obsidian 1.13.0 or newer, on desktop or mobile.

<a id="from-the-obsidian-community-store"></a>

1. In Obsidian, open **Settings → Community plugins → Browse**.
2. Search for **Knowledge Base Command Center**.
3. Choose **Install**, then **Enable**.
4. Open the Command Center from the ribbon, or from Obsidian's **Open** menu on mobile. The setup wizard guides you from there.

You can also start from the [plugin's store page](https://community.obsidian.md/plugins/ent-vault-command-center).

<a id="brat"></a>
<a id="manual"></a>

<details>
<summary>Other ways to install: BRAT or by hand</summary>

**BRAT.** Install [BRAT](https://github.com/TfTHacker/obsidian42-brat), run **BRAT: Add a beta plugin for testing**, and enter `https://github.com/drbinsaad/knowledge-base-command-center`. If BRAT is already installed, you can instead paste this direct BRAT install link into your browser:

```text
obsidian://brat?plugin=https://github.com/drbinsaad/knowledge-base-command-center
```

**By hand.** Download `main.js`, `manifest.json` and `styles.css` from the same [GitHub release](https://github.com/drbinsaad/knowledge-base-command-center/releases/latest). Put them in `<your-vault>/.obsidian/plugins/ent-vault-command-center/`, reload Obsidian, and enable the plugin. Never mix files from different releases.

The plugin keeps the stable internal ID `ent-vault-command-center` so that upgrades preserve your existing data.

</details>

<a id="the-three-organizing-levels"></a>

## Quick start

1. **Name your knowledge base.** The setup wizard opens the first time. Type a name and choose **Finish setup**. You can change folders and labels later. To make another one, or to use the ENT preset, choose **New knowledge base…** from the knowledge base menu.
2. **Add notes.** Use **Add → Add existing note to Knowledge Index**, or **Organize** for several notes at once.
3. **Arrange them.** Choose **Arrange**, then group, nest and reorder. On a phone, **Organize** and **Arrange** are under **Details**.
4. **Add Libraries and Collections.** Libraries are main categories. Collections are lists that cut across them.
5. **Export a recovery file.** Run **Back up, export, or import…** from the Command palette, choose **Same-vault recovery**, and keep the file private. Repeat for each knowledge base. [Steps](docs/PORTABILITY_AND_RECOVERY.md#back-up).

More in [Getting started](docs/GETTING_STARTED.md).

<a id="local-first-by-construction"></a>

## Privacy and permissions

**Organizing never moves, renames or rewrites your notes.** There are no accounts, ads, payments, analytics or telemetry, and the plugin makes no automatic network requests.

- **It reads** file and folder paths and note properties across your vault. It opens a note's text only for an action you choose.
- **It writes** your structure to its own plugin data. Notes and files change only when you ask it to create a note, add a line with Quick append, attach a file or export a file.
- **It keeps safety copies.** After a Sync conflict or a damaged data file, it can save private copies in your vault by itself. It never deletes them.
- **ENT preset only:** two workflows can move and edit a note you select, after you confirm.
- **Check exports before you share.** Exports never contain note text or attachments. They do contain note titles and the names of your headings, Libraries and Collections, and they can contain file or folder paths and saved searches. Keep recovery files private.

<details>
<summary>The full list: what it reads, writes and exports</summary>

**Reads**

- The plugin enumerates whole-vault Markdown file paths and cached metadata to build indexes, offer choices and find stale references.
- It enumerates all loaded vault entries before retaining folder paths, and enumerates all vault file paths before retaining JSON packages. Listing paths does not read note text.
- It reads the content of a template, import, note or attachment only when you choose it, and of selected notes in the two ENT workflows.
- Copy buttons write to the clipboard. The plugin never reads clipboard contents.
- Library cards load covers only from images already in your vault, never from the web.

**Writes**

- Settings and structure are saved in the plugin's `data.json`. Sync, upgrades and renames in your vault can update that file automatically.
- Quick append is a deliberate generic exception to the rule that organizing leaves notes alone. It adds one item inside a marked block in the note you chose, and refuses notes marked `ai_lock: true`.
- Two additional ENT-only workflows can change selected files: proposal promotion and canonical placement. Both show the destination first and refuse notes marked `ai_lock: true`.
- Attach file copies the files you pick into your vault and inserts links. The originals are not moved.
- Create note makes a new Markdown file, and any missing folder, where you choose.
- Exports you run are downloaded on desktop, or saved in your Exports folder on iPhone and iPad.
- Automatic conflict copies are JSON files in your Exports folder. Backup copies of `data.json` stay in the plugin folder.
- Undo history and recent places are kept on this device (see [Uninstall](#uninstall)).

**Links and exports**

- Exports contain note titles and the names of headings, Libraries and Collections. They never contain note text or attachments.
- KBCC's Obsidian links accept no extra information, so no title, path or text can travel in one.
- Links you click, such as release notes, open outside the plugin.
- Same-vault recovery files and automatic conflict rescues contain exact file paths. Keep them private.

Published release files carry a GitHub build attestation. See [Security](SECURITY.md) for the trust model.

</details>

<a id="compatibility"></a>
<a id="right-to-left-and-bidirectional-text"></a>

## Known limitations

> [!IMPORTANT]
> **Not tested on a physical device.** KBCC is built for iPhone and iPad, but the current release (0.28.2) has not been verified on a real iPhone or iPad, with VoiceOver, or with Obsidian Sync between two devices. No complete Android test is recorded. See the [0.28.2 device record](docs/release-evidence/0.28.2-iphone.md) or [all records](docs/release-evidence/).

- **Use one device at a time.** If two devices edit the same knowledge base, KBCC saves a private rescue copy, then keeps one whole version. It does not merge them.
- **Update every device** that edits the same knowledge base, and back up your vault first.
- **Mixed versions carry a rare risk.** If a save replaces data from a newer KBCC version and Obsidian closes before KBCC puts it back, KBCC starts with the older data. The newer data stays only in a private copy. [Details in the changelog](CHANGELOG.md).
- **Undo stays on one device.** It is not synced, and it can be reset after an update or when Sync changes the knowledge base. Keep a recovery file.
- **It cannot see Sync's live status.** No warning does not mean Sync has finished.
- **Size limits:** 50 knowledge bases and 50 Libraries in each, counting archived ones, and five heading levels.

<a id="behaviour-in-large-vaults"></a>

<details>
<summary>More limits</summary>

| Not tested in the current version | Status |
| --- | --- |
| Real iPhone or iPad | Unverified, not passed |
| VoiceOver, native touch and keyboard | Unverified, not passed |
| Obsidian Sync between two real devices | Unverified, not passed |
| Storage limits on a real device | Unverified, not passed |
| Real Android device | No complete test documented |

- A change made by a program other than Obsidian, or one KBCC could not read while saving, can still be replaced without a message.
- By default, search covers every available, non-archived knowledge base. A broad search gives the full count and says "Showing the first 300 of _N_ results".
- All open Command Center views show the same knowledge base.
- One Organizer review accepts at most 5,000 selected Markdown notes and 20,000 effective note/base destinations.
- The aggregate required-Undo snapshots for one Organizer change must fit in 4 MiB on the device. A larger change is rejected before any primary plugin-store mutation, so split it into smaller sets of knowledge bases.
- The Organizer refuses a dropped vault-qualified `obsidian://open` link, including one naming the current vault. Use the right-click menu instead.
- Recovery files work only in the vault they came from.
- Restoring from a kept copy creates a new knowledge base only. It cannot replace or merge into an existing one. Open **Sync & recovery center → Review kept copies…**. See [Kept copies](docs/PORTABILITY_AND_RECOVERY.md#kept-copies-and-conflict-rescues).
- Your Inbox, default new-note, Library creation and attachment folders only say where files are saved. They never add notes to the Index. Only a folder you deliberately link does that. See [folder roles](docs/GETTING_STARTED.md#folder-roles-where-a-file-is-saved-is-not-where-it-is-organized).
- Right-to-left text is designed for and partly verified, not device-tested. See [Right-to-left text](docs/USER_GUIDE.md#right-to-left-and-bidirectional-text).
- How KBCC works in [large vaults](docs/USER_GUIDE.md#large-vaults).

</details>

<a id="documentation"></a>
<a id="troubleshooting"></a>
<a id="starter-templates"></a>
<a id="development"></a>
<a id="support-security-and-conduct"></a>
<a id="visual-index-and-index-manager"></a>
<a id="collections-with-nested-subheadings"></a>
<a id="smart-queues"></a>
<a id="search-across-every-knowledge-base"></a>
<a id="note-creation-from-templates"></a>
<a id="explicit-attachments"></a>
<a id="portable-export-import-and-multi-base-portfolios"></a>
<a id="taxonomy-health"></a>
<a id="obsidian-bases-view"></a>

## Learn more

Also in the guide: [Index Manager](docs/USER_GUIDE.md#index-manager), [Collections](docs/USER_GUIDE.md#collections), [Smart queues](docs/USER_GUIDE.md#smart-queues), [Search](docs/USER_GUIDE.md#search), [Create notes](docs/USER_GUIDE.md#create-notes), [Attach files](docs/USER_GUIDE.md#attach-files), [Taxonomy Health Center](docs/USER_GUIDE.md#taxonomy-health-center), [Obsidian Bases view](docs/USER_GUIDE.md#obsidian-bases-view), [Multi-base portfolio transfer](docs/USER_GUIDE.md#multi-base-portfolio-transfer), [Sync and recovery center](docs/USER_GUIDE.md#sync-and-recovery-center).

| I want to | Read |
| --- | --- |
| Set up my first knowledge base | [Getting started](docs/GETTING_STARTED.md) |
| Learn a feature | [User guide](docs/USER_GUIDE.md) |
| Back up, restore or move my structure | [Portability and recovery](docs/PORTABILITY_AND_RECOVERY.md) |
| Show book covers or cards | [Library display and privacy](docs/LIBRARY_DISPLAY_AND_PRIVACY.md) |
| Fix a problem | [Troubleshooting](docs/TROUBLESHOOTING.md) |
| Start from a ready-made note | [Starter templates](templates/README.md) |
| See what changed | [Changelog](CHANGELOG.md) |
| Ask a question or report a bug | [Support](SUPPORT.md) |
| Report a security problem privately | [Security policy](SECURITY.md) |
| Help build it | [Contributing](CONTRIBUTING.md) · [Development notes](docs/DEVELOPMENT.md) · [Code of conduct](CODE_OF_CONDUCT.md) |

## Looking after your setup

<a id="sync-recovery-and-conflict-rescue"></a>

### Backup and recovery

Back up your whole vault, including the `.obsidian` folder. Also export a private recovery file for each knowledge base. Restore an archived one first, because it cannot be exported while archived. The file protects your structure, not your notes.

<details>
<summary>File versions and automatic backup</summary>

Current v13 files keep your Index, Libraries, Collections and saved searches. Portable packages created by version 0.24.0 through 0.28.2 use format version 7. Older versions of the plugin refuse newer packages.

Going back to a version before 0.24.0 needs more than the old plugin files. You also need the complete copy of your structure from before the upgrade.

Before each save, `data.json.bak` is refreshed from the known-good previous committed authority, meaning the last version that saved correctly. After the save, KBCC tries to bring the backup up to date. A post-commit backup failure can leave it one commit behind.

Follow the full [backup and restore steps](docs/PORTABILITY_AND_RECOVERY.md#backup-and-restore) before you restore anything.

</details>

### Updating on iPhone and iPad

Let Sync finish first, and do not edit the same knowledge base on another device during the update. Then update through Community plugins and check that KBCC is still enabled. [Full steps](docs/GETTING_STARTED.md#updating-on-iphone-and-ipad).

### Uninstall

Export your structure, run **Knowledge Base Command Center: Clear device-local data…**, then disable and remove the plugin before you restart Obsidian. Removing the plugin also deletes the structure saved in its folder. Your notes stay where they are. Recovery files and conflict copies in your Exports folder also stay. They contain file paths, so delete them yourself when you no longer need them.

<details>
<summary>What is kept on this device</summary>

Deleting only the plugin folder does not reliably remove data kept on the device. That data includes Undo history and two short records:

- A rename-recovery journal can briefly hold the vault identity and old/new vault-relative paths until a repair is finished.
- A return-navigation history can hold the vault identity, up to 24 opened-note paths, where in KBCC you opened them, and the literal search text you typed there. It holds no copied note text and is not synced, but search text can itself be sensitive.

The clear command removes all five plugin-owned App-local values. It does not change your notes, attachments, exports or `data.json`. See [Local data](docs/LOCAL_DATA.md).

</details>

<a id="quick-entry-hotkeys-and-apple-shortcut-urls"></a>

### Apple Shortcuts

Open KBCC or start a new entry from your Home Screen. The [Apple Shortcuts guide](docs/APPLE_SHORTCUT.md) has the steps.

<details>
<summary>All eleven links</summary>

| Link | Opens |
| --- | --- |
| `obsidian://kbcc-open` | The main page |
| `obsidian://kbcc-quick-entry` | Quick entry |
| `obsidian://kbcc-create-subject` | A new subject without a note |
| `obsidian://kbcc-create-heading` | A new heading |
| `obsidian://kbcc-create-subheading` | A new subheading |
| `obsidian://kbcc-create-note` | A blank Create note form |
| `obsidian://kbcc-add-current-note` | Organize the open note |
| `obsidian://kbcc-add-existing-note` | Pick a note to add |
| `obsidian://kbcc-quick-append-current` | Quick append to the open note |
| `obsidian://kbcc-quick-append-existing` | Pick a note, then Quick append |
| `obsidian://kbcc-attach-current` | Attach a file to the open note |

</details>

<a id="quick-append-follow-up-notes"></a>

### Handy tips

<details>
<summary>Five small things that save time</summary>

- **Visual movement on iPhone and iPad:** open **Details → Arrange** (in Collections, **Details → Edit**), then drag a row by its grip. The row's **…** menu can move it without dragging.
- **Add KBCC to the mobile toolbar:** open **Settings → Mobile → Manage toolbar options**, choose **Add global command**, then pick **Quick entry…**.
- **Go back to your place:** after you open a note from KBCC, **Return to KBCC** sits beside the note's KBCC indicator.
- **Fill a gap:** choose **Create note here** in the menu of a Collection, a custom Library heading or a subheading. To match imported topics, KBCC checks every eligible Markdown note in the vault, including unindexed notes and notes outside your linked folders. It never links a match for you.
- **Quick append follow-up notes:** add one item to a marked block at the end of a note you choose. A short undo works until the note changes.

</details>

<a id="author"></a>
<a id="license"></a>

## Author and license

Built by **Dr. Ali Alshahrani** ([GitHub](https://github.com/drbinsaad), [X](https://x.com/_drali)). Released under the [MIT License](LICENSE). This project is not endorsed by Obsidian. Obsidian names, interface elements and trademarks belong to their owners.
