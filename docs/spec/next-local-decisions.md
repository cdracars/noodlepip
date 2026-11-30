# Next local decisions for owner review

**Owner approval recorded 2026-11-30:** Cody accepted the proposed defaults in this document. Implementation and verification remain required; publication, expert/translation-quality claims and actual content retirement remain separate.

Prepared 2026-11-30 against `3179e44`. **All eleven groups were approved by Cody on 2026-11-30.** Each numbered group is separately selectable. Approval permits implementation, migration and verification; this document clears no gate and claims no completed task.

The [task briefs](swarm/product-tasks.json), [portability rules](../library-portability.md), [approved learning controls](local-learning-decisions.md) and current domain rules govern existing behavior. These proposals add no service or automatic transmission.

## 1. Discovery controls: S002, S005/S006

Presets: **Focused**, the default, retains current interest-first selection; **Balanced** requests a non-interest card every fifth pick; **Wide** requests one every second pick. Examples: Balanced requests one outside-interest card among five; Wide requests two among four. These are requests, not guaranteed proportions. Without interests, all presets use current unrestricted selection.

Keep unlearned-before-learned and unseen-before-seen cohorts. Within that cohort, reserve the requested interest/non-interest pool; fall back when empty. Keep source adjacency and format selection within the selected pool. Retain exact scores: unseen +100, explicit interest +20, saved-topic +5, discovery ID +3, recent-topic penalty 30, recent-source penalty 10, and existing seeded tie-break below 1. Explain actual contributing signals. Persist the preset; Merge keeps current choice, Replace takes incoming. Apply preset changes only on explicit Refresh.

Hide by existing `story:<id>` / `idea:<id>` source identity. Confirm real title and affected catalog-card count. Default empty; cap at catalog source count plus 1,000 preserved historical keys, each at most 86 units. Merge unions canonical unique keys; old hides can return. Restore removes only that key. Saves, individual dismissals, learning and schedules survive. Successful hiding removes affected feed entries; failure retains card and choice. Restoring requires Refresh before rediscovery. Unknown historical keys remain visible as unavailable identifiers.

## 2. Continuation recency: S012

Add a separate timestamp map keyed by existing story positions; default `{}`. Store one safe, nonnegative epoch-millisecond time per position, never an event log. Bound keys to position keys, including the existing 1,000 historical-key allowance. A changed deliberate position write captures its time and publishes both together after persistence. Reopening the same position is a no-op. Old positions stay undated. Sort dated positions descending, then undated in existing catalog order; ties retain that order. Merge keeps current position/time together where a current position exists, otherwise imports the incoming pair. Never attach an incoming time to a different current card. Replace restores both.

## 3. Estimated reading plan: S020

Recommend including this as an alternative plan display. Store `planMode: "ideas" | "minutes"` and `readingMinutes: 5 | 10 | 15`, default ideas/5. Retain the existing idea goal independently. Merge keeps current settings; Replace restores incoming. Estimate body-only words through `countWords` at 200 words/minute, minimum one minute per card. Label approximations; exclude video/lab duration. Show a deliberate Read queue within the budget, with an explicit over-budget first-card choice. Never accumulate elapsed time, award learning or replace actual daily learning counts.

## 4. Reader surface: S021

Persist `readerSurface: "paper" | "white" | "dark"`, default paper, for reader content and its controls only. Background/text/muted/control-border pairs: paper `#F7F5ED/#173F35/#55695D/#6F8274`; white `#FFFFFF/#173F35/#55695D/#6F8274`; dark `#142B25/#F7F5ED/#C0CEC5/#9BB2A3`. Require 4.5:1 text and 3:1 control/focus contrast in every rendered state before acceptance. Merge keeps current choice; Replace restores incoming. Feed and system appearance stay independent.

## 5. Foreground wake request: S026

Default off, session-only, absent from backups. Use [SDK-58 expo-keep-awake](https://docs.expo.dev/versions/v58.0.0/sdk/keep-awake/), installed with Expo resolution. Acquire only after explicit activation in a focused, foreground reader. Release on blur, background, close or error; late acquisition must release itself. Require another activation on return. No background/audio wake entitlement. Unsupported or rejected requests show a readable explanation and preserve reading access.

## 6. Publication order: S036

Add optional bundled `publicationYear` plus evidence URL and date-basis label, integer 1–9999. Use first documented publication of the represented work; for a translation, use the represented translation's publication and label its language/translator. Use represented edition year only when earlier publication is unverified, labelled edition year. Articles use first publication, not update time. Never infer dates from author lifespan or deck creation. Offer oldest/newest; unknowns always last in a labelled group, ties by title then ID. Original decks have no source year. Sorting is session-only; missing evidence means unknown.

## 7. Search presets: S038

Default empty, maximum 10. Each has an 80-unit stable ID, trimmed nonempty name up to 40 UTF-16 units, query up to 500, and every `CatalogSearchOptions` filter with explicit defaults. Include future approved publication sort values. Reject invalid syntax/enums; preserve drafts. Snapshot filters, not results. Normalize names case-insensitively for collision checks. Merge appends missing names in incoming order, collapses identical payloads, and rejects differing same-name payloads or overflow before writes. Replace restores incoming. Applying a preset changes search only. Names and queries are private backup content, excluded from ordinary shares.

## 8. Personal attachments: S057/S068

Add nullable `{url,label}` per personal idea, default null; URL maximum 2,048 units, optional label maximum 120. Reuse `shareableSourceUrl` restrictions, including HTTPS, no credentials, explicit port, local/IP host or named secret parameters. Never fetch, preview or auto-open. Attachment differences count as personal-content differences under existing version-preserving merge; unchanged edits are no-ops. Metadata-only attachment edits preserve schedules/reflections. Backups include attachments. Ordinary personal shares require existing per-opening consent plus a separate unchecked Include source choice; snapshot exact outgoing fields without rewriting storage.

## 9. Personal deck files: S056/S069

Use `{format:"noodlepip.personal-deck",version:1,rights:"no-new-license-grant",cards:[...]}`. Export 1–100 selected personal cards in selection order with identity/origin, title/body/prompt/topic, creation/update times and optional attachment. Preview every field. Exclude reflections, reviews, history, collection descriptions and device preferences. Sole initial declaration: "No new license grant. The app's MIT license does not license this writing." No stored license change.

Cap input at 2 MB and 2,000,000 pasted units; reuse personal-field limits and total-library bounds. Validate before preview. Import uses existing exact-version/origin matching and deterministic conflict remapping, preserves file order in a deliberately selected collection, creates no learning, and is idempotent on repeat. Malformed input changes nothing. Attachment support depends on group 8; without it the format forbids attachments.

## 10. Private deck reader: S060

An ordinary collection supplies its personal members in manual order; no new public source identity. Freeze a session snapshot and require reopen after membership/order changes. Use session-only position, default first card, with no portable field. Deletion, replacement or changed personal text blocks stale actions and preserves drafts. Navigation records no learning. Existing personal consent applies to every share.

## 11. Card images: S067

Export one 1080×1350 PNG with original brand geometry and selected text plus attribution. Native uses [SDK-58 react-native-view-shot](https://docs.expo.dev/versions/v58.0.0/sdk/captureRef/); web uses Canvas 2D with bundled fonts. Render a dedicated allowlisted component, never screenshot the reader. Offer exact text equivalent. Block overflow rather than truncate or shrink below 28-pixel body/attribution text. Personal images require fresh per-export consent; sources default omitted under group 8. No reflections. Clean temporary files after handoff/cancel; report requested export, not proven external save.

## Conditions for any approved subset

Coordinate one schema owner. Derive default-migration headroom from actual canonical serialization; retain legacy bounds and recovery-row guards. Optional data uses the remaining shared budget; overflow rejects without eviction. Canonical identical updates perform no write or recovery rotation. Store failure publishes no success, retains drafts and permits reconciliation/retry; a thrown write can already have changed bytes. Replace/recovery restore selected state. Approval leaves migration measurements, contrast checks, renderer parity and physical wake/export acceptance outstanding.
