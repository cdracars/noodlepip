# Foreground narration pause and resume

## Queue extension (0.10)

Narration done callbacks now carry `finished` or `stopped`. Only natural completion advances an explicit story queue. A preparation lease prevents a slow saved-place write from reclaiming playback after a user starts video. Generation and library-baseline guards prevent stale callbacks from speaking or writing after close/restore.

Single-card narration retains its screen/card stop policy. Explicit story queues continue across in-app navigation while foregrounded; OS backgrounding stops them with no automatic resume. Player navigation follows the live queue, while manual reader jumps stop the queue. Browser journeys use a deterministic speech engine fixture: they establish lifecycle and command behavior, not audible output or physical iPhone acceptance.

Verified 2026-11-29 against installed `expo-speech` 58.0.4, Expo SDK 58 documentation and the Web Speech draft. This covers foreground device narration, not recorded audio, lock-screen controls or background playback.

## Platform evidence

The [SDK 58 Speech reference](https://docs.expo.dev/versions/v58.0.0/sdk/speech/) exposes asynchronous pause/resume on iOS and web and explicitly excludes Android. Installed `node_modules/expo-speech/src/Speech.ts` checks native method availability. `ios/SpeechModule.swift` implements immediate `pauseSpeaking` and `continueSpeaking`; the Android module supplies neither method. Its `isSpeakingAsync` can also be true while paused, so that method cannot identify the button's action. The SDK still documents the physical iOS silent-mode limitation; this change adds no audio-session overrides.

The [Web Speech API draft, synthesis methods](https://webaudio.github.io/web-speech-api/#speechsynthesis-methods) specifies mid-utterance pause/resume. Cancel removes queued utterances but does not reset the global paused flag. The adapter therefore cancels its owned speech and clears its own paused state before subsequent narration. Feature detection checks both methods. Their presence is not proof that a particular browser/voice produces usable sound.

No primary source inspected establishes a universal Chrome fifteen-second pause failure or a safe universal workaround. That remains an unverified engine issue rather than a reason to periodically resume speech, use timers to fake position, or claim an Android resume capability.

## Implemented contract

- Existing `speak`, `stop`, voice selection and rate arguments remain. Every utterance still ends through exactly one done/error callback, including replacement and stop.
- `pauseSupported()` reports an available platform API: iOS on native, both methods on web, false on Android. Unsupported devices keep Stop and Listen and receive an explanation; stopping restarts from the beginning when Listen is selected again.
- `pause()` and `resume()` return promises of booleans. True means the owned command was accepted while its lease was still current, not that sound or exact audible position was measured. False covers unsupported, inactive or superseded sessions. Exceptions report an actionable error and end that owned session.
- Pause retains the foreground playback lease. Video, a voice sample or new narration can replace it; a later callback from the replaced utterance cannot restore it.
- Reactive state is starting, playing, paused, idle or error. Only the engine's start callback marks initially starting speech as playing. Stop publishes idle synchronously. Static rendering returns idle without accessing browser globals.
- No automatic resume follows route blur, card change, unmount or backgrounding. Those events stop the session as before. Resume is an explicit action within the same active session.

## Verification boundary

The real app journey seam uses a deterministic browser SpeechSynthesis fixture to exercise buttons, ownership replacement and late callbacks. It does not measure audible output or validate native engines. Root coordinates the old-export red and fresh-export green runs and records results separately. Type checks and JavaScript exports can validate imports, not iPhone silent mode, physical interruptions, voice quality or actual paused position. Those device gates remain open.

No dependency, permission, background mode, native project or library schema change is required.
