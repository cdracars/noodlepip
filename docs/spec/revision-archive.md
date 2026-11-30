# Bounded immutable revision archive

Status: **reviewed design proposal (S146).** No implementation approval or schema change is implied; prepared after the v0.14 runtime checkpoint. No code, schema, backup format, dependency or storage change. **[proposed default]** marks my recommendations. **[owner decision]** marks choices Cody must make.

## Evidence (measured 2026-11-29)

- Cards (`src/domain/catalog.ts`) have no revision. `seedCorrections` is empty.
- Reflections live on `Review.reflection` (`src/domain/library.ts`). Normal recall edits use `gradeReview` (`src/domain/reviews.ts:36-109`), which also changes the schedule. Imports and merge can carry or combine reflection values too.
- Catalog has 116 ideas (`ideaIds.size`). Personal ideas are capped at 100 (`personalIdeaLimit`). `parseLibrary` requires `reviews.length <= knownIds.size`, so a library has at most 216 reviews.
- **Existing restore limit.** All 116 catalog reviews at 4,000 characters is 483,155 units. Restoring a different same-size backup through the real `LibraryStore` fails the 900,000-character recovery guard (`storage.ts:93`), with active bytes unchanged. This is a combined-history example, not a universal 450,000-unit limit: acceptance depends on current, incoming and retained recovery text, JSON escaping and UTF-8 size. Revisions neither cause nor fix this guard.

## Future schema size headroom (rebased 2026-11-30)

Schema 7 is now used by the separately approved local description, pin and pause controls; it does not implement this proposal. A future revision migration would need its own version and approval.

- Proposed field: `Review.reflectionRevision: number | null`; an empty reflection has `null`.
- Default delta remains 26 UTF-16 units per review. At today's 216-review bound, a proposed future cap would be current 546,349 + 5,616 = **551,965** units. Re-measure against the shipping catalog and canonical representation before approval.
- Preserve v7's 546,349 bound and all earlier raw/canonical bounds; the recovery guard is unchanged. No revision field or migration is implemented.

## Revision identity

- `{ cardId, revision }`, where `revision` is a positive safe integer assigned once per shipped text and never reused.
- Equality is exact canonical text: UTF-8 JSON of `title`, `topic`, `body` and `prompt` in fixed key order. No hash, so no dependency.

## Archive release rules

- The original archive is bundled and append-only. **[proposed default]** At most 8 revisions per card. A ninth requires a recorded budget-review release that raises the cap or names a removal. Nothing is deleted silently, and the archive is not described as unbounded.
- Lookup key is `(cardId, revision)`. The build rejects duplicate pairs, including identical bytes.
- A committed release index holds each shipped pair's canonical text. A test asserts that the bundle matches every indexed pair byte for byte and only appends new pairs.
- A backup's `{cardId, revision}` is an untrusted reference, not a verified snapshot. It resolves only against the running build's index; otherwise it shows `stale-missing`.

## Reflection is a private annotation

- The reflection is the user's text, not a copy of the catalog original.
- The UI pins the complete displayed card text and revision, plus the expected stored reflection and its revision. The queued update rechecks these pins against the current or verified archived text and the stored row, retaining existing content/schedule guards (`reviews.ts:74-85`). A mismatch rejects and keeps the draft.
- New non-empty text saves with the displayed revision. It never takes the current catalog revision just because one exists. A stale view keeps its archived revision.
- Legacy `null` stays `null` on edit. **[proposed default]** An explicit "written against this text" control may attach the current revision. That is a user action, never automatic.
- Grading with unchanged or empty text leaves `reflectionRevision` alone.

## Write, failure and no-op semantics

- Reads precede writes. `update()` reads the journal (`storage.ts:169`), then writes the active key (`:179`). A restore writes the journal (`:269`), then the active key (`:270`).
- `enqueue` (`:189-196`) serializes calls within one store instance. It is not a cross-window lock. The checks at `:163` and `:230` are read-then-write, so a gap remains.
- **A failed adapter write does not mean unchanged bytes.** The adapter may have persisted before throwing. A rejected active write does not publish its candidate; a reload reconciles physical bytes. A failed optional commit-marker fold after a confirmed active write can still publish success, as the current restore code intends. In a restore, `resolveRecovery` (`:58-65`) picks the recovery copy from the journal's `targetRaw`. A failed `update()` writes no such journal.
- Candidates over a cap are rejected by `parseLibrary` before any write.
- Restore already skips identical canonical JSON (`storage.ts:256-257`). A reflection-only save is proposed to skip unchanged text/revision before calling update; current `LibraryStore.update` does not provide that no-op shortcut. Grading still persists a changed schedule even when reflection text is unchanged.

## Merge rule (`src/domain/backup.ts:120-136`)

The schedule row still follows `lastReviewedAt`. Reflection text and revision merge separately:

- Both empty: keep local, revision `null`.
- One empty: take the non-empty text and its revision. The schedule is unchanged.
- Both non-empty, same revision: combine with `mergeReflections` (`backup.ts:66-76`). The 4,000 limit still applies.
- Both non-empty, different revisions, including `null` against a number: reject with `reflection-revision-conflict`. Nothing is written.

## Worked journeys

1. **Correction, archive available.** The card is at revision 2; the reflection was saved at revision 1. Opening writes nothing. _Keep_ writes nothing. _Discard_ asks first and changes no review date.
2. **Legacy reflection.** It shows "revision not recorded" with the current text. Nothing is inferred.
3. **Save at cap.** An edit would exceed the future approved cap (currently proposed 551,965 units). `parseLibrary` rejects it before any write.
4. **Restore at the existing guard.** The 483,155-unit case fails with active bytes unchanged and no recovery key written.
5. **Conflicting merge.** Revision 1 against revision 2 on one card is rejected with no write.
6. **Unindexed reference.** It shows `stale-missing`, keeps its text, and invents no old text.

## Blocked and open

- **S089 is not unlocked.** It is `gated:decision` and depends on S088 (gated) and S146. The unsafe automatic revision-1 migration clause was amended to preserve unknown provenance. This proposal covers reflection associations only; broader card/check/story and assessment revision metadata must be reconciled before implementation.
- S088 stays gated. No retirement is assumed.
- `update()` with a large changed value is not measured; that path is by code reading only.

## Owner decisions

1. Accept the 8-revision archive budget, or require library-held snapshots?
2. Approve `reflectionRevision` in a future schema, and reconcile S089's wording.
3. For a conflicting merge, reject (proposed), or keep both as `null`?
