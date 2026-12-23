# Development notes

Read [Contributing](../CONTRIBUTING.md) first. These notes add a few facts for people who change the code.

## Checks

There are three separate typechecks: <code>npm run typecheck</code> checks the production source only, <code>npm run typecheck:tests</code> the unit tests, and <code>npm run typecheck:browser-tests</code> the browser tests. A passing production typecheck says nothing about the test files; <code>npm run review</code> runs all three.

<code>npm run release:bundle</code> runs the full check and then builds a local ZIP and SHA-256 checksum.

## Standing rules in the code

The bundle is built to a 2018 JavaScript baseline for older mobile web views. Newer built-in methods are rejected at build time rather than polyfilled, so write such a feature differently or raise the baseline deliberately.

Keep the incremental index equal to a full rebuild. A regression test compares them after create, modify, delete, cross-base, placeholder, and reclassification events.
