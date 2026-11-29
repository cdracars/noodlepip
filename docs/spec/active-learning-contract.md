# Active learning and continuity, version 0.7

Baseline `f41bc9f` (0.6), 2026-11-29. User authorized implementing Antigravity's findings without another approval round. Its review was static source inspection, not runtime or device evidence. Reproduce findings before claiming fixes.

## Accepted scope

1. Add thirty original authored comprehension checks: one per card in the six sourced stories, with plausible choices, a grounded explanation, concise takeaway and citation. Keep content rights separate from source rights.
2. Offer an accessible card-back quick check in feed and story; hide the reading body while answering. Add authored story practice reachable from any sourced card or source overview, using the MIT-derived retry queue. Existing self-assessed reflection practice remains available. Quiz answers never change learning or review schedules automatically. A recap offers a separate explicit atomic learning action, with the existing 24-hour first delay, failure preservation and retry.
3. Rebuild the mounted feed after reset or a committed restore; preserve frozen queues on ordinary save/exposure. Preferences govern opening recommendations before media-format variety, and seen unlearned cards rank before learned cards. All three labs stay reachable through explicit Try entries and companion links.
4. Connect active story cards to their videos/labs, unify exact-card story links across catalog/library/history, add feed source and share actions, and distinguish explicit learned progress from reading position. Improve Explore continuation and availability labels. Stop speech on every non-active app transition and protect practice drafts on modal close requests.

## Interfaces and ownership

The checks module exports `ComprehensionCheck`, `checks`, `checkForIdea`, `checksForStory`, and `evaluateCheck`. Each check includes `id`, `ideaId`, `takeaway`, `prompt`, `options` (`id`, `label`), `correctOptionId`, `explanation`, `sourceLabel` and `sourceUrl`.

`IdeaCheck({check,dark?,onAnswered?,allowRetry?})` handles one optional question. `AuthoredPractice({storyId,onClose?})` and `/practice?id=` handle a story queue. `learnPracticedIdeas(library,ids,now)` applies explicit learning atomically through LibraryStore. Temporary quiz answers are not persisted and do not imply mastery.

Discovery may add an ephemeral `Snapshot.baselineRevision` to invalidate a mounted session after a successful changed baseline load/restore. It is not a library field and is not exported. Failed/no-op operations must not invalidate drafts or claim success. Library schema remains version 4; there are no new dependencies or hosted services.

Owners: authored catalog and provenance; check/practice UI and learning helper; discovery/store invalidation; parent reader/feed/Explore integration and coordinated validation. Do not run competing builds or write another owner's files.

## Acceptance and limits

Use the user-approved seams: public learning/discovery rules, LibraryStore save/restore and real app journeys. Run vertical RED→GREEN cycles, including invalid choices, no automatic learning, retry queues, explicit batch-learning failure/retry, interests versus media, restored/reset mounted sessions, exact-card continuity, protected close and offline checks. Parent runs one coordinated production browser suite, strict TypeScript/lint/domain checks and native exports.

This milestone advances active comprehension and continuity. It does not expand the 66-card catalog, establish learning outcomes or full parity, prove physical iPhone/VoiceOver/Dynamic Type behavior, add dated daily history, selective packs, recorded audio queues, scanning, localization or sync. Those remain in the parity ledger.
