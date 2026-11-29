# Hundred-item parity push

Authorized 2026-11-29. Baseline `472bcd3` (0.7), clean main. The user asked the full Claude / Antigravity / ChatGPT crew to tackle 100 more spec items and expand the list if necessary. These are 100 **acceptance outcomes**, grouped into eight substantial feature/content batches, not a claim of 100 independent products or full parity. Existing behavior is regression coverage, not new credit.

Only mark an item complete after checking its implementation and recording evidence below. Separate browser evidence from physical-device acceptance. No accounts, paid service, remote publication, copyrighted covers or unlicensed clone code are added. The approved test seams remain public learning/discovery rules, LibraryStore save/restore and real app journeys; use vertical TDD cycles.

## Shared contracts and ownership

Batch A owns library schema 5, migrations, merge, explicit-learning history and preference rules. New fields: `learningEvents: {ideaId:string;learnedAt:number}[]` and `preferences: {hiddenTopics:string[];dailyGoal:3|5|10;readerSize:"standard"|"large"|"largest"}`. Older reads receive no invented dates. Existing scheduling is preserved. Helpers in `learning-history.ts`: `setDailyGoal`, `setHiddenTopics`, `setReaderSize`, `learningSummary(library,now)` and `learningDays(library,now,count=7)` returning local-day rows `{day,label,count,ideaIds}`. No telemetry or punitive streaks.

B owns `/today` and its components. C owns Explore and pure search. D/E each own a new original-content/check module and provenance doc (five source-backed decks, five cards/checks per deck). F owns reader controls and story/private/legacy reader integration. G owns Pocket and bulk collection rules. H owns `/health` and platform cache/diagnostics adapters. Root integrates shared routes/settings/feed/catalog, reconciles evidence and runs coordinated builds. No owner edits another owner's files or runs competing exports/servers. Content authors verify primary sources and distinguish source facts from editorial applications; MIT covers our new expression only.

## A — Dated learning and safe preferences (ChatGPT)

- [x] **P001** Schema 5 migrates every supported v1–v4 library without rewriting on load.
- [x] **P002** Historical undated learned ideas remain explicitly undated.
- [x] **P003** Explicit first learning records its actual timestamp.
- [x] **P004** Repeated learning and practice completion do not duplicate an event.
- [x] **P005** Adding dated history leaves existing due dates and reflections intact.
- [x] **P006** Local-day grouping handles midnight and calendar-day boundaries.
- [x] **P007** History merges are idempotent and retain the earliest known learning date per identity.
- [x] **P008** Removing personal writing removes its dated references without touching other ideas.
- [x] **P009** Hidden-topic preferences validate against real topics and round-trip.
- [x] **P010** A validated 3/5/10 daily goal persists without awarding passive learning.
- [x] **P011** Standard/large/largest reader preference validates and round-trips.
- [x] **P012** Near-cap migrations retain headroom; invalid or oversized new data preserves old bytes.
- [x] **P013** Backup merge/replace/recovery preserve the new fields under documented conflict rules.
- [x] **P014** Failed history/preference writes publish no success and retry safely.

## B — Today and learning history (ChatGPT)

- [x] **P015** Today displays the local day's explicitly learned count.
- [x] **P016** Today shows the selected daily goal and remaining amount.
- [x] **P017** Readers can change the goal from Today and reopen it unchanged.
- [x] **P018** Goal completion is calm and non-punitive, without resetting earned learning.
- [x] **P019** Exposure and saved counts remain separate from dated learning.
- [x] **P020** A seven-day history lists actual dated activity, including zero days.
- [x] **P021** Selecting a history day shows the exact learned ideas.
- [x] **P022** The next due idea has a real title and date.
- [x] **P023** Due-now counts link directly to Review.
- [x] **P024** Today offers exact saved-place story continuation.
- [x] **P025** Today links to saved learning and private writing without publishing it.
- [x] **P026** Older undated learning is explained rather than assigned to today.
- [x] **P027** Empty and first-day states suggest a useful learning action.
- [x] **P028** Failed goal saves retain the choice with an accessible retry; corrupt storage stays locked.

## C — Explore search and discovery controls (ChatGPT)

- [x] **P029** Search normalizes case, whitespace and diacritics consistently.
- [x] **P030** Search covers card text and source title/author, with clear result identity.
- [x] **P031** Search can filter by source kind without losing the query.
- [x] **P032** Topic filters combine with text and source-kind filters.
- [x] **P033** Saved-only search uses actual collection membership.
- [x] **P034** Learned/unlearned filters use explicit learning state.
- [x] **P035** Watch and Try availability filters use real companion metadata.
- [x] **P036** Title sorting is deterministic and stable.
- [x] **P037** Reading-length sorting uses measured text lengths rather than fabricated durations.
- [x] **P038** Relevance explains author/source matches separately from card-body matches.
- [x] **P039** Clear filters restores the complete eligible catalog without clearing learning.
- [x] **P040** Empty combinations explain how to recover with reachable controls.
- [x] **P041** Opening a search result enters its exact card and Back preserves the filter state.
- [x] **P042** Hidden topics are honored in discovery and can be explicitly included in Explore.

## D — Primary-source release A (Claude)

- [x] **P043** Publish source-backed deck A1 with five distinct reviewed original cards.
- [x] **P044** Publish source-backed deck A2 with five distinct reviewed original cards.
- [x] **P045** Publish source-backed deck A3 with five distinct reviewed original cards.
- [x] **P046** Publish source-backed deck A4 with five distinct reviewed original cards.
- [x] **P047** Publish source-backed deck A5 with five distinct reviewed original cards.
- [x] **P048** Deck A1 has five explained authored checks and accessible takeaways.
- [x] **P049** Deck A2 has five explained authored checks and accessible takeaways.
- [x] **P050** Deck A3 has five explained authored checks and accessible takeaways.
- [x] **P051** Deck A4 has five explained authored checks and accessible takeaways.
- [x] **P052** Deck A5 has five explained authored checks and accessible takeaways.

## E — Primary-source release B (Antigravity)

- [x] **P053** Publish source-backed deck B1 with five distinct reviewed original cards.
- [x] **P054** Publish source-backed deck B2 with five distinct reviewed original cards.
- [x] **P055** Publish source-backed deck B3 with five distinct reviewed original cards.
- [x] **P056** Publish source-backed deck B4 with five distinct reviewed original cards.
- [x] **P057** Publish source-backed deck B5 with five distinct reviewed original cards.
- [x] **P058** Deck B1 has five explained authored checks and accessible takeaways.
- [x] **P059** Deck B2 has five explained authored checks and accessible takeaways.
- [x] **P060** Deck B3 has five explained authored checks and accessible takeaways.
- [x] **P061** Deck B4 has five explained authored checks and accessible takeaways.
- [x] **P062** Deck B5 has five explained authored checks and accessible takeaways.

## F — Reader controls and contents (Claude)

- [x] **P063** Reader size can be changed through a clear in-reader control.
- [x] **P064** The chosen size survives restart and applies to discovery reading text.
- [x] **P065** Story reading text uses the chosen size without truncation.
- [x] **P066** Private and legacy readers use the same size preference.
- [x] **P067** Reading controls remain reachable at the largest supported size.
- [x] **P068** A story contents sheet can jump directly to any card.
- [x] **P069** Contents opens/closes by keyboard and returns focus appropriately.
- [x] **P070** Contents labels each card's actual learned state.
- [x] **P071** Contents identifies the current reading position separately.
- [x] **P072** A failed contents jump keeps the current card and offers retry.
- [x] **P073** Selectable reading text and media companions remain available with controls enabled.
- [x] **P074** Failed reader-size persistence preserves the intended choice for retry.
- [x] **P075** Reader preferences never create learning/review events.
- [x] **P076** Retargeting an existing reader to another exact card resets transient card-back state.

## G — Bulk saved-learning organization (Antigravity)

- [x] **P077** Library has a deliberate bulk-selection mode.
- [x] **P078** Individual saved ideas can be selected without opening them.
- [x] **P079** Select-all applies only to current filtered results.
- [x] **P080** Clear selection never changes saves.
- [x] **P081** Adding a selection to another collection is an idempotent ordered union.
- [x] **P082** Removing selected saves asks for confirmation and does not delete authored writing.
- [x] **P083** Moving selected saves between collections is one atomic persisted operation.
- [x] **P084** Moving to the same collection is safely rejected or a semantic no-op.
- [x] **P085** Empty selection disables destructive or meaningless actions.
- [x] **P086** A collection can be duplicated under a validated new name and stable new identity.
- [x] **P087** Bulk results survive reopen in predictable order; failed writes preserve the selection for retry.
- [x] **P088** A restored/reloaded baseline invalidates stale selections before they can affect another library.

## H — Offline and library health (Claude)

- [x] **P089** A health page inventories the actual bundled cards, stories, checks, clips and labs.
- [x] **P090** Original bundled media and online-only source videos are clearly distinguished.
- [x] **P091** Local library size is measured with honest units and no invented quota percentage.
- [x] **P092** Health links to actual backup/recovery tools and explains their limits.
- [x] **P093** Readers can preview and export a diagnostic report without idea text or reflections.
- [x] **P094** Diagnostic reports exclude collection names, private writing and source/query history.
- [x] **P095** Storage loading/error/ready state is shown without overwriting unreadable data.
- [x] **P096** Web offline status reports actual cache/update state rather than promising a new waiting version is active.
- [x] **P097** Confirmed cache removal targets only Noodlepip caches and preserves library bytes.
- [x] **P098** Cache installation can be retried with an honest completion/failure result.
- [x] **P099** Native bundled-content status is distinguished from web cache inspection.
- [x] **P100** The health page cold-opens offline and never loads third-party content automatically.

## Verification ledger

Reviewed 2026-11-29 against the integrated 0.8 tree. All 100 software outcomes are implemented; the evidence strength differs below. Checked boxes do not claim physical-device acceptance or independent expert validation of every content claim.

| Outcomes  | Maintained evidence and scope                                                                                                                                                                                                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P001?P014 | `learning-history.test.ts`, `migration-v5.test.ts`, existing public LibraryStore recovery/merge/personal tests. Independent review exercised no-op merges against stored noncanonical event ordering: no writes and recovery bytes preserved. P008 is a domain API, not a new deletion screen.                                     |
| P015?P028 | `today.spec.ts` (3 journeys), public history rules and settings/feed navigation. Seven-day dates use the current device timezone; old learning stays undated. History opens current idea text, not a saved revision.                                                                                                               |
| P029?P042 | `catalog-search.test.ts` (6 tests), `explore-search.spec.ts` (3 journeys), `topic-preferences.spec.ts` (2 journeys), existing feed journeys. Filters combine and Back retains them; hidden topics require an explicit inclusion choice.                                                                                            |
| P043?P052 | `release-a.test.ts` (7 tests), release integration and five browser release journeys. Five original decks, 25 cards/checks, source mapping in `release-a-provenance.md`. Independent review corrected the historical seismograph-network purpose; source checks are selective, not expert certification.                           |
| P053?P062 | `release-b.test.ts` (3 tests), release integration and five browser release journeys. Five original decks, 25 cards/checks, source mapping in `release-b-provenance.md`. Independent review corrected Wright metric conversions, used Publius attribution, removed unsupported Poe consensus, and clarified unsafe Web operations. |
| P063?P076 | `reader-controls.spec.ts` (11 journeys), `reader-feed.spec.ts` (1 journey), Store preference tests. Contents keyboard/failure/retry, 320px layouts and retained failed size choice exercised. P076 additionally inspected keyed exact-card remounts; native focus and Dynamic Type remain untested.                                |
| P077?P088 | `bulk-collections.test.ts` (7 tests) and `bulk-library.spec.ts` (3 journeys), existing collection journeys. Atomic Store writes, failure/retry/order, current-baseline invalidation and saved-only removal verified.                                                                                                               |
| P089?P100 | `library-health.test.ts` (4 tests) and `health.spec.ts` (9 journeys), existing offline/media suites. Tests cover private-safe report export, cold reopen, foreign cache/worker preservation and empty-cache repair. P099 is native source/type/export evidence only; no native device execution.                                   |

Whole-tree verification: 154 domain tests, TypeScript, zero-warning ESLint and 124 Chromium journeys pass. Fresh web export is exercised by the browser suite. Native JavaScript export results are recorded in `../validation.md`; exports are not signed builds or device tests. `check:backlog` checks exactly 100 ordered IDs and checkbox counts, not implementation correctness.

TDD evidence is mixed and explicit: public domain additions and root integration tracers have recorded red/green cycles; the reader and some bulk/health browser specs were authored before the coordinated run but lack an implementation-preceding red run. Passing final journeys does not retroactively establish TDD.

The first whole-browser run passed 122/124: two offline-install assertions expired at the default five seconds while still preparing. The same ten offline/health journeys passed in isolation. Offline setup now has a bounded 15-second expectation; all 124 then passed together. This does not weaken the ready-worker, cached-content or offline-reopen assertions.

Root also fixed an empty-cache retry defect: unregister/register of an unchanged worker could leave it active with no cached files. Repair now requests an atomic fixed bundled-file batch from the existing owned worker and verifies the resulting copy before reporting success. Cache removal/repair updates the global banner and preserves the library.

Limits: cache inspection samples HTML and media, not every JavaScript file; same-origin `/sw.js` ownership assumes a dedicated app origin. Native quota/crash behavior, physical iPhone, native sharing/media interruptions, VoiceOver/Dynamic Type, signed distribution, subject-expert review and real-reader effectiveness remain separate gates. The catalog is a 116-card/22-story pilot with 80 checks, not full Deepstash parity.
