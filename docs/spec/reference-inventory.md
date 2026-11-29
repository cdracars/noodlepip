# Reference inventory and observation gaps

Status: draft for approval before interface implementation. Evidence date: 2026-11-28.

Update, 2026-11-29: the [new first-party evidence review](deepstash-parity-evidence-2026-11-29.md) supersedes earlier uncertainty about optional quizzes and card flipping. Apple release notes describe both, plus scanning and reading progress. Video-derived source ideas are established; built-in video playback and variable-driven simulations remain unverified. Cody explicitly selected original explainers plus curated source-video playback for Noodlepip, independently of that remaining reference uncertainty.

This records what we know, what we inferred and what we are proposing. It is not a completed reverse-engineering walkthrough. Existing audits and publisher descriptions cannot establish every signed-in interaction. The [product specification](../product-spec.md) requires Cody to accept remaining unknowns or authorize additional observation before implementation.

## Evidence levels

- Publisher-described: claimed in an official listing. Useful for capability scope, not proof of interaction details.
- Source-observed: found in a pinned repository or earlier public sample audit. This does not prove runtime behavior.
- Runtime-observed: demonstrated on an installed app or recorded interactive session. No complete Deepstash session is recorded in this project.
- Proposed: a Noodlepip design or improvement requiring approval.

## Experience inventory

| Area               | Established evidence                                            | Missing observation                                                                   | Proposed Noodlepip decision                                                                                      |
| ------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| First launch       | Publisher describes topic personalization                       | Actual screen order, skips, account/paywall prompts and permission timing             | Skippable interests, immediate sample, no mandatory account                                                      |
| Home/feed          | Publisher describes short visual recommendations                | Exact scrolling/paging, card density, actions, session refresh and scroll restoration | One-card vertical discovery with explicit Next/Previous                                                          |
| Card anatomy       | Earlier public sample audit found multi-paragraph book insights | Current installed typography, artwork ratio, flipping, truncation and expansion       | Useful short explanation plus source, optional art and expanded context                                          |
| Books and stories  | Earlier source audit identified book pages and collections      | Current order, related suggestions, resume, book-wide save and completion semantics   | Explicit ordered stories and source pages                                                                        |
| Save/collections   | Publisher describes saving and organizing                       | One-tap default, picker, rename/delete, search, undo and duplicate behavior           | One-tap save plus editable multi-collection membership                                                           |
| Personalization    | Publisher describes topics and reading/saving signals           | Weighting, feedback controls, exploration and cold-start details                      | Independent explainable local ranking and stable session queue                                                   |
| Search             | Publisher describes retrieval of saved ideas                    | Global search, ranking, filters, result navigation and offline behavior               | Catalog and personal search with source/topic filters                                                            |
| Listening          | Publisher describes paid audio                                  | Voice quality, speeds, background/lock-screen behavior, downloads and interruptions   | Choose narration mode and verify native policy separately                                                        |
| Offline            | Publisher describes downloads                                   | Included data, expiry, pack sizes, partial downloads and eviction behavior            | Versioned text packs, explicit offline status and safe interruption handling                                     |
| History/progress   | Publisher describes reading history                             | Whether exposure, completion, timestamps and goals are distinct                       | Explicit event meanings, resume and optional session target                                                      |
| Creation/sharing   | Publisher describes creating and sharing ideas                  | Exact composer, public/private defaults, share export and attribution                 | Private-first creation; previewed outbound sharing; hosted publication later                                     |
| Recall/quizzes     | Apple version 32.8.0 describes optional quizzes                 | Exact question formats, grading, retry and any spaced-review behavior                 | Authored checks support reference capability; our due-based recall and simulations have independent requirements |
| Accounts/community | Prior audit described community and contributor concepts        | Current profiles, follows, moderation, sync and deletion flows                        | Later separately approved hosted layer                                                                           |

## Required reference deliverable before interface implementation

For every interaction selected for close parity, record the screen/state, entry point, user action, visible outcome, navigation/back behavior, error/offline state, evidence date and relevant app version. Capture screenshots or recordings only through permitted access and authorized use. Do not collect or republish a dataset of protected idea content.

A hands-on walkthrough should cover new and returning users, a source story, save/retrieve, feedback, listening, offline and any paid-only capability the approved scope requires. If access or permission is unavailable, mark the gap. Cody can approve the independently designed behavior explicitly instead of requiring exact reproduction. Do not turn an unknown into an implied match.

Implementation tasks must cite either an observed reference entry or an approved Noodlepip requirement. Exact visual copying, source scraping and undocumented backend reconstruction are not required to fulfill the intended learning jobs.

## Reuse observation

Stash's snap feed and lesson retry queue are source-observed in the [reuse audit](reuse-audit.md). Sparks' local affinity/diversity and the Expo clone's explainable feed/source organization are also source-observed. They supply concrete mechanisms and failure cases; their interaction details remain distinct from verified Deepstash behavior. Their licensing permissions are assessed separately from their usefulness as references.

## Sources

- [Deepstash official Apple listing](https://apps.apple.com/us/app/deepstash-smarter-every-day/id1445023295).
- [Deepstash official Google Play listing](https://play.google.com/store/apps/details?id=com.deepstash).
- [Pinned repository and module references](reuse-audit.md).
- [Council experience synthesis](experience-proposal.md). Its proposed gestures and quantities are design input, not runtime observations.
