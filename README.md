# Noodlepip

Version 0.26 completes **200/240 engineering outcomes**, following Cody’s explicit approval to count the 15 verified archive/pack outcomes while keeping physical-phone lifecycle testing as a release gate. Local text-only installation, exact editorial revisions, retained notes/schedules, backup reconnection, content-language filtering and correction reports pass their automated acceptance. See the [plain-language illustrated summary](docs/reports/2026-11-30-local-packs-summary.html) and [acceptance map](docs/reports/archive26-acceptance-map.md). This is not 200 app features or release approval. Physical-device acceptance, content rights, hosting, signing and public release remain open; the frozen phone preview stays on 0.18.

Version 0.25 added an explicit right-to-left layout audit build. Tabs, navigation links, the Stack Back control and story progress mirror through app-owned direction; vertical paging keeps its meaning. The catalog stays 166 cards in 32 stories with 130 checks. RTL layout checks do not add Arabic/Hebrew translations or physical-device acceptance.

**Tiny ideas. Good for your noodle.**

**Read. Watch. Try.** Trade a few minutes of scrolling for an idea worth keeping. Version 0.18 adds source variety in discovery, a literal plain-text draft import and a Sun-Moon tides lab. The optional reading ruler and hardened narration interruption/text following remain available. Library removal undo, independent reflection editing, session-only recall limits, public history reports, optional UTM omission and Read/Watch/Try discovery remain available. The pilot has **166 cards, 32 stories and 130 authored checks**, with four original clips, four publisher-video entries and five labs. See the [preview walkthrough](docs/preview.md), [product specification](docs/product-spec.md) and [parity ledger](docs/spec/parity-ledger.md). Full Deepstash parity remains the product target.

<img src="assets/noodlepip.svg" alt="A noodle shaped like an n with a small golden seed" width="96" />

An open-source learning app for keeping a little of what you read. Built with Expo and React Native, starting with iPhone and shared Android/web targets. MIT licensed, including the original starter content.

Remaining product work is decomposed in the [swarm backlog](docs/spec/swarm/README.md), with task criteria, dependencies, file ownership, explicit gates and verified progress. Use `npm run swarm -- wave 6` to propose an independent batch and `npm run swarm -- brief S001` to retrieve one assignment. These commands prepare work; they do not launch agents.

## Learning preview

- A swipeable For You feed, skippable interests, source-kind filters, explicit learning actions and five-card sessions.
- Read, Watch and Try discovery modes, with video and interactive entries in mixed sessions.
- Four original 20-second video explainers with captions/transcripts and four publisher videos loaded only after a tap.
- Five hands-on prediction-and-experiment lessons: natural selection, wavelength stretching, text contrast, seasons and idealized Sun-Moon tidal alignment.
- 130 source-backed cards in 26 book/article stories, plus 36 practical reads in six original series.
- Ordered source stories with author links, exact-card links, saved reading position and optional self-assessed practice.
- Original Snow water-supply and Webb wavelength diagrams on their matching story cards, with visible data, source citations and interpretation limits.
- Foreground listening in the feed and story reader, with voice previews, 0.75×–1.5× speed choices and automatic stopping when you move to another card or screen. Single-card Story listening highlights engine-reported spoken spans; engines without boundary events keep plain text. Explicit story queues can continue across app screens while foregrounded, without this highlighting yet.
- Local discovery preferences, exposure history and reversible dismissals. Looking at a card does not mark it learned.
- Search across card and source text, Unicode-aware matching excerpts, source grouping, paged results and local spelling suggestions; filters and deterministic sorting compose.
- Today with a chosen daily goal of 3, 5 or 10 ideas, seven days of explicit learning history, next-due recall and story continuation. Earlier reads without a recorded date remain undated.
- Saved Standard/Large/Largest reader text, selectable bodies and prompts, and story contents with distinct current-position and learned markers.
- Write and edit your own ideas, then collect, filter, copy independently and practice recalling them. Confirmed deletion protects drafts and stale edits.
- Named collections, collection-scoped saved search, and a shelf for resuming stories you have opened.
- Rename and reorder collections and saved ideas; confirmed deletion keeps every idea in Pocket.
- Select filtered saves, add or atomically move them between collections, confirm removals and duplicate an ordered collection.
- Source overviews with ordered contents, exact-card entry, explicit learned progress and related media.
- Previewed card and whole-source sharing with source attribution, title/full choices, exact-text copying and fresh personal-writing consent; no private reflections or history.
- Persistent For you / Explore / Library / Review tabs that keep unfinished recall answers and searches while switching.
- Quick-check card backs and eighty original explained questions across sixteen sourced stories, with optional retry practice and a separate explicit learning action.
- Interest-first opening sessions, reset/restore-aware discovery, exact-card readers and continuation shelves with explicit learned progress.
- Collection-scoped recall with private reflections, actual schedule previews, session-only skip and due-based review intervals. Changed-content drafts stay available with an explicit Copy recall draft action and a selectable fallback.
- Portable JSON backups, merge/replace preview, and recovery of the previous library.
- An installable web export that caches its reads and screens for offline use.
- Local persistence with validated data, serialized writes and recovery-aware failures.
- Library health with bundled-content counts, measured library size, offline-copy inspection and a previewable diagnostic report that excludes private writing, reflections and identifiers.
- No account, backend, analytics or AI service required at runtime.

Listening uses device/browser speech and may use its online voice service. New learning becomes due for recall after 24 hours; existing schedules keep their due dates. Audio background playback and the full launch catalog remain future work.

The original clips, artwork and editorial text are MIT licensed. Curated source videos stay on their publisher's platform, require an explicit online-load action and retain publisher terms. Watching or trying a lesson never marks it learned automatically. Media share one foreground playback owner; starting narration or video stops the previous medium. See [media provenance](docs/media-provenance.md) and [interactive sources](docs/interactive-content.md).

This is an early product, not a published App Store app. Existing libraries migrate automatically. Native file sharing, installation and device behavior still need physical iPhone acceptance. Read the [product target](docs/product-target.md) for the longer-term ambition and current gaps.

The [100-outcome milestone](docs/spec/hundred-item-push.md) tracks acceptance details for this release; it does not mean 100 independent features or full product parity. Validation evidence and its limits live in [validation](docs/validation.md).

## Run locally

Use Node 24 LTS and npm.

```sh
npm ci
npm start
# Or start the web development target:
npm run web
```

Use a compatible SDK 58 Expo Go client for a quick device check, or make a standalone iPhone build. Cloud build profiles and commands are ready; account linking and Apple signing are setup steps. See the [iPhone build and signing guide](docs/ios-builds.md). Native builds run on Expo's macOS workers, so local Xcode is not needed for cloud builds.

```sh
npm run check
npm run export:web
npm run export:ios
npm run export:android
npm run test:web
```

Current release checks and their status are recorded in [validation](docs/validation.md); an implementation description is not a claim that every acceptance gate has passed. The iOS export checks JavaScript bundling, not signing or native operation. See [validation](docs/validation.md) for exactly what was tested.

Browser tests use Chromium: install it once with `npx playwright install chromium`. The test command exports fresh web output before running the journeys. Regenerate the original vector-based icons with `npm run assets`.

## Keep and remember

Mark an idea as read, then open **Recall practice**. Try explaining it before revealing the original. Your rating schedules its next review, and your last written reflection remains private on the device. Reopening an idea early does not advance its review schedule.

Open **Backups & restore** to download/share a JSON backup or preview an import. Choose Merge to combine libraries, or Replace to switch libraries while preserving a recovery copy. See [library portability](docs/library-portability.md) for the format, limits and recovery behavior.

For an offline web preview, export and serve the production build:

```sh
npm run export:web
npx expo serve --port 4173
```

Visit `http://localhost:4173` and wait for **Available offline on this device**. Subsequent launches and reading work without a network. Deployment requires a dedicated HTTPS origin at its root path; ordinary LAN HTTP does not support service workers on phones. On iPhone, use Safari's Add to Home Screen on the HTTPS-hosted app. The development server intentionally does not install a service worker. Browser data eviction or uninstall can still remove local data: keep exported backups.

## Build with us

Next: physical iPhone acceptance and a deeper original catalog. See the [roadmap](docs/roadmap.md), [architecture](docs/architecture.md), [content provenance](docs/content.md) and [name story](docs/name.md). Contributions should keep data local by default and preserve existing libraries when something fails.

Noodlepip is independent of Deepstash and other learning apps. No third-party app content is included. Code and original starter content use the [MIT license](LICENSE); dependencies retain their own licenses.
