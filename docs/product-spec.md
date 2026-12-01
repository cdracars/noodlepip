# Noodlepip product specification

# Interim content decision - 2026-11-30

Cody approved a development target of at least 200 cards, 40 coherent stories, all eight topics and 15 book-based stories. Prepare one 25-card batch at a time with a weekly review checkpoint. This is separate from the 200-of-240 task campaign. It does not adopt the proposed 300-card/50-story public-launch bar, appoint experts or promise publication timing. The five-work Release D mix and revised James attention sample are approved; factual review and public distribution remain separate.

Status: recommended defaults authorized for a testable S1/S2 preview by Cody's 2026-11-28 instruction, "Swarm till testable." Public-launch and hosted-service decisions remain proposals. Unverified reference behavior remains unverified.

Amendment, 2026-11-29: Cody explicitly requested videos and interactives, then selected both original explainers and source videos. The text-first D1 default is superseded by the [Read/Watch/Try milestone](spec/multimedia-preview-contract.md). Track actual delivery and remaining work in the [parity ledger](spec/parity-ledger.md); small narration improvements do not stand in for this product scope.

Execution amendment, 2026-11-29: the [remaining-work swarm backlog](spec/swarm/README.md) decomposes gaps after v0.8 into small assignments with dependencies and gates. It preserves this specification as the product authority and does not imply approval of hosted services or public-launch decisions. The [parity ledger](spec/parity-ledger.md) records current implementation.

Date: 2026-11-28. Existing application baseline: [`63c8429`](https://github.com/cdracars/noodlepip/tree/63c8429b018b18d09c4ad2c4aee8167a15991b48), version 0.3.0.

This document defines the intended product. It does not describe capabilities already delivered. Requirements marked proposed become implementation commitments only after review. The [acceptance checklist](spec/acceptance.md) defines how delivery will be judged. Council appendices provide a [reuse audit](spec/reuse-audit.md) and an [experience proposal](spec/experience-proposal.md); this specification takes precedence where proposals differ.

## 1. Product decision

Cody wants an open-source, MIT-licensed alternative to Deepstash, built from the best reusable parts of the previously investigated projects, then improved. Its everyday job is to replace a few minutes of social scrolling with interesting microlearning. Reverse engineering means recording observable capabilities and behavior, identifying reusable licensed implementations, and implementing the agreed experience under Noodlepip's own identity.

Opening Noodlepip must immediately offer an interesting idea. A person should be able to keep exploring with one thumb, understand a short lesson, find its source, save it, and remember it later. A searchable essay library and a personal editor support that experience. They do not define the home screen.

The ambition is the best MIT Deepstash alternative. We will judge progress against named capabilities, content quality, native usability, accessibility and data ownership. We will not claim overall superiority based on a test count or a smaller feature list.

### Proposed defaults requiring review

| Decision          | Recommended default                                                                                          | Reason and consequence                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core medium       | Reading, original short explainers, curated source-video players and manipulable lessons; optional narration | Multimedia was explicitly selected on 2026-11-29. Original assets are bundled; third-party source players are clearly online and retain publisher terms. No hosted video service is implied. |
| Primary target    | iPhone first, shared Android and web clients                                                                 | Continues the existing Expo investment. Native acceptance still requires an actual iPhone.                                                                                                   |
| Learning material | Book and article insights plus broad factual mini-series                                                     | Keeps the Deepstash reference while avoiding a feed made entirely of productivity advice.                                                                                                    |
| Access            | Full local learning loop without an account, ads or mandatory paid service                                   | Keeps the open-source version independently usable and forkable.                                                                                                                             |
| Personalization   | Explicit interests and explainable local signals                                                             | Does not depend on a proprietary recommendation server.                                                                                                                                      |
| Social features   | Local creation and outbound sharing first; hosted community later                                            | A publishing network needs accounts, moderation, abuse handling and operating costs.                                                                                                         |
| License           | MIT for our code and original editorial contributions; separately identified third-party terms               | An MIT repository cannot erase the licenses of its dependencies or source material.                                                                                                          |

These are proposals, not assumptions silently approved by this document. The open decisions in section 14 must be resolved before the corresponding work starts.

## 2. What we are reconstructing

The [official Deepstash App Store description](https://apps.apple.com/us/app/deepstash-smarter-every-day/id1445023295) describes visual short idea cards, book and other source material, topic-based recommendations, saved collections, personal idea creation and sharing. It lists narration, offline downloads and extended reading history among Pro capabilities. These are reference capabilities described by the publisher, not a signed-in hands-on verification.

The earlier audits found conflicting scale claims, so catalog size and pricing are not acceptance targets. We have not recorded a complete current onboarding, paid-state or signed-in walkthrough. The [reference inventory](spec/reference-inventory.md) separates publisher descriptions, prior source observations and unverified interactions. Before interface implementation, Cody must accept that inventory and the remaining unknowns, or authorize the additional walkthrough needed to resolve them. Vertical paging is a proposed Noodlepip interaction, not an assertion that we verified Deepstash uses the identical gesture.

| Reference capability      | Noodlepip requirement                                      | Existing v0.3 baseline                            |
| ------------------------- | ---------------------------------------------------------- | ------------------------------------------------- |
| Visual idea discovery     | Card-first For You feed with immediate useful content      | Missing; home is a list of essays                 |
| Connected source insights | Source pages and ordered multi-card stories                | Missing; ideas are standalone                     |
| Relevant recommendations  | Selectable interests, feedback, diversity and explanations | Missing; topic filter only                        |
| Save and organize         | One-tap save, named collections, search and private notes  | Collections and search exist                      |
| Continue learning         | Reading history, resume point, optional daily target       | Read flags exist; session/history model missing   |
| Learn by listening        | Clear narration controls and downloads where supported     | Missing                                           |
| Create and share          | Private personal ideas, explicit outbound share            | Personal editor exists; public sharing missing    |
| Offline access            | Bundled starter pack and deliberate pack downloads         | Basic web cache exists; native acceptance pending |
| Return and remember       | Useful recall and knowledge checks                         | Due-based written recall exists                   |
| Fresh material            | Reviewed, versioned content releases                       | 36 original practical essays only                 |

Recall and local-first operation are proposed improvements, not claims about missing features in every version of Deepstash. Community publishing and sync belong to full-product planning even though they are later delivery stages.

## 3. Reuse before new implementation

The three audited repositories are starting references with different reuse permissions. Only one had a verified MIT license at its audited revision.

| Project and audited revision                                                                                                                                       | What we use as a starting point                                                                       | Direct reuse decision                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`safwanpp/stash`, `1787c668`](https://github.com/safwanpp/stash/tree/1787c668674620725e70e3251a63e0992f0aa1b5)                                                    | Offline learning loop, lesson progression, quiz types and compact distribution                        | MIT code is a candidate for adaptation with its notice. Its Android Java UI cannot be dropped into Expo. Exclude early review promotion, passive read timers and farmable lesson bonuses. Its review ladder does not replace our due gate. |
| [`tauheednabil-TAN/sparks-`, `b545b521`](https://github.com/tauheednabil-TAN/sparks-/tree/b545b52182d68567b09aae94e94353bab48829db)                                | Onboarding, short decks, mobile navigation, topic affinity, novelty and diversity                     | No license at the audited revision. Describe functional behavior and implement independently unless a suitable grant is obtained.                                                                                                          |
| [`MehdiBerrekkal/deepstash-clone`, `books-library` at `d7f5cfa8`](https://github.com/MehdiBerrekkal/deepstash-clone/tree/d7f5cfa82a55fe695937d8bdb7c14224e5ad3f62) | Cross-platform source/story organization, explainable feed, offline packs, listening and resume flows | No license at the audited revision. Behavioral reference only unless the owner grants suitable terms. Assets and content need their own verification.                                                                                      |
| Noodlepip v0.3.0                                                                                                                                                   | Persistence, migration, backups, collections, private drafts, recall and offline web infrastructure   | Keep the tested foundation. Rework presentation and expand the domain without discarding user data.                                                                                                                                        |

For each subsystem, implementation starts with a short reuse record: upstream revision and file, observed behavior, license, defects, selected adaptation or independent implementation, and its acceptance test. New implementation is justified where native architecture, correctness or permissions require it. We will not describe a similar-looking screen as copied MIT code when no code was reused.

No-license repositories remain useful references. We can open licensing issues and reconsider direct reuse if the owner publishes suitable terms. [Prepared requests](spec/licensing-requests.md) cover code, data, images and audio separately. They are drafts, not posted issues. A new grant must be attached to the actual revision and scope used; informal permission or a repository label alone does not establish rights to every bundled resource.

## 4. Primary journeys and navigation

The following labels describe the proposed information architecture. Visual design may refine names without changing the jobs.

| Destination          | Primary job                                  | Secondary actions                                            |
| -------------------- | -------------------------------------------- | ------------------------------------------------------------ |
| For You              | Discover and consume short idea cards        | Interests, feedback, save, source, share, listening          |
| Explore              | Find topics, books, articles and mini-series | Search, previews, related sources, offline packs             |
| My Stashes           | Retrieve and organize saved ideas            | Collections, private writing, export                         |
| Review               | Recall learned or deliberately queued ideas  | Knowledge checks, reflections, schedule                      |
| Profile and settings | Control interests, appearance and data       | History, downloads, accessibility, backups, optional account |

For You is the default. Review remains a destination rather than interrupting every discovery card. Writing and backup controls must be reachable without dominating discovery. A compact four-tab layout may place settings behind the profile button. The visual review must settle this before coding navigation.

### First launch

1. Show one sentence about learning through short ideas and a visible Start exploring action.
2. Offer interest selection across broad topics with a skip option. Do not require an account, notification grant or subscription decision.
3. Open a complete card, not a dashboard or empty collection. Explain the next-card gesture once, with a visible button alternative.
4. Let the person read and save immediately. Offer more onboarding only when it helps a chosen action.

Returning users resume their current card or an explicit fresh session. Closing or backgrounding the app must not erase drafts, move the feed unexpectedly or manufacture completed learning.

### A five-minute session

The person reads a hook, consumes a complete idea, swipes or chooses Next, saves a useful card, opens an interesting source's story, and finishes with a small recap. The recap distinguishes ideas encountered, deliberately marked learned, saved and recalled. It offers stop, continue or review. It never invents new content after the catalog ends.

Session size is adjustable. The proposed initial target is five cards, not a time-enforced lock. Choosing Continue extends the session. Streaks, if added later, are optional progress displays without loss threats or notification pressure.

## 5. Card and story experience

### Card anatomy

Every editorial card has a specific hook, a useful explanation, a clear source/context label, a topic, and an optional visual. A typical body is 40 to 100 words. A card teaches one idea with an example or a limitation. It must make sense without opening a separate essay. The title alone is not the lesson.

Primary actions are Save, Next and source/story access. More actions contain Less like this, Share, Report a content problem and Add to review. Save gives immediate feedback only after local persistence succeeds. Saved ideas can belong to more than one collection. Personal cards are labeled private and do not enter other people's feeds.

Artwork must communicate or support the idea. It must not turn cards into large empty posters with a sentence beneath them. Text remains real selectable, scalable text. Images have useful alternatives, and generated artwork is identified in provenance. The theme, typography and illustration system are original Noodlepip design work.

### Gestures and accessibility

Vertical movement advances between independent discovery cards. Opening a story enters a distinct ordered reader with visible progress, an explicit next action and Back to feed. The visual prototype must test any horizontal deck gesture for conflict with system back navigation; no action may require discovering an unlabeled gesture.

Cards fit a normal phone viewport without hiding controls. Small screens, landscape and enlarged text use readable internal scrolling or an expanded reader rather than clipped text. Screen-reader order is topic, hook, body, source and actions. Keyboard, VoiceOver and reduced-motion users receive equivalent navigation. Swipe must not silently grade, like, save or mark a card learned.

### Stories and sources

A story groups roughly four to eight connected cards around one book, article or original mini-series. Its page shows the author or publisher, editorial author, source link, topics, reading estimate, available narration and download state. Book identity is distinct from permission to reproduce its cover or text. Source excerpts and independent summaries have separate provenance records.

The person can continue in order, save individual cards or the whole story, resume later, and reach the cited source. Related suggestions follow completion. A practical essay can remain available as a deeper read; splitting it into cards requires editorial review rather than an automatic sentence chop.

## 6. Discovery and personalization

The first version uses explicit interests, saves, deliberate completions, dismissals and recent exposure. Repeated view time alone does not mean understanding or approval. Rapid swipes are not an implicit dislike. A topic can be hidden, restored, favored or reset. Personal writing stays out of editorial recommendations unless the person explicitly chooses a personal-only feed.

Rank candidate cards for interest relevance, unseen content, editorial quality and topic/source diversity. Include exploration beyond selected interests. The exact weights are an implementation experiment, not a claim borrowed from another app. Preserve a stable session queue so saving a card does not reorder the card under the person's finger. New preferences affect subsequent candidates or an explicit refresh.

Where enough content exists, a ten-card diversity test window includes at least three topics and does not repeat a source more than twice consecutively. The default session remains five cards. Topic-specific browsing is exempt. Explanations such as Because you selected science identify actual inputs. Clear history or Reset recommendations explains which data will be removed and leaves saved collections intact unless separately requested.

All ranking runs locally initially. The app exposes the signals it stores and includes them in portable backups. A larger library needs indexed search and content packs; a service is not required just to shuffle bundled cards.

## 7. Learning, recall and progress

Discovery remains enjoyable without compulsory testing. A person can choose a short check after a story or send an idea to review. Questions must test an actual concept, include a supported explanation, and avoid answers leaked by formatting or unrelated distractors. Initial question types are authored multiple choice and self-assessed recall; other Stash-style types require content-specific validation.

Viewing, saving, reading, completing a story and recalling are different events. Marking learned is an explicit action. Existing read flags migrate without being converted into invented historical events or quiz successes. Already scheduled reviews remain due-based; opening or repeating a lesson early must not promote the interval. Duplicate submissions count once.

Proposed first-review policy: newly learned ideas enter scheduled recall after 24 elapsed hours. An optional immediate knowledge check is practice and does not promote the spaced-review schedule. Existing schedules keep their stored due dates; migration does not invent first-read times. This differs from v0.3, which makes a newly read idea immediately due, and requires approval under D9 before implementation.

Existing reflections remain private and attached to the right content version. An editorial correction must not silently attach an old answer to a changed claim. Editing a personal idea retains its draft protections. Progress displays counts and dates with clear meanings; optional XP cannot be farmed by repeated completion of the same event. Deepstash optional quizzes now have publisher evidence in the [updated inventory](spec/deepstash-parity-evidence-2026-11-29.md); their exact formats and grading remain unknown. Noodlepip's due-based recall and variable-driven labs remain independently specified capabilities.

## 8. Content supply and licensing

Content is a first-class workstream. A visually attractive feed with 36 similar essays does not meet this specification. Proposed public-launch bar: at least 300 reviewed cards in at least 50 coherent stories and eight useful topic groups, with no major topic represented by fewer than 20 cards. At least 30 stories should be based on identifiable books or substantial articles, including at least 15 book-based stories. This is a minimum editorial coverage target, not a claim of parity with Deepstash's catalog. The preview needs at least 30 reviewed cards across five topics and six stories, including at least two book-based stories and one article-based story. Approve representative source/story samples before producing the rest. A catalog of unrelated facts cannot pass as the intended book/article-insight experience.

Topics should include practical psychology and learning, science, history, technology, philosophy, creativity and other user-selected interests. Do not substitute unsupported self-help claims for sourced learning. Potentially consequential medical, legal and financial material needs a separate editorial policy before inclusion.

Each item records stable ID, revision, title, body, topic tags, source/work identity, original author, editorial author, source URL, claim support, publication/check dates, license and attribution, and any image/audio rights. Cards record story order, takeaway and optional review question. AI assistance is disclosed. Factual content requires a second review against its source; a model's confidence is not verification.

The pipeline is source selection, rights check, drafting, fact review, accessibility/editorial review, versioned pack build, release and correction. Pack validation checks duplicate IDs, references, missing notices, story order and unsupported assets. A correction log identifies changes that require review invalidation. Retired cards keep tombstones or migrations so saved references do not disappear.

Reuse original MIT editorial material, verified public-domain resources and other resources only under their actual terms. A link to a source does not grant permission to copy it. Public-domain status can vary by jurisdiction and does not automatically cover a modern translation, recording or edition. CC-licensed resources keep their conditions; we cannot relabel them all MIT. The default starter pack should remain permissively reusable, with any separately licensed optional packs clearly isolated and approved before inclusion.

Do not import Stash's PDF-derived dataset, the Expo clone's summaries/MP3s, or another app's covers merely because they are in a public repository. License inquiries may unlock useful material later. Keep that path open rather than rewriting reusable licensed content unnecessarily.

## 9. Listening, offline use and sharing

Narration is in the parity plan. Begin with an explicit choice of device text-to-speech or properly licensed recorded narration. Identify the mode and voice availability. Provide play/pause, next/previous, speed, text following and resume. Background playback, interruptions, silent mode and lock-screen controls require native acceptance. Do not claim human narration for system speech or offline voices for a voice that still requires a download.

Starter text is available offline. Additional packs show size before download, progress, cancellation, completeness and safe removal. Offline search and saved items work for downloaded packs. External source links clearly need connectivity. Removing a pack must not remove personal notes or leave saved ideas irretrievable without warning. Interrupted downloads never replace a valid pack with a partial copy.

Sharing previews exactly which card text, attribution, image and link will leave the device. Private reflections, history and personal notes are excluded by default. Native share dismissal is not reported as completed publication. Community posting is a different action with a separate confirmation and account context.

## 10. Technical architecture and migration

Keep Expo and React Native unless a reuse spike demonstrates a better route and the user approves the tradeoff. An Android-only Java repository is a source of adaptable mechanisms, not an iPhone-ready component library. Do not integrate an entire unlicensed or insecure codebase just to claim reuse.

Separate editorial catalog, personal library, learning state, discovery state and optional account/sync state. The planned domain includes Source, Story, IdeaRevision, ContentPack, Collection, Exposure, Completion, ReviewSchedule, Preference and Feedback. A source is where an idea comes from; a story is an ordered learning sequence; a collection is a person's organization. Keep these meanings consistent.

Preserve current idea IDs, personal origins, collection memberships, reflections, schedules and recovery behavior. Introduce a tested migration before new state. New data must have a defined export/import and merge policy, including preference conflicts, dismissals, content revisions and unknown pack references. Do not silently drop fields to make an old backup parse.

Portable backups include full private writing and notes, progress, preferences, and a manifest of referenced packs, idea IDs and revisions. A receiving device without a pack preserves unresolved references and notes, shows Content not installed, and pauses affected reviews rather than dropping data or substituting another revision. A separately chosen content-inclusive export may embed only material whose terms permit redistribution, with its notices and a size preview. Manifest-only restore can work offline without making missing content readable; later pack installation reconnects the exact references. No automatic upload or download is implied by restoring a backup.

The preview library/recovery format has a 524,288-character library cap and conservative native row bounds. Hundreds of content cards belong in separately versioned catalog packs, not duplicated inside every backup and recovery slot. Define bounded or compactable exposure history and split large state across a storage design with tested commit/recovery boundaries before enabling unbounded history or downloads. Schema expansion must test near-limit old libraries, Unicode, interruption, retry and stale writes.

No default runtime AI provider is needed. Optional generation or recommendation services require explicit user choice and data-flow documentation. Credentials stay outside the repository. Optional accounts must not upload private passages or state before opt-in. Sync needs a conflict model, deletion/export semantics and isolated backend tests; backup is not described as sync.

## 11. Quality and performance targets

Proposed targets require named devices, release builds and reproducible measurements before becoming release claims. The reference acceptance device is to be selected with Cody. Use a 390 by 844 CSS-pixel viewport as one web check, plus small-screen, landscape and 200 percent text cases.

Target the first usable cached card within two seconds of a warm launch and four seconds of a cold launch on the agreed device. Swipe should remain responsive while the next card is prepared. Limit rendered off-screen content, prefetch deliberately, and measure memory through a 100-card session. Download size and offline storage budgets are set from the content/voice choice, not guessed after assets are bundled.

No account or network call blocks bundled discovery. Failed writes retain the current card, selections and drafts with an honest retry action. Empty content, exhausted recommendations, unavailable audio, corrupt packs, storage full and lost connectivity each have defined recovery states. The release requires accessible labels, adequate contrast, scalable text, reduced motion and screen-reader journey checks on actual devices.

## 12. Delivery sequence and review gates

| Stage                           | Deliverable                                                                                                                      | Gate before proceeding                                                                                                    |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| S0: spec and reference          | Approve this spec, reuse matrix, reference inventory and explicitly accepted unknowns                                            | Cody reviews the concrete document and representative source mix. No further app feature work before approval.            |
| S1: reuse and visual proof      | Pinned module inventory; source/story/card model; representative feed and story designs; short reuse spikes where needed         | Review phone-sized designs and the 30-second journey before building the full interface. Record what was actually reused. |
| S2: complete learning slice     | Interest selection, stable swipe feed, source story, save, search, resume and review with at least 30 reviewed cards/five topics | Pass the core journeys and offline/error cases; test on iPhone before claiming native readiness.                          |
| S3: credible public alternative | Launch content bar, pack pipeline, listening, history, sharing, accessibility and full backup migration                          | Publish verified capability comparison; release only after native acceptance and rights checks.                           |
| S4: expand parity               | Optional sync, self-hostable community, moderation and contributions                                                             | Separate operating-cost/privacy design and approval; keep local core usable independently.                                |
| S5: demonstrate improvement     | Better discovery, learning usefulness, content breadth and portability                                                           | Evidence from comparative tasks and voluntary user testing, not marketing claims based on implementation alone.           |

Scope can be changed, but only by updating this document and the acceptance checklist first. A smaller milestone is allowed; quietly substituting a notes app for the intended product is not.

## 13. Definition of done and proof of improvement

Every feature maps to an acceptance ID, a reuse decision and a verification artifact. A milestone is done when its complete user journey works, current libraries still open, failed operations preserve data, the owning repository is committed and pushed, and limitations are stated. Exporting JavaScript does not establish an installable signed iPhone build or physical device behavior.

Compare Noodlepip with the reference using the same tasks: start learning, find a topic, consume a story, save/retrieve a card, listen, use downloaded content offline, resume and move a library. Record observed results and dates; do not fill unknown competitor behavior with assumptions. Measure content errors, clarity and successful retrieval as well as speed.

Use voluntary task tests to ask whether people find a worthwhile next idea and can explain a takeaway later. Do not optimize success around maximum session length or invent retention percentages. Privacy-respecting local counters and consented research are sufficient initially. MIT reuse, complete export and optional self-hosting are concrete differentiators that can be demonstrated independently of a claim to teach better.

## 14. Decisions for review

**Pack-hosting decision (S160), approved December 1, 2026:** Cody chose no pack
host for now and a **$0 hosting ceiling**. Packs continue through explicit local
file preview/import. No live pack-download origin is approved, so no pack host
receives pack requests, reader IP addresses, pack/version paths, request times
or HTTP headers. This is not a claim that other app features make no network
requests. Public reading-link origin selection, content redistribution rights
and publication remain separate gates. A later host needs a new decision naming
its operator/origin, exposed data and cost ceiling. See the
[dated decision](spec/final-40-decisions.md#separate-pack-hosting-decision-s160).

| ID  | Decision                                    | Recommendation                                                                                                                                                                                                                                                             | When it blocks work                                                                                                       |
| --- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| D1  | Text/visual first or original video feed?   | Resolved 2026-11-29: Read/Watch/Try with both original explainers and curated source videos                                                                                                                                                                                | Selected by Cody; pilot contract defines delivery                                                                         |
| D2  | How closely reproduce reference navigation? | Match learning jobs and polish; keep Noodlepip branding and an accessible swipe-feed home                                                                                                                                                                                  | Before S1 design approval                                                                                                 |
| D3  | Initial topic and source mix                | Broad learning, including books/articles and factual stories; approve representative samples                                                                                                                                                                               | Before content production beyond the preview                                                                              |
| D4  | Content licensing policy                    | Territory resolved 2026-11-29: United States only for first-release rights checks. Existing original/verified-compatible inclusion policy remains; exact editions and external reuse need approval. See [provenance policy](content.md#first-release-rights-review-scope). | Before importing outside material or expanding release territory; this is not source clearance or geographic enforcement. |
| D5  | Audio delivery                              | Evaluate device speech first, then recorded or downloadable voices with verified terms                                                                                                                                                                                     | Before selecting audio dependencies or buying services                                                                    |
| D6  | Accounts and community priority             | Local-first public alternative before hosted social features                                                                                                                                                                                                               | Before backend or recurring-cost commitments                                                                              |
| D7  | Launch quantity and editorial capacity      | Proposed 300 cards/50 stories/eight topics; publish a realistic release cadence after a pilot                                                                                                                                                                              | Before claiming launch readiness                                                                                          |
| D8  | Native acceptance device and distribution   | Agree an available iPhone; local development until enrollment/signing is authorized                                                                                                                                                                                        | Before calling native experience accepted                                                                                 |
| D9  | First spaced-review delay                   | 24 elapsed hours for future learning events; immediate checks do not grade the schedule; preserve existing due dates                                                                                                                                                       | Before new lesson or recall timing implementation                                                                         |

The current authorization covers a testable S1/S2 preview using the recommended defaults and confirmed public test interfaces. See the [preview contract](spec/preview-contract.md). It does not establish public-launch readiness, authorize paid services or turn unverified reference details into observed parity. Later scope changes must be recorded explicitly.

## Sources and evidence limits

- [Deepstash publisher's App Store description](https://apps.apple.com/us/app/deepstash-smarter-every-day/id1445023295), consulted 2026-11-28. Marketing description, not hands-on verification.
- [Stash pinned source and license](https://github.com/safwanpp/stash/tree/1787c668674620725e70e3251a63e0992f0aa1b5), [Sparks pinned source](https://github.com/tauheednabil-TAN/sparks-/tree/b545b52182d68567b09aae94e94353bab48829db), and [Expo clone active audited branch](https://github.com/MehdiBerrekkal/deepstash-clone/tree/d7f5cfa82a55fe695937d8bdb7c14224e5ad3f62). Full evidence and permission boundaries are in the reuse audit.
- [GitHub's explanation of repositories without licenses](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) and [U.S. Copyright Office on ideas and expression](https://www.copyright.gov/what-is-copyright/). Public visibility is distinct from permission to redistribute protected code or material. Independently implementing functional concepts is distinct from copying their expression.
- [Creative Commons license conditions](https://creativecommons.org/share-your-work/licensing-considerations/version4/). Attribution, adaptation and commercial-use conditions must be checked rather than replaced with our MIT label.
- [Current architecture](architecture.md), [portability](library-portability.md), [validation](validation.md) and [content provenance](content.md) record the current implementation; the v0.3.0 baseline above is historical.
