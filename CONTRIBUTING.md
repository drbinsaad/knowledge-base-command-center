# Contributing

Thank you for helping improve Knowledge Base Command Center.

By participating, follow the [Code of conduct](CODE_OF_CONDUCT.md). Report vulnerabilities through [Security](SECURITY.md), not a public issue.

## Before starting

Search existing issues. Use the Feature request form for substantial behavior, data-model, Sync, migration, or UI changes so the approach and compatibility boundary can be discussed first.

Small, focused fixes can go directly to a pull request when their scope is clear.

## Development requirements

- Node.js 22
- npm using the committed <code>package-lock.json</code>
- Obsidian 1.13.0 or newer for manual integration testing
- A disposable synthetic vault for UI, import/export, and mobile checks

Install dependencies:

~~~bash
npm ci
npm run test:layout:install
~~~

The second command installs the local Chromium and WebKit binaries used by browser regression tests. CI installs them automatically.

Run the complete local gate:

~~~bash
npm run check
~~~

The check task runs strict typechecking, zero-warning lint and JSON validation, automatically discovered runtime tests with core/UI coverage thresholds, large-vault cross-base-search and maximum Note Organizer performance budgets, a production build and bundle-size budget, Community-oriented static checks, release verification, and Chromium/WebKit browser tests.

The browser suite also bundles the production Command Center and dialog renderers with a narrow synthetic Obsidian host. Chromium and WebKit exercise keyboard navigation, search, refresh, expanded lists, and form/recovery controls in native browser DOM. This complements the existing Chromium CSS fixtures; it is not an Obsidian or physical-device integration pass. CI retains its reports, failure screenshots, and traces for 14 days. To capture desktop/mobile light/dark renderer screenshots locally, set `KBCC_BROWSER_SCREENSHOT_DIR` to an absolute directory outside this repository when running `npm run test:layout`.

The cover-privacy suite checks that remote cover values cannot issue requests, with intercepted synthetic URLs and a positive local-vault image control. It does not contact external fixture hosts. Browser checks do not establish native Obsidian or physical-device behavior.

## Repository map

- <code>src/main.ts</code>: plugin lifecycle, commands, storage, Sync, and guarded mutations.
- <code>src/view.ts</code>: main Command Center, search, Index, Libraries, Collections, queues, and inspector.
- <code>src/bases-view.ts</code>: the configurable, bounded custom view for Obsidian <code>.base</code> query results.
- <code>src/index-manager.ts</code>: bulk membership, group, and diagnostic workflows.
- <code>src/knowledge-base-modal.ts</code>: knowledge-base creation and lifecycle.
- <code>src/library-modal.ts</code>: Library creation and lifecycle.
- <code>src/library-settings-modal.ts</code>, <code>src/library-display-profile.ts</code>, and <code>src/library-cover.ts</code>: Library settings, bounded display profiles, and local-vault-only cover rendering.
- <code>src/portability-modal.ts</code> and <code>src/portability.ts</code>: export, import, validation, and recovery.
- <code>src/model.ts</code> and <code>src/store-merge.ts</code>: schemas, migration, normalization, and Sync reconciliation.
- <code>tests/</code>: model, lifecycle, rendered UI, real-browser layout, mobile DOM, release, performance, and store-merge coverage.
- <code>docs/</code>: user guidance, release evidence, and privacy-sensitive operating procedures.

## Non-negotiable boundaries

1. Keep the Generic profile independent of the optional ENT clinical preset.
2. Preserve the stable plugin ID <code>ent-vault-command-center</code>; it is an upgrade compatibility key.
3. Ordinary Index, Library, Collection, and visual-organization actions must not move or rewrite Markdown notes.
4. Preserve mobile compatibility. Runtime code must not depend on Node.js, Electron, or desktop-only APIs.
5. Do not add analytics, telemetry, advertising, accounts, or network requests without an explicit public design and privacy review.
6. Unrecognized or newer plugin data must fail read-only rather than being downgraded or overwritten.
7. Never include a real vault, note content, <code>data.json</code>, recovery export, local absolute path, patient information, credentials, or copyrighted source text in a fixture, screenshot, issue, or commit.

Version 0.23.0 supports local-vault Library covers only. The earlier [online-cover proposal](docs/LIBRARY_DISPLAY_AND_PRIVACY.md#deferred-online-cover-proposal) is deferred, not approved or included in this release. Any future network-capable implementation still requires independent privacy review and publication of that review under boundary 5. Review browser image requests as well as explicit networking APIs; a static `fetch` ban alone cannot establish that an image is offline.

## Make the change

- Keep the patch focused and preserve unrelated behavior.
- Add or update tests for user-visible behavior, migrations, validation, rollback, and regression risks.
- Treat imported and synced data as untrusted input.
- Bound list sizes, hierarchy depth, history, file size, and expensive rendering paths.
- Preserve Undo or rollback before any destructive plugin-state mutation.
- Update README, user guides, troubleshooting, security, or changelog when the public contract changes.
- Do not hand-edit generated <code>main.js</code> or files under <code>dist/</code>.

## UI and mobile changes

Use synthetic data and test both pointer and keyboard behavior. Preserve semantic labels, focus, text direction, 44-point touch targets, safe areas, software-keyboard reachability, and meaningful empty states.

Automated DOM checks do not replace a real iPhone for WebKit viewport, software keyboard, landscape, Dynamic Type, safe-area, and performance behavior. If a change affects search, navigation, modals, import/export, Sync handling, or mobile styles, complete every applicable item in [the physical-iPhone checklist](docs/manual-iphone-release-checklist.md) or explicitly record any skipped scope as unverified.

Screenshots must follow [asset provenance and privacy rules](docs/assets/README.md). Never turn a screenshot into a broader test claim.

## Pull request expectations

A pull request should include:

- the user problem and user-visible outcome;
- linked issue or an explanation of why one is unnecessary;
- data-schema, migration, Sync, privacy, and rollback impact;
- desktop and mobile implications;
- tests added or updated;
- exact validation commands and results;
- sanitized screenshots for meaningful UI changes; and
- physical-device evidence or an explicit not-applicable/unverified statement.

Keep release version changes separate unless the maintainer requested a release. Only maintainers tag and publish releases.

## Release recovery

When you push a release tag, it must point to the newest commit on `main`. Do not merge into `main` between pushing the tag and publishing the release.

If “Verify the tag is still the newest main commit” fails because `main` moved, that version number is spent. Do not move the tag. Publish the next patch version.

If the run fails before publication for another reason, such as a network or GitHub API error, the tag has not moved. Delete any leftover draft release for that tag, then re-run the workflow.

If you push a tag by mistake before publication, never move it. The repository owner can turn off the tag rule in GitHub to delete that one unpublished tag, then immediately turn the rule back on. Skip that version number.

After publication the release workflow runs a last job, "Verify the published release". It opens the tag address and checks that the release is not a draft or pre-release, is marked immutable, has exactly the four files, that the downloaded files match `SHA256SUMS.txt`, that all four attestations verify, and that the release notes equal the changelog extract. A red result only marks the run red: it changes nothing in the release. To rerun it, use "Re-run failed jobs" on the workflow run; it is read-only and safe to repeat. If it stays red, do not edit the release: look at the log, and fix a real problem with the next patch version.

Leave published releases unchanged. Never move, delete, or re-push a published version tag. To fix a bad release, publish the next patch version.
