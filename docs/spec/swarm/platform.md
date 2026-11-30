# platform task criteria

Generated from the authoritative JSON and progress; update those sources and run render. These are work items, including research and verification, rather than a count of new independent features.

## S161

**Research Expo Speech and Web Speech pause and resume capabilities**

Document native iOS/Android expo-speech and browser SpeechSynthesis pause/resume API support, limitations, and bug workarounds in a technical reference.

- Document whether Speech.pause() and Speech.resume() exist in Expo SDK 58 across iOS, Android, and Web.
- Identify platform-specific failure modes such as Chrome 15-second pause timeout and Android Speech engine limitations.
- Propose unified pause/resume contract signatures for src/platform/narration.ts and narration.web.ts.

State: complete. Seam: research. Effort: small. Batch: platform-listening-core.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/audio-capabilities.md`.

Specification references: A01, D05.

## S162

**Define pause and resume interfaces in platform narration adapters**

Extend narration platform adapters with pause() and resume() operations while preserving the single-playback lease.

- Export pause() and resume() functions in narration.ts and narration.web.ts matching the established single-lease lifecycle.
- Ensure calling pause() transitions narration state to paused without releasing playback lease to competing media.
- Ensure resume() restarts speech at current position where supported or cleanly handles unsupported engine fallback.

State: complete. Seam: journey. Effort: small. Batch: platform-listening-core.

Dependencies: [S161](platform.md#s161).

Gate: none recorded.

Candidate ownership: `src/platform/narration.ts`, `src/platform/narration.web.ts`, `tests/listen-controls.spec.ts`.

Specification references: A01.

## S163

**Implement narration state machine with paused and playing statuses**

Provide a reactive playback state hook or store exposing idle, playing, paused, and error states to UI components.

- State store transitions cleanly through idle, playing, paused, and stopped without dropping subscribers.
- Stopping or releasing playback transitions state to idle and notifies listeners synchronously.
- Server snapshot returns idle for static web rendering.

State: complete. Seam: journey. Effort: small. Batch: platform-listening-core.

Dependencies: [S162](platform.md#s162).

Gate: none recorded.

Candidate ownership: `src/ui/narration-state.ts`, `tests/listen-controls.spec.ts`.

Specification references: A01.

## S164

**Update ListenButton with explicit Play, Pause, and Resume controls**

Upgrade ListenButton UI to render pause and resume toggles with accessible labels and state announcements.

- ListenButton displays Resume when paused and Pause when actively speaking.
- Screen reader accessibilityLabel accurately reflects current toggle action: Listen, Pause, or Resume.
- Switching cards stops previous speech and resets the button state to initial Listen.

State: complete. Seam: journey. Effort: small. Batch: platform-listening-core.

Dependencies: [S163](platform.md#s163).

Gate: none recorded.

Candidate ownership: `src/ui/listen-button.tsx`, `tests/listen-button.spec.ts`.

Specification references: A01, X02.

## S165

**Implement speech boundary tracking for word and sentence offsets**

Capture boundary events (word/sentence character indices) from speech engines and publish active utterance progress.

- Attach onBoundary listeners in web SpeechSynthesis and native expo-speech adapters where available.
- Emit normalized character range { start, end } to progress callback on spoken word transitions.
- Safely ignore or approximate boundary events when the host engine does not fire them.

State: complete. Seam: rules. Effort: medium. Batch: platform-listening-core.

Dependencies: [S162](platform.md#s162).

Gate: none recorded.

Candidate ownership: `src/domain/speech-boundary.ts`, `src/domain/speech-boundary.test.ts`, `src/platform/narration.ts`, `src/platform/narration.web.ts`.

Specification references: A01.

## S166

**Implement missing voice auto-fallback to device default**

Modify narration voice resolution to fall back gracefully to system default instead of hard error when a saved voice is uninstalled.

- When specified voiceId is absent from available voices, log a warning and proceed with undefined voice (system default).
- Only fail if zero voices exist on the device or synthesis engine is disabled.
- Update voice-choice session store if a previously selected voice is no longer present.

State: gated:decision. Seam: rules. Effort: small. Batch: platform-listening-core.

Dependencies: [S162](platform.md#s162).

Gate: Automatic fallback changes the existing explicit selected-voice policy and can select a different online speech service. Current app already offers explicit device-default recovery; decide before silently substituting a voice..

Candidate ownership: `src/platform/narration.ts`, `src/platform/narration.web.ts`, `src/platform/narration.test.ts`.

Specification references: A01.

## S167

**Design audio queue domain model for multi-card continuous narration**

Specify immutable queue state, playlist ordering, card transitions, and auto-advance rules for continuous listening.

- AudioQueue structure represents ordered card IDs, current index, playback status, and auto-advance flag.
- Pure queue navigation functions nextTrack, previousTrack, and jumpToTrack return new state without mutating input.
- Reaching the end of the queue transitions status to completed without throwing.

State: complete. Seam: rules. Effort: small. Batch: platform-listening-queue.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/audio-queue.ts`, `src/domain/audio-queue.test.ts`, `src/ui/audio-queue-context.tsx`, `src/ui/mini-player.tsx`, `src/app/story.tsx`, `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/platform/narration.ts`, `src/platform/narration.web.ts`, `src/ui/narration-state.ts`, `tests/story-listening.spec.ts`.

Specification references: A01.

## S168

**Manage continuous playback across cards**

Build reactive store bridging audio queue state to platform narration speak/onDone handlers.

- When current card finishes speaking, queue advances to next card and invokes speak() automatically if auto-advance is enabled.
- Stopping or clearing queue halts active narration and releases playback owner lease.
- Reactive session exposes ordered IDs, queue index/status and preparing/playing/paused/error/completed phases to consumers.

State: complete. Seam: journey. Effort: medium. Batch: platform-listening-queue.

Dependencies: [S167](platform.md#s167), [S163](platform.md#s163).

Gate: none recorded.

Candidate ownership: `src/domain/audio-queue.ts`, `src/domain/audio-queue.test.ts`, `src/ui/audio-queue-context.tsx`, `src/ui/mini-player.tsx`, `src/app/story.tsx`, `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/platform/narration.ts`, `src/platform/narration.web.ts`, `src/ui/narration-state.ts`, `tests/story-listening.spec.ts`.

Specification references: A01.

## S169

**Build persistent MiniPlayer component for continuous listening**

Create a compact floating mini-player bar showing playing card title, play/pause, next, and close actions.

- MiniPlayer renders above bottom tab bar when audio queue is active and dismisses when stopped.
- Tapping player navigates to current card reader without resetting audio position.
- Next and Previous buttons trigger queue track advance and update displayed title.

State: complete. Seam: journey. Effort: medium. Batch: platform-listening-queue.

Dependencies: [S168](platform.md#s168).

Gate: none recorded.

Candidate ownership: `src/domain/audio-queue.ts`, `src/domain/audio-queue.test.ts`, `src/ui/audio-queue-context.tsx`, `src/ui/mini-player.tsx`, `src/app/story.tsx`, `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/platform/narration.ts`, `src/platform/narration.web.ts`, `src/ui/narration-state.ts`, `tests/story-listening.spec.ts`.

Specification references: A01, X01.

## S170

**Integrate continuous story listening into StoryReader**

Start ordered foreground listening at the current story card; reader follows successfully saved queue transitions.

- Tapping 'Listen to story' loads all story cards into audio queue starting from current card.
- Reader follows saved queue advances; manual card jumps and practice stop same-story audio. Opening the player follows live queue intent instead of a stale card snapshot.
- User can cancel story playback at any time via MiniPlayer close button.

State: complete. Seam: journey. Effort: small. Batch: platform-listening-queue.

Dependencies: [S169](platform.md#s169).

Gate: none recorded.

Candidate ownership: `src/domain/audio-queue.ts`, `src/domain/audio-queue.test.ts`, `src/ui/audio-queue-context.tsx`, `src/ui/mini-player.tsx`, `src/app/story.tsx`, `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/platform/narration.ts`, `src/platform/narration.web.ts`, `src/ui/narration-state.ts`, `tests/story-listening.spec.ts`.

Specification references: A01, C02.

## S171

**Handle route blur and screen dismissal during queued playback**

Keep explicit queue playback across in-app navigation while the app is foreground; stop on OS background and suspend on competing media.

- In-app tab/Today/Review navigation keeps an explicitly started foreground queue; OS background stops it without automatic resume.
- Competing video/voice playback revokes the queue lease without an onDone callback advancing the next track.
- Closing the player prevents pending work or late callbacks from starting another track.

State: complete. Seam: journey. Effort: small. Batch: platform-listening-queue.

Dependencies: [S169](platform.md#s169).

Gate: none recorded.

Candidate ownership: `src/domain/audio-queue.ts`, `src/domain/audio-queue.test.ts`, `src/ui/audio-queue-context.tsx`, `src/ui/mini-player.tsx`, `src/app/story.tsx`, `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/platform/narration.ts`, `src/platform/narration.web.ts`, `src/ui/narration-state.ts`, `tests/story-listening.spec.ts`.

Specification references: A01.

## S172

**Build text segmenter dividing card body into highlightable sentence chunks**

Implement pure text segmentation utility splitting prose into indexed word and sentence span tokens.

- Splits card text into sentences and words with exact UTF-16 character offsets.
- Handles abbreviations, quotation marks, and punctuation without miscalculating token boundaries.
- Provides lookup function mapping character index to active token span.

State: complete. Seam: rules. Effort: small. Batch: platform-listening-follow.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/text-segmenter.ts`, `src/domain/text-segmenter.test.ts`.

Specification references: A01.

## S173

**Create FollowAlongText component with active word and sentence highlighting**

Render card text with dynamic highlight style applied to current spoken token based on speech boundary events.

- Applies accessible highlight styling with sufficient color contrast to current spoken sentence.
- Renders plain text without layout shifts or text jitter when highlighting updates.
- Falls back to un-highlighted prose when speech boundary events are unavailable on the platform.

State: complete. Seam: journey. Effort: medium. Batch: platform-listening-follow.

Dependencies: [S172](platform.md#s172), [S165](platform.md#s165).

Gate: none recorded.

Candidate ownership: `src/ui/follow-along-text.tsx`, `src/ui/listen-button.tsx`, `src/app/story.tsx`, `tests/follow-along.spec.ts`.

Specification references: A01, X01.

## S174

**Add auto-scroll tracking for long card prose during narration**

Keep valid engine-reported spoken text in the single-card Story viewport using measured geometry, with temporary manual-scroll suppression and reduced-motion behavior.

- When active spoken sentence moves below viewport fold, container scrolls sentence into view.
- User manual drag temporarily suppresses auto-scroll to prevent touch fighting.
- Auto-scroll respects prefers-reduced-motion by using instantaneous jump instead of smooth animation.

State: complete. Seam: journey. Effort: small. Batch: platform-listening-follow.

Dependencies: [S173](platform.md#s173).

Gate: none recorded.

Candidate ownership: `src/ui/follow-along-text.tsx`, `src/app/story.tsx`, `tests/follow-along-scroll.spec.ts`.

Specification references: A01, X01.

## S175

**Add toggle setting for follow-along reading highlight**

Allow readers to enable or disable spoken text highlighting in Settings and reader preferences.

- Preference 'followAlongHighlight' persists in library preferences and defaults to true.
- When disabled, narration speaks normally without rendering visual highlight spans.
- Toggling setting in Settings updates active reader immediately.

State: complete. Seam: store. Effort: small. Batch: platform-listening-follow.

Dependencies: [S173](platform.md#s173).

Gate: none recorded.

Candidate ownership: `src/domain/library.ts`, `src/domain/learning-history.ts`, `src/domain/backup.ts`, `src/domain/highlight-preference.test.ts`, `src/app/settings.tsx`, `src/app/story.tsx`, `src/ui/follow-along-text.tsx`, `tests/highlight-preference.spec.ts`.

Specification references: A01.

## S176

**Research iOS audio session category and hardware silent switch behavior**

Document Expo Audio/Speech audio session categories (playback vs ambient) and ducking behavior on iOS and Android.

- Determine if expo-speech or expo-av/expo-audio controls AVAudioSessionCategoryPlayback on iOS in Expo SDK 58.
- Document requirements for audio playback to continue when iOS Ring/Silent hardware switch is set to Silent.
- Specify exact configuration required for Expo app.json plugins to enable background audio capabilities.

State: complete. Seam: research. Effort: small. Batch: platform-listening-native.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/audio-session-research.md`.

Specification references: A02, D05.

## S177

**Configure iOS background audio mode and audio session in app.json**

Add UIBackgroundModes audio declaration and configure audio session category for non-silent playback.

- app.json ios.infoPlist includes UIBackgroundModes with 'audio'.
- Audio session is initialized with AVAudioSessionCategoryPlayback so narration sounds with Silent switch on.
- Exported iOS Info.plist declares the audio background mode; this is not an entitlement or proof of native playback.

State: gated:decision. Seam: device. Effort: small. Batch: platform-listening-native.

Dependencies: [S176](platform.md#s176).

Gate: Adding UIBackgroundModes requires review of Apple Store Guidelines before submission.

Candidate ownership: `app.json`, `docs/spec/audio-session-research.md`.

Specification references: A02.

## S178

**Design lock-screen and Control Center media command integration**

Draft architecture for lock-screen metadata (Now Playing info) and remote transport controls (play, pause, next, prev).

- Specify ownership-scoped metadata and command lifecycle; unknown system-TTS duration and playback seconds are omitted rather than estimated.
- Map supported transport handlers to the existing queue actions; inactive/background lifetime remains an explicit prerequisite.
- Compare native integration candidates and documented SDK limitations without selecting a dependency or claiming device behavior.

State: complete. Seam: research. Effort: small. Batch: platform-listening-native.

Dependencies: [S168](platform.md#s168), [S176](platform.md#s176).

Gate: none recorded.

Candidate ownership: `docs/spec/lock-screen-audio-design.md`.

Specification references: A02.

## S179

**Model foreground audio interruption transitions**

Define and exercise adapter interruption events without claiming a model test reproduces real phone-call or alarm delivery.

- An injected supported interruption event releases or pauses the current playback owner without losing queue position.
- Interruption completion never autoplays without the explicitly selected resume policy.
- Platform event availability and Android fallback are documented from S161; real device delivery remains S180.

State: complete. Seam: rules. Effort: small. Batch: platform-listening-native.

Dependencies: [S162](platform.md#s162).

Gate: none recorded.

Candidate ownership: `src/platform/narration.ts`, `src/platform/narration.web.ts`, `src/platform/audio-interruption.test.ts`, `tests/audio-interruption.spec.ts`, `docs/audio-interruption-trace.md`.

Specification references: A02.

## S180

**Physical iPhone test of audio playback under silent switch and lock screen**

Verify on physical iOS hardware that narration plays when device is in silent mode and obeys lock-screen pause.

- Physical iPhone reproduces narration audio when the side silent switch is toggled to silent.
- Locking physical device keeps queued narration playing without premature cutoff.
- Record physical test results in docs/validation.md citing iOS version and device model.

State: gated:device. Seam: device. Effort: medium. Batch: platform-listening-native.

Dependencies: [S177](platform.md#s177), [S179](platform.md#s179).

Gate: Testing hardware silent switch and physical lock-screen playback requires an actual iPhone.

Candidate ownership: `docs/validation.md`, `docs/spec/lock-screen-audio-design.md`.

Specification references: A02, D8.

## S181

**Define ContentPack schema and manifest validation rules**

Establish strict TypeScript interface and validator for downloadable versioned content packs.

- ContentPackManifest defines packId, version, title, description, sizeBytes, sha256, license, cardCount, and minAppVersion.
- Validator rejects manifests with malformed semver, missing required fields, or unrecognized licenses.
- Schema ensures pack content structure isolates cards, stories, checks, and media assets.

State: complete. Seam: rules. Effort: small. Batch: platform-pack-manifest.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/content-pack-types.ts`, `src/domain/content-pack-types.test.ts`.

Specification references: O01, D02.

## S182

**Implement checksum and payload integrity verification for content packs**

Verify exact staged payload size and SHA-256 against its manifest using installed native file hashing and a bounded Web Crypto buffer path. This establishes observed-byte integrity, not publisher authenticity or installed-pack activation.

- Public known vectors, binary payloads and corruption distinguish size mismatch, digest mismatch and unavailable hashing.
- Native hashing uses the installed SDK file digest; web hashing has a documented 8 MiB input-buffer limit, not a quota or total-RAM guarantee. Unsupported cases never return verified.
- The verifier changes no library or registry state. Future staging/registration integration must consume a successful result while preserving the verified bytes.

State: complete. Seam: rules. Effort: small. Batch: platform-pack-manifest.

Dependencies: [S181](platform.md#s181), [S186](platform.md#s186).

Gate: none recorded.

Candidate ownership: `src/domain/pack-integrity.ts`, `src/domain/pack-integrity.test.ts`, `src/platform/pack-integrity.ts`, `src/platform/pack-integrity.web.ts`.

Specification references: O02, D03.

## S183

**Define pack item reference structure and tombstone specification**

Specify tombstone and deprecation format for retired cards to preserve saved collections upon pack update.

- Tombstone record maps deprecated card ID to replacement card ID or retirement notice text.
- Queries for retired idea IDs return structured tombstone rather than throwing missing-key error.
- Tombstone preserves user-authored reflections and reviews attached to the retired card.

State: gated:decision. Seam: rules. Effort: small. Batch: platform-pack-manifest.

Dependencies: [S181](platform.md#s181), [S089](content.md#s089).

Gate: Accept pack-qualified identity, retirement, missing-reference and reconnection semantics plus compatible portable-library migration before implementing tombstones..

Candidate ownership: `src/domain/pack-tombstones.ts`, `src/domain/pack-tombstones.test.ts`.

Specification references: C06, D02.

## S184

**Build static starter pack generator bundling default catalog**

Create build script generating standard manifest and package for the bundled starter content.

- Script packages 116 starter cards, 22 stories, and 80 checks into a valid starter ContentPack structure.
- Generates valid manifest with computed byte size and SHA-256 digest.
- Validates that bundled starter pack passes pack integrity and schema tests.

State: complete. Seam: rules. Effort: small. Batch: platform-pack-manifest.

Dependencies: [S181](platform.md#s181), [S182](platform.md#s182).

Gate: none recorded.

Candidate ownership: `scripts/build-starter-pack.mjs`, `src/domain/starter-pack.test.ts`, `src/domain/content-pack-types.ts`, `src/domain/content-pack-payload.ts`, `src/domain/content-pack-payload.test.ts`.

Specification references: O01, R01.

## S185

**Create ContentPackRegistry tracking installed pack manifests**

Track verified staged pack metadata using the S186 pointer-backed commit protocol; do not create a detached storage-key registry or imply DynamicCatalog activation.

- Persist verified staged-payload metadata through the S186 pointer-backed protocol (or one web transaction), separate from the personal library; do not maintain an independent storage-key registry.
- Provide listPacks, getPack, registerPack and unregisterPack over that authoritative metadata; metadata removal alone neither deletes files nor changes DynamicCatalog or personal references.
- On corrupt pointer/registry data, preserve original bytes, serve only verified safe/bundled metadata, and block mutations pending explicit recovery. Fallback must not silently reset corrupt storage.

State: complete. Seam: store. Effort: small. Batch: platform-pack-manifest.

Dependencies: [S181](platform.md#s181), [S186](platform.md#s186), [S182](platform.md#s182), [S184](platform.md#s184), [S187](platform.md#s187).

Gate: none recorded.

Candidate ownership: `src/domain/pack-registry.ts`, `src/domain/pack-registry.test.ts`, `src/platform/pack-registry.ts`, `src/platform/pack-registry.web.ts`, `tests/pack-registry-browser.spec.ts`, `docs/spec/pack-registry-contract.md`.

Specification references: O01, D04.

## S186

**Design filesystem storage layout for downloaded packs across platforms**

Research installed Expo SDK 58 file APIs and browser storage to propose a crash-safe pack layout and commit protocol.

- Cite matching Expo documentation and installed APIs rather than assuming legacy filesystem names.
- Describe staging, verified activation, cleanup and restart reconciliation separately for native and web.
- Explicitly test or mark unproven rename/transaction atomicity; a directory name does not establish crash safety.

State: complete. Seam: research. Effort: small. Batch: platform-pack-storage.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/pack-storage-design.md`.

Specification references: O01, D04.

## S187

**Implement atomic pack downloader with progress reporting**

Stage a bounded pack transfer separately from active storage, report actual payload bytes, and verify completed staged bytes; no activation or atomic-replace claim.

- Download progress callback reports bytes written, total bytes expected, and percentage complete.
- Writes to temporary staging path and does not touch active pack storage during download.
- Rejects and cleans up staging file if connection terminates early or byte count mismatches.

State: complete. Seam: rules. Effort: medium. Batch: platform-pack-storage.

Dependencies: [S186](platform.md#s186), [S182](platform.md#s182).

Gate: none recorded.

Candidate ownership: `src/domain/pack-download.ts`, `src/domain/pack-download.test.ts`, `src/platform/pack-downloader.ts`, `src/platform/pack-downloader.test.ts`, `src/platform/pack-downloader.web.ts`, `src/platform/pack-downloader.web.test.ts`, `docs/spec/pack-download-contract.md`.

Specification references: O02.

## S188

**Implement cancellation and rollback for interrupted pack downloads**

Ensure cancelling or aborting a pack download safely removes incomplete staging files and preserves existing pack.

- Calling cancelDownload(packId) aborts network request and removes temporary download artifact.
- Pre-existing version of the pack remains fully functional and unmodified in the registry.
- A successful cancellation settles only after its own staging artifact is removed; failed or unknown cleanup stays explicit, with retry where a cleanup handle exists. Crash orphan sweeping and hung native calls are separate unproven recovery work.

State: complete. Seam: rules. Effort: small. Batch: platform-pack-storage.

Dependencies: [S187](platform.md#s187).

Gate: none recorded.

Candidate ownership: `src/domain/pack-download-manager.ts`, `src/domain/pack-download-manager.test.ts`, `src/platform/pack-downloader.ts`, `src/platform/pack-downloader.web.ts`, `src/platform/pack-downloader.test.ts`, `src/platform/pack-downloader.web.test.ts`, `docs/spec/pack-cancellation-contract.md`.

Specification references: O02.

## S189

**Report pack storage estimates and handle unknown quota**

Preflight available storage when the platform supplies an estimate, while preserving rollback for quota or write failures after preflight.

- Show archive and expanded-size estimates with honest units; any safety margin is a labeled configurable heuristic.
- Unknown or stale quota is reported as unknown, rather than free space or a guarantee of successful installation.
- An out-of-space write retains the previously valid pack and produces a recoverable error.

State: complete. Seam: rules. Effort: small. Batch: platform-pack-storage.

Dependencies: [S186](platform.md#s186), [S187](platform.md#s187), [S185](platform.md#s185).

Gate: none recorded.

Candidate ownership: `src/domain/pack-storage-estimate.ts`, `src/domain/pack-storage-estimate.test.ts`, `src/platform/storage-quota.ts`, `src/platform/storage-quota.web.ts`, `src/platform/storage-quota.web.test.ts`, `src/platform/pack-downloader.test.ts`, `docs/spec/pack-storage-estimates.md`.

Specification references: O02, D04.

## S190

**Test physical airplane-mode pack verification and execution**

Verify that installed packs load and run all cards and checks with zero network access on physical hardware.

- Physical device with airplane mode enabled launches app and navigates downloaded pack ideas without errors.
- Offline search finds cards originating from installed packs.
- Record verification results and device details in docs/validation.md.

State: gated:device. Seam: device. Effort: medium. Batch: platform-pack-storage.

Dependencies: [S187](platform.md#s187).

Gate: Testing offline pack discovery and cold launch requires physical device in airplane mode.

Candidate ownership: `docs/validation.md`, `src/platform/pack-downloader.ts`.

Specification references: O01, D8.

## S191

**Implement safe pack removal rules protecting user collections and notes**

Build domain logic that uninstalls pack assets while keeping user notes, reflections, and collection references intact.

- Removing a pack deletes on-disk pack files and updates ContentPackRegistry.
- Collection items, dated learning events, and review reflections referencing pack ideas remain in the library.
- Returns summary of affected saved ideas so UI can warn user before confirming removal.

State: dependency. Seam: rules. Effort: small. Batch: platform-pack-lifecycle.

Dependencies: [S185](platform.md#s185), [S183](platform.md#s183), [S196](platform.md#s196).

Gate: none recorded.

Candidate ownership: `src/domain/pack-removal.ts`, `src/domain/pack-removal.test.ts`.

Specification references: O03, D03.

## S192

**Implement 'Content not installed' placeholder reader for uninstalled cards**

Render informational placeholder screen when opening a saved idea whose pack is not currently installed on the device.

- Displays 'Content not installed' banner with pack title, idea ID, and user's saved reflection if any.
- Offers 'Install pack' button if pack source is known or 'Remove from collection' action.
- Never throws or crashes when opening missing-card route.

State: dependency. Seam: journey. Effort: small. Batch: platform-pack-lifecycle.

Dependencies: [S191](platform.md#s191).

Gate: none recorded.

Candidate ownership: `src/ui/missing-content-card.tsx`, `src/app/idea/[id].tsx`, `tests/missing-content.spec.ts`.

Specification references: O03, O04.

## S193

**Pause spaced reviews for cards belonging to uninstalled packs**

Filter out or pause review schedule items whose underlying card text is uninstalled, without deleting the schedule.

- Reviews due calculation skips items belonging to missing packs and displays paused-review notice.
- Reinstalling the pack immediately restores the review item to its existing schedule without resetting interval.
- User cannot accidentally grade an uninstalled card with empty content.

State: dependency. Seam: rules. Effort: small. Batch: platform-pack-lifecycle.

Dependencies: [S191](platform.md#s191).

Gate: none recorded.

Candidate ownership: `src/domain/reviews.ts`, `src/domain/reviews-uninstalled.test.ts`.

Specification references: O04, L03.

## S194

**Add Pack Management interface in Settings**

Provide UI screen in Settings showing installed packs, disk space used, available updates, and removal actions.

- Lists installed packs with title, version, byte size, and card count.
- Tapping remove presents confirmation dialog detailing how many saved ideas will become uninstalled.
- Provides button to check for pack updates or reinstall missing packs.

State: dependency. Seam: journey. Effort: medium. Batch: platform-pack-lifecycle.

Dependencies: [S191](platform.md#s191), [S192](platform.md#s192).

Gate: none recorded.

Candidate ownership: `src/app/packs.tsx`, `src/app/settings.tsx`, `tests/pack-management.spec.ts`.

Specification references: O01, O03.

## S195

**Handle missing pack reconnection upon backup restore on a new device**

Ensure restoring a backup from another phone gracefully reconciles pack references and prompts for pack installation.

- Backup manifest includes array of referenced pack IDs and versions.
- Restoring backup on device lacking those packs preserves all collections and marks ideas as uninstalled.
- Subsequent installation of the missing pack reconnects cards without altering existing learning timestamps.

State: dependency. Seam: store. Effort: small. Batch: platform-pack-lifecycle.

Dependencies: [S192](platform.md#s192), [S193](platform.md#s193).

Gate: none recorded.

Candidate ownership: `src/domain/backup.ts`, `src/domain/backup-packs.test.ts`.

Specification references: O04, D01.

## S196

**Implement DynamicCatalog aggregator combining starter and installed packs**

Create unified catalog resolver that merges bundled content with all registered offline content packs in memory.

- Resolve content by accepted pack/card/revision identity across bundled and active installed packs.
- Unrelated packs with colliding card IDs are rejected or namespaced by the approved contract, never silently selected by a higher semver.
- Retired, missing and incompatible revisions produce explicit results and preserve private references.

State: dependency. Seam: rules. Effort: medium. Batch: platform-pack-catalog.

Dependencies: [S185](platform.md#s185), [S183](platform.md#s183).

Gate: none recorded.

Candidate ownership: `src/domain/catalog-resolver.ts`, `src/domain/catalog-resolver.test.ts`.

Specification references: O01, C05.

## S197

**Integrate DynamicCatalog with catalog search index**

Update search query indexer in catalog-search.ts to index cards and stories from all installed content packs.

- Search results include matching cards from installed packs alongside starter pack cards.
- Filtering by topic or source kind works seamlessly across multiple installed packs.
- Uninstalling a pack immediately purges its cards from search index.

State: dependency. Seam: rules. Effort: small. Batch: platform-pack-catalog.

Dependencies: [S196](platform.md#s196).

Gate: none recorded.

Candidate ownership: `src/domain/catalog-search.ts`, `src/domain/catalog-search-packs.test.ts`.

Specification references: C03, O01.

## S198

**Implement pack update detection and non-destructive version upgrade**

Support upgrading an installed pack to a newer revision, preserving user review schedules and applying tombstones.

- Upgrading pack replaces editorial text while retaining user collections, reflections, and scheduled recall.
- Applies tombstone migrations for any cards retired in the new pack version.
- Old pack files are deleted only after new pack successfully registers.

State: dependency. Seam: store. Effort: medium. Batch: platform-pack-catalog.

Dependencies: [S183](platform.md#s183), [S196](platform.md#s196).

Gate: none recorded.

Candidate ownership: `src/domain/pack-upgrade.ts`, `src/domain/pack-upgrade.test.ts`.

Specification references: C06, D03.

## S199

**Implement pack licensing boundary and attribution display**

Display distinct license, attribution, and source terms for each installed pack in Settings and idea details.

- Settings displays license and attribution notices for each installed pack.
- Card details sheet indicates owning pack and applicable content license (e.g. CC BY-SA or MIT).
- Packs with separate terms are kept isolated from Noodlepip's MIT codebase.

State: dependency. Seam: journey. Effort: small. Batch: platform-pack-catalog.

Dependencies: [S181](platform.md#s181), [S194](platform.md#s194).

Gate: none recorded.

Candidate ownership: `src/ui/pack-attribution.tsx`, `src/app/settings.tsx`, `tests/pack-license.spec.ts`.

Specification references: G04, C04.

## S200

**Verify content pack distribution rights before publishing**

Audit content pack asset licenses to ensure no copyrighted book covers, paid fonts, or unverified audio are included.

- Every asset in the pack has documented author, source URL, and verified permissive license.
- No proprietary covers or summaries from unlicensed repositories are included.
- Record verification checklist in docs/content.md before signing off pack release.

State: gated:rights. Seam: research. Effort: small. Batch: platform-pack-catalog.

Dependencies: [S184](platform.md#s184).

Gate: Third-party content and asset redistribution requires documented license terms.

Candidate ownership: `docs/content.md`, `docs/spec/licensing-requests.md`.

Specification references: G04, D04.

## S201

**Audit the rendered accessible tree of feed and readers**

Record browser accessibility-tree order and native source semantics, distinguishing them from actual VoiceOver/TalkBack device acceptance.

- Inspect actual topic, title, prose, citation and action order in the rendered browser tree.
- Offscreen-card hiding and existing focus behavior are recorded as regression evidence, not reimplemented as new features.
- Record concrete remaining gaps; actual spoken traversal is separately verified under S205.

State: complete. Seam: journey. Effort: small. Batch: platform-native-accessibility.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `tests/accessibility-order.spec.ts`, `docs/accessibility-order-audit.md`, `src/ui/card-interaction.tsx`.

Specification references: X02, F04.

## S202

**Fill announcement gaps found in the accessible-tree audit**

Fix only evidenced missing card/save/learning announcements while preserving current focus and polite feedback.

- Card transitions identify the current card once through supported platform announcements.
- Save confirmation uses the actual selected collection name or neutral wording, rather than assuming Pocket has not been renamed.
- Announcing an action never publishes success before persistence; physical speech quality remains a device check.

State: complete. Seam: journey. Effort: small. Batch: platform-native-accessibility.

Dependencies: [S201](platform.md#s201).

Gate: none recorded.

Candidate ownership: `src/ui/swipe-feed.tsx`, `src/ui/components.tsx`, `tests/announcements.spec.ts`.

Specification references: X02, F05.

## S203

**Verify high contrast ratios across all theme color tokens**

Audit actual rendered foreground/background pairs against applicable primary accessibility guidance and fix evidenced failures.

- Record text and meaningful control pairings from real surfaces; do not treat every token or decorative border as normal text.
- Verify the applicable thresholds and large-text definitions against the primary guidance before enforcing them.
- Keep intentional low-contrast lab specimens distinct from readable controls and source explanations.

State: complete. Seam: journey. Effort: small. Batch: platform-native-contrast.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `tests/theme-contrast.spec.ts`, `docs/theme-contrast-audit.md`, `src/ui/theme.ts`.

Specification references: X02.

## S204

**Close evidenced reduced-motion gaps in learning transitions**

Audit actual animated reader/media/feed paths and implement missing reduced-motion alternatives without inventing a new animation system.

- An existing animated transition is tested with the corresponding system/browser reduced-motion preference.
- Any changed path preserves focus, current-card identity and accessible controls.
- Already-static artwork or instant card changes remain static and are recorded as existing behavior.

State: complete. Seam: journey. Effort: small. Batch: platform-native-accessibility.

Dependencies: [S201](platform.md#s201).

Gate: none recorded.

Candidate ownership: `src/ui/use-reduced-motion.ts`, `src/ui/components.tsx`, `src/ui/swipe-feed.tsx`, `src/ui/share-idea-button.tsx`, `src/ui/voice-picker.tsx`, `src/ui/story-contents.tsx`, `src/app/story.tsx`, `src/app/(tabs)/index.tsx`, `tests/reduced-motion.spec.ts`.

Specification references: X02.

## S205

**Physical device VoiceOver and TalkBack walkthrough validation**

Perform and record complete physical screen reader walkthrough on iOS and Android devices.

- Complete 5-minute learning loop using only VoiceOver swipe and double-tap gestures on physical iPhone.
- Verify modal contents sheet traps focus and dismissal returns focus to invoking trigger.
- Document observations and test date in docs/validation.md.

State: gated:device. Seam: device. Effort: medium. Batch: platform-native-accessibility.

Dependencies: [S202](platform.md#s202), [S204](platform.md#s204).

Gate: Evaluating gesture-driven screen reader traversal requires a physical phone with VoiceOver.

Candidate ownership: `docs/validation.md`.

Specification references: X02, D8.

## S206

**Audit Dynamic Type scaling up to 200% without text clipping**

Verify that card text, buttons, and navigation bars expand gracefully under iOS Dynamic Type largest accessibility sizes.

- Text elements use scalable fontSize and avoid fixed container heights that cause clipping.
- At 200% text scale, card body scrolls internally while action buttons remain reachable.
- Header titles wrap or truncate cleanly without overflowing screen boundaries.

State: gated:device. Seam: device. Effort: small. Batch: platform-native-display.

Dependencies: none.

Gate: Requires actual target-device evidence; a browser viewport, source audit or JavaScript export does not establish this behavior..

Candidate ownership: `src/ui/theme.ts`, `src/ui/reader-controls.tsx`, `tests/dynamic-type.spec.ts`.

Specification references: X01.

## S207

**Verify physical safe-area layouts in portrait and landscape**

Ensure padding and margins adapt dynamically to SafeAreaInsets on iPhone portrait and landscape orientations.

- Top navigation headers clear status bar and Dynamic Island cutout.
- Bottom tab bar and floating action buttons clear iOS home indicator bar.
- Landscape orientation pads content away from display notch cutouts.

State: gated:device. Seam: device. Effort: small. Batch: platform-native-display.

Dependencies: none.

Gate: Requires actual target-device evidence; a browser viewport, source audit or JavaScript export does not establish this behavior..

Candidate ownership: `src/app/(tabs)/_layout.tsx`, `src/app/_layout.tsx`, `src/ui/main-navigation.tsx`.

Specification references: X01.

## S208

**Verify 320px viewport layout responsiveness**

Test and adapt all screens for narrow 320px mobile viewports (e.g. iPhone SE 1st gen) without horizontal scrolling.

- 320px CSS viewport displays complete card without horizontal document scrollbar.
- Multi-button action bars wrap or collapse into accessible popover on narrow screens.
- Card typography scales down margins to preserve reading column width.

State: dependency. Seam: journey. Effort: small. Batch: platform-native-display.

Dependencies: [S206](platform.md#s206).

Gate: none recorded.

Candidate ownership: `src/ui/components.tsx`, `src/ui/swipe-feed.tsx`, `tests/small-viewport.spec.ts`.

Specification references: X01.

## S209

**Audit landscape orientation reading and video layout**

Provide split or adapted landscape layout for card reader and video player without clipping actions.

- Rotating device to landscape shows card text with two-column or comfortable max-width reading container.
- Video player enters full-width landscape viewing mode with visible playback controls.
- Rotating back to portrait restores exact reading scroll offset.

State: gated:device. Seam: device. Effort: small. Batch: platform-native-display.

Dependencies: [S207](platform.md#s207).

Gate: Requires actual target-device evidence; a browser viewport, source audit or JavaScript export does not establish this behavior..

Candidate ownership: `src/app/idea/[id].tsx`, `src/app/watch.tsx`, `tests/landscape-layout.spec.ts`.

Specification references: X01.

## S210

**Verify native edge-back and feed gestures coexist**

Reproduce system edge-back, vertical paging and nested scrolling on actual iPhone hardware before choosing a targeted fix.

- The OS-reserved edge-back gesture works on the recorded device and orientation.
- Vertical feed navigation and internal text scrolling retain distinct usable gestures.
- Inspect the actual existing input implementation before selecting APIs or constants; do not assume a new gesture library or universal 20px edge.

State: gated:device. Seam: device. Effort: small. Batch: platform-native-display.

Dependencies: none.

Gate: Requires actual target-device evidence; a browser viewport, source audit or JavaScript export does not establish this behavior..

Candidate ownership: `src/ui/swipe-feed.tsx`, `docs/spec/gesture-tuning.md`.

Specification references: X01, D8.

## S211

**Build 100-card navigation benchmark harness**

Create automated Playwright and native test script navigating through 100 consecutive cards while logging performance.

- A reproducible 100-card journey records card-transition latency and failures against a named fixture and environment.
- Report observed percentiles and long frames where measurement is supported; distinguish transition latency from frame duration.
- Report baseline measurements before selecting pass/fail performance budgets; no universal 16.6ms transition target is assumed.

State: complete. Seam: journey. Effort: small. Batch: platform-native-perf.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `tests/perf-100-cards.spec.ts`, `scripts/measure-perf.mjs`, `docs/performance-baseline.md`.

Specification references: P02.

## S212

**Verify the bounded feed window and retired media cleanup**

Verify the existing active-plus-neighbours content window through extended real browsing and media retirement; record browser heap observations without inferring native or cache release.

- Mounted card count is bounded by a documented window policy justified by S211 measurements.
- Repeated paging preserves the correct card, failed-save retry and media cleanup behavior.
- Report measured memory limits honestly; native process growth is verified by S215 rather than inferred from a rules test or an assumed 50MB budget.

State: complete. Seam: journey. Effort: medium. Batch: platform-native-perf.

Dependencies: [S211](platform.md#s211).

Gate: none recorded.

Candidate ownership: `tests/windowed-feed.spec.ts`, `docs/feed-windowing.md`.

Specification references: P02, D04.

## S213

**Implement image and asset cache size bounding**

Define and implement cache policy for actual raster consumers where the installed SDK supports it, without applying unused expo-image settings to View-based story art.

- Identify actual consumers and supported platform controls before adding a configuration call. expo-image iOS configureCache supports maxMemoryCost/maxDiskSize; the original maxMemoryCacheSize/maxDiskCacheSize names do not exist.
- For a real consumer, document platform-specific bounds and verify supported eviction behavior; Android defaults and browser-managed caches are not claimed to obey an iOS cap.
- Bundled asset files remain available, but decoded memory still needs separate measurement. No completion credit from absence of an expo-image consumer alone.

State: ready. Seam: rules. Effort: small. Batch: platform-native-perf.

Dependencies: [S212](platform.md#s212).

Gate: none recorded.

Candidate ownership: `src/ui/story-art.tsx`, `src/platform/image-cache.ts`.

Specification references: P02, D04.

## S214

**Measure warm and cold launch benchmarks against product targets**

Measure cold and warm launch to the first usable card on a named physical device and propose targets from the recorded baseline.

- Record device, build, launch method and first-interactive-card criterion.
- Distinguish terminated cold launch from suspended warm return and report repeated measurements.
- Proposed budgets remain proposals until accepted; do not assume four/two-second targets were approved.

State: gated:device. Seam: device. Effort: small. Batch: platform-native-perf.

Dependencies: [S211](platform.md#s211).

Gate: Requires actual target-device evidence; a browser viewport, source audit or JavaScript export does not establish this behavior..

Candidate ownership: `scripts/measure-launch.mjs`, `docs/validation.md`.

Specification references: P01.

## S215

**Profile memory and backgrounding recovery on physical iPhone**

Execute 100-card session on physical iOS device, background app for 5 minutes, and verify memory recovery.

- Perform 100-card swipe session on physical iPhone while attached to Xcode Instruments or performance monitor.
- Background the app for 5 minutes, reopen, and confirm state resumes without crash or blank screen.
- Record memory metrics in docs/validation.md.

State: gated:device. Seam: device. Effort: medium. Batch: platform-native-perf.

Dependencies: [S212](platform.md#s212), [S214](platform.md#s214).

Gate: Profiling physical RAM pressure and OS suspension recovery requires physical iPhone.

Candidate ownership: `docs/validation.md`.

Specification references: P02, D8.

## S216

**Verify EAS configuration and build profiles in eas.json**

Validate eas.json build profiles for simulator, preview, and production builds against EAS CLI 27.11.0.

- eas.json contains valid preview, simulator, and production profiles.
- Production profile explicitly selects the iOS Release configuration and store distribution; an OTA channel is configured only when Expo Updates is actually configured.
- Validates configuration with eas config or json validation without errors.

State: complete. Seam: rules. Effort: small. Batch: platform-native-distribution.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `eas.json`, `docs/ios-builds.md`.

Specification references: R01.

## S217

**Review the iOS encryption declaration against the actual build**

Prepare an owner-reviewable export-compliance declaration from current Apple guidance and actual dependencies, rather than setting a blanket exemption.

- Document the actual encryption-relevant app/dependency behavior and link current primary Apple instructions.
- Present the proposed declaration and uncertainties for the owner before changing submission metadata.
- No task promises to bypass an App Store questionnaire or makes a legal determination from HTTPS use alone.

State: gated:decision. Seam: research. Effort: small. Batch: platform-native-distribution.

Dependencies: [S216](platform.md#s216).

Gate: The owner must confirm submission declarations against the actual build and current Apple requirements..

Candidate ownership: `app.json`, `docs/ios-builds.md`.

Specification references: R01.

## S218

**Check Apple bundle identifier registration and ownership**

Check com.cdracars.noodlepip identifier against Apple Developer portal before initiating remote signing.

- Verify bundle identifier com.cdracars.noodlepip conforms to Apple ID naming requirements.
- Check that bundle ID is registered to the authorized Apple Developer Team.
- Document registration status in docs/ios-builds.md.

State: gated:signing. Seam: rules. Effort: small. Batch: platform-native-distribution.

Dependencies: [S217](platform.md#s217).

Gate: Registering App ID requires active Apple Developer account enrollment.

Candidate ownership: `app.json`, `docs/ios-builds.md`.

Specification references: D8, R01.

## S219

**Configure EAS remote signing credentials and ad hoc provisioning profile**

Set up EAS-managed distribution certificate and ad hoc provisioning profile containing test device UDIDs.

- EAS remote credential store configured with iOS Distribution Certificate.
- Ad hoc provisioning profile includes authorized test iPhone UDID.
- Run eas credentials to verify valid signing configuration.

State: gated:signing. Seam: device. Effort: medium. Batch: platform-native-distribution.

Dependencies: [S218](platform.md#s218).

Gate: Provisioning profiles and distribution certificates require paid Apple Developer membership credentials.

Candidate ownership: `docs/ios-builds.md`, `eas.json`.

Specification references: D8, R01.

## S220

**Produce and install signed iOS internal preview build on physical iPhone**

Trigger signed iOS preview build via EAS, download installable IPA, and verify installation on physical test iPhone.

- EAS build succeeds producing signed .ipa artifact.
- Install build onto registered physical iPhone via Expo preview link.
- Verify app launches successfully on physical device without connecting to development server.

State: gated:signing. Seam: device. Effort: medium. Batch: platform-native-distribution.

Dependencies: [S219](platform.md#s219).

Gate: Generating installable IPA requires signed EAS build and physical iOS installation.

Candidate ownership: `docs/ios-builds.md`, `docs/validation.md`.

Specification references: D8, R01.

## S221

**Design lightweight i18n architecture and string catalog schema**

Create typed translation key catalog schema and translation loader avoiding heavy third-party runtime bloat.

- Translation schema enforces type-safe keys for registered messages; this foundation includes main navigation, count interpolation and readable runtime fallback. Reader/settings extraction remains later work.
- Supports parameter interpolation (e.g. 'Saved {count} ideas').
- Provides t(key, params) function with TypeScript compile-time key validation.

State: complete. Seam: rules. Effort: small. Batch: platform-i18n-foundation.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `src/domain/i18n.ts`, `src/domain/i18n.test.ts`, `src/locales/en.json`.

Specification references: D02.

## S222

**Extract main-navigation strings into the translation catalog**

Move the bounded main-tab navigation labels and their accessibility labels into the approved translation resolver as the first vertical extraction slice.

- The four tab names and associated navigation labels resolve through the catalog with unchanged English behavior.
- Missing-key fallback remains readable and labels preserve tab semantics.
- Reader/settings/body-copy extraction remains separately sized follow-up work, not silently claimed complete.

State: complete. Seam: rules. Effort: medium. Batch: platform-i18n-foundation.

Dependencies: [S221](platform.md#s221).

Gate: none recorded.

Candidate ownership: `src/ui/main-navigation.tsx`, `src/locales/en.json`, `src/domain/i18n.ts`, `tests/i18n-navigation.spec.ts`.

Specification references: D02.

## S223

**Implement device locale detection with manual language override**

Detect device language via system settings while allowing user to choose explicit language in Settings.

- Detects system language code using Intl or expo-localization.
- Preference 'language' in library allows explicit override (e.g. 'en', 'es', 'system').
- Changing language updates active UI strings without requiring full app restart.

State: ready. Seam: store. Effort: small. Batch: platform-i18n-foundation.

Dependencies: [S221](platform.md#s221).

Gate: none recorded.

Candidate ownership: `src/platform/locale.ts`, `src/platform/locale.web.ts`, `src/domain/learning-history.ts`.

Specification references: D02.

## S224

**Implement fallback mechanism for missing locale translations**

Ensure missing translation keys in non-English locales seamlessly fall back to English without crashing.

- When a key is missing in active locale, t() returns the English fallback string.
- Logs warning in development mode when falling back to English.
- Never displays raw key path or empty text to the user.

State: dependency. Seam: rules. Effort: small. Batch: platform-i18n-foundation.

Dependencies: [S222](platform.md#s222), [S223](platform.md#s223).

Gate: none recorded.

Candidate ownership: `src/domain/i18n.ts`, `src/domain/i18n-fallback.test.ts`.

Specification references: D02.

## S225

**Prepare a reviewed Spanish navigation sample**

Provide a bounded Spanish prototype for the extracted navigation keys, with AI assistance and reviewer status recorded.

- Only the extracted navigation key set is translated; remaining English is labeled as fallback.
- A reviewer record distinguishes AI draft from language-reviewed text.
- Changing the preview language preserves routes, saves and learning.

State: gated:decision. Seam: rules. Effort: small. Batch: platform-i18n-foundation.

Dependencies: [S224](platform.md#s224).

Gate: Confirm the first supported language and a qualified reviewer before publishing translation-quality claims..

Candidate ownership: `src/locales/es.json`, `tests/es-locale.spec.ts`.

Specification references: D02.

## S226

**Implement locale-aware pluralization rules**

Build pluralization formatter utilizing Intl.PluralRules for card counts, days, and review intervals.

- Uses Intl.PluralRules to resolve zero, one, two, few, many, other categories.
- Handles English (1 card / 2 cards) and languages with complex plural rules.
- Replaces ad-hoc string concatenation across Today, Pocket, and Review screens.

State: complete. Seam: rules. Effort: small. Batch: platform-i18n-formatting.

Dependencies: [S221](platform.md#s221).

Gate: none recorded.

Candidate ownership: `src/domain/i18n-plural.ts`, `src/domain/i18n-plural.test.ts`, `src/app/today.tsx`, `src/app/(tabs)/pocket.tsx`, `src/app/(tabs)/review.tsx`, `tests/plural-counts.spec.ts`.

Specification references: D02.

## S227

**Audit Right-to-Left layout safety for Arabic and Hebrew support**

Audit UI layout styles, margins, and gesture directions under I18nManager.isRTL mode.

- Replace physical left/right margin and padding with start/end where appropriate.
- Verify tab bar icons, swipe arrows, and reader headers mirror correctly under RTL.
- Ensure vertical card swipe gesture remains consistent across LTR and RTL modes.

State: dependency. Seam: journey. Effort: small. Batch: platform-i18n-formatting.

Dependencies: [S221](platform.md#s221), [S223](platform.md#s223).

Gate: none recorded.

Candidate ownership: `src/ui/theme.ts`, `src/ui/main-navigation.tsx`, `docs/spec/rtl-audit.md`, `tests/rtl-layout.spec.ts`.

Specification references: X01.

## S228

**Localize date and relative time formatting in learning history**

Update learning-history.ts and today.tsx to format calendar days and relative due dates using Intl.DateTimeFormat.

- Formats history day labels (e.g. 'Today', 'Yesterday', 'Monday') using active locale.
- Formats review due dates using locale-specific short date patterns.
- Handles timezone and daylight saving shifts consistently with active locale conventions.

State: dependency. Seam: rules. Effort: small. Batch: platform-i18n-formatting.

Dependencies: [S223](platform.md#s223).

Gate: none recorded.

Candidate ownership: `src/domain/learning-history.ts`, `src/ui/learning-timeline.tsx`, `src/domain/i18n-date.test.ts`.

Specification references: P006, D02.

## S229

**Support content pack language filtering and multi-language discovery**

Add language metadata to content packs and allow readers to filter Explore discovery by content language.

- ContentPackManifest specifies language tag (e.g. 'en-US', 'es-ES').
- Explore search includes language filter matching content pack language.
- Discovery feed defaults to matching device language packs when available.

State: dependency. Seam: rules. Effort: small. Batch: platform-i18n-formatting.

Dependencies: [S223](platform.md#s223), [S181](platform.md#s181), [S196](platform.md#s196).

Gate: none recorded.

Candidate ownership: `src/domain/content-pack-types.ts`, `src/domain/catalog-search.ts`, `src/app/(tabs)/explore.tsx`.

Specification references: C03, D02.

## S230

**Define translation review and provenance standards for translated content**

Propose translation authorship, reviewer and provenance records; third-party text retains its actual license and requires verification before use.

- Specify attribution requirements for human translators and AI translation disclosure.
- Define quality checklist verifying that translated cards retain exact conceptual meaning without distortion.
- Document that code license does not automatically grant rights to copyrighted foreign translations.

State: complete. Seam: research. Effort: small. Batch: platform-i18n-formatting.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/localization-standards.md`.

Specification references: G04, C04.

## S231

**Compare opt-in sync encryption and recovery designs**

Produce a bounded design proposal comparing private-data encryption, key recovery, metadata exposure and self-hosting trade-offs; deploy nothing.

- Threat model covers server visibility, metadata, device compromise and key loss without claiming absolute zero knowledge.
- Compare established platform/library options with primary sources before selecting algorithms or storage.
- List explicit owner decisions required before implementing accounts, encryption or remote sync.

State: complete. Seam: research. Effort: medium. Batch: platform-sync-crypto.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/sync-encryption-spec.md`.

Specification references: D05, D6.

## S232

**Compare device identity and pairing models**

Compare account-free pairing, optional accounts, revocation and lost-device recovery for a future opt-in sync design.

- Document trust establishment, consent, revocation and recovery trade-offs for at least two alternatives.
- Distinguish protocol design from proven cryptographic security; prefer reviewed primitives and implementations.
- Produce a proposal only, with no keys, accounts or remote state created.

State: complete. Seam: research. Effort: small. Batch: platform-sync-crypto.

Dependencies: [S231](platform.md#s231).

Gate: none recorded.

Candidate ownership: `docs/spec/sync-device-pairing.md`.

Specification references: D05, D6.

## S233

**Specify right-to-be-forgotten remote deletion and export protocol**

Specify proposed remote export/deletion semantics with explicit limits for backups, third-party copies and acknowledgement trust.

- List what a controlled server can delete and how clients acknowledge local deletion.
- Retained backups, untrusted copies and offline devices are explicit limitations; no universal verifiable-erasure promise is made.
- No remote deletion or account creation occurs while preparing the proposal.

State: complete. Seam: research. Effort: small. Batch: platform-sync-crypto.

Dependencies: [S232](platform.md#s232).

Gate: none recorded.

Candidate ownership: `docs/spec/sync-deletion-protocol.md`.

Specification references: D05, D6.

## S234

**Propose a privacy-preserving public-deck link format**

Produce a format proposal and test vectors for public catalog references, distinct from actually enabling inbound or outbound links.

- Compare bounded encoding options and identify canonical app authority and missing-revision behavior.
- Exclude private reflections, personal writing and user-named collections by default; list any explicit per-share opt-ins.
- Document parser size/validation boundaries and user-preview behavior without adding runtime link handling.

State: complete. Seam: research. Effort: small. Batch: platform-sync-crypto.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/link-collection-sharing.md`, `src/domain/idea-sharing.ts`.

Specification references: S01.

## S235

**Specify multi-device conflict resolution model for collections and history**

Define deterministic merge specification (CRDT or vector clocks) for reconciling edits across offline devices.

- Defines causal ordering, deterministic tie breaks and explicit set/removal semantics rather than labelling the current backup merge a CRDT.
- Concurrent personal text/reflection edits retain distinct evidence rather than silently overwrite or concatenate incompatible revisions.
- Derives valid review schedules from causally ordered assessment receipts; explains why blindly taking the earliest dueAt across incompatible rows can undo progress or violate lastReviewedAt.

State: complete. Seam: research. Effort: medium. Batch: platform-sync-protocol.

Dependencies: [S231](platform.md#s231).

Gate: none recorded.

Candidate ownership: `docs/spec/sync-conflict-resolution.md`.

Specification references: D02, D6.

## S236

**Define OpenAPI specification for self-hostable sync server**

Draft complete OpenAPI 3.1 specification for minimal, open-source self-hostable sync server.

- OpenAPI spec defines endpoints: /v1/auth/pair, /v1/sync/push, /v1/sync/pull, and /v1/account/delete.
- Specifies payload bounds, rate limiting headers, and ETag-based optimistic concurrency.
- Ensures server can be implemented in a single lightweight Go, Node, or Rust service with SQLite.

State: gated:decision. Seam: research. Effort: medium. Batch: platform-sync-protocol.

Dependencies: [S235](platform.md#s235).

Gate: Partial framing exists, but a complete protocol requires adopted enrollment/membership, canonical authentication and nonce/epoch/receipt-retention policies. No implementation is authorized by this draft..

Candidate ownership: `docs/spec/sync-server-api.yaml`, `docs/spec/sync-server-design.md`.

Specification references: D6.

## S237

**Design offline change queue and background sync manager**

Specify an offline mutation/retry protocol for the future approved sync model, using examples rather than a live queue implementation.

- Example traces cover retry idempotency, conflicts, deletion and restart while preserving local use.
- Describe proposed persistence and connectivity adapters with their trade-offs; no library/API is assumed available.
- Deploy nothing and change no local user library while producing the proposal.

State: dependency. Seam: research. Effort: small. Batch: platform-sync-protocol.

Dependencies: [S235](platform.md#s235), [S236](platform.md#s236).

Gate: none recorded.

Candidate ownership: `docs/spec/offline-sync-queue.md`.

Specification references: D03, D6.

## S238

**Design content reporting and moderation workflow for community decks**

Specify user reporting categories, client-side blocklists, and moderator review procedures for published decks.

- Define report categories: copyright infringement, misinformation, spam, harassment, and inappropriate content.
- Provide client-side block action hiding reported decks immediately on the reporting user's device.
- Document takedown procedure and appeal process for published community contributions.

State: complete. Seam: research. Effort: small. Batch: platform-community-governance.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/community-moderation-spec.md`.

Specification references: D6.

## S239

**Design abuse prevention and rate-limiting framework for community sharing**

Specify client proof-of-work, payload size limits, and rate limits protecting community servers from abuse.

- Set maximum payload limits: max 50 cards per deck, max 500KB total text size.
- Specify rate limits per device identity to prevent automated spam publishing.
- Document automated spam heuristics for detecting duplicate or low-effort submissions.

State: complete. Seam: research. Effort: small. Batch: platform-community-governance.

Dependencies: [S238](platform.md#s238).

Gate: none recorded.

Candidate ownership: `docs/spec/community-abuse-prevention.md`.

Specification references: D6.

## S240

**Formulate hosting cost and infrastructure evaluation framework**

Research and compare hypothetical self-hosting options and operating costs without creating accounts, buying infrastructure or selecting a provider.

- Calculate monthly hosting cost tiers for 1k, 10k, and 100k active users using VPS or serverless providers.
- Compare self-hosted community instance requirements vs centralized hosted deployment.
- Document privacy implications and ongoing maintenance responsibilities.

State: complete. Seam: research. Effort: small. Batch: platform-community-governance.

Dependencies: none.

Gate: none recorded.

Candidate ownership: `docs/spec/hosting-cost-evaluation.md`.

Specification references: D6.
