# product task criteria

Generated from the authoritative JSON and progress; update those sources and run render. These are work items, including research and verification, rather than a count of new independent features.

## S001

**Inspect why this recommendation appeared**

A reader can inspect the actual local signals used for the visible recommendation.

- The detail lists only signals that actually contributed to this ranking; it distinguishes explicit interests from saved-topic affinity.
- Opening and closing the explanation leaves card position, saves and learning unchanged.

State: complete. Seam: journey. Effort: small. Batch: discovery.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/feed.ts`, `src/domain/feed.test.ts`, `src/ui/swipe-feed.tsx`, `tests/discovery-controls.spec.ts`.

Specification references: F02.

## S002

**Choose an exploration preset**

A reader can choose how much discovery leaves explicitly selected interests.

- Offer bounded named presets with examples before saving.
- Persist the selected preset through Store failure/retry; apply it only on deliberate feed refresh.

State: gated:decision. Seam: store. Effort: medium. Batch: discovery.

Dependencies: none.

Gate: Approve preset meanings and ranking weights before changing discovery behavior..

Candidate ownership: `src/domain/feed.ts`, `src/ui/swipe-feed.tsx`, `tests/feed.spec.ts`.

Specification references: F02.

## S003

**Choose source-kind discovery mix**

A reader can request books, articles or original series in discovery.

- A books-only session contains only book-backed cards; restoring All includes all eligible kinds.
- An unavailable kind offers a reachable reset without hiding learning history.

State: complete. Seam: journey. Effort: small. Batch: discovery.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/feed.ts`, `src/domain/feed.test.ts`, `src/ui/swipe-feed.tsx`, `tests/source-kind-feed.spec.ts`.

Specification references: F02.

## S004

**Recover when every topic is hidden**

A reader can reopen topic visibility directly from an empty discovery session.

- With every topic hidden, a visible Manage hidden topics action opens the relevant settings control.
- Returning and deliberately refreshing shows newly eligible cards without clearing saved state.

State: complete. Seam: journey. Effort: small. Batch: discovery.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/feed.ts`, `src/domain/feed.test.ts`, `src/ui/swipe-feed.tsx`, `tests/discovery-controls.spec.ts`.

Specification references: F02.

## S005

**Hide an entire source**

A reader can explicitly hide one source instead of dismissing each card.

- Confirmation names the source and number of affected cards; hiding never removes saves or review schedules.
- A failed Store write leaves the current card and intended choice available for retry.

State: gated:decision. Seam: store. Effort: medium. Batch: discovery.

Dependencies: none.

Gate: Approve persistent source-level feedback and merge semantics before adding a schema field..

Candidate ownership: `src/domain/feed.ts`, `src/ui/swipe-feed.tsx`, `tests/feed.spec.ts`.

Specification references: F02.

## S006

**Restore a hidden source**

A reader can reverse a source-level hide from settings.

- The hidden-source list uses real source titles and individually restores a source.
- Restoration does not erase prior explicit card dismissals.

State: dependency. Seam: store. Effort: small. Batch: discovery.

Dependencies: [S005](product.md#s005).

Gate: none recorded.

Candidate ownership: `src/domain/feed.ts`, `src/ui/swipe-feed.tsx`, `tests/feed.spec.ts`.

Specification references: F02.

## S007

**Choose unseen-only discovery**

A reader can exclude cards already seen for one discovery session.

- Unseen-only excludes exposure IDs without treating seen as learned.
- If no unseen eligible cards remain, the page offers All eligible cards explicitly rather than looping silently.

State: complete. Seam: journey. Effort: small. Batch: discovery.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/feed.ts`, `src/domain/feed.test.ts`, `src/ui/swipe-feed.tsx`, `tests/discovery-controls.spec.ts`.

Specification references: F02.

## S008

**Bound adjacent cards from one source**

BuildFeed reserves adjacent-source variety inside its fixed priority cohort; later source-kind/unseen views preserve the frozen queue and can hide intervening picks.

- Within the existing priority cohort (learning, exposure and explicit-interest rules), adjacent picks use different source identities when a different source is available.
- When that cohort has only one source, retain eligible cards and explain the relaxed adjacency constraint in the card rationale.
- Standalone ideas without a story have distinct source identities rather than one shared undefined source.

State: complete. Seam: rules. Effort: medium. Batch: discovery.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/feed.ts`, `src/domain/feed.test.ts`, `src/ui/swipe-feed.tsx`, `tests/source-variety.spec.ts`, `src/domain/feed-source-variety.test.ts`.

Specification references: F02.

## S009

**Preview the next session mix**

A reader can see a non-spoiling summary of the next frozen session before continuing.

- Preview reports actual available Read/Watch/Try and topic counts for the queued session.
- Previewing records no exposure and changes no ranking or learning.

State: complete. Seam: journey. Effort: small. Batch: discovery.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/feed.ts`, `src/domain/feed.test.ts`, `src/ui/swipe-feed.tsx`, `tests/discovery-controls.spec.ts`.

Specification references: F02.

## S010

**Continue source from discovery at first unlearned card**

A reader can deliberately choose first-unlearned source continuation instead of saved-place continuation.

- The action opens the earliest unlearned card in that source, regardless of another saved position.
- An already fully learned source uses a clearly labelled start-again choice without clearing progress.

State: complete. Seam: journey. Effort: small. Batch: discovery.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/feed.ts`, `src/domain/feed.test.ts`, `src/ui/swipe-feed.tsx`, `tests/discovery-controls.spec.ts`.

Specification references: F02.

## S011

**Show every in-progress story**

Today can expand beyond its existing first three continuation items.

- A library with five valid saved story positions can reveal all five without duplicate entries.
- Each continuation opens its exact stored card; expanding the list creates no learning.

State: complete. Seam: journey. Effort: small. Batch: today.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/today.tsx`, `src/ui/learning-timeline.tsx`, `tests/today-more.spec.ts`.

Specification references: L02.

## S012

**Order continuation by real reading recency**

Today resumes the source most recently read rather than catalog order.

- Record a source-position timestamp only after a successful deliberate position write.
- Merge and migration preserve unknown old times honestly; no synthetic recency is assigned.

State: gated:decision. Seam: store. Effort: medium. Batch: today.

Dependencies: none.

Gate: Approve the added timestamp model, merge policy and history-size budget..

Candidate ownership: `src/app/today.tsx`, `src/ui/learning-timeline.tsx`, `tests/today.spec.ts`.

Specification references: L02.

## S013

**Browse dated learning by month**

A reader can inspect older dated learning beyond the current seven-day view.

- Previous/next month covers actual local calendar dates and handles February correctly.
- Undated legacy learning is kept separate; month browsing changes no stored events.

State: complete. Seam: journey. Effort: small. Batch: today.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/today.tsx`, `tests/today-history.spec.ts`.

Specification references: L02.

## S014

**Search ideas inside a history day**

A reader can find a title among many ideas deliberately learned on one day.

- Search filters only that selected day and opens the correct current idea.
- Clearing the query restores all entries for that day without switching to today.

State: complete. Seam: journey. Effort: small. Batch: today.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/today.tsx`, `tests/today-history.spec.ts`.

Specification references: L02.

## S015

**Explain timezone regrouping beside history**

A reader can inspect which timezone currently groups historical dates.

- The history details show the current local timezone or an honest unavailable fallback.
- Copy explains that timezone changes can regroup timestamps without changing stored first-learning events.

State: complete. Seam: journey. Effort: small. Batch: today.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/today.tsx`, `src/ui/learning-timeline.tsx`, `tests/today-more.spec.ts`.

Specification references: L02.

## S016

**Export a selected learning-history date range**

Preview and explicitly export a public-card learning-history JSON report for an inclusive local date range. All private idea identifiers, titles and text are excluded.

- Preview names inclusive local dates, timezone and the exact allowlist version/range/timeZone/ideaId/title/learnedAt before file creation. Private ideas and undated legacy reads are excluded without inventing timestamps.
- Cancelling creates no success claim or learning-history mutation; report is not represented as an importable backup.

State: complete. Seam: journey. Effort: medium. Batch: today.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/today.tsx`, `src/domain/history-export.ts`, `src/domain/history-export.test.ts`, `tests/history-export.spec.ts`, `src/platform/backup-files.ts`, `src/platform/backup-files.web.ts`.

Specification references: L02.

## S017

**Show a calm seven-day total**

Today shows the sum of dated learning in its visible seven-day window.

- Known fixture dates yield the correct total across local midnight and daylight-saving boundaries.
- Label describes a seven-calendar-day count, not a streak or mastery score.

State: complete. Seam: journey. Effort: small. Batch: today.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/today.tsx`, `src/ui/learning-timeline.tsx`, `tests/today-more.spec.ts`.

Specification references: L02.

## S018

**Browse completed sources**

Today provides a shelf of sources whose cards are all explicitly learned.

- A source appears only when every current card is in readIds; mere exposure and quiz completion do not qualify.
- Opening a completed source preserves every existing review schedule.

State: complete. Seam: journey. Effort: small. Batch: today.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/today.tsx`, `src/ui/learning-timeline.tsx`, `tests/today-more.spec.ts`.

Specification references: L02.

## S019

**Recover a continuation whose source has changed**

Today explains a stale saved place and offers the surviving source overview.

- A saved position no longer belonging to its known source is omitted from continuation with a visible explanation.
- The recovery action opens the source overview without silently assigning a new learned card.

State: complete. Seam: journey. Effort: medium. Batch: today.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/today.tsx`, `tests/today-history.spec.ts`.

Specification references: L02.

## S020

**Choose a reading-time budget instead of an idea count**

A reader can choose a clearly estimated session budget as an alternative daily plan.

- Show that reading-time estimates are approximations and do not replace explicit-learning counts.
- Save the budget only after validation and retain the previous goal on failure.

State: gated:decision. Seam: journey. Effort: medium. Batch: today.

Dependencies: none.

Gate: Decide whether time budgets belong in the product and approve estimation and goal coexistence rules..

Candidate ownership: `src/app/today.tsx`, `src/ui/learning-timeline.tsx`, `tests/today.spec.ts`.

Specification references: L02.

## S021

**Choose a reader-only surface theme**

A reader can choose a comfortable paper, white or dark reading surface.

- Selected surface keeps text and controls within agreed contrast thresholds.
- Persist choice through failure/retry without changing feed session, learning or native system appearance.

State: gated:decision. Seam: store. Effort: medium. Batch: reader.

Dependencies: none.

Gate: Approve surface palette and persistence scope before adding a new preference..

Candidate ownership: `src/app/story.tsx`, `src/ui/story-contents.tsx`, `tests/reader-controls.spec.ts`.

Specification references: C02.

## S022

**Jump to the next unlearned card from contents**

Contents offers one direct action for the next unlearned card after the current card.

- The action chooses the next card whose ID is not learned, and explicitly wraps or reports completion according to the displayed label.
- It uses the existing save-before-jump operation; a failed write keeps the current card and sheet open.

State: complete. Seam: journey. Effort: small. Batch: reader.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/ui/story-contents.tsx`, `src/app/story.tsx`, `tests/reader-controls.spec.ts`.

Specification references: C02.

## S023

**Find text within the current story**

A reader can search the current story without leaving its context.

- Query matches title and body across only this story and lists card numbers.
- Selecting a hit follows normal saved-place failure/retry behavior and Back restores the query.

State: complete. Seam: journey. Effort: small. Batch: reader.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/story.tsx`, `src/ui/story-contents.tsx`, `tests/story-context.spec.ts`, `tests/reader-controls.spec.ts`.

Specification references: C02.

## S024

**Open the exact card citation**

The reading face exposes its card-level citation without requiring the reader to reveal a check answer.

- A card-specific citation label and URL are available directly in the reading context where supported, independently of the existing check-explanation link.
- Unknown or disallowed URLs render as explanatory text rather than an enabled unsafe link.

State: complete. Seam: journey. Effort: medium. Batch: reader.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/story.tsx`, `src/ui/story-contents.tsx`, `tests/story-context.spec.ts`, `tests/reader-controls.spec.ts`.

Specification references: C02.

## S025

**Use an optional reading ruler**

A reader can opt into a temporary horizontal reading band, moved with explicit buttons rather than a new gesture layer.

- The band can be moved without selecting text or grading a card and can be dismissed with a reachable control.
- Reduce Motion and keyboard use remain supported; the overlay never blocks text selection.

State: complete. Seam: journey. Effort: small. Batch: reader.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/story.tsx`, `src/ui/reading-ruler.tsx`, `tests/reading-ruler.spec.ts`.

Specification references: C02.

## S026

**Keep the screen awake during explicit reading**

A reader can opt into keeping the screen awake while one reader is foreground.

- The setting defaults off; entering the background or leaving the reader releases the wake request.
- Unsupported platforms provide a clear explanation without preventing reading.

State: gated:decision. Seam: journey. Effort: medium. Batch: reader.

Dependencies: none.

Gate: Approve power-use policy and the matching Expo dependency before implementation..

Candidate ownership: `src/app/story.tsx`, `src/ui/story-contents.tsx`, `tests/reader-controls.spec.ts`.

Specification references: C02.

## S027

**Explain related source recommendations**

Existing end-of-story related sources show why they were selected from actual topic or source-kind metadata.

- Suggestions exclude the current source and use existing topics or source kind rather than invented similarity claims.
- Opening a suggestion does not learn its first card or replace the finished source review schedule.

State: complete. Seam: journey. Effort: small. Batch: reader.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/story.tsx`, `src/ui/story-contents.tsx`, `tests/story-context.spec.ts`, `tests/reader-controls.spec.ts`.

Specification references: C02.

## S028

**Copy a selected public card locally**

A reader can explicitly copy one public card with its source attribution.

- Copy payload includes public title, body and source only, excluding private reflection and history.
- Clipboard permission failures retain a selectable fallback payload and make no copied claim.

State: complete. Seam: journey. Effort: small. Batch: reader.

Dependencies: [S066](product.md#s066).

Gate: none recorded.

Candidate ownership: `tests/reader-copy.spec.ts`.

Specification references: C02.

## S029

**Show scroll position within a long card**

A reader can tell whether more of the current card remains below the fold.

- Progress is based on the current scroll viewport and content height, with an explicit reached-end label.
- Reaching the end changes no exposure or learning state beyond existing deliberate operations.

State: complete. Seam: journey. Effort: small. Batch: reader.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/story.tsx`, `tests/reader-progress.spec.ts`.

Specification references: C02.

## S030

**Return to the originating context**

A story opened from a filtered shelf can return to that exact context.

- Open from Today, search and a collection and use one labelled return action; each returns to its originating screen with its existing local filters.
- Direct launches use a deterministic Explore fallback without stack duplication.

State: complete. Seam: journey. Effort: medium. Batch: reader.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/story.tsx`, `src/ui/story-contents.tsx`, `tests/story-context.spec.ts`, `tests/reader-controls.spec.ts`.

Specification references: C02.

## S031

**Support an exact quoted phrase query**

A reader can require a contiguous phrase instead of matching scattered terms.

- A quoted two-word phrase does not match the same words separated in one body.
- Unclosed quotes produce a readable recovery message without throwing or erasing the query.

State: complete. Seam: rules. Effort: small. Batch: search.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search.test.ts`, `src/app/(tabs)/explore.tsx`, `tests/search-syntax.spec.ts`.

Specification references: C03.

## S032

**Exclude a term from results**

A reader can remove an unwanted term from a multiword catalog query.

- A leading minus excludes matches for that normalized token while ordinary positive terms remain required.
- A query containing only exclusions remains bounded and has an explicit result description.

State: complete. Seam: rules. Effort: small. Batch: search.

Dependencies: [S031](product.md#s031).

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search.test.ts`, `src/app/(tabs)/explore.tsx`, `tests/search-syntax.spec.ts`.

Specification references: C03.

## S033

**Search a named field**

A reader can explicitly constrain a query to author, title or source.

- An author-prefixed token cannot match only body text.
- Unknown prefixes stay literal or show documented syntax help; no silent interpretation changes.

State: complete. Seam: rules. Effort: small. Batch: search.

Dependencies: [S031](product.md#s031).

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search.test.ts`, `src/app/(tabs)/explore.tsx`, `tests/search-syntax.spec.ts`.

Specification references: C03.

## S034

**Highlight the matching passage accessibly**

Search results show the real matching words in a short body excerpt.

- Excerpt is drawn from the matched body and highlights the matching range without injecting HTML.
- Screen-reader text remains a coherent sentence; no private metadata is added to the searchable text.

State: complete. Seam: journey. Effort: small. Batch: search.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search.test.ts`, `src/app/(tabs)/explore.tsx`, `tests/search-results.spec.ts`.

Specification references: C03.

## S035

**Group idea results by source**

A reader can switch the idea results between a flat list and source groups.

- Grouped mode includes each matched idea once under its true source and separates personal ideas.
- Changing grouping retains query, filters and sort and never changes collection ordering.

State: complete. Seam: journey. Effort: small. Batch: search.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search.test.ts`, `src/app/(tabs)/explore.tsx`, `tests/search-results.spec.ts`.

Specification references: C03.

## S036

**Sort sources by verified publication year**

A reader can order source-backed results by a documented source date.

- Only recorded publication years drive date order; unknown dates form an explicitly labelled group.
- The UI distinguishes the original work date from the date Noodlepip authored the deck.

State: gated:decision. Seam: journey. Effort: medium. Batch: search.

Dependencies: none.

Gate: Approve date metadata semantics for books, translations, articles and editions before adding sort behavior..

Candidate ownership: `src/domain/catalog-search.ts`, `src/app/(tabs)/explore.tsx`, `tests/explore-search.spec.ts`.

Specification references: C03.

## S037

**Filter by measured card length**

A reader can select short, medium or long card bodies using visible word-count ranges.

- Ranges are nonoverlapping and computed from actual bodies using the established search word counter.
- Length combines with kind/topic/saved filters; a clear action restores the full eligible result set.

State: complete. Seam: rules. Effort: small. Batch: search.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search.test.ts`, `src/app/(tabs)/explore.tsx`, `tests/search-syntax.spec.ts`, `src/domain/search-length-edge.test.ts`.

Specification references: C03.

## S038

**Save a local search preset**

A reader can keep a named set of search filters for later reuse.

- Preset round-trips query and all supported filters under a bounded count and name length.
- Failed persistence keeps the draft; older libraries migrate without inventing presets.

State: gated:decision. Seam: store. Effort: medium. Batch: search.

Dependencies: none.

Gate: Approve the preset count, schema and backup merge semantics..

Candidate ownership: `src/domain/catalog-search.ts`, `src/app/(tabs)/explore.tsx`, `tests/explore-search.spec.ts`.

Specification references: C03.

## S039

**Page large idea-result lists**

Explore can reveal a bounded number of results at a time without rendering the entire catalog.

- Initial page and Show more preserve the full matching count and stable ordering.
- Opening a later result and returning retains the expanded page and exact query.

State: complete. Seam: journey. Effort: small. Batch: search.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search.test.ts`, `src/app/(tabs)/explore.tsx`, `tests/search-results.spec.ts`.

Specification references: C03.

## S040

**Suggest a nearby catalog spelling for no results**

A reader can choose a local title/topic spelling suggestion after an empty search.

- Suggestions come only from bundled metadata, are bounded and are never sent to a service.
- Selecting a suggestion is explicit and updates the visible query; an unrelated query has a useful no-suggestion state.

State: complete. Seam: rules. Effort: medium. Batch: search.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search.test.ts`, `src/app/(tabs)/explore.tsx`, `tests/search-results.spec.ts`.

Specification references: C03.

## S041

**Add a private collection description**

A reader can write a short local description to remember a collection purpose.

- Description validates a documented length and preserves oversized input for correction.
- Backups and merge preserve text under an approved non-destructive conflict rule.

State: complete. Seam: store. Effort: medium. Batch: collections.

Dependencies: none.

Gate: Cody approved the complete policy in docs/spec/local-learning-decisions.md on 2026-11-30. Migration and verification are still required..

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `src/domain/collections.ts`, `tests/collections.spec.ts`.

Specification references: F05.

## S042

**Pin preferred collections**

A reader can keep selected collections above the rest without changing their custom order.

- Pinning is separate from stored collection order and the permanent Pocket role.
- Failure/retry and backup round-trip preserve the explicit pin choice.

State: complete. Seam: store. Effort: small. Batch: collections.

Dependencies: none.

Gate: Cody approved the complete policy in docs/spec/local-learning-decisions.md on 2026-11-30. Migration and verification are still required..

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `src/domain/collections.ts`, `tests/collections.spec.ts`.

Specification references: F05.

## S043

**Temporarily sort a collection by title**

A reader can view saved cards alphabetically without rewriting their hand-arranged order.

- A title-sort control yields deterministic order while saved manual order stays byte-for-byte unchanged.
- Returning to Manual restores the original order and clear selection rules are displayed.

State: complete. Seam: journey. Effort: small. Batch: collections.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `tests/collection-views.spec.ts`.

Specification references: F05.

## S044

**Filter a collection by source**

A reader can narrow saved cards to one of the collection actual sources.

- Only sources represented in the current collection appear as filter options.
- Select all shown selects only that source while reporting previously selected items outside the filter.

State: complete. Seam: journey. Effort: small. Batch: collections.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `src/domain/collections.ts`, `src/domain/collections.test.ts`, `tests/collection-sources.spec.ts`.

Specification references: F05.

## S045

**Show explicit learning progress per collection**

A collection shows how many saved ideas are explicitly learned.

- Count uses the intersection with readIds, deduplicated by identity, and does not count exposure or practice answers.
- An empty collection shows zero without a misleading completion percentage.

State: complete. Seam: journey. Effort: small. Batch: collections.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `tests/collection-views.spec.ts`.

Specification references: F05.

## S046

**Read the next unlearned saved idea**

A reader can jump to the first unlearned saved idea in manual collection order.

- The action opens the exact public or private card and respects existing reader save failures.
- A fully learned collection offers a labelled revisit choice instead of inventing an unlearned item.

State: complete. Seam: journey. Effort: small. Batch: collections.

Dependencies: [S045](product.md#s045).

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `tests/collection-views.spec.ts`.

Specification references: F05.

## S047

**Filter saved cards by learned state**

A reader can switch one collection among All, Learned and Not learned.

- Membership and manual order remain unchanged when the view filter changes.
- Bulk selection accurately reports selected items outside the learned-state filter.

State: complete. Seam: journey. Effort: small. Batch: collections.

Dependencies: [S045](product.md#s045).

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `tests/collection-views.spec.ts`.

Specification references: F05.

## S048

**Undo the last successful saved-card removal**

Library-only, session-only one-level undo for successful selected or card-dialog collection removals. Restore missing IDs near surviving original neighbours, preserve later saves/order without duplicates, and invalidate on baseline replacement or conflicting reload.

- Undo restores affected IDs at documented original positions without duplicating saves made since removal.
- The recovery action is scoped to the same baseline and is invalidated by restore or conflicting reload.

State: complete. Seam: store. Effort: medium. Batch: collections.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `src/domain/collection-undo.ts`, `src/domain/collection-undo.test.ts`, `tests/collection-undo.spec.ts`, `src/ui/components.tsx`.

Specification references: F05.

## S049

**Inspect other collection memberships**

A saved card can show which other local collections also contain it.

- Membership names reflect the current library and exclude absent or duplicate IDs.
- Opening membership details changes no save state and private names stay local.

State: complete. Seam: journey. Effort: small. Batch: collections.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `src/domain/collections.ts`, `src/domain/collections.test.ts`, `tests/collection-sources.spec.ts`.

Specification references: F05.

## S050

**Create a collection from the current selection**

A reader can name a new collection and add selected ideas in one persisted action.

- One Store update validates the new name/ID and inserts selected IDs in source order.
- Failed writes preserve name and selection and publish neither an empty collection nor success.

State: complete. Seam: store. Effort: small. Batch: collections.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/pocket.tsx`, `src/domain/collections.ts`, `src/domain/collections.test.ts`, `tests/collection-sources.spec.ts`.

Specification references: F05.

## S051

**Delete personal writing with an explicit consequence preview**

A reader can use the existing removePersonalIdea domain operation from the private reader.

- Confirmation lists that writing, saves and its review/history references will be removed while unrelated ideas stay intact.
- A failed write preserves the idea and confirmation for retry; no deletion is shown optimistically.

State: complete. Seam: store. Effort: small. Batch: private.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `tests/private-tools.spec.ts`, `tests/personal.spec.ts`.

Specification references: C07.

## S052

**Search the private-writing list**

A reader can filter their own writing by title, body or topic.

- Two personal ideas with different text yield only the expected match, while case/diacritic handling matches catalog normalization.
- Clearing the query restores all private ideas without writing to storage or changing their order.

State: complete. Seam: journey. Effort: small. Batch: private.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/personal.tsx`, `tests/private-search.spec.ts`.

Specification references: C07.

## S053

**Sort private writing by title or last edit**

A reader can choose a deterministic title or edit-date view of their writing.

- Last-edited ordering uses actual updatedAt and a stable ID tie break.
- Changing the view does not rewrite idea timestamps or collection ordering.

State: complete. Seam: journey. Effort: small. Batch: private.

Dependencies: [S052](product.md#s052).

Gate: none recorded.

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `tests/private-tools.spec.ts`, `tests/personal.spec.ts`.

Specification references: C07.

## S054

**Filter private writing by topic**

A reader can combine a topic choice with their private-writing query.

- Topic counts and results derive only from personalIdeas, not the public catalog.
- An empty combination offers Clear filters while retaining the existing writing and reviews.

State: complete. Seam: journey. Effort: small. Batch: private.

Dependencies: [S052](product.md#s052).

Gate: none recorded.

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `tests/private-tools.spec.ts`, `tests/personal.spec.ts`.

Specification references: C07.

## S055

**Duplicate a personal idea as new writing**

A reader can create an independent copy before trying a different explanation.

- Copy has a fresh valid ID and origin, fresh creation time and unchanged original text.
- It inherits no read flag, reflection or review schedule and fails safely at size/count limits.

State: complete. Seam: store. Effort: small. Batch: private.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `tests/private-tools.spec.ts`, `tests/personal.spec.ts`.

Specification references: C07.

## S056

**Export a selected personal deck**

A reader can package deliberately selected personal writing in a portable local file.

- Preview lists exact texts, source metadata and license choice; private reflections are excluded by default.
- Cancellation and malformed-file handling never remove local writing or imply publication.

State: gated:decision. Seam: store. Effort: medium. Batch: private.

Dependencies: none.

Gate: Approve a portable deck format, user-content rights declaration and import identity rules..

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `src/domain/personal-ideas.ts`, `tests/personal.spec.ts`.

Specification references: C07.

## S057

**Attach a source URL to personal writing**

A reader can record a source privately with a personal idea.

- Validate an allowed URL and a separate optional source label without fetching it automatically.
- Edit/merge/export preserve the attachment under explicit conflict and privacy rules.

State: gated:decision. Seam: store. Effort: medium. Batch: private.

Dependencies: none.

Gate: Approve attachment fields, protocol restrictions and merge semantics before schema work..

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `src/domain/personal-ideas.ts`, `tests/personal.spec.ts`.

Specification references: C07.

## S058

**Preview plain-text import as one personal idea**

Preview pasted plain text as one unsaved personal-idea draft, preserving the complete text and existing 6000-unit save limit; no file/document parser.

- Import preserves the entire pasted text and explains length violations without truncation.
- The preview creates no persisted idea until title/topic/prompt are confirmed.

State: complete. Seam: journey. Effort: small. Batch: private.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `tests/personal-text-import.spec.ts`.

Specification references: C07.

## S059

**Show live authoring word and size counts**

A writer can see measured word and UTF-16-unit counts while composing.

- Counts update from the entire unsaved draft and show the actual field limits.
- Pasting over a limit preserves the text and leaves save disabled with an accessible field-specific error.

State: complete. Seam: journey. Effort: small. Batch: private.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `tests/private-tools.spec.ts`, `tests/personal.spec.ts`.

Specification references: C07.

## S060

**Read a local authored collection as an ordered deck**

A reader can page through personal ideas in a chosen collection without creating a public source.

- Only personal ideas from that collection participate and their manual order is preserved.
- Exact idea identity, private sharing consent and stale-edit review protections remain intact.

State: gated:decision. Seam: journey. Effort: medium. Batch: private.

Dependencies: none.

Gate: Approve the relationship between private decks and ordinary collections, plus saved-position semantics..

Candidate ownership: `src/app/personal.tsx`, `src/app/write.tsx`, `src/domain/personal-ideas.ts`, `tests/personal.spec.ts`.

Specification references: C07.

## S061

**Share a stable public source-reading link**

A reader can explicitly copy a link that opens a bundled source and card.

- URL encodes only validated public source/card IDs and contains no private library, query or reflection fields.
- The preview states supported destinations and online requirements before sharing.

State: gated:decision. Seam: journey. Effort: medium. Batch: sharing.

Dependencies: [S234](platform.md#s234).

Gate: Approve canonical public origin and inbound-link/version policy before generating externally reusable links..

Candidate ownership: `src/domain/idea-sharing.ts`, `src/ui/share-idea-button.tsx`, `tests/sharing.spec.ts`.

Specification references: S01.

## S062

**Open a validated incoming public card link**

An incoming public reading link resolves to the intended bundled card.

- Valid source/card pairs open the exact card, while mismatches show a recoverable error instead of substituting content.
- Opening an incoming link creates no learning or automatic third-party request.

State: dependency. Seam: journey. Effort: medium. Batch: sharing.

Dependencies: [S061](product.md#s061).

Gate: none recorded.

Candidate ownership: `src/domain/idea-sharing.ts`, `src/ui/share-idea-button.tsx`, `tests/sharing.spec.ts`.

Specification references: S01.

## S063

**Explain unavailable incoming source revisions**

A reader following a source link can distinguish missing content from a malformed link.

- An unavailable known-format source/revision link offers Explore without claiming content is installed.
- The app preserves current local data and does not fetch an arbitrary URL embedded in the incoming link.

State: dependency. Seam: journey. Effort: medium. Batch: sharing.

Dependencies: [S062](product.md#s062).

Gate: none recorded.

Candidate ownership: `src/domain/idea-sharing.ts`, `src/ui/share-idea-button.tsx`, `tests/sharing.spec.ts`.

Specification references: S01.

## S064

**Share a whole public source summary**

A reader can preview an attributed overview rather than sharing one card at a time.

- Preview includes public source title/author, a bounded selection of original card titles and source URL.
- Private saved status, notes, collection names and history remain absent.

State: complete. Seam: journey. Effort: small. Batch: sharing.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/idea-sharing.ts`, `src/domain/idea-sharing.test.ts`, `src/ui/share-idea-button.tsx`, `src/app/source.tsx`, `src/platform/copy-text.ts`, `src/platform/copy-text.web.ts`, `tests/source-sharing.spec.ts`.

Specification references: S01.

## S065

**Choose title-only versus full-card sharing**

A reader can deliberately shorten a public share preview.

- Two labelled modes produce the displayed exact payload and retain required attribution.
- Mode selection never silently grants permission to include a personal idea.

State: complete. Seam: journey. Effort: small. Batch: sharing.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/idea-sharing.ts`, `src/domain/idea-sharing.test.ts`, `src/ui/share-idea-button.tsx`, `src/app/source.tsx`, `src/platform/copy-text.ts`, `src/platform/copy-text.web.ts`, `tests/source-sharing.spec.ts`.

Specification references: S01.

## S066

**Copy the exact share preview with one action**

A reader can copy the existing preview without manually selecting text.

- The copied string equals the visible preview snapshot, including attribution and excluding private reflection.
- Unavailable clipboard support or rejection keeps selectable text and reports no false copied success.

State: complete. Seam: journey. Effort: small. Batch: sharing.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/idea-sharing.ts`, `src/domain/idea-sharing.test.ts`, `src/ui/share-idea-button.tsx`, `src/app/source.tsx`, `src/platform/copy-text.ts`, `src/platform/copy-text.web.ts`, `tests/source-sharing.spec.ts`.

Specification references: S01.

## S067

**Export an original public card image**

A reader can save an attributed image of a card for use elsewhere.

- Generated image contains only selected public text and original brand geometry with legible source attribution.
- Offer a text equivalent; private content requires separate per-export consent.

State: gated:decision. Seam: journey. Effort: medium. Batch: sharing.

Dependencies: none.

Gate: Approve export dimensions, renderer/dependencies and private-image consent scope..

Candidate ownership: `src/domain/idea-sharing.ts`, `src/ui/share-idea-button.tsx`, `tests/sharing.spec.ts`.

Specification references: S01.

## S068

**Redact personal source URLs from a private share**

A writer can omit attached source URLs when deliberately sharing personal text.

- The preview clearly toggles source inclusion and the payload follows the selected snapshot.
- A source-URL toggle never changes stored personal writing or its attachment.

State: dependency. Seam: journey. Effort: medium. Batch: sharing.

Dependencies: [S057](product.md#s057).

Gate: none recorded.

Candidate ownership: `src/domain/idea-sharing.ts`, `src/ui/share-idea-button.tsx`, `tests/sharing.spec.ts`.

Specification references: S01.

## S069

**Review rights before exporting a personal deck**

A writer can declare only the permission they actually want to grant to selected writing.

- The UI defaults to no new license grant and explains that the app MIT license does not license user writing.
- The selected declaration appears in the exact preview and portable file; cancelling changes no stored license.

State: gated:decision. Seam: journey. Effort: medium. Batch: sharing.

Dependencies: [S056](product.md#s056).

Gate: Approve available rights declarations and wording; repository licensing cannot grant user-content rights..

Candidate ownership: `src/domain/idea-sharing.ts`, `src/ui/share-idea-button.tsx`, `tests/sharing.spec.ts`.

Specification references: S01.

## S070

**Remove tracking parameters from displayed public share URLs**

Offer optional removal of nine named UTM keys from outgoing public citation URLs only; preserve bundled citations, functional query entries and fragments.

- Cleaning is off by default and resets on reopening the share preview. An explicit choice changes only outgoing share/copy text, never bundled citations or personal writing.
- Remove only the documented nine UTM keys, case-insensitively after query-name decoding. Preserve other raw query entries and fragments; invalid/private destinations still fail the source URL guard.

State: complete. Seam: rules. Effort: small. Batch: sharing.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/idea-sharing.ts`, `src/domain/idea-sharing.test.ts`, `src/ui/share-idea-button.tsx`, `tests/share-url-cleaning.spec.ts`.

Specification references: S01.

## S071

**Preserve oversized recall drafts**

Recall input reports its length limit without silently truncating pasted text.

- Pasting more than 4,000 UTF-16 units retains the entire answer and displays a specific error.
- Reveal/grade stay blocked until the draft is shortened; no review write occurs while invalid.

State: complete. Seam: journey. Effort: small. Batch: recall.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `tests/recall-draft.spec.ts`.

Specification references: L03.

## S072

**Limit one recall session deliberately**

Choose a session-only cap of5,10 or All due (default) without changing the remaining due schedules.

- Session cap changes only the selected queue, not due dates or whether the rest are due.
- Finishing the cap offers remaining due work and a calm stop choice.

State: complete. Seam: journey. Effort: medium. Batch: recall.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `src/domain/reviews.ts`, `src/domain/review-session.test.ts`, `tests/recall-session-cap.spec.ts`.

Specification references: L03.

## S073

**Filter due recall by collection**

A reader can practice due cards from a chosen saved collection.

- Only the intersection of current due IDs and collection members enters the session.
- Changing collection while a draft exists requires keeping or explicitly discarding the draft.

State: complete. Seam: journey. Effort: medium. Batch: recall.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `src/domain/reviews.ts`, `src/domain/reviews.test.ts`, `tests/recall-session.spec.ts`.

Specification references: L03.

## S074

**Preview the next recall date before grading**

A reader can see the actual next due date for each available self-assessment.

- Preview uses the same public scheduling rule and fixed assessment timestamp as the eventual save.
- The date is recalculated after a retry or meaningful clock change and never advances anything until persisted.

State: complete. Seam: rules. Effort: medium. Batch: recall.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `src/domain/reviews.ts`, `src/domain/reviews.test.ts`, `tests/recall-session.spec.ts`.

Specification references: L03.

## S075

**Skip a due item for this session**

A reader can skip one due item without grading or rescheduling it.

- Skip changes only the current session queue and leaves dueAt, attempts and reflection unchanged.
- Skipping the last item shows an honest skipped count and the idea is still due on a new session.

State: complete. Seam: journey. Effort: small. Batch: recall.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `src/domain/reviews.ts`, `src/domain/reviews.test.ts`, `tests/recall-session.spec.ts`.

Specification references: L03.

## S076

**Copy a stale recall draft before reload**

A reader facing changed content can copy the full unsaved answer before choosing a recovery action.

- Copy uses the draft snapshot even when the current idea changed or disappeared.
- Clipboard failure preserves a selectable answer and never reloads or grades automatically.

State: complete. Seam: journey. Effort: medium. Batch: recall.

Dependencies: [S066](product.md#s066).

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `tests/stale-recall-copy.spec.ts`.

Specification references: L03.

## S077

**Review an explicit session recap**

A completed recall session summarizes actual persisted outcomes.

- Counts include only successful persisted grades, distinguishing remembered, again and skipped.
- A failed last save remains in the active card and cannot appear as completed in the recap.

State: complete. Seam: journey. Effort: medium. Batch: recall.

Dependencies: [S075](product.md#s075).

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `tests/recall-recap.spec.ts`.

Specification references: L03.

## S078

**Edit a saved reflection without changing its schedule**

Edit a saved private reflection through a dedicated local reader route reached from Review. Explicit save checks the pinned idea text and prior reflection, updates only the reflection, and preserves the current schedule/history.

- An explicit save updates only the intended reflection under a stale-content check.
- dueAt, interval step, attempts and first-learning history remain unchanged after successful edit or retry.

State: complete. Seam: store. Effort: medium. Batch: recall.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `src/app/reflection.tsx`, `src/domain/reflection-edit.ts`, `src/domain/reflection-edit.test.ts`, `tests/reflection-edit.spec.ts`, `src/app/_layout.tsx`.

Specification references: L03.

## S079

**Pause an idea from future recall**

A reader can deliberately suspend one idea without deleting its writing or saves.

- Suspended items stay exportable and are absent from due queues; resume follows an approved due-date policy.
- Merge/recovery and failed writes preserve both schedule and suspension without inventing a grade.

State: complete. Seam: store. Effort: medium. Batch: recall.

Dependencies: none.

Gate: Cody approved the complete policy in docs/spec/local-learning-decisions.md on 2026-11-30. Migration and verification are still required..

Candidate ownership: `src/app/(tabs)/review.tsx`, `src/domain/reviews.ts`, `tests/learning.spec.ts`.

Specification references: L03.

## S080

**Resume a suspended recall item**

A reader can inspect and deliberately re-enable paused recall.

- List shows the idea identity and previous schedule without exposing answers before the reader chooses to open them.
- Resume follows the approved policy and publishes only after persistence succeeds.

State: complete. Seam: store. Effort: small. Batch: recall.

Dependencies: [S079](product.md#s079).

Gate: none recorded.

Candidate ownership: `src/app/(tabs)/review.tsx`, `src/domain/reviews.ts`, `tests/learning.spec.ts`.

Specification references: L03.
