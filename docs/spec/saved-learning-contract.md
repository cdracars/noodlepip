# Saved learning and source discovery

Milestone agreed from the existing parity ledger, 2026-11-29. Baseline: `c6d6a76` (0.5). The user asked the crew to advance parity; this pass implements delivery priority 2 while preserving the mixed-media pilot.

## Reader outcomes

- Reach For you, Explore, Library and Review from a persistent phone navigation bar on those four main screens. Focused readers retain the full screen and normal back navigation.
- Open a source overview from Explore or a story: understand the author and source, choose an exact card, resume, see explicitly learned progress, save the story, and find its videos and interactive lessons.
- Rename and reorder collections; reorder saved ideas. Deleting a custom collection requires confirmation and moves its saved ideas into the permanent pocket. Learning schedules and private writing remain intact.
- Preview exactly the idea text and attribution before invoking the operating system or browser share sheet. No reflections, history or collection names are included. Personal writing needs an explicit opt-in for each preview. Nothing is sent until the final share action.

## Boundaries and ownership

The existing library version 4 and ordered arrays represent collection changes; this milestone adds no storage schema, account, analytics or hosted service. All collection and story-save writes use `LibraryStore.update`, with state published only after persistence. Rename validation reports an error instead of truncating pasted text. A failed write preserves the draft or current selection for retry.

Feature owners have separate files: collections domain and Pocket; sharing payload/adapters/preview; source progress, source route and Explore; root navigation, reader integration and coordinated validation. Claude supplies an independent read-only review. Antigravity was requested, but T3 reports its runtime needs reinstalling and authentication; it is unavailable for this pass.

## Acceptance

Use the already agreed seams: public learning/discovery rules, LibraryStore save/restore, and real app journeys. Test vertical slices before implementation. Cover successful changes plus failed write/retry; deletion preserves ideas and review state; collection order survives reload; source exposure does not count as learned; exact-card entry and offline source overview work; sharing retains attribution and excludes private state; dismissing a share sheet does not claim success. Check navigation at phone widths and preserve keyboard reachability.

Parent runs one coordinated fresh web export and browser suite, strict TypeScript, lint, domain tests and native JavaScript exports. Native exports do not establish physical iPhone acceptance. Update the parity ledger with actual results. Commit and push the reviewed milestone before calling it complete.

## Remaining product work

This pass does not establish full parity. Catalog depth and editorial cadence, authored comprehension checks, pause/queue/lock-screen audio, selective offline packs, native accessibility, scanning, localization and optional sync/community remain in the [parity ledger](parity-ledger.md). No unlicensed source code, book covers or Deepstash content fills those gaps.
