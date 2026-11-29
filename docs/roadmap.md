# Roadmap

## Version 0.12 implementation checkpoint

The current wave adds two source-specific diagrams, single-card spoken-text highlighting, stale recall-draft copying and clearer input boundaries. The catalog stays at 116 cards, 22 stories and 80 checks, with four original clips, three publisher-video entries and four labs. Diagrams deepen existing stories; they do not count as new decks. Continuous-story highlighting remains separate work.

Public-card copy and publisher consent flows have additional journey coverage. Manual publisher metadata checks, a deterministic public-lesson fixture, check-format warnings and offline EAS profile validation improve delivery evidence without providing a signed build or device acceptance. The question audit found 43 warnings across 35 of 80 checks; it calls for reviewed editorial work, not automatic rewrites.

Coordinated 0.12 checks pass: 299 Node domain tests, 278 Playwright tests (including ten pure rule cases), type/lint/content/backlog checks and both native JavaScript exports. The swarm now records 107 of 240 outcomes. Use [validation](validation.md) for actual results and the [generated swarm index](spec/swarm/tasks.md) for completion totals. The last verified baseline's [CI run](https://github.com/cdracars/noodlepip/actions/runs/46311165688) passed at `06ff8bb`; that result does not establish the current working tree. Source rights, catalog growth, physical iPhone acceptance and optional hosted scope retain their gates.

## Verified 0.11 checkpoint

That wave advances learning/discovery, saved study and delivery foundations: four original videos/four labs, source-kind sessions, bounded grouped search, calendar history, atomic collection creation, scoped recall and preview copying. The catalog remains 116 cards, 22 stories and 80 checks. The 0.11 checkpoint recorded 91 of 240 remaining-work outcomes complete, with 53 newly verified in 0.11; these counts include research and foundations, not 91 independent features. Catalog candidate surveys remain partial rights work. Physical devices, signed distribution and broader content/hosted decisions remain open; see validation and the generated swarm index.

The [product specification](product-spec.md#12-delivery-sequence-and-review-gates) defines stages and review gates. Cody authorized a testable S1/S2 preview on 2026-11-28. This page records delivered foundation work; current preview scope is in the [preview contract](spec/preview-contract.md).

On 2026-11-29 Cody explicitly selected both original explainers and source videos, alongside interactive learning. Version 0.5 implements the first [Read/Watch/Try milestone](spec/multimedia-preview-contract.md). The [parity ledger](spec/parity-ledger.md) is the current work map for broader discovery, source depth, content supply, collections, sharing, native polish and later hosted capabilities. Audio refinements alone do not close those gaps.

## Foundation — implemented, device acceptance pending

Version 0.6 advances delivery priority 2: persistent phone tabs, source overviews and contents, explicit source progress, safe collection management and previewed sharing. It preserves the 0.5 media pilot; it does not increase the catalog or establish native acceptance. See the [saved-learning contract](spec/saved-learning-contract.md) and [validation](validation.md).

Browse and search original ideas, read, save to named collections, mark read, and reopen the library. Verify on iPhone before describing native behavior as accepted.

## Learning discovery — implemented preview, device acceptance pending

Version 0.7 added the [active-learning milestone](spec/active-learning-contract.md): thirty authored checks with explanations, accessible card backs, optional retry practice and explicit recap learning. Interest ranking, mounted reset/restore, exact-card history, source/media continuity and honest progress were corrected from [Antigravity's review](spec/antigravity-v06-findings.md). Version 0.8 adds Today and dated history, goals, richer search, reader controls and contents, bulk library operations, offline health and ten more source-backed decks. The catalog remains a pilot; expanded editorial supply and physical-device acceptance are still required.

For You offers interest-ranked Read/Watch/Try cards, deliberate learning, foreground media and short sessions. Four original captioned explainers, three curated publisher-video entries, four manipulable lessons and two sourced diagrams extend the 116-card/22-story pilot. Explore opens source-backed stories at a matching card. Pocket searches saved collections and resumes stories. The approved launch catalog, selective packs, remaining audio controls and comparative learning outcomes remain future work.

## Keep what you learn — implemented, native acceptance pending

Versioned JSON export, explicit Merge/Replace preview, validation before mutation, and a pre-restore recovery copy. Automated coverage includes cancellation, malformed imports, future schemas, write failures, reopening and recovery from corrupt data. Verify the native file picker and share sheet on iPhone.

## Remember it later — implemented

Due-based recall, saved private reflections and progress without punitive streaks. Replaying today cannot advance tomorrow's schedule. Version 1 libraries migrate without losing saves. Real users still need to validate whether the prompts and intervals are useful.

## Offline web — implemented, phone installation pending

The exported web app precaches its screens and content. Test offline cold launch, reading, saving, recall and backup export in Chromium. Verify Safari installation and storage persistence on an actual iPhone using HTTPS hosting.

## Write what matters — implemented, native acceptance pending

Create and edit personal ideas, search and collect them, and practice recall. Backups carry the full text and preserve conflicting edits as separate versions. Stale edits and recall drafts remain available instead of silently overwriting newer content.

## Grow deliberately

More original or rights-cleared stories, VoiceOver checks, native airplane-mode/restart acceptance and later TestFlight. Validate voice previews, speed, supported pause/resume, foreground queues and single-card highlighting on iPhone, then extend highlighting to continuous story playback and the remaining listening controls. Sync and external AI processing require explicit choices and recovery designs. See [product target](product-target.md); overall superiority to Deepstash has not been established.
