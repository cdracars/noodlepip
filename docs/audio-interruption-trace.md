# S179 audio interruption trace

Scope: S179 diagnosis, one paused-end contract fix (root-accepted), a unit tracer and one browser journey. Owned files: `src/platform/narration.ts`, `src/platform/narration.web.ts`, `src/platform/audio-interruption.test.ts`, `tests/audio-interruption.spec.ts` and this document. No playback-owner, manifest, dependency, export, git or device change. No fake phone or alarm event and no native module. Native device delivery stays S180.

Checked 2026-11-29. Git was not run, so the task baseline `479c780` was not verified.

## Question

1. Does a supported adapter interruption release or pause the playback owner without losing queue position?
2. Does interruption completion ever autoplay?
3. What is the smallest public event seam, and what must devices verify?

## Answer

- **Release, queue position and no autoplay hold for the supported web interruption code.** An engine `error` of `interrupted` or `canceled` releases the lease, publishes `idle` and reports `stopped`. `audio-queue-context.tsx` treats any reason other than `finished` as an interruption. It keeps `queue` and `targetIndex`, and does not call `finishTrack`.
- **Contract gap, now fixed.** A paused utterance that reached `onend` was reported as `finished`. The adapter already knew it was paused, so the queue only avoided advancing because of a React-side `phase === "paused"` check. The adapter now reports `stopped` in that case, on both adapters.
- **No public interruption event exists in installed `expo-speech` 58.0.4.** Do not add a native module or simulate a phone call.

## Platform evidence (installed source is primary)

`node_modules/expo-speech` 58.0.4:

- `src/Speech.ts` 25–31 registers only: `speakingStarted`, `speakingWillSayNextString`, `speakingDone`, `speakingStopped`, `speakingError`. There is no interruption, audio-focus or session event.
- `src/Speech.types.ts` 67–68 declares `onPause` and `onResume`, but `Speech.ts` 52–96 never registers them. Treat them as unavailable.
- `src/Speech.ts` 147–166: `pause()` and `resume()` throw `UnavailabilityError` when the native method is absent. Android has neither method.
- `ios/SpeechModule.swift` 82–88: `pauseSpeaking(at: .immediate)` and `continueSpeaking()`. `ios/SpeechModule.swift` 115–122: `didCancel` emits `speakingStopped`; 124–131: `didFinish` emits `speakingDone`. Whether AVSpeechSynthesizer emits either during a system audio interruption is **not established from this source**.
- `android/.../SpeechModule.kt` 178–180: `onStop(utteranceId, interrupted)` emits `speakingStopped` and ignores `interrupted`.
- `src/ExponentSpeech.web.ts` 95–98 maps web `onpause` to `speakingStopped`. The app's web build uses `narration.web.ts` directly, so this path is not used. Do not reuse expo-speech web for pause semantics.

Consequence: neither iOS nor Android reports an OS pause or interruption. An OS pause on iOS would leave the adapter in `playing` while the engine is paused. Not observed on a device.

## Adapter behavior

| Path                                                    | File:line                              | Behavior now                                                                  |
| ------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------- |
| Engine `onerror` `interrupted`/`canceled` while playing | `narration.web.ts` 234–239             | release lease, idle, `onDone("stopped")`; no advance                          |
| Engine `onend` while playing                            | 228–234                                | `onDone("finished")` (natural completion)                                     |
| Engine `onend` while paused                             | 228–234                                | cancel owned speech, resume the cleared flag, **`onDone("stopped")`** (fixed) |
| Competing media `claimPlayback`                         | `playback-owner.ts` 3–8                | previous owner `stop()` → `onDone("stopped")`                                 |
| Queue reacts to non-`finished`                          | `audio-queue-context.tsx` 143–157      | publish `interrupted`, keep `queue` and `targetIndex`                         |
| Queue advance                                           | 158–174 with `finishTrack`             | only after `finished`; `autoAdvance` defaults to `true`                       |
| Native `onDone`                                         | `narration.ts` (`endReason`, `onDone`) | paused end → `stopped` and `Speech.stop()` (fixed, source/type-verified only) |

Native paused-end behavior is not executed here. `narration.ts` imports `react-native` and `expo-speech`, so it cannot run under node or the browser fixture.

## Applied fix

- `narration.web.ts` `onend`: an end while paused reports `stopped`. The paused check still runs before release, so callback-once and stale-owner guards are unchanged.
- `narration.ts` `onDone`: `endReason(narration)` reads the paused state while the narration is still current. Root retained only the reason classification, with no new global engine-stop call for an already-ended native utterance. No iOS or Android event was added.

## Unit tracer

`src/platform/audio-interruption.test.ts`: three `node:test` cases using the real `narration.web.ts`, `playback-owner.ts` and `narration-state.ts`. Only the browser SpeechSynthesis public surface is faked. A test-local resolver appends `.ts` to relative specifiers, because Expo bundles these platform modules with extensionless imports. Root will add the platform test glob to `npm test`.

| Case                                                                                              | Before fix                                          | After fix |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------- |
| Engine end while paused → `stopped`                                                               | fail: actual `['finished']`, expected `['stopped']` | pass      |
| Supported `interrupted` error releases owner, no completion, late end is a no-op, `pause()` false | pass                                                | pass      |
| Competing foreground claim stops narration through the real owner                                 | pass                                                | pass      |

Command: `node --test src/platform/audio-interruption.test.ts`, run from `C:\Users\cdrac\code\noodlepip`. Before fix: 3 tests, 2 pass, 1 fail. After fix: 3 of 3 pass. Node prints a `MODULE_TYPELESS_PACKAGE_JSON` warning; it is harmless.

## Browser journey

`tests/audio-interruption.spec.ts`: one Playwright journey on `/story?id=story-darwin-origin-of-species`. It uses the `listen-controls.spec.ts` SpeechSynthesis fixture shape plus two fixture events. The `fixture:interrupt` event fires the engine's existing `interrupted` error on the active utterance, and `fixture:late-end` fires `end` on that interrupted utterance. It asserts:

- the same card and `Card 1 of N` are retained, with the stopped message and no Pause control;
- the engine is not speaking, and no alert appears;
- the spoken count is unchanged after the late end (no autoplay or advance);
- an explicit single-card Listen can claim the released owner (spoken count 2), then Stop listening;
- explicit `Restart audio card` replays the same card (spoken count 3).

Expected result on old and new builds: **characterization, not RED.** The journey does not reach the paused-end path, so it should pass without the fix. **Not run here**: root runs browser checks. Scoped checks run: eslint and prettier clean on the changed files; `tsc --noEmit` exit 0 for the project.

Limits: owner release is inferred from a successful explicit claim, not observed directly. Native narration is not exercised.

## Queue position

Not unit-tested. `AudioQueueProvider` is React state. The browser journey asserts the retained card and count. Playwright `tests/listen-controls.spec.ts` covers related pause and resume behavior; it was not run here.

## Platform and device limits

- iOS: system audio-interruption behavior of AVSpeechSynthesizer is unverified (whether it emits `didCancel`, `didFinish`, or nothing, and whether a pause persists). Physical iPhone work is S180.
- Android: no pause or resume in expo-speech; interruption flag ignored; audio focus untested.
- Web: browsers may report `audio-busy` or `audio-hardware`. These are not in `errorMessages` and show the generic failure message rather than an interruption. Not checked against the spec. Position is still kept and no autoplay follows.
- No devices were used.

## Next checks

- Root: run `tests/audio-interruption.spec.ts` in the browser.
- Root: add `src/platform/audio-interruption.test.ts` to the npm test glob; the resolver stays in that file.
- Consider a paused-end journey if root wants browser coverage of the fixed path.
- S180 on a physical iPhone and Android: does a call or Siri interruption produce `didCancel`, `didFinish` or nothing? Record the iOS version and device in `docs/validation.md`.
