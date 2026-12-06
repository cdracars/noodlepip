# Lesson device acceptance fixture

S151 prepares reproducible acceptance inputs. It does **not** record a signed build, successful installation, physical playback, VoiceOver result or airplane-mode pass. The current scope is four bundled original clips and five labs. Publisher embeds are deliberately excluded because they require network consent and can change independently.

## Capture the exact content

From the Noodlepip repository with its Node 24 runtime:

```powershell
node scripts/lesson-device-fixture.mjs --help
node scripts/lesson-device-fixture.mjs --write candidate-a.json
node scripts/lesson-device-fixture.mjs --write candidate-b.json
(Get-FileHash .expo/lesson-device-fixtures/candidate-a.json).Hash -eq (Get-FileHash .expo/lesson-device-fixtures/candidate-b.json).Hash
```

Use new names if these files already exist. The script refuses overwrites and writes only a simple filename inside the ignored `.expo/lesson-device-fixtures/` directory. With no arguments it prints the same JSON to stdout. It performs no network requests, rendering, app-storage access, backup import, device setup or package installation. It reads only bundled public lesson metadata modules, package version, mapped lesson files and the named renderer/model source files.

The JSON records:

- The app version, a deterministic fixture digest and relevant source-file SHA-256 hashes. There is no current timestamp, local username, absolute path or library snapshot in the payload.
- Each original clip's exact ID, idea ID, route, duration, citation, declared license, timed transcript and MP4/poster/VTT byte count and SHA-256. The actual VTT text is included, so caption bytes and metadata transcript can be compared separately.
- Each lab's exact ID, route, model, source labels/URLs, model limits, all input options and initial values, plus the model's initial computed output. Seasons includes its additional USNO and NOAA references. Tides includes its NOAA and NASA references.

These hashes identify the captured repository bytes. They do not establish that an already running Metro server, exported website or signed binary contains those bytes. Preserve the fixture beside the build receipt and record the source commit/build number, device/OS, serving origin or signed-build identifier. Native runtime media hashes are not collected by this tool. A changed source hash or content digest calls for a new fixture and a new acceptance record, not a silent update to an old result.

## Open the fixed lesson routes

Use the route paths on the test build's actual origin or its configured native navigation. No production hostname or native URL scheme is assumed here.

| Original clip | Route                       | Lab       | Route                        |
| ------------- | --------------------------- | --------- | ---------------------------- |
| Selection     | `/watch?id=video-selection` | Selection | `/activity?id=selection-lab` |
| Infrared      | `/watch?id=video-infrared`  | Redshift  | `/activity?id=redshift-lab`  |
| Contrast      | `/watch?id=video-contrast`  | Contrast  | `/activity?id=contrast-lab`  |
| Seasons       | `/watch?id=video-seasons`   | Seasons   | `/activity?id=seasons-lab`   |
|               |                             | Tides     | `/activity?id=tide-lab`      |

The manifest is the authority for the current titles, defaults, captions and computed outputs. Initial selection uses 50% starting dark share, 80% dark survival and 20% light survival (40 dark and 10 light survivors, 0.8 dark share). Initial redshift uses 0.5 micrometers and z=1 (1 micrometer observed). Contrast starts with gray `#777777` on white and normal text; it narrowly fails 4.5:1 without rounding. Seasons starts at 23.44-degree tilt, 45 degrees north, model day 171.25 and distance 1 AU. Tides starts at new-moon alignment and a relative lunar distance of 1, producing a spring index of about 1.46. Floating results should be compared at the UI's displayed precision, while exact JSON outputs identify the captured implementation rather than independent scientific verification.

## Set up and reset without personal-data changes

For browser acceptance, create a dedicated temporary browser profile or isolated automation context, then open only the test origin. A private browsing window is suitable for a disposable online smoke check; persistent/offline acceptance needs a dedicated normal profile because private storage and service-worker availability differ. Do not clear the everyday browser's site data or import a fixture into its library. The JSON is an inventory, **not** a library backup and must never be pasted into Restore.

For native acceptance, use a spare device or a separately identified test installation that contains no personal data. The installation/signing owner must first establish that this is isolated from an everyday Noodlepip install; reinstalling over, deleting, or clearing the everyday app can erase its local library and is not a setup step. This tool neither creates that test installation nor proves its isolation. If only a personal installation is available, stop the destructive reset path and arrange an isolated installation before repeating data-sensitive acceptance.

Open a lab and note its default controls against the manifest. Use **Reset activity** to reset the in-memory experiment, then compare defaults again; it does not require a library restore. For a clip, stop playback, leave the route and reopen it for a fresh session, then explicitly press Play. For a completely fresh browser run, close and discard only the dedicated disposable context/profile. On native, close/reopen the dedicated test app and revisit the route; any uninstall/reset belongs only to the already isolated test installation. Do not use the everyday app's storage-reset tools.

Opening, watching or changing a lab is not an instruction to mark its idea learned. Keep Save/Mark learned actions untouched when checking media-only behavior. Record separately whether learning counters changed; this fixture's read-only script alone does not prove the application's behavior.

## Record acceptance separately

For every exact fixture/build/device combination, record observed versus untested results: tap-to-play, caption/transcript agreement and legibility, foreground/background stopping, narration/video exclusivity, initial and reset lab values, large text/screen reader traversal, and offline cold launch after confirmed installation. Record failures with the exact route and fixture digest. Physical iPhone/Android, signing, offline media availability, silent-switch audio and spoken accessibility remain open until someone runs those checks on the actual device. The original clips are silent visual lessons; lack of an audio stream is expected, and narration is a separate acceptance path.
