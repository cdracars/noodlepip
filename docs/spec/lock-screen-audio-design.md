# Lock-screen and Control Center media command design (S178)

**Proposal, 2026-11-29.** Reviewed against baseline `0846add` and current queue source. Dependencies include Expo ~58.1.0, expo-speech ~58.0.4 and expo-video ~58.0.14; expo-audio and expo-av are absent. No controls or background playback are implemented by this document.

## Approved iPhone behavior — December 6, 2026

Cody chose foreground-only narration. The app respects iPhone Silent Mode, shows the no-sound hint during attempted narration, and stops card narration, queued story narration and voice previews when the screen locks or the app moves to the background. Unlocking the phone or returning to the app requires a fresh user action to start listening. The implemented app-state stop also covers inactive transitions. The lock-screen transport proposals below are historical design work.

S180 still requires a physical iPhone. Test each narration entry point with the Silent switch off before locking and backgrounding separately. On return, confirm no playback or queue advancement happens automatically. With Silent Mode on, verify that narration is inaudible and that the cue is available. Repeat the Silent Mode check after using a bundled video, since the installed expo-video SDK can change the shared audio-session category.

## Current behavior and gates

**Confirmed in source:** `src/ui/audio-queue-context.tsx` closes the queue on every AppState change other than `active`, including iOS `inactive`. Close invalidates the generation, releases preparation ownership, clears the session and stops owned narration. Library replacement/recovery and provider unmount also close it. There is no automatic resume. Explicit queues survive ordinary in-app navigation; single-card narration has its own screen/card stop policy. See [audio capabilities](audio-capabilities.md).

[React Native AppState](https://reactnative.dev/docs/appstate) documents iOS inactivity during system overlays and transitions. Opening Control Center may therefore end the queue; the exact transition needs device observation. **Neither lock-screen playback nor usable Control Center transport controls can be promised under current policy.** No remote-command or Now Playing integration exists here.

The December 6 decision resolves the foreground lifetime policy in [S177](swarm/platform.md#s177). Native build and device prerequisites still govern S180. The following analysis describes the earlier background-audio proposal. `UIBackgroundModes: ["audio"]` is an Info.plist declaration, not proof that speech continues. No App Store approval or legal conclusion is drawn. [S176 research](audio-session-research.md) records expo-video's unowned audio-session side effect and open native questions.

## Implementation candidates

**Confirmed from installed source:** expo-speech exposes no Now Playing publisher or media-session command bridge. Boundary events are character offsets, not audio timestamps. iOS pause/resume exist; Android pause/resume do not. The [SDK 58 Speech reference](https://docs.expo.dev/versions/v58.0.0/sdk/speech/) confirms that limitation.

**Confirmed in documentation, not installed or tested:** [Expo SDK 58 Audio](https://docs.expo.dev/versions/v58.0.0/sdk/audio/) exposes `AudioPlayer.setActiveForLockScreen(active, metadata, options)`. Metadata includes title, artist, albumTitle and artworkUrl. Options include next/previous and seek buttons plus isLiveStream. Its background recipe uses the config plugin's enableBackgroundPlayback, setAudioModeAsync with shouldPlayInBackground, and an appropriate interruptionMode. Plugin configuration requires a new binary. These APIs control an audio player; no documented TTS adapter was found. They do not establish control of expo-speech.

Two **unproven candidates** need a separate decision:

- Preserve TTS and prototype a local Expo native module for iOS Now Playing/remote commands and Android media-session lifecycle. This requires an owned audio policy, native development builds and device tests. Bridging events into JavaScript alone does not establish reliable execution while suspended.
- Render or obtain authorized audio files, then evaluate expo-audio. Speech-to-file generation, cache invalidation, voice/rate changes, storage and latency need their own design. No measured storage estimate exists; do not budget a fixed MB amount per 100 cards.

For Android, [MediaSessionCompat](https://developer.android.com/reference/android/support/v4/media/session/MediaSessionCompat) belongs to deprecated androidx.media. [Media3 MediaSession](https://developer.android.com/media/media3/session/control-playback) manages a Player and delegates its commands/state; background playback uses a service. A TTS Player adapter is additional engineering. Select the implementation later; do not mix Compat constants into Media3. No dependency is selected or installed.

## Proposed publisher contract

This is an application contract, not an existing SDK API. Publish one ownership-scoped snapshot containing session generation, public metadata, state and allowed commands; revoke that ownership on close. Late publications must not replace a newer session.

| Field                        | System-TTS value                                                          |
| ---------------------------- | ------------------------------------------------------------------------- |
| Title                        | Vetted catalog title, or generic privacy title                            |
| Artist                       | Noodlepip                                                                 |
| Artwork                      | Optional bundled neutral icon                                             |
| State                        | Preparing, playing, paused, or revoked, from current owned engine/session |
| Duration and elapsed seconds | Unknown; omit                                                             |
| Seek capability              | False                                                                     |
| Next/previous                | Live queue bounds and command readiness                                   |

Do not estimate seconds from characters, word counts or timers. Do not set a live-stream flag to hide a timeline: a finite TTS card is not a live broadcast. [Apple's live-stream property](https://developer.apple.com/documentation/mediaplayer/mpnowplayinginfopropertyislivestream.md) describes content identity. Omitted timing and disabled seek do **not** guarantee every OS/controller hides its scrubber or renders a particular layout. Reject unsupported seeks even if a controller sends one.

The queue publishes phase `playing` before `speak()` finishes asynchronous voice preparation. Narration's start callback updates separate narration state. A publisher must reconcile these states and ownership; queue phase alone cannot establish speech started. Revocation must remove our handlers and request metadata removal; UI disappearance timing remains OS-controlled.

## Proposed remote commands

The task says AudioQueueStore; the actual seam is `AudioQueueProvider` / `useStoryAudio()`.

| Command        | Existing seam and required guard                                                       |
| -------------- | -------------------------------------------------------------------------------------- |
| Toggle         | `togglePause()` for owned playing/paused speech, supported pause, no command in flight |
| Play           | Resume currently paused owned speech only; repeated Play is a no-op                    |
| Pause          | Pause currently playing owned speech only; repeated Pause is a no-op                   |
| Next/previous  | `next()` / `previous()` within bounds; reject preparing/busy sessions                  |
| Stop           | `close()`; invalidate pending work and revoke metadata                                 |
| Seek/time skip | Disabled and rejected                                                                  |

Play/Pause need a future idempotent boundary: the provider exposes only a toggle, with no acceptance result. Do not translate both commands blindly into toggles. Android TTS must not advertise pause/resume; Stop is truthful. Restarting a card is distinct from resume.

Retain generation, playback lease and library-baseline checks. Next/previous use `playAt`'s save-before-speak path. Failed writes preserve saved place and publish no false success. Only natural completion advances the queue. Completion, error, interruption, ownership replacement and policy closure revoke remote playback; remote events cannot resurrect closed sessions. Native acknowledgement during asynchronous persistence remains a prototype question.

## Privacy proposal

Current story queues resolve bundled catalog ideas, not arbitrary private writing. If expanded, default unknown/private titles to “Noodlepip listening”; omit collection names, bodies, reflections, identifiers and user artwork. Showing private titles requires explicit default-off consent and a lock-screen/connected-controller disclosure. Revocation immediately republishes generic metadata. Use bundled neutral artwork without remote image requests. These settings are not implemented.

## Acceptance matrix — native results untested

Record device/OS, voice, signed build identity, native implementation, observed AppState sequence, commands and audible outcome.

| Scenario                                                  | Required observation                                    |
| --------------------------------------------------------- | ------------------------------------------------------- |
| Current policy: Control Center, lock, background          | Close on non-active state; no automatic resume          |
| Approved future policy: same transitions                  | Owned commands and continuation match approved policy   |
| Duplicate/stale commands, rapid navigation                | No inverted toggle, invalid move or resurrected session |
| Failed/slow persistence, restore, video takeover          | Saved place/ownership preserved; stale metadata revoked |
| iOS pause; Android unsupported pause                      | Advertised capabilities match behavior                  |
| Unknown timing and unsolicited seeks                      | No fabricated timing; seeks rejected; record actual UI  |
| Calls, competing audio, headset disconnect, process death | Safe stop/recovery policy; no unintended restart        |
| Private metadata, consent revoke, connected controllers   | Generic defaults and prompt metadata replacement        |

Future mocked-bridge checks can verify dispatch and stale-event rejection; exports verify imports. Neither proves audible output, OS UI, interruptions or suspended execution. This review ran no builds, tests, installs, devices, account actions or application changes; only this document was corrected. Primary references above were retrieved on 2026-11-29.
