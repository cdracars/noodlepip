# Read, Watch, Try milestone

## Owner direction — 2026-12-06

Cody approved the exact U.S. Geological Survey groundwater video (YouTube ID `3rSnf-u0bzc`) for an unchanged, credited, tap-to-load embed in the U.S. app catalog. The catalog now has four original explainers and four external publisher videos. The groundwater entry links to the existing groundwater story and uses an original timed viewing guide. The publisher media stays on YouTube. [Terms, approval and timing evidence](usgs-video-rights-followup.md)

## Owner direction — 2026-12-04

- **S124:** Cody chose prerecorded local synthetic narration for selected clips using a voice cleared for redistribution in the public repository and offline app. After listening, Cody chose to keep the narrated Seasons pilot as a local preview. The app continues to use the silent Seasons clip. Future narrated clips are selected individually. The [pilot plan](recorded-narration-proposal.md#seasons-pilot-draft--2026-12-04) records the script and public-domain basis for the selected Piper `en_US-ljspeech-medium` voice.
- **S122:** Cody approved a 786,432-byte aggregate cap for bundled lesson MP4s, posters and captions. The cap applies to any later narrated replacement.

## Owner direction — 2026-11-30

- **S124:** Cody chose “Prepare a recorded-narration rights/cost proposal” for the question covering the four existing and new clips. This authorizes the proposal only. Exact recording/voice rights, cost and which clips are re-rendered remain for a later decision. All existing clips remain silent; no audio generation, purchase or bundle change is authorized by this answer. S124 stays open until its full decision criteria are met.
- **S122:** Cody chose “Defer the media budget.” The measured 674,941-byte total and proposed 786,432-byte cap are evidence and a proposal, respectively. No named budget is approved or enforced.
- **S142:** Cody chose “Approve groundwater model work,” retaining tides. This authorizes a sourced, illustrative pure drawdown model with explicit limits; it does not authorize real-well predictions or publication. Its model rules must pass before task credit. A later UI activity is outside S142's two-file model scope.

The [decision packet](final-40-decisions.md) records the reviewed options. These decisions do not waive phone, rights, hosting or signing gates.

The requested [recorded-narration proposal](recorded-narration-proposal.md) is now prepared. It compares a consenting human recording with a documented stock-TTS candidate, estimates script duration/cost/storage and proposes a separately authorized seasons sample. No option, service use, sample generation, re-render or spend has been approved by preparing it.

Date: 2026-11-29. Baseline: `9ed1776`. Cody requested video, interactives and broader Deepstash parity, then explicitly chose **both original explainers and source videos**. This amends the earlier text-first D1 default for the next local preview. It does not authorize paid hosting, accounts, scraped content or a claim of complete parity.

The next testable slice puts Read, Watch and Try in discovery, retains source-story/save/recall semantics, and contains four original explanatory clips, three clearly labeled curated source videos and three variable-driven activities. The fourth original clip (seasons) was added on 2026-11-29; see the amendment section below. These are pilot counts, not the public-launch catalog or content-supply target. Source type and presentation format remain distinct.

Original videos use reproducible original geometry, original editorial captions, transcripts and an MIT provenance record. Source videos use the publisher's player after an explicit online-load action; no downloaded copy or MIT relicensing is implied. Every clip links to an existing idea and its source story. A source viewing guide is not labeled a full transcript. No video, sample, simulation or quiz passively marks an idea learned.

Activities must let a learner predict or choose, change an input, inspect an explained result and answer an authored check. Start with selection as an illustrative toy model, wavelength stretching and an accessibility contrast lab. Each discloses model limits and source support. Session activity state is not added to the personal library in this slice; scheduled recall remains deliberate and due-gated.

## Integration interfaces

- `domain/activities.ts`: `activities` metadata (`id`, `ideaId`, `title`, `summary`, `sourceUrl`), `activityForIdea(id)`, `findActivity(id)`, and public deterministic learning-model functions. No catalog imports or persistence.
- `ui/learning-activity.tsx`: `LearningActivity({ activityId, compact = false })`; a complete accessible variable-driven lesson, authored explanation/check and reset. Native React Native primitives, no new dependency. Source attribution and toy-model limits visible.
- `domain/videos.ts`: `videos: readonly VideoLesson[]`, `videosForIdea(id)` and `findVideo(id)`, typed by `media-types.ts`. Pure metadata, no binary imports. Exactly four original and three source entries (the seasons original was added 2026-11-29).
- `ui/video-assets.ts`: static Metro asset requires for original keys `selection`, `infrared`, `contrast`, `seasons`; each maps `mp4`, `poster`, `captions` asset IDs. All generated files under `assets/lessons/`.
- `ui/learning-video.tsx` and `.web.tsx`: `LearningVideo({ lesson, active = true })`. Web uses HTML video with a WebVTT track; native uses SDK58 expo-video. Source YouTube embeds load only on explicit consent and unmount on inactivity. Original clips have controls, captions/transcript and a non-autoplay poster. Errors retain transcript and a retry path.
- `platform/playback-owner.ts`: `claimPlayback(stop)` yields `isCurrent()` / `release()`. New media ownership stops the previous owner. All asynchronous play intent checks its lease before playing. Video, TTS and voice audition share it. Blur/unmount/inactive/background stop playback; foreground never auto-resumes.
- Parent owns discovery format filtering/integration, routes, library compatibility, dependency installation, checks, exports and final commit/push. Child owners do not install packages, run exports, start shared servers or commit.

Acceptance uses the already agreed discovery/learning rules, LibraryStore and real app journeys. Required checks include format access, actual bundled-video decoding/time advance, no autoplay, only one active medium, stop on navigation/background, source-network opt-in, interactive input/output/check/reset, no invented learning progress, offline original playback and unchanged backup/recovery behavior. Native exports remain distinct from physical iPhone acceptance.

Full parity remains a separate tracked target: source/catalog breadth and cadence, deeper illustrated book pages, richer discovery, collection management, sharing/creation, offline packs, history, native UX and the separately designed hosted layer. The updated evidence inventory records newly established quiz/card-flip claims; it does not invent unknown signed-in behavior.

## Amendment 2026-11-29: fourth original explainer (seasons)

Scope: swarm tasks S116 through S121 and S125, on baseline `ff33eff` plus shared work. Authorized as local Read, Watch and Try only. This amends the pilot count from three to four original clips. It adds no paid voice, hosting, account, third-party frame, music or narration.

### Choice and link

- Idea: `discovery-a-seasons-steady-axis` ("The tilt stays put while Earth travels"), in `story-release-a-seasons` (NASA Space Place, "What Causes the Seasons?"). Chosen because the Release A card already has a verified primary page and a simple model that the clip can animate without any imported imagery.
- Clip id: `video-seasons`; asset key `seasons`; files `assets/lessons/seasons.{mp4,png,vtt}`.
- Learning objective: Northern-hemisphere summer and winter follow the lean of a steady tilted axis as Earth orbits the Sun. Distance is not part of this clip.

### Fact map (source-verified 2026-11-29)

Both pages were fetched directly with plain HTTP GET (no search, no third-party service): [NASA Space Place](https://spaceplace.nasa.gov/seasons/en/) returned 200; [NWS Why Do We Have Seasons?](https://www.weather.gov/lmk/seasons) returned 200.

| Claim used on screen                                                                        | Primary-source location                                                                                                              | Status                            |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| Earth's axis is tilted about 23.5 degrees                                                   | NWS: "Since the tilt of the axis is 23 1/2 degrees"                                                                                  | Source fact                       |
| The axis keeps pointing the same way as Earth orbits                                        | NASA: "its tilted axis always points in the same direction"                                                                          | Source fact                       |
| Around June the North Pole tilts toward the Sun, so it is summer in the Northern Hemisphere | NASA: "the North Pole tilting toward the Sun (around June)"; NWS: "points most toward the sun in June (specifically around June 21)" | Source fact (date is approximate) |
| Around December the North Pole tilts away, so it is winter there                            | NASA: South Pole tilting toward the Sun "around December"; NWS: "away from the sun around December 21"                               | Source fact (date is approximate) |

### Simplifications (model limits, shown on screen or in the caption)

- The drawing is not to scale: Earth, Sun and orbit distances are not proportional, and the orbit is drawn as a circle.
- The tilt is drawn as one fixed direction in the drawing plane. The clip shows one year. The card's own limit says its pencil model "pictures a single year rather than much longer spans"; this clip inherits that limit. The impact account of Earth's tilt is omitted from the card (see [release-a-provenance.md](../release-a-provenance.md)).
- Dates are "around June" and "around December", not exact solstice moments. NWS gives June 21 and December 21 as approximate.
- The clip does not show sunlight per square centimeter (NWS's flashlight comparison), distance, equinox dates, or Southern Hemisphere timing beyond the reversal stated in NWS. It does not claim that distance is or is not a cause; that belongs to the other seasons cards.
- Captions are original editorial text, not quotations. Drawn colors identify roles; they are not a physical color rendering.

### Storyboard (20.00 s, 540 by 960, 12 fps, 240 frames, silent)

| Time (s) | Visual                                                                                                                                                     | Caption (transcript, one source for VTT and burned-in text)            |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 0–5      | Sun at center; circular orbit; Earth at the June position (bottom). A tilted axis with an N end, plus faint copies of the same direction around the orbit. | Earth's axis is tilted about 23.5 degrees and keeps pointing one way.  |
| 5–10     | Earth still at the June position until 9 s; the lean stays toward the Sun.                                                                                 | Around June the North Pole leans toward the Sun: summer in the north.  |
| 10–15    | Earth glides from the June position to the December position (9 s to 13 s). Faint direction copies remain.                                                 | Around December the North Pole leans away: winter in the north.        |
| 15–20    | Earth held at the December position; the axis direction unchanged.                                                                                         | A simple drawing: not to scale, and it shows one year, not long spans. |

Caption rules: cues are contiguous from 0 to 20 s, each lasts 5 s, and each text is read at or under the proposed 17 characters-per-second guard (named `MAX_READING_RATE_CPS` in the caption test; it is a proposed engineering limit, not a standard). Legacy-clip gaps are reported in [media-provenance.md](../media-provenance.md), not rewritten here.

### Narration and audio

S124 (narration decision) remains gated and open. The seasons clip, like the other three, stays silent with captions and a transcript. It has no audio stream.
