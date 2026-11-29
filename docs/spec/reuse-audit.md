# Reuse audit

Specification input, 2026-11-28. Nothing was built or run. Not legal advice.

**Evidence:** **[V]** source or metadata read today at the pin; **[A]** carried from the 2026-11-28 prior audits; **[I]** inference. Defects come from source reading and were not reproduced.

## Reuse decision

- **Baseline finding:** at `63c8429`, no upstream code, content or asset was recorded in Noodlepip [V]. **Preview integration update:** `src/domain/lesson.ts` now translates selected Stash retry-queue behavior under MIT, with the pinned copyright and license in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md). No Stash learning content or unlicensed clone code/assets are included.
- **Only Stash offers licensed code.** It is Android Java: translate selected rules into TypeScript.
- **Sparks and the Expo clone have no license.** The clone is closest technically, but may only inform behaviour.
- **Start from Noodlepip**, add translated MIT rules and maintained libraries, and write original content.

## Pins and license scope

| Source                               | Pin [V]                                    | Scope                                                              |
| ------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------ |
| [Stash][stash]                       | `1787c668674620725e70e3251a63e0992f0aa1b5` | [MIT][mit], © 2026 safwanpp. Earlier release tags lack LICENSE [A] |
| [Sparks][sparks]                     | `b545b52182d68567b09aae94e94353bab48829db` | No license file; GitHub reports none                               |
| [Expo clone][clone], `books-library` | `d7f5cfa82a55fe695937d8bdb7c14224e5ad3f62` | No license file; GitHub reports none                               |
| Expo clone, `main`                   | `626e8557308822c6a05f9bce0a5e9ef43646cc44` | No license file                                                    |
| Noodlepip                            | `63c8429`                                  | [MIT](../../LICENSE), with Expo notice                             |

Reuse classes:

- **Adapt (MIT):** copy or translate Stash code. Keep its copyright and full permission notice in substantial portions; add `THIRD_PARTY_NOTICES.md` and pinned-source headers.
- **Behaviour:** restate the user need independently. Copy no code, text, assets, names or tuned weights. [Default copyright applies][nolicense]; written permission would change this.
- **Blocked:** do not bundle.

Content is separate. **Block Stash's TSVs:** 1,200 ideas came through a converter from an absent `deepstash-content.pdf`; the other 1,100 have uncertain authorship [A]. MIT on the repository does not establish those rights. Also withhold its icons (unverified), name and store text. Block Sparks' 72 ideas and the clone's summaries, audio, courses and bundled books through those repositories. Its [credits][credits] name third-party material under CC BY-SA, Arphic and MIT terms [V]; obtain anything needed upstream and audit it there.

**Deepstash** is a behaviour target only. Its [App Store listing][appstore] (34.1.0) advertises illustrated cards, personalised feeds, stashes with search, sharing and user ideas; Pro adds ad removal, audio, offline access and daily history [V]. **Update 2026-11-29:** a [version-history review](deepstash-parity-evidence-2026-11-29.md) found publisher evidence for optional quizzes and card flipping. Spaced-review scheduling and exact quiz mechanics remain unknown. Do not script access to Deepstash; prior audit found its terms prohibit it [A].

## Current baseline

36 original reads in three topics; search and topic filters; reader and prompt; read IDs; named collections; personal ideas; due-gated recall (1–120 days); validated backups with merge, replace and recovery; offline web cache [V: docs and selected source]. [Validation](../validation.md) reports 50 domain tests and 18 browser journeys, with no physical-device acceptance.

## Matrix

Effort is rough focused engineering days **[I]**: S ≤1, M 2–4, L 5–10, XL >10. It excludes content production, licensing and device acceptance.

| Module / gap                  | Useful mechanism                                                                                  | Class and plan                                                              | Known problems to avoid                                                                                                     | Effort; limits                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Catalog                       | Stash book → ten ideas                                                                            | Own schema with stable IDs and per-item provenance                          | Positional IDs remap progress; thin cards [A]                                                                               | M, plus ongoing editorial work                                       |
| Paged feed                    | Stash [`Feed`][feed]: snap, 1.2 s dwell, batches, end state                                       | **Adapt** rules; rewrite UI                                                 | Timer cancels only on drag, page change or detach. Hidden tabs, overlays or background can still count reads [V][I]         | M; `FlatList` viewability needs web/iOS proof; long text must scroll |
| Ranking, onboarding (missing) | Sparks affinity, novelty, [diversity][engine]; clone [reasons, “not interested”][cfeed]           | **Behaviour**; independent deterministic ranker                             | Sparks `skip` unwired; clone accepts a random source, so require stable ordering                                            | M–L; small catalog cannot validate relevance                         |
| Explore, reader               | Stash book progress and pages                                                                     | Extend existing screens; Stash rules may be adapted                         | Book model does not fit standalone essays                                                                                   | M                                                                    |
| Collections, history, share   | Stash saved/history; Sparks named stashes                                                         | Extend ours. Add rename, delete, collection search, share and dated history | No collection rename/delete function found; read state has no dates [V]                                                     | M; history requires migration; never invent dates                    |
| Lessons (missing)             | Stash [`SessionScreen`][session]: five cards, checks, wrong-answer requeue, first-attempt grading | **Adapt** queue; author lesson grouping                                     | Repeated lesson bonus; early review promotion; “locked” nodes open [A]                                                      | M                                                                    |
| Quizzes (missing)             | Stash [`Quiz`][quiz]: headline, true/false, blank, source                                         | **Adapt** selectively; prefer authored questions                            | Blank answers can leak in body; book quizzes include unread cards [A]. Title-recall questions poorly test understanding [I] | M code; authored questions extra                                     |
| Recall                        | Existing due gate; clone [SM-2-style][review]; optional [ts-fsrs][fsrs]                           | Keep ours until a measured need. Clone is behaviour only                    | Stash promotes undue items [V]; clone language lessons do too [A]; clone lowers ease on “again” [V]                         | S for policy; M for FSRS migration                                   |
| Goals, XP, achievements       | Stash formulas                                                                                    | **Adapt** only if wanted                                                    | Replay farming; Sparks streak ignores goal [V]; avoid punitive streaks                                                      | M                                                                    |
| Audio (missing)               | Clone card audio/system speech; Stash only has effects [A]                                        | **Behaviour**; use [`expo-speech`][speech] first                            | Clone MP3s are web-only; narration can fail on iPhone [A]; asset rights unclear                                             | M foreground speech; L–XL recorded/background audio, downloads       |
| Offline                       | Native bundle; existing precache; clone [service worker][sw]                                      | Keep ours; add verified content packs later                                 | Clone caches opaque remote responses [V]; avoid CDN-dependent core reading                                                  | S verify; L packs, integrity, quota, updates                         |
| Backup                        | Stash single JSON; clone includes books                                                           | Keep ours; behaviour only for attachments                                   | Stash clears state before field parsing [V]. Clone shallow validation [V], non-atomic restore [A]                           | S per small schema addition; legacy import deferred                  |
| EPUB/PDF, highlights          | Clone local library                                                                               | **Behaviour**; independently select audited parsers                         | Old PDF renderer, saved absolute paths, unawaited copies, EPUB font rejection [A]                                           | XL; separate security design                                         |
| Accounts, sync, social        | Clone Supabase accounts/family                                                                    | Defer; **behaviour** only                                                   | Failed reads can overwrite cloud data; silent upload and device conflicts [A]                                               | XL; privacy, moderation, revisions, deletion                         |

## Port constraints

- Android views, text spans, handlers and files need replacement.
- Stash schedules by local day; ours uses 24-hour offsets. Choose explicitly.
- **Our `markRead` creates an immediately due review** [V]. Lessons need a stated first-delay policy.
- The library has a 512,000-character cap. Event history or downloaded content needs a storage design, likely separate from AsyncStorage [I].
- JavaScript exports do not prove native audio, files, accessibility or offline behaviour.
- [Expo is MIT][expo]; audit each added dependency and its transitive notices. `ts-fsrs` 6.0.1, inspected at `40d4683`, declares that version and its repository is MIT [V]; code was not audited.

## Avoid restarting

1. Retain persistence, migrations, backup, recall and tests.
2. Capture Stash session behaviour as examples, then deliberately correct defects in acceptance tests.
3. Translate small rules into `src/domain`; connect existing Expo screens. Label this **MIT-derived translation**, not direct component reuse.
4. Add maintained platform modules only when a slice needs them.
5. For unlicensed behaviour, hand implementers requirements, not source. Because auditors read it, **do not call this a formal clean-room process**.

## Optional mechanism experiment after approval

An isolated experiment could translate Stash's retry queue over five sample ideas with authored checks. It would establish whether that small mechanism is worth adapting. It is not the product preview or a substitute for its feed, book/article stories, sources and variety. Run it only after the [S0 approval and S1 reuse gates](../product-spec.md#12-delivery-sequence-and-review-gates). Its in-memory constraints below apply only to the experiment, not the required resumable product.

- Include MIT notice; record new question provenance.
- Keep session state in memory; reuse persisted read IDs. No schema change, XP, ranking, audio or new dependency.
- Reads enter existing recall (immediately due today; see question 3). Lesson answers never grade or advance it. Leaving preserves saved reads only.
- Failed saves remain retryable; replay awards nothing; large text and offline web work.
- If completion or next-day eligibility must persist, include a migration and existing-data tests; the no-schema constraint then goes.

## Questions for the owner

1. Does “alternative” require every advertised Pro feature, plus quizzes and recall? Which can follow later?
2. Who writes and reviews content and questions, at what scale? Are separately licensed CC works acceptable?
3. Should newly read ideas become reviewable immediately, after 24 hours, or next calendar day?
4. Is foreground system speech sufficient initially, or are recorded and background audio required?
5. Is iPhone first, and which web/Android gaps are acceptable?
6. Should the draft [licensing requests](licensing-requests.md) be posted? No contact has been made.

## Objections and uncertainties

- “Best” is untestable without chosen measures: content quality, usability, recall, offline reliability and accessibility.
- “MIT replacements” currently means one audited Android app, not interchangeable modules. No wider search was done.
- Noodlepip's essays are AI-assisted; enforceability was not assessed.
- Source checks were targeted. Findings marked [A] were not rechecked; no upstream defect or Deepstash signed-in behaviour was runtime-tested.

[stash]: https://github.com/safwanpp/stash/tree/1787c668674620725e70e3251a63e0992f0aa1b5
[mit]: https://github.com/safwanpp/stash/blob/1787c668674620725e70e3251a63e0992f0aa1b5/LICENSE
[feed]: https://github.com/safwanpp/stash/blob/1787c668674620725e70e3251a63e0992f0aa1b5/app/src/main/java/app/stash/Feed.java
[session]: https://github.com/safwanpp/stash/blob/1787c668674620725e70e3251a63e0992f0aa1b5/app/src/main/java/app/stash/SessionScreen.java
[quiz]: https://github.com/safwanpp/stash/blob/1787c668674620725e70e3251a63e0992f0aa1b5/app/src/main/java/app/stash/Quiz.java
[sparks]: https://github.com/tauheednabil-TAN/sparks-/tree/b545b52182d68567b09aae94e94353bab48829db
[engine]: https://github.com/tauheednabil-TAN/sparks-/blob/b545b52182d68567b09aae94e94353bab48829db/lib/engine.ts
[clone]: https://github.com/MehdiBerrekkal/deepstash-clone/tree/d7f5cfa82a55fe695937d8bdb7c14224e5ad3f62
[cfeed]: https://github.com/MehdiBerrekkal/deepstash-clone/blob/d7f5cfa82a55fe695937d8bdb7c14224e5ad3f62/src/lib/feed.ts
[review]: https://github.com/MehdiBerrekkal/deepstash-clone/blob/d7f5cfa82a55fe695937d8bdb7c14224e5ad3f62/src/lib/review.ts
[sw]: https://github.com/MehdiBerrekkal/deepstash-clone/blob/d7f5cfa82a55fe695937d8bdb7c14224e5ad3f62/scripts/sw-template.js
[credits]: https://github.com/MehdiBerrekkal/deepstash-clone/blob/d7f5cfa82a55fe695937d8bdb7c14224e5ad3f62/src/app/learn/credits.tsx
[nolicense]: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository
[appstore]: https://apps.apple.com/us/app/deepstash-smarter-every-day/id1445023295
[fsrs]: https://github.com/open-spaced-repetition/ts-fsrs/tree/40d46835e2b96d1e92c097d5f21342ff56605f26
[speech]: https://docs.expo.dev/versions/v58.0.0/sdk/speech/
[expo]: https://github.com/expo/expo/blob/572d2607907d3b5d9630d1d60333240e2462a240/LICENSE
