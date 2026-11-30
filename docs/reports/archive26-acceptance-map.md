# Archive and local pack acceptance map

Prepared 2026-11-30 from the current `work/local-pack-archive` working tree. This is an acceptance audit, not a completion record. Criteria come from [content-tasks.json](../spec/swarm/content-tasks.json), [platform-tasks.json](../spec/swarm/platform-tasks.json), and the accepted [archive/pack decisions](../spec/archive-pack-decisions.md). Integration was still in progress during inspection.

## Evidence and completion boundaries

I ran both actual Chromium journeys in [pack-portability.spec.ts](../../tests/pack-portability.spec.ts). Both passed on an isolated fresh export. Receipt: `.expo/pack-portability-fourth.log`. They use real selected pack files, IndexedDB, an actual downloaded backup, a second empty browser context and actual backup file import. I inspected the other tests and receipts cited below; I did not rerun them for this audit.

Root subsequently completed the fixed-candidate verification: **841/841 Node checks, 443/443 normal Chromium journeys and 6/6 dedicated RTL journeys**, plus fresh web/iOS/Android JavaScript exports. See [validation](../validation.md#version-026-archive-and-local-pack-engineering-candidate). The first run's 430/440 and later 440/441 results remain recorded; their failures exposed fixture and backup-preview timing problems that were repaired. `.expo/` receipts are ignored working evidence; maintained test sources provide the reproducible record. Whole-suite success does not close the device gate below.

### Device gate remains open

Section 5 of the approved decision says: "Failure injection, migration/cap measurements, backup conflict journeys and device lifecycle acceptance remain required before completion."

No iOS or Android device lifecycle run was established. JavaScript exports do not meet that requirement. This blocks an unrestricted completion claim for the archive/pack implementation group: **S088, S089, S090, S183 and S191 through S199**. The language behavior in **S229** also uses this installed-pack lifecycle, so browser evidence alone cannot establish its native completion. **S150** has its own public-report criteria and no separate device criterion, but its S089 dependency is not unconditionally complete while this gate remains open. Root must retain those distinctions in the progress record or obtain an explicit scope decision. This audit does not change the policy or award any of the 15 outcomes.

Task-specific domain/browser acceptance and this cross-cutting completion gate are separate below. No actual bundled retirement, public release, host, publisher or distribution rights are approved by these results.

## Task-specific acceptance

### S088: Portable retired-card records

[pack-references.ts](../../src/domain/pack-references.ts) validates schema 11 `retiredCards`. The new [pack-retirement.ts](../../src/domain/pack-retirement.ts) exposes `rememberPackRetirements` and queued `recordPackRetirementsToStore`. It records only already-known external identities and the confirmed release version/digest. It never transfers collection membership or a reflection to a replacement.

- **Saved retired item and membership:** `DynamicCatalog.resolveCard` returns the installed explicit tombstone. PackCard displays its reason and retained note. [pack-retirement.spec.ts](../../tests/pack-retirement.spec.ts) installs v1, saves and assesses the card, then installs a real v2 replacement with an explicit tombstone. It checks private data outside the permitted retirement/release-ledger metadata.
- **Failed private write and retry:** The new helper test injects a failing `LibraryStore` write, reloads and retries. Public installation and private metadata recording are separate commits. Final UI must disclose when installation succeeded but private recording failed.
- **Existing-data migration:** [revision-library.test.ts](../../src/domain/revision-library.test.ts) checks older-schema field fences and maximum existing reviews.

**Later evidence inspected:** `packs.tsx` now calls the helper after confirmed installation. It retains failed candidates and offers "Retry retirement metadata", which reloads private storage before retrying. `.expo/pack-retirement-final-browser.log` reports 2/2 actual browser passes for retirement and injected private-write failure/retry. I inspected that receipt and the test, but did not run them. Final whole-suite coverage of that integration is still required.

### S089: Exact editorial revisions

[editorial-revisions.ts](../../src/domain/editorial-revisions.ts) validates canonical snapshots, qualified identities and the bounded archive. [editorial-content.ts](../../src/domain/editorial-content.ts) seals independently numbered cards, checks and stories. The [bundled index](../../src/domain/bundled-editorial-index.json) and `scripts/check-bundled-revisions.mjs` preserve initial exact snapshots. Schema 11 records nullable `reflectionRevision` and `assessmentRevision`; all migrated associations are unknown.

- **Stable identities and original context:** `editorial-content.test.ts` covers source-only, rationale-only, option-order, story-order and media-metadata changes, plus all 166 cards, 32 stories and 130 checks.
- **Migration/backup/merge:** `revision-library.test.ts` covers known/unknown associations, differing nonempty reflection associations, winning schedule associations, old-field fences and the measured 597,250-unit current cap. Older caps remain independent.
- **Missing history and failure bounds:** `dynamic-catalog.test.ts` never substitutes current prose for unavailable historical bytes. `pack-lifecycle.test.ts` covers eight revisions, actual stored historical-byte accounting, invalid reads, failed writes and recovery-copy headroom.
- **Real persistence:** [pack-install.spec.ts](../../tests/pack-install.spec.ts) reaches revision-pinned recall. [pack-stale.spec.ts](../../tests/pack-stale.spec.ts) blocks an old draft after a second tab changes body or source context. Its inspected receipt reports 3/3 passing with the correction-preview case.

**Limit:** Personal writing keeps its own identity rules. Revision integrity establishes neither human editorial review nor native device acceptance.

### S090: Earlier-text reflection actions

[reflection.tsx](../../src/app/reflection.tsx) separates the recorded source context from the current card. It offers Keep, note-only Copy and confirmed Discard. Unknown or unavailable originals have explicit labels and no fabricated body.

[reflection-context.spec.ts](../../tests/reflection-context.spec.ts) checks Keep/reload, Copy, confirmed Discard, legacy unknown associations, unavailable notes, blank-save recovery and unchanged practice data. The inspected `.expo/reflection-context-all-final.log` reports 12/12 passing with existing editor regressions. [pack-history.spec.ts](../../tests/pack-history.spec.ts) adds a real v1-to-v2 update showing both original and current text, followed by Keep with unchanged private bytes. Its final execution remains root-owned here.

**Criteria covered in code/tests:** Both contexts are separate; Keep retains the original association; Copy/Discard are explicit; none reschedules. Clearing removes only the note and reflection association, not the assessment association.

### S150: Local correction preview

[content-feedback.ts](../../src/domain/content-feedback.ts) builds a report from an explicit public identity/revision/citation allowlist and the entered correction. [content-feedback.tsx](../../src/ui/content-feedback.tsx) supports an editable draft, frozen preview and explicit Copy/Share. Edits invalidate the preview. A fresh outbound check rejects stale content.

[content-feedback.spec.ts](../../tests/content-feedback.spec.ts) covers no-send preview/cancel, private-data exclusion, exact allowlisted outbound text, retention of 4,001 UTF-16 units, clipboard failure and share retry. The rules reject mismatched/private context. The inspected two-tab stale receipt proves that an actual update preserves the old preview but blocks Copy until explicit reopen.

**Criteria covered:** Exact public context; only entered correction; no private notes/collections/history; explicit export; no truncation. **Limit:** Requesting Share does not prove delivery. Nothing automatically sends a report.

### S183: Qualified references and tombstones

`encodeEditorialIdentity`/`decodeEditorialIdentity` preserve bundled bare IDs and qualify external references as `pack:<packId>:<kind>:<itemId>`. [pack-file.ts](../../src/domain/pack-file.ts) validates `PackTombstone` with title, reason, retirement revision and optional qualified replacement.

`pack-file.test.ts` checks bounded tombstones/replacements. `pack-lifecycle.test.ts` requires explicit increased tombstones for omitted cards, checks and stories. `dynamic-catalog.test.ts` distinguishes retired, absent pack and missing item. Historical tombstones never resolve as prose. Resolution does not mutate private references or notes.

**Criteria covered:** Explicit retirement notice/replacement; structured retired lookup; private work remains separate. Backup labels alone establish no public retirement authority.

### S191: Safe pack removal

`PackLifecycle.remove` commits removal metadata before deleting that pack's assets, retains revision/version proof, and leaves durable cleanup retry when deletion fails. Packs UI computes affected saved references, notes and schedules before confirmation.

`pack-lifecycle.test.ts` covers ordering, failed deletion, retry, exact reinstall, ownership and pruning. [pack-removal.spec.ts](../../tests/pack-removal.spec.ts) exercises real removal/reinstall with exact private-byte preservation. The inspected `.expo/archive26-removal-reinstall-green.log` reports one passing journey. My portability journeys also remove real packs without changing the parsed private Library.

**Criteria covered:** Registry removal and owned asset cleanup; collections/events/notes retained; affected-count warning. **Limit:** Native adapter tests use SDK stand-ins, not device filesystems or cache-erasure evidence.

### S192: Missing-content reader

[pack-card.tsx](../../src/app/pack-card.tsx) displays "Content not installed", the retained pack label, qualified ID, retained reflection, local-file reinstall link and confirmed collection-only removal. My backup portability journey reaches the missing route, shows its note and withholds original prose. Removal/reinstall exercises the same state.

The newer second case in `pack-removal.spec.ts` checks failed-write retry for confirmed reference removal. Final execution of that added case remains root-owned here.

**Criteria covered:** Honest missing route without a crash; labels and note; removal alternative when no install source is known. **Limit:** There is no approved source for an automatic remote Install action.

### S193: Unavailable recall eligibility

`dueReviews` and grading use current verified catalogue content. Unavailable cards are ineligible without changing the user's separate paused flag. Review displays the unavailable-content notice.

`pack-removal.spec.ts` removes an assessed card, advances past its due date, verifies exclusion, then reinstalls with unchanged review rows and learning events and immediate eligibility. My portability journey separately proves a deliberately paused card stays paused through restore/reinstall; only explicit Resume changes its due date. The stale two-tab tests reject old displayed content during grading.

**Criteria covered:** Unavailable notice and exclusion; unchanged schedule reconnects; no grading absent prose. Root added catalogue-aware Today/LearningStatus due calculations after earlier tests; final integrated checks remain required.

### S194: Settings pack management

Settings links to `/packs`. Rows show title, version, card count, current payload bytes, language, attribution and license. Removal confirms affected references. File preview supplies Install, Update/verify and Cancel. Retained byte cleanup has an explicit Retry action.

`pack-install.spec.ts` enters through Settings and installs a real selected file. Removal/portability tests exercise confirmation. `pack-history.spec.ts` exercises explicit update and rejected rollback/same-version replacement.

**Scope distinction:** Displayed payload bytes are not total filesystem allocation or all retained history. No remote update catalogue is approved. Local-file update/verify and reinstall implement the accepted local-file option; they must not be described as remote update discovery.

### S195: Backup restore without installed packs

Backups carry `externalCards`, `packVersions` and revision associations inside the Library. Merge/Replace install no assets and change no registry entry.

My first portability journey downloads the actual backup, imports its bytes through the public parser, confirms the original body is absent, then selects that same file in a separate empty browser context. It verifies absent-pack labels, retained note, collection, timestamps, paused due date, associations and release ledger. Installing the exact pack changes none of those fields. `revision-library.test.ts` adds Merge/Replace and conflict rules.

**Criteria covered:** Referenced pack IDs/versions are portable; absent pack restore preserves references; later install reconnects without moving learning dates. **Limit:** Separate browser storage represents a new device, not a physical phone transfer or durable-save proof.

### S196: Dynamic catalogue

`openDynamicCatalog` merges verified bundled and active installed cards, stories and checks. Public selectors resolve qualified crosslinks and exact historical associations. PackHost verifies persisted content before queued private writes and reuses unchanged catalogue objects.

`dynamic-catalog.test.ts` covers collisions, immutable data, historical lookup and corrupt proof. My second portability journey installs two packs sharing local `one`/`source` IDs, independently searches/reads/saves both, then removes only one. Story, Source, Discover, Explore, Review and Library have dedicated integration tests.

**Contract distinction:** `CardResolution` directly returns available, retired, not-installed, missing-item or missing-revision. Incompatible input rejects at parsing; invalid storage blocks the host. Those are explicit failures but not resolution variants named incompatible/invalid-storage. Reconcile that split with the policy's seven-state wording.

**Limit:** External whole-story audio queues, Practice and sharing remain visibly limited. Reading and per-card Listen do not prove those workflows have full parity.

### S197: Dynamic search

`catalog-search.ts` accepts the live catalogue. Explore composes text, topic, source-kind and language filters; removal removes the pack from available results.

`pack-discovery.test.ts` uses real parsed packs and public feed/search rules for qualified results, source-kind/language behavior and unchanged learning data. My second portability journey searches both packs, removes one, confirms its result disappears and opens the other unchanged. Existing bundled search tests supply starter regressions.

**Coverage limit:** My browser packs are both original Learning stories. Installed mixed-topic/source-kind combinations depend on rule tests and existing search regressions, not a separate mixed-kind browser journey.

### S198: Nondestructive update

`PackLifecycle.install` validates and rereads placement before publication, retains exact required historical snapshots, and deletes redundant old files only after confirmed replacement. Missing items require tombstones. Identical current content is reverified as a no-op; rollback and reused identity bytes reject.

`pack-lifecycle.test.ts` covers failed placement/publication/pruning, old-release preservation, eight revisions and proof retained after uninstall. `pack-history.spec.ts` supplies real old/current text and rollback/conflict rejection. The inspected stale receipt proves v2 assessment/release metadata while an unchanged reflection keeps its v1 association.

**Integration dependency:** The later S088 receipt establishes targeted private retirement recording and retry. Final whole-suite checks still need that version of the implementation. Public content and private metadata are separate commits, without cross-store crash atomicity.

### S199: Licensing and attribution

The parser uses the existing MIT/CC0-1.0 declaration allowlist. Installed packs remain separate data. Packs UI and PackCard show owner, license declaration and attribution; Story/Source use installed context. Manifest/file tests reject unsupported declarations. My two-pack journey checks the visible CC0 declaration on the owning qualified reader.

**Criteria covered:** Per-pack notices and ownership display; data remains separate from app code. **Limits:** CC BY-SA is an example in the task, not a supported license choice. A label or digest establishes no rights or publisher authority. S200 distribution-rights review, hosting and publication remain separate.

### S229: Language metadata and discovery

New manifests carry canonical language tags. Untagged legacy manifests preserve their previous shape/digest and use English fallback. File and manifest language must agree when both exist. Explore filters content language; feed prefers matching device base-language content when available.

`content-language.test.ts` checks tags and legacy shape. `pack-discovery.test.ts` checks Spanish preference, fallback, source hiding and available-only selection. [pack-language.spec.ts](../../tests/pack-language.spec.ts) uses `es-MX` browser language with English navigation, verifies matching installed feed content, removal/fallback, Explore composition and explicit All-languages reset when applying a saved search. The inspected `.expo/discovery-pack-green.log` reports 3/3 passing with installation.

**Criteria covered:** Manifest language; Explore filter; device-language feed default. **Limit:** Fixtures test routing, not translation quality. Spanish navigation remains an explicitly labelled AI draft.
