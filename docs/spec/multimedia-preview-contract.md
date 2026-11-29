# Read, Watch, Try milestone

Date: 2026-11-29. Baseline: `9ed1776`. Cody requested video, interactives and broader Deepstash parity, then explicitly chose **both original explainers and source videos**. This amends the earlier text-first D1 default for the next local preview. It does not authorize paid hosting, accounts, scraped content or a claim of complete parity.

The next testable slice puts Read, Watch and Try in discovery, retains source-story/save/recall semantics, and contains three original explanatory clips, three clearly labeled curated source videos and three variable-driven activities. These are pilot counts, not the public-launch catalog or content-supply target. Source type and presentation format remain distinct.

Original videos use reproducible original geometry, original editorial captions, transcripts and an MIT provenance record. Source videos use the publisher's player after an explicit online-load action; no downloaded copy or MIT relicensing is implied. Every clip links to an existing idea and its source story. A source viewing guide is not labeled a full transcript. No video, sample, simulation or quiz passively marks an idea learned.

Activities must let a learner predict or choose, change an input, inspect an explained result and answer an authored check. Start with selection as an illustrative toy model, wavelength stretching and an accessibility contrast lab. Each discloses model limits and source support. Session activity state is not added to the personal library in this slice; scheduled recall remains deliberate and due-gated.

## Integration interfaces

- `domain/activities.ts`: `activities` metadata (`id`, `ideaId`, `title`, `summary`, `sourceUrl`), `activityForIdea(id)`, `findActivity(id)`, and public deterministic learning-model functions. No catalog imports or persistence.
- `ui/learning-activity.tsx`: `LearningActivity({ activityId, compact = false })`; a complete accessible variable-driven lesson, authored explanation/check and reset. Native React Native primitives, no new dependency. Source attribution and toy-model limits visible.
- `domain/videos.ts`: `videos: readonly VideoLesson[]`, `videosForIdea(id)` and `findVideo(id)`, typed by `media-types.ts`. Pure metadata, no binary imports. Exactly three original and three source entries.
- `ui/video-assets.ts`: static Metro asset requires for original keys `selection`, `infrared`, `contrast`; each maps `mp4`, `poster`, `captions` asset IDs. All generated files under `assets/lessons/`.
- `ui/learning-video.tsx` and `.web.tsx`: `LearningVideo({ lesson, active = true })`. Web uses HTML video with a WebVTT track; native uses SDK58 expo-video. Source YouTube embeds load only on explicit consent and unmount on inactivity. Original clips have controls, captions/transcript and a non-autoplay poster. Errors retain transcript and a retry path.
- `platform/playback-owner.ts`: `claimPlayback(stop)` yields `isCurrent()` / `release()`. New media ownership stops the previous owner. All asynchronous play intent checks its lease before playing. Video, TTS and voice audition share it. Blur/unmount/inactive/background stop playback; foreground never auto-resumes.
- Parent owns discovery format filtering/integration, routes, library compatibility, dependency installation, checks, exports and final commit/push. Child owners do not install packages, run exports, start shared servers or commit.

Acceptance uses the already agreed discovery/learning rules, LibraryStore and real app journeys. Required checks include format access, actual bundled-video decoding/time advance, no autoplay, only one active medium, stop on navigation/background, source-network opt-in, interactive input/output/check/reset, no invented learning progress, offline original playback and unchanged backup/recovery behavior. Native exports remain distinct from physical iPhone acceptance.

Full parity remains a separate tracked target: source/catalog breadth and cadence, deeper illustrated book pages, richer discovery, collection management, sharing/creation, offline packs, history, native UX and the separately designed hosted layer. The updated evidence inventory records newly established quiz/card-flip claims; it does not invent unknown signed-in behavior.
