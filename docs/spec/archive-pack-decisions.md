# Archive and pack decisions

**Owner approval recorded 2026-11-30:** Cody accepted the proposed defaults in this document. Implementation and verification remain required; publication, expert/translation-quality claims and actual content retirement remain separate.

Prepared 2026-11-30 against `3179e44`. **Defaults approved by Cody on 2026-11-30.** The choices below are accepted policy; runtime implementation and acceptance evidence remain required. It reconciles [S088/S089/S090](swarm/content.md#s088), [S183](swarm/platform.md#s183) and [revision-archive.md](revision-archive.md), rather than treating S146's completed research as implementation approval.

## 1. Immutable editorial revisions

Use `{packId, kind, itemId, revision}`, with kind card/check/story and positive safe-integer revision. Reserve `noodlepip-starter` for bundled content. Preserve existing bundled string IDs and personal IDs in Library fields and routes. Encode external references as `pack:<packId>:<kind>:<itemId>`; validated slugs contain no colon. Decode explicitly, never guess ownership from a bare ID. Distinct packs may reuse local IDs; duplicate identities within one pack reject installation. Never select a collision by semver.

Assign revision 1 only to the initial indexed editorial bytes, never to legacy user associations. Canonical snapshots include every validated editorial field, citations, ordered options, answer/rationales, story membership and referenced media digests. Sort object keys recursively; preserve array order. A changed snapshot requires an increased item revision. Persist a release index and reject reused identities with different bytes. Check/story revisions are independent; recording a card revision does not identify its check. Personal editing retains its existing identity/version rules.

## 2. Bounded archive and private associations

Keep verified editorial snapshots in the bundle or pack storage, outside Library. Proposed limits are eight revisions per item and 8 MiB aggregate historical archive bytes per device, excluding current payloads already subject to platform caps. Updates must retain previously available history within those limits. Overflow rejects the update; changing the budget requires another decision. Uninstall deliberately removes that pack's archived editorial assets. A backup carries references, not original source copies. This replaces any reading of S089 that requires full snapshots inside portable state.

Add nullable `reflectionRevision` and `assessmentRevision` associations to each Review. Each known association carries the item revision and a digest of its canonical snapshot, so a restored reference cannot reconnect to different bytes merely because a revision number matches. The latter identifies the card displayed for the latest successfully saved recall assessment, not a new assessment-event log. Comprehension choices remain session-only; any future persisted result must pin both card and check revisions. Stories receive revisions without inventing private story history.

Migrate all existing associations to unknown, preserving text, dates, attempts and schedules. A new reflection records the displayed verified revision; editing an unknown reflection retains unknown unless the user explicitly confirms its association. Unchanged reflection text retains its association even during grading. Each successful grade records its displayed card revision independently. Pin displayed bytes, identities and opening stored values; recheck inside the queued mutation and preserve drafts on stale rejection.

## 3. Retirement, absence and reconnection

An explicit validated tombstone contains owning pack/card ID, last title, reason, retirement revision and optional pack-qualified replacement. Publish it without moving private references to the replacement. Missing items in an update require explicit tombstones; omission alone cannot mean retirement. This approves no actual retirements.

Resolve structured states: available, retired, not-installed, missing-item, missing-revision, incompatible and invalid-storage. An absent registry entry means not-installed; an installed pack lacking a referenced identity means missing-item. Neither invents retirement. An unverified backup label is display metadata, never evidence of original text or retirement.

Keep collections, reflections, dates and schedules in every unavailable state. Exclude unavailable/retired cards from grading and due queues through derived eligibility; preserve the user's separate paused flag. Reinstall reconnects exact identities, preserves due dates and can immediately reveal overdue reviews. Historical text resolves only by verified exact revision; current text cannot silently substitute. S090 offers Keep, Copy and confirmed Discard, without rescheduling. S150 exports selected public revision/citation context only.

## 4. Pack lifecycle and conflicts

An already active identical pack ID/version/digest is a verified no-op. Reinstalling identical known content restores assets and reconnects references without private-state writes. Same ID/version with different digest rejects. A newer version needs explicit update; older versions reject until a separate rollback policy exists. Across versions, reused item/revision pairs must match indexed bytes. Preserve a compact version/digest identity ledger and retained item/revision digest index after uninstall; reject conflicting known versions or revision bytes. Count retained indexes within the 8 MiB historical budget. Uninstall removes text assets, not the proof needed to detect known identity reuse. Hashes prove integrity, not publisher authority.

The installer must combine payload compatibility, revision/tombstone checks and verified placement before registry publication. Existing [registry](pack-registry-contract.md), [download](pack-download-contract.md) and [cancellation](pack-cancellation-contract.md) APIs do not implement activation or uninstall. Commit removal metadata before deleting assets; failed deletion reports retained bytes for retry. Keep old update assets until committed replacement is reread and required archive retention is satisfied. Serialize lifecycle writers; do not claim cross-store crash atomicity.

S196 resolves identities; S197 indexes available current content only. S191â€“199 require real lifecycle journeys and per-pack attribution under the existing MIT/CC0 allowlist. Local-file installation is an implementation option requiring equivalent validation. No host, origin or publisher is approved here. A disabled Install button or synthetic registry fixture cannot establish installation completion.

## 5. Portable bounds, restore and failures

At the proposal baseline, [Library](../../src/domain/library.ts) was schema 7, with 141 cards, 27 stories, 105 checks and a 546,799-unit cap. The older proposal's 116-card/216-review/551,965-unit arithmetic is stale. That baseline allowed 241 reviews including 100 personal cards.

Propose at most 100 distinct external card references and 100 pack-version ledger entries. Store titles up to 120 units, reasons up to 1,000, and pack version/digest references, never arbitrary payloads. Accept these count limits now; leave the numeric future schema cap unresolved until one schema owner measures worst-case default migration and serialized metadata. Preserve all legacy raw/canonical bounds, the 2 MB backup limits and existing recovery-row guards. Reject overflow before writes without pruning.

**Implemented measurement:** schema 11 uses a shared canonical ceiling of 597,250 UTF-16 units. The calculation preserves the prior 549,831 ceiling, adds 52 units for each of 266 migrated reviews, 55 for empty metadata arrays, and 202 for both compact associations on each of 166 bundled cards. Optional external metadata shares this ceiling; maximum count and per-field limits do not guarantee all maxima fit together. Existing-data/cap tests in [revision-library.test.ts](../../src/domain/revision-library.test.ts) verify rejection without pruning and preserve older raw/canonical limits, backup bounds and recovery guards.

Merge keeps the winning schedule's assessment revision. Merge reflections only with equal associations or one empty side; differing nonempty associations, including unknown versus known, reject before writes. Conflicting identity-ledger records also reject. Replace explicitly selects incoming portable state; neither mode installs packs or rewrites local registry state. Restored missing packs retain references and reconnect later.

**Completion-scope clarification, approved by Cody on 2026-11-30:** “Count engineering outcomes; keep phone release gate.” The 15 demonstrated engineering outcomes may be recorded complete toward 200/240 based on their rule/browser acceptance and pushed backups. Physical-phone lifecycle acceptance remains mandatory before release, with no device pass inferred. All rights, hosting, signing and publication gates remain unchanged.

Identical canonical changes write nothing and rotate no recovery. Publish only confirmed persistence; a thrown write may already have persisted bytes, so reload/reconcile before retry. Invalid reads preserve bytes and block mutations. Failure injection, migration/cap measurements and backup conflict journeys remain required for engineering completion. Physical-device lifecycle acceptance remains required before release under the explicit clarification above.
