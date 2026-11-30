# Architecture

## Version 0.22 saved searches and Release D

Schema 9 adds `preferences.searchPresets: []`. Ten bounded private query/filter snapshots use the pure preset rules; Store serialization validates them, Merge rejects conflicting names and Replace restores incoming snapshots. Applying a preset is a session action. The cap is 547,288 units with 166 catalog cards: 19 default-field units plus 450 catalog-reference units over version 0.21. Earlier raw and reconstructed canonical ceilings remain frozen, including schema 8 at 546,819.

`LibraryStore.update` compares the validated canonical candidate with the pre-transform canonical snapshot only after checking persisted active bytes. An identical candidate skips all writes and leaves recovery untouched; a stale no-op still rejects. This covers queued duplicate preset updates without persisting an otherwise unchanged migration.

Release D appends 25 original cards and checks after the earlier 141, and five stories after the earlier 27. A captured literal baseline tests all earlier IDs and story order. Source claims, applications and limits have separate maps; the independent AI source pass is not expert sign-off. Source assets and protected text are not bundled.

## Version 0.21 language and reading controls

The portable library is schema 8. Versions 1–7 migrate in memory with `preferences.language: "system"` and no load write. Explicit `en` and `es` override device language. The current canonical cap is 546,819 UTF-16 units, adding 20 to the frozen v7 raw/canonical cap of 546,799. Earlier raw and reconstructed canonical checks remain version-specific. Merge retains the current language; Replace restores the incoming choice. Store success precedes accepted UI changes.

The locale provider gives server rendering a stable English snapshot, then resolves the client system locale. Only eight navigation keys have Spanish AI-draft text; other copy falls back to English. Formatting can retain a supported system regional tag independently of the navigation catalog. Display dates do not alter event instants, day membership, review schedules or exported history.

Reader wake is explicit, foreground-only and session-only. Each acquisition owns its release; a late acquisition after blur is released. Returning to the app requires another explicit request. Web uses the browser sentinel directly so release failures can be awaited. Device power behavior remains unverified.

Source-year sorting uses separately recorded publication evidence and keeps unknown dates last. Optional story publication metadata is validated as a complete three-field group by the pack payload parser. Pure search-preset and editorial-revision modules are foundations only; neither adds saved presets, archived user references or installed content.

## Version 0.19 local controls

The portable library is schema 7. Schemas 1-6 migrate in memory without writing on load. Collections gain a private `description` (500 UTF-16 units), reviews gain `suspended: false`, and preferences gain `pinnedCollectionIds: []`. The canonical cap is 546,349 units: the previous 540,736 plus default-field allowance for 100 collections and all catalog/personal reviews. Old raw bounds and the previous 540,736 canonical bound remain for all older versions. Compact numeric input cannot borrow unused migration allowance. Recovery-journal guards remain unchanged.

Pins are a display partition: Pocket first, then up to three pinned collections, then the rest; each group retains underlying custom order. Deletion removes the pin. Merge keeps current pins; Replace restores incoming pins. Matching descriptions merge only when identical or one is blank. Different nonblank descriptions reject before writes. Public card/source sharing does not include descriptions.

Paused reviews keep schedules, reflections, attempts and history, leave due queues/counts, and return only after explicit resume. Resume keeps the later of the saved due date and now. Merge ORs suspension independently of its existing schedule-row choice. Stale assessments cannot grade paused reviews. Draft confirmation and save failures are exercised through real screens; native device acceptance remains separate.

## Version 0.14 boundaries

Story follows single-card speech using the validated highlighted span and the actual viewport/content rectangles. Targets use the measured content origin, not a throttled scroll-event offset. Cancelled effects and a manual-interaction epoch invalidate pending measurements; wheel, touch movement, native drag and supported web keyboard/scrollbar intent suppress following for five seconds. Motion preference is reactive, defaults to instant movement and cannot be overwritten by an older initial preference read. No valid span or usable geometry means no following. This does not bridge continuous-story boundaries or establish native inline-Text measurement behavior.

`corrections.ts` is a pure, unpopulated correction-register contract. Factual/source changes derive flags for affected checks and existing nonblank reflections without changing user state. It does not retire catalog IDs, reconnect reviews or supply a history interface. The count formatter uses supplied forms with Intl.PluralRules and an explicit English fallback; current screens remain English. Neither feature changes schema 6.

The 100-card browser harness drives ordinary feed controls, validates its sequential fixture and keeps partial failure reports. Its separate reader command summarizes observed wall latency, complete rAF intervals and supported observer entries. There is no production telemetry or inferred universal performance budget.

## Version 0.13 boundaries

The portable library is now schema 6. Schemas 1–5 migrate in memory without a load write; `preferences.followAlongHighlight` defaults to true. Schema 6 requires that boolean, and schema 5 rejects the future field. The canonical cap is 540,736 UTF-16 units, with the prior schema-5 raw cap of 540,672 retained. This small migration allowance does not increase the separate recovery-journal limit. Merge keeps the current highlighting choice; Replace uses the imported choice. Canonical no-op imports preserve active and recovery bytes.

Settings publishes highlighting changes only after the Store write succeeds. Story's single-card boundary highlighting reads that preference without restarting narration. The continuous queue still has no boundary-highlighting bridge. Recall's temporary recap counts committed remembered/again assessments separately from skipped cards that remain due; failed writes cannot increase its saved totals.

Collection-save feedback names the destination resolved inside the queued transform and appears only after persistence. Web feedback uses a persistent atomic status; a compatibility prop works around the pinned React Native Web 0.21.4 atomic-property mapping defect. Feed transitions expose the full current-card title through one status channel. These DOM checks do not establish native spoken output.

The web publisher player detects browser-offline and reported iframe errors, preserves its source/guide, and offers an explicit retry. Opaque cross-origin blocked or removed-video pages cannot be inspected; they retain a manual retry without claiming automatic detection. Each explicit retry remounts one player. No publisher SDK, media download or new runtime dependency is added.

## Version 0.12 boundaries

Single-card Story listening passes optional speech-boundary events through the narration adapter and Listen control to `FollowAlongText`. The boundary normalizer checks UTF-16 offsets against the exact utterance; Story removes the spoken title prefix before highlighting a body range. Invalid, absent or late events do not invent progress. The original prose remains one selectable reading element, and highlight changes do not generate live announcements. Stop, replacement, route/background cleanup and card changes clear transient progress. The continuous `AudioQueueProvider` remains a separate path and does not drive this highlighter yet. Voice-engine event quality and physical-device behavior remain acceptance work.

Snow and Webb diagrams separate sourced data and layout rules in `src/domain` from React Native geometry in `src/ui`. Only the matching Story cards render them. Their visible text equivalents, units, citations and caveats share the same data as the drawing. The Snow comparison preserves the published house-based rates and flags the arithmetic difference; Webb uses an explicitly labelled approximate wavelength scale and records source endpoint differences. No external image assets are bundled. Source reading and numerical validation do not replace editorial or device review.

Stale recall copying snapshots the full local answer at the explicit action and reuses the clipboard adapter. A failed copy leaves both the draft and selectable fallback available; it cannot trigger reload, grading or a library mutation. The shared input boundary now uses `controlLine`, separate from decorative `line`. Card interaction retains native `accessibilityState` and explicitly exposes web expansion state.

The manual publisher checker requests bounded oEmbed metadata only; it is outside `npm run check` and does not fetch videos, thumbnails or transcripts. Its fixture covers malformed publisher URLs and continued checking after failures. The device-fixture script inventories only bundled public lessons and their exact bytes; it does not read or replace a library or establish which bytes a device is running. The check-format rule emits editorial warnings without modifying checks. These tools add neither a runtime backend nor a portable-library field. See their reports and [validation](validation.md) for observed evidence; current release checks are recorded there rather than inferred from this architecture.

## Version 0.11 boundaries

The portable library stays v5. Source-kind discovery, month/day browsing, search grouping/paging, source filters and skips are view/session state. New collection creation is one immutable LibraryStore update. Recall pins original content and review state; the queued write verifies collection membership, expected review fields and the baseline captured at the explicit assessment. An unrelated completed reload may preserve a valid draft, while a changed review/content requires a deliberate new attempt. Clock synchronization responds to new ticks instead of overwriting a fresh assessment with stale timer state.

`check:content` validates public catalog structure and explicit media target evidence; it binds video citations/playback identities and checks asset existence. Presence is not rights clearance: publisher/link-only and unknown terms remain explicit. `content-pack-types` validates manifests; `content-pack-payload` validates detached format-version-1 payloads, their links and SemVer app compatibility. Exact-byte integrity remains a separate check before parsing the same immutable bytes. The starter generator validates before output writes, but its two artifact writes are not atomic installation. None of these modules activates downloaded content or clears source rights. The i18n catalog currently extracts only English main-tab labels; no locale preference/schema migration is implied. `expo-clipboard` 58.0.4 and `expo-crypto` 58.0.9 are MIT-licensed SDK58-matched runtime dependencies. Crypto supplies native registry pointer checksums, not a sync encryption implementation.

## Story audio queue (0.10)

The pure `audio-queue` module owns immutable ordering and end rules. `AudioQueueProvider` bridges that state to narration through a playback lease held during both preparation and speech. A generation token rejects late callbacks, and a captured LibraryStore baseline is checked inside queued place updates and before speaking. Next place persistence precedes publication and playback. Narration terminal reasons distinguish natural `finished` from `stopped`; replacement cannot masquerade as a successful track finish.

A queue uses bundled story IDs only and never calls learning or grading operations. It survives in-app navigation while foregrounded, but stops on OS background, restore/reload or explicit close. Opening the player passes live audio-follow intent rather than a stale card ID. Manual reader jumps stop same-story playback. This state is ephemeral; no library schema or dependency changes were required.

## Foreground listening and local study views, version 0.9

The narration adapters expose supported pause/resume while retaining the shared foreground playback lease. A reactive UI state module reports starting, playing, paused, idle and error, with an idle server snapshot. The owning utterance guards every callback; stop/replacement ends it exactly once. Web cancellation does not clear the global paused flag, so owned stop/restart clears that flag before new speech. Android keeps Stop/Listen because SDK 58 provides no native pause/resume API. This adds no background mode or audio-session override. [Capability evidence](spec/audio-capabilities.md) separates API support from physical audio acceptance.

Explore parses phrases, exclusions and author/title/source clauses locally. Invalid syntax preserves the input and returns a visible error. Measured word-count cutoffs have open outer ranges for private writing. Story shelves constrained by length or exclusions carry an exact matching entry card. Collection sorting, learned filters and study links derive from existing state without rewriting manual order. Today reuses calendar-day history for its seven-day total and separates completed sources from saved reading places. These changes add no portable fields; library schema 5 and all restore protections remain unchanged.

## Learning history and reader preferences, schema 5 / version 0.8

At version 0.8 the portable library became schema 5. Versions 1–4 migrate in memory without writing on load. `learningEvents` records at most 1,000 first explicit learning actions as `{ ideaId, learnedAt }`; prior read IDs do not acquire invented dates. Repeated learning does not append an event or change an existing review schedule. The history identifies an idea, not a frozen text revision: reopening a historical entry shows its current text. Deleting a personal idea through the domain operation removes its references and dated event.

`learning-history.ts` groups timestamps using the device's current local timezone and constructs calendar dates across daylight-saving changes. Changing timezone can therefore move an event between displayed days. Calendar-day goals are separate from recall intervals, which remain elapsed 24-hour periods. `preferences` stores `dailyGoal` (3, 5 or 10), `readerSize` (standard, large or largest) and canonical `hiddenTopics`. Defaults are 5, standard and no hidden topics. Merge retains the earliest known date for each remapped identity, retains current goal/text size and unions hidden topics.

The canonical schema-5 cap is 540,672 UTF-16 code units. Legacy raw limits remain version-specific, including 524,288 for v4; the added headroom supports migration, rather than accepting oversized old schemas. Event and total-size limits reject a write without silently dropping history. Recovery-journal row guards remain separate and unchanged.

`catalog-search.ts` owns Unicode-normalized search, combined filters, match reasons and deterministic ordering. `feed.ts` excludes hidden topics; refreshing the frozen feed applies changed ranking preferences. `bulk-collections.ts` owns validated selection and immutable collection operations; a move is committed through one Store update. Bulk UI state is invalidated when `baselineRevision` changes.

Reader controls persist through the Store and render the saved size only after success. Failed choices remain local for retry. Story contents uses the reader's existing save-before-move operation; current position and learned state remain separate. `library-health.ts` builds diagnostics from an explicit allowlist, excluding private text, IDs, collection names, dates and history. Its size report distinguishes character count from UTF-8 bytes and does not estimate free device quota.

The health route has separate native and web cache adapters. Native reports bundled content without service-worker controls. Web inspection samples named routes and original-media files; it does not prove every JavaScript chunk exists or map multiple stored copies conclusively to the active worker. Removal and activation cleanup recognize only `noodlepip-static-` plus 20 hexadecimal characters. An empty-copy repair asks the owned worker to atomically cache its fixed bundled file list through a message port; it accepts no caller-supplied URLs and touches no library data. Offline-status feedback follows repair/removal outcomes. Hosting still requires a dedicated root origin; another app using the exact root `/sw.js` cannot be distinguished by this convention alone.

## Active learning, version 0.7

`checks.ts` is original bundled editorial metadata, separate from library state. `evaluateCheck` returns feedback without writing learning. `CardInteraction` hides a card's reading face during a quick check; `IdeaCheck` owns choice/submission/retry state. `/practice?id=` uses the existing MIT-derived lesson queue to revisit misses and keeps an honest temporary recap. Only the explicit recap action calls `learnPracticedIdeas` through one Store update. It preserves existing schedules and gives new learning its established 24-hour delay.

LibraryStore's runtime `baselineRevision` changes after a successful changed baseline read or committed restore/recovery. It is absent from the persisted library, export and recovery bytes. Home keys its frozen session to that revision and clears it when onboarding is reset; ordinary save/exposure updates do not rebuild it. This runtime revision remains independent of the persisted schema number.

## Saved learning, version 0.6

The main routes live in `src/app/(tabs)` under a persistent Expo Tabs layout, within the root Stack. Their URLs remain `/`, `/explore`, `/pocket` and `/review`. Readers, source overviews, editors and media routes remain Stack destinations. Keeping the four main screens mounted preserves temporary answers, searches and the frozen feed session; a process restart or full page reload does not preserve unsaved drafts.

Collections remain ordered arrays in the current library. `collections.ts` performs immutable rename/delete/reorder operations; custom deletion unions its saves into the permanent Pocket without touching learning state. Pocket renders saved ideas in stored order. `source-progress.ts` counts explicit learning separately from exposure and saves decks idempotently through the same serialized LibraryStore.

`idea-sharing.ts` builds an allowlisted text payload from a single idea and public source metadata. Unknown or altered catalog text is private for sharing purposes. A preview snapshots that text, requires per-open personal consent and invokes the platform adapter only on the final action. Native Share and Web Share have separate adapters and honest cancellation/availability messages. No service, schema change or automatic transmission is added.

Expo SDK 58 and Expo Router provide iOS, Android and web targets. Native apps bundle their original content and need no account or content server. The static web export precaches its application files for offline use on a dedicated HTTPS origin or localhost. Development mode does not register a service worker.

`src/domain/catalog.ts` owns stable idea IDs and original essays. `library.ts` validates and migrates libraries; `reviews.ts` owns due checks and review intervals; `backup.ts` owns the portable envelope and merge rules. `storage.ts` owns loading, serialized writes, restore confirmation checks and recovery copies. `src/ui/library-context.tsx` connects the store to AsyncStorage and React. Platform-specific file modules isolate browser downloads from native Files/share sheets. Routes own view-specific input and error feedback.

Changes are queued and applied to the latest persisted snapshot. A failed write leaves the visible library unchanged; the queue accepts subsequent retries. A missing key creates a new library in memory. Read failures, malformed JSON and unsupported schemas lock mutations and expose retry; none writes defaults over existing bytes. AsyncStorage is unencrypted and is not a secrets store.

Initial reads are coalesced; repeat load requests on an open library are no-ops. React hydration uses a fixed initial snapshot, so early completion of a local read cannot change the HTML expected during hydration.

The Expo fingerprint tool's minimatch dependency has a scoped override to the patched 11.x line. The SDK's declared 10.x range triggers GHSA-g3hv-75wg-m249. Recheck this override when upgrading Expo; fingerprint generation and dependency checks must still pass.

Version 2 adds review schedules and last reflections to the built-in `pocket` collection, named collections and read IDs. Version 1 libraries migrate in memory without an automatic write: existing reads enter the due queue. The original storage key is retained so upgrades find existing data. Collection IDs are independent of names; ideas may belong to several collections. Catalog removals and schema changes require migrations. Unknown idea IDs are rejected rather than silently dropped.

Restore validates an entire backup before entering the write queue. Confirmation is tied to the previewed snapshot. Before changing the main key, the store checks for intervening writes and writes a recovery journal containing both the prior recovery and a pending pre-restore copy plus exact target bytes. The active bytes identify whether the pending operation committed. Failed recovery operations therefore retain the copy they were trying to recover, even after restart. Before ordinary writes change the active bytes again, a pending journal is folded into its resolved recovery copy. No-op restores do not replace recovery history; recovery confirmation is also tied to the displayed copy. A failed journal write cannot change the active key. This remains an ordered two-key protocol, not a transaction across browser windows. Simultaneous editing across windows is unsupported.

Review intervals are exact elapsed days (24 hours), driven by the device clock: 1, 3, 7, 14, 30, 60, then 120 days. A difficult recall resets to one day. Grading before `dueAt` is rejected inside the serialized mutation, including duplicate submissions. Input or reveal pins the active card so queue reordering cannot discard a draft. If a refreshed schedule makes it ineligible, the user must explicitly discard the draft to continue. Reflections are local text, not AI-evaluated answers or a claimed measure of retention. Merge preserves non-empty thoughts from both libraries, combining different reflections within the 4,000-character limit rather than silently truncating or dropping them.

`scripts/build-offline.mjs` hashes the exported public files and generates a versioned service worker. Internal dotfiles and source maps are excluded. Installation caches the whole public app before it is marked ready. New workers wait for old clients to close; there is no forced activation that could discard a draft. Static files are cached, never personal library responses or backups. Deploy at the root of a dedicated origin; subpath hosting needs additional base-path work.

Version 3 adds personal ideas with stable IDs and origin IDs. Versions 1 and 2 migrate in memory, without rewriting storage on load; a 512,000-character canonical limit leaves headroom above the old 500,000-character limit. Old schemas containing a personal-ideas field are rejected rather than silently dropping it. Titles, bodies, prompts, topics, timestamps, Unicode and references are validated before saving. Edits check the captured version inside the queued mutation, retain identity and reset recall scheduling while preserving the reflection. An unchanged edit does nothing.

Personal-idea merges match exact identity, origin and content first, then unclaimed matching origin/content. Each incoming idea maps to one distinct target. Conflicting edits receive deterministic IDs reserved against both libraries' IDs and origins; collection, read and review references are rewritten once. Re-importing the same backup does not create further variants. Recall pins the complete content snapshot; a changed idea cannot be graded against an old draft. Static `/personal?id=` routes support refresh and offline entry without generating pages for private IDs.

All writes are bounded to 900,000 UTF-16 code units and 1,800,000 UTF-8 bytes to stay below Android AsyncStorage's approximately 2 MB per-row limit ([upstream documentation](https://react-native-async-storage.github.io/2.0/advanced/Limits/)). A pending journal can contain three escaped libraries, so a restore may hit this safety bound even when each library independently fits. It fails before changing the active key; external exports and shorter text are needed before retrying. This guard has automated boundary coverage, but actual native quota and interruption acceptance still require a device.

Further work: broader rights-cleared stories and downloadable content packs. Sync, external AI, arbitrary document imports and background/downloaded audio require separate privacy and recovery designs. The foreground narration boundary is described below.

## Learning preview, schema 4

Discovery is separate from learning: interests, dismissal, exposure/resume and source-story positions live in the portable library. Viewing a card does not mark it learned. Explicit learning schedules the first recall after 24 elapsed hours and leaves existing due dates intact. Editing an unreviewed personal idea keeps its first due date. The library cap is now 524,288 characters so legal near-limit v3 libraries can migrate without a destructive write. Existing native row guards still bound journal operations independently.

`stories.ts` groups editorial ideas under original series or identifiable book/article sources. `feed.ts` ranks unseen cards with explicit interests, saves, seeded rotation and topic/source diversity. The interface snapshots the session queue to avoid reordering while a person saves or reads. New source content is independently authored, documented in `discovery-content.md`, and remains separate from private writing. The optional story practice uses an MIT-derived Stash retry queue with its upstream notice. It never grades spaced reviews or awards XP.

Foreground listening uses platform-specific speech adapters. It has no autoplay or background playback claim; device/browser voices may need a download or process text online. Speech stops on card change, screen blur and backgrounding. Native voice behavior still requires physical acceptance.

The voice picker enumerates runtime voice identifiers through the same adapter. Web enumeration briefly waits for `voiceschanged` when the initial list is empty; refresh remains available. Playback resolves the selected identifier against the current voices and reports removal rather than silently choosing a replacement. Web playback stays synchronous with the tap. A small in-memory UI store shares the choice across card controls, with a fixed null server snapshot for static rendering. This is explicitly a session preference and does not alter the library schema or backups.

The same session store holds a constrained 0.75/1/1.25/1.5 narration rate, with a fixed normal-rate server snapshot. Voice auditions speak only a fixed public phrase and never select a voice implicitly. The picker owns each sample through an identity guard, stopping only its own speech on replacement, close, search, refresh, rate change, blur, unmount or inactive/background app state. The main card narrator is stopped before the picker opens. Preview speech and card speech use the same adapters and rate semantics; pause/resume and background playback are not claimed.

## Read/Watch/Try preview, version 0.5

Presentation metadata is outside the personal library. `videos.ts` and `activities.ts` link to existing stable idea IDs; no schema or backup migration is needed. Explicit format filters and a mixed schedule preserve unseen/interest/diversity rules. Mixed cards have a stable editorial presentation across exposure and reranking, so reopening the saved idea does not turn its video or lab into a reading-only card. The selected format is carried in the route query.

Original clips are reproducibly rendered from project-owned drawings and captions. Source videos are publisher embeds with separate rights and untimed original viewing guides. `expo-video` handles native originals, a small HTML video adapter handles web captions, and native WebView/web iframes handle explicit source loading. Native embeds identify the configured application through the required Referer header; web embeds use an explicit origin referrer policy and minimum player size. Those settings do not prove publisher playback on every device.

Video, narration and voice auditions share `playback-owner.ts` leases. Claiming one stops the previous owner; async completion checks its lease. Players stop on blur, inactivity/background and unmount, with no automatic foreground resumption. An older web Play completion cannot pause a newer valid Play on the same element.

The web cache includes original media and handles single MP4/WebM byte ranges with 206/416 responses for offline playback and seeking. Curated players remain online and are not downloaded. Labs use deterministic, validated models and local temporary state; their prediction/check controls do not write learning progress. Explicit Save/Mark learned actions use the existing serialized store.

iOS JavaScript export runs on Windows. Signing, native compatibility and physical airplane-mode acceptance require a development build and an iPhone. Source checks and Metro bundles do not establish native device acceptance.

## Verified pack metadata and cancellation

`pack-registry` owns validated manifest snapshots behind two checksummed pointer slots. Native files and browser IndexedDB provide the storage adapters. Degraded reads retain corrupt bytes, expose only independently verified metadata and block changes; recovery requires a separate explicit host flow. Native callers share a JS-runtime writer, and web mutations require cooperative Web Locks across tabs. No process-level filesystem lock or native durability proof exists. The store does not activate DynamicCatalog content or modify personal-library references.

`pack-download-manager` reserves active pack IDs and waits for cancellation cleanup. Failed cleanup stays retryable and keeps the ID busy; unknown cleanup does not imply removal. A cancelled late success is discarded. Both platform downloaders expose the managed factory. No visible installer, approved live origin or orphan sweep is present. Detailed contracts are in `docs/spec/pack-registry-contract.md` and `docs/spec/pack-cancellation-contract.md`.
