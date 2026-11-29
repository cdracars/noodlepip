# Noodlepip

**Tiny ideas. Good for your noodle.**

**Read. Watch. Try.** Version 0.7 adds thirty authored comprehension checks, interactive card backs, optional story practice and a more consistent learning loop to the mixed-media preview. See the [preview walkthrough](docs/preview.md), [product specification](docs/product-spec.md) and [parity ledger](docs/spec/parity-ledger.md). This is a pilot toward the full product, not a claim of complete Deepstash parity.

<img src="assets/noodlepip.svg" alt="A noodle shaped like an n with a small golden seed" width="96" />

An open-source learning app for keeping a little of what you read. Built with Expo and React Native, starting with iPhone and shared Android/web targets. MIT licensed, including the original starter content.

## Learning preview

- A swipeable For You feed, skippable interests, explicit learning actions and five-card sessions.
- Read, Watch and Try discovery modes, with video and interactive entries in mixed sessions.
- Three original 20-second video explainers with captions/transcripts and three explicitly loaded publisher videos.
- Three hands-on prediction-and-experiment lessons: natural selection, wavelength stretching and text contrast.
- Thirty new cards in six book/article stories across five topics, plus the original 36 practical reads.
- Ordered source stories with author links, exact-card links, saved reading position and optional self-assessed practice.
- Foreground listening in the feed and story reader, with voice previews, 0.75×–1.5× speed choices and automatic stopping when you move to another card or screen.
- Local discovery preferences, exposure history and reversible dismissals. Looking at a card does not mark it learned.
- Search, topic filters, a full reader and a reflection prompt for every idea.
- Write and edit your own ideas, then collect, search and practice recalling them.
- Named collections, collection-scoped saved search, and a shelf for resuming stories you have opened.
- Rename and reorder collections and saved ideas; confirmed deletion keeps every idea in Pocket.
- Source overviews with ordered contents, exact-card entry, explicit learned progress and related media.
- Previewed sharing with source attribution, fresh consent for personal writing and no private reflections or history.
- Persistent For you / Explore / Library / Review tabs that keep unfinished recall answers and searches while switching.
- Quick-check card backs and thirty original explained questions across the six sourced stories, with optional retry practice and a separate explicit learning action.
- Interest-first opening sessions, reset/restore-aware discovery, exact-card readers and continuation shelves with explicit learned progress.
- Recall practice with private reflections and due-based review intervals.
- Portable JSON backups, merge/replace preview, and recovery of the previous library.
- An installable web export that caches its reads and screens for offline use.
- Local persistence with validated data, serialized writes and recovery-aware failures.
- No account, backend, analytics or AI service required at runtime.

Listening uses device/browser speech and may use its online voice service. New learning becomes due for recall after 24 hours; existing schedules keep their due dates. Audio background playback and the full launch catalog remain future work.

The original clips, artwork and editorial text are MIT licensed. Curated source videos stay on their publisher's platform, require an explicit online-load action and retain publisher terms. Watching or trying a lesson never marks it learned automatically. Media share one foreground playback owner; starting narration or video stops the previous medium. See [media provenance](docs/media-provenance.md) and [interactive sources](docs/interactive-content.md).

This is an early product, not a published App Store app. Existing libraries migrate automatically. Native file sharing, installation and device behavior still need physical iPhone acceptance. Read the [product target](docs/product-target.md) for the longer-term ambition and current gaps.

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

The iOS export checks JavaScript bundling, not signing or native operation. See [validation](docs/validation.md) for exactly what was tested.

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
