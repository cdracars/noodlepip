# Audio session research (S176)

- **Task:** S176, "Research iOS audio session category and hardware silent switch behavior" (`docs/spec/swarm/platform-tasks.json`, `docs/spec/swarm/platform.md` section S176).
- **Baseline:** `ff33eff`. The working tree already had unrelated uncommitted changes; none were touched.
- **Researched:** 2026-11-29.
- **Installed versions:** `expo` 58.1.0, `expo-speech` 58.0.4, `expo-video` 58.0.14 (`package.json`). `expo-audio` and `expo-av` are **not installed**, so their source was not inspected.
- **Method:** reads of installed source under `node_modules/`, official Expo v58 documentation, and Apple developer documentation. No device, runtime, install, build or test was run.

## Evidence labels

- **Confirmed (source):** read in an installed package at the path given.
- **Confirmed (doc):** stated in a primary document fetched on 2026-11-29.
- **Proposal:** a recommended design, not verified.
- **Untested:** behavior that requires a physical device or runtime run.
- **Unknown:** not established by any source read here.

## Answers to the S176 acceptance criteria

### 1. Does expo-speech or expo-av/expo-audio control `AVAudioSessionCategoryPlayback` on iOS in SDK 58?

- **expo-speech: no.** Confirmed (source): nothing under `node_modules/expo-speech/ios`, `src` or `android` references `AVAudioSession`, `setCategory` or `AVAudioSessionCategory`. The only audio-session hook is the `useApplicationAudioSession` option, which maps to `AVSpeechSynthesizer.usesApplicationAudioSession` (`ios/SpeechModule.swift:56-57`, `ios/SpeechOptions.swift:13`, `src/Speech.types.ts:27-30`). Its doc comment says that `false` makes the system create a separate session that manages speech, mixing and ducking.
- **expo-av: not assessed.** Not installed. The official v58.0.0 path `sdk/av` returned HTTP 404 on 2026-11-29.
- **expo-audio: not assessed from source.** Not installed. Its official v58 doc shows `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' })` and states that iOS background playback requires the audio background mode. Whether that call sets `AVAudioSessionCategoryPlayback` is unverified. Adding the package is a dependency decision outside this research.
- **expo-video (installed, and already used by the app): yes, as a side effect.** Confirmed (source):
  - `node_modules/expo-video/ios/AudioSessionPolicy.swift:68-73` returns category `.playback` with mode `.moviePlayback`, except when the current category is `.playAndRecord` (lines 43-50).
  - `VideoManager.swift:109-134` applies that policy to the shared `AVAudioSession` and calls `setActive(true)` when audio is outputting.
  - Triggers include `VideoPlayer.swift:22`, `:65`, `:93`, `:100`, `:396` and `VideoView.swift:36`.
  - In this repo, `src/ui/learning-video.tsx:10` imports `expo-video`. `src/ui/swipe-feed.tsx:53` and `src/app/watch.tsx:10` render it.
  - **Consequence:** whether narration runs under Playback depends on whether a video player was created earlier in the process. That is an order-dependent side effect that the repo does not own or configure. **Untested** on device.

### 2. Requirements for playback to continue when the Ring/Silent switch is Silent

- **Confirmed (doc, Apple, AVAudioSession):** the default session "silences any audio the app is playing" when the Ring/Silent switch is silent, and locking the device silences app audio. The Playback category "continues with the Silent switch set to silent or when the screen locks". Ambient is silenced by the switch. Sources: <https://developer.apple.com/documentation/avfaudio/avaudiosession>, <https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback>, <https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/ambient>.
- **Confirmed (doc, Expo SDK 58 Speech):** "On iOS physical devices, expo-speech won't produce sound if the device is in silent mode." Source: <https://docs.expo.dev/versions/v58.0.0/sdk/speech/>.
- **Derived requirement (to be tested):** narration continues with the switch on only if the audio that `AVSpeechSynthesizer` renders goes through a session whose category is Playback. Nothing in app code sets that category. Under default conditions, narration is therefore expected to be silent in silent mode, which matches the Expo note.
- **Unknown:** the default value of `usesApplicationAudioSession` is not stated in the Apple text fetched. Expo's wording implies that the default is the app's own session. Whether `AVSpeechSynthesizer` honors a Playback category as strictly as `AVAudioPlayer` does is **untested**.
- **Product decision needed:** whether narration should sound with the switch on. `docs/spec/swarm/platform.md` S177 assumes yes. That is a product choice, not something this research can settle.

### 3. Exact `app.json` configuration for background audio

- **Confirmed (doc, Expo config):** `ios.infoPlist` is a dictionary merged into the native `Info.plist`. Source: <https://docs.expo.dev/versions/v58.0.0/config/app/>.
- **Confirmed (doc, Apple):** the `UIBackgroundModes` key with the value `audio` enables the audio background mode. The Background Modes capability must also be enabled in Xcode. Source: <https://developer.apple.com/documentation/bundleresources/information-property-list/uibackgroundmodes>.
- **Proposal (not applied; gated by S177 and App Store review, per `platform.md`):**
  ```json
  "ios": {
    "infoPlist": { "UIBackgroundModes": ["audio"] }
  }
  ```
  This is the only app.json change that this research supports. The current `app.json` has no `ios.infoPlist`, and its only plugin is `expo-router`.
- **Expo audio plugin (alternative, not researched further):** the official expo-audio doc lists an `enableBackgroundPlayback` plugin option that adds the iOS audio background mode. It needs `expo-audio`, which is not installed.
- **Background config is not sufficient.** The `UIBackgroundModes` entry declares background capability. It does not set a category, and Apple's docs tie continued playback to the category. Whether `AVSpeechSynthesizer` keeps speaking in the background with this key is **untested**. Expo's speech module sets no category, so this key alone cannot be assumed to make speech work.

## Android

- **Confirmed (source):** `node_modules/expo-speech/android/src/main/java/expo/modules/speech/SpeechModule.kt`, `speakOut` (lines 108-156), sets pitch, rate, language, voice and volume (`KEY_PARAM_VOLUME`). It sets no `AudioAttributes` or stream type and requests no audio focus. No `audio`-related call appears in the Expo speech Kotlin files.
- **Confirmed (doc):** pause and resume are not available on Android (`src/Speech.ts:147-165` comments; official speech doc).
- **Unknown:** the `TextToSpeech` default stream and whether the engine ducks other audio. The fetched `TextToSpeech` reference did not yield extractable text about the default stream in this pass.
- **Untested:** Android ducking or interruption with a music app playing. Expo does not request focus, so `AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK` (<https://developer.android.com/reference/android/media/AudioManager>) is not used by the module.

## Pause and resume (context)

- **Confirmed (source):** iOS `pause` and `resume` call `pauseSpeaking(at: .immediate)` and `continueSpeaking()` (`ios/SpeechModule.swift:82-88`). Web uses `speechSynthesis.pause()` and `resume()` (`src/ExponentSpeech.web.ts:126-130`).
- **Confirmed (use):** the app's `src/platform/narration.ts` calls `Speech.speak` with `rate`, `voice` and callbacks (lines 83-92). It does not pass `useApplicationAudioSession`.

## Untested native behavior

Each test should record the device model, OS version, Expo build and app build ID.

| ID  | Test                                                                             | Expected from sources                               | Result   |
| --- | -------------------------------------------------------------------------------- | --------------------------------------------------- | -------- |
| T1  | iOS physical device, no video player created, Ring/Silent switch silent, narrate | Silent (Expo doc)                                   | Untested |
| T2  | Same, but after a video player has been created in the session                   | Audible if Playback is set (expo-video side effect) | Untested |
| T3  | `useApplicationAudioSession` set to `false` versus unset                         | Separate system session per Expo wording            | Untested |
| T4  | Screen lock during speech, with and without `UIBackgroundModes: audio`           | Unknown for speech                                  | Untested |
| T5  | Incoming call and other app audio: interruption, `pause` and `resume`            | Unknown                                             | Untested |
| T6  | Android with music playing: ducking and focus                                    | Unknown                                             | Untested |
| T7  | Android with the screen off                                                      | Unknown                                             | Untested |

## Proposals

- **P1.** Do not add `UIBackgroundModes` or `ios.infoPlist` until the S177 gate (App Store review) is closed.
- **P2.** Do not rely on the expo-video side effect for narration policy. Keep the current behavior (silent under the switch) as the documented default until T1 to T3 are run.
- **P3.** If the product wants narration to sound under the switch, choose one explicit mechanism in a separate task. Options are (a) adding `expo-audio` and calling `setAudioModeAsync`, which is a dependency change, or (b) a small native module. Option (a) is the simpler choice if a dependency is acceptable.
- **P4.** Make the narration audio policy an explicit, named setting with tests, rather than an implicit consequence of which screens have mounted.
- **P5.** Record native device results separately from JavaScript export checks, as `AGENTS.md` requires.

## Limits

- No device, runtime, install or build was used. Every "untested" item above remains open.
- Official docs were fetched at the `v58.0.0` path, while the installed `expo` package is 58.1.0. The speech doc's recommended version (~58.0.4) matches the installed `expo-speech`.
- Apple pages were read through their JSON data endpoints. The default value of `usesApplicationAudioSession` and the behavior of `AVSpeechSynthesizer` under each category were not located.
- No legal or App Store review conclusion is drawn here.

## Sources

- Expo SDK 58 Speech: <https://docs.expo.dev/versions/v58.0.0/sdk/speech/>
- Expo SDK 58 Audio: <https://docs.expo.dev/versions/v58.0.0/sdk/audio/>
- Expo app config (`ios.infoPlist`): <https://docs.expo.dev/versions/v58.0.0/config/app/>
- Apple AVAudioSession: <https://developer.apple.com/documentation/avfaudio/avaudiosession>
- Apple Playback category: <https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback>
- Apple Ambient category: <https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/ambient>
- Apple AVSpeechSynthesizer.usesApplicationAudioSession: <https://developer.apple.com/documentation/avfaudio/avspeechsynthesizer/usesapplicationaudiosession>
- Apple UIBackgroundModes: <https://developer.apple.com/documentation/bundleresources/information-property-list/uibackgroundmodes>
- Android AudioManager: <https://developer.android.com/reference/android/media/AudioManager>
- Installed: `node_modules/expo-speech/` (58.0.4), `node_modules/expo-video/ios/AudioSessionPolicy.swift`, `node_modules/expo-video/ios/VideoManager.swift`, `src/platform/narration.ts`, `src/ui/learning-video.tsx`
- Retrieved: 2026-11-29
