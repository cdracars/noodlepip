# Pilot video provenance

Checked and generated: **2026-11-29**. Scope: four original short explainers (three from the pilot plus seasons, added 2026-11-29) and three linked source videos for the [Read, Watch, Try milestone](spec/multimedia-preview-contract.md). This is a pilot, not a complete multimedia catalog or physical-device acceptance report.

## Original explainers

Noodlepip's original geometry, sequencing, editorial captions, transcripts, generator source and resulting lesson media are released under the repository's **MIT license**. They were created with AI assistance for this project. No Deepstash cards, another clone's assets, third-party video frames, stock footage, music, narration or downloaded source-video content were imported.

The videos are intentionally silent: their visual sequence and always-visible burned captions teach without sound. Matching WebVTT files and full textual transcripts are available to the player. A video completing is not evidence that its viewer learned the idea.

| ID / assets                                        | Linked idea                          | What the visual teaches                                                                                                                                                                                            | Source and limits                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `video-selection`; `selection.mp4`, `.png`, `.vtt` | `discovery-darwin-natural-selection` | Begin with 50 dark and 50 light individuals; retain 40 and 10; show dark share changing from 50% to 80%. The dots fade rather than creating a decorative loop.                                                     | Original illustrative arithmetic inspired by the selection concept in [Darwin's 1859 first edition](https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1). One imposed filtering step is **not** a realistic evolutionary forecast. Inheritance, reproduction, mutation, drift and changing environments are not simulated.                                                                  |
| `video-infrared`; `infrared.mp4`, `.png`, `.vtt`   | `discovery-nasa-webb-redshift`       | Stretch the drawn observed wave while retaining an emitted reference wave. At `z = 3`, `0.5 × (1 + 3) = 2.0` micrometers.                                                                                          | The wavelength relation follows [NASA/JPL's expanding-Universe lesson](https://www.jpl.nasa.gov/edu/resources/lesson-plan/math-of-the-expanding-universe/); the infrared context is supported by [NASA's cosmological-redshift explanation](https://science.nasa.gov/asset/webb/what-is-cosmological-redshift/). This is a wavelength illustration, not a distance, age, brightness or cosmological-parameter calculator. |
| `video-contrast`; `contrast.mp4`, `.png`, `.vtt`   | `discovery-w3c-perceivable`          | Keep the white label constant while comparing gray `#BBBBBB` and green `#173F35` backgrounds. Show calculated ratios `1.92:1` and `11.67:1`.                                                                       | Uses the relative-luminance calculation and normal-text criterion from [WCAG 2.2 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). The `4.5:1` threshold is qualified as a general normal-text rule; exceptions and other criteria exist. One passing ratio does not establish accessibility.                                                                                       |
| `video-seasons`; `seasons.mp4`, `.png`, `.vtt`     | `discovery-a-seasons-steady-axis`    | A drawn Earth on a circular orbit keeps one tilted axis direction (about 23.5 degrees). Earth reaches the June position, with the North Pole toward the Sun, then the December position, with the North Pole away. | Facts from [NASA Space Place, What Causes the Seasons?](https://spaceplace.nasa.gov/seasons/en/) and the 23.5-degree tilt from [NWS, Why Do We Have Seasons?](https://www.weather.gov/lmk/seasons); both fetched 2026-11-29 with HTTP 200. The drawing is not to scale and shows one year. Distance is not part of this clip. See the [seasons section](#fourth-clip-seasons) below.                                      |

Captions are independently authored explanations, not quotations from these sources. The source links support the concepts; they are not permission claims for copying a publisher's illustrations or recording. Drawn wave colors identify the two references; they are not a physical visible-color rendering of infrared light.

### Reproduction

The maintained renderer is [generate-lesson-videos.mjs](../scripts/generate-lesson-videos.mjs). Caption wording and timings are read directly from [videos.ts](../src/domain/videos.ts), preventing a second manually maintained caption source. The renderer produces original SVG geometry with the existing `@resvg/resvg-js` dependency, feeds PNG frames to an external FFmpeg tool, writes posters and WebVTT, and prints each MP4's SHA256. It reads one system-installed font for raster lettering; no font files or font software are embedded or redistributed.

Requirements: Node 24, the repository's installed dependencies, and a working FFmpeg with `libx264`. The generator accepts the executable through `NOODLEPIP_FFMPEG` or its first argument. `NOODLEPIP_FONT` can optionally select an installed font. There are no user-specific absolute paths in the generator.

```sh
NOODLEPIP_FFMPEG=/path/to/ffmpeg node scripts/generate-lesson-videos.mjs
# Or, on any platform:
node scripts/generate-lesson-videos.mjs /path/to/ffmpeg
```

For this build, `imageio-ffmpeg 0.8.2` was installed **only** under ignored `.expo/media-tools` to obtain an external FFmpeg executable. Its build identifies itself as `ffmpeg 9.0.2-essentials_build-www.gyan.dev`, built with `libx264`. Neither that executable nor its Python tool package is an application dependency or a committed artifact. Rendering tools retain their own licenses; this document does not relabel those tools MIT. Rendered output contains our lesson media, not FFmpeg or resvg software. Exact binary reproduction requires matching FFmpeg/resvg versions and the same installed font; the source reproduces the lesson structure across supported systems but does not promise cross-platform byte identity.

All three clips are **540×960**, **20.00 seconds**, **12 fps**, **240 frames**, H.264 **Constrained Baseline**, progressive **yuv420p**, with no audio stream. `+faststart` puts playback metadata before the media payload. Total MP4 bytes: **415,471**. Posters and caption tracks bring all nine distributed files to **558,386 bytes**.

| File            |   Bytes | SHA256                                                             |
| --------------- | ------: | ------------------------------------------------------------------ |
| `selection.mp4` | 186,466 | `89898e2058e21b09a7166b732994fbd95a12be579f62d8bb8cf02acd5d252675` |
| `infrared.mp4`  | 123,864 | `47f088dece3c167f59e0b51538517baecfb0be44443faf702d7f51495a169393` |
| `contrast.mp4`  | 105,141 | `901f0a790a41fdb93d1d17af9600e3d39ea6980e5076115f29120a9529cb049e` |

## Fourth clip: seasons

Added 2026-11-29 for swarm tasks S116 through S121 and S125. It is `video-seasons`, linked to `discovery-a-seasons-steady-axis` in the Release A story [What Causes the Seasons?](https://spaceplace.nasa.gov/seasons/en/). The clip is **540×960**, **20.00 seconds**, **12 fps**, **240 frames**, Constrained Baseline H.264, progressive yuv420p, and has **no audio stream**. Narration is still undecided (S124, gated), so it stays silent like the others.

### Render

Only this clip was rendered. The nine files of the other three clips were checked against their SHA256 values before and after the run, and all matched. The FFmpeg path is supplied at run time; no user path is written into the generator:

```sh
NOODLEPIP_ONLY=seasons NOODLEPIP_FFMPEG=/path/to/ffmpeg node scripts/generate-lesson-videos.mjs
```

| File          |  Bytes | SHA256                                                             |
| ------------- | -----: | ------------------------------------------------------------------ |
| `seasons.mp4` | 70,666 | `b3f288d7d6146f711c7fcaf5a7c2395d56ad2eb353aa97d7371845e871cdd184` |
| `seasons.png` | 45,475 | `61c5fe50d77722c71489343162c32cab0a94cce51e60b58ab8706d07011a01dc` |
| `seasons.vtt` |    414 | `7bba9def1da6e9041982c6aaad57202cf44c4899f3038982d3d882ef0210ecf2` |

The poster is the first frame. With these files, the twelve distributed lesson files total **674,941 bytes**. The nine-file pilot baseline of 558,386 bytes in the earlier section is unchanged for those files.

### Tools used for this render

- Node **v24.19.0** (`node --version`).
- `@resvg/resvg-js` **2.6.2**, with native binding `@resvg/resvg-js-win32-x64-msvc` **2.6.2**; both versions read from the installed `package.json` files.
- FFmpeg **9.0.2-essentials_build-www.gyan.dev**, `libavcodec 63.1.102`, the same executable recorded above. `-version` was run again, and its SHA256 `3256173f3f8bffd7df12227c68adf68025edb1832273a9530688a7bb1ed8edec` matches the earlier record. The seasons MP4 carries `Lavc63.1.102 libx264`, the same encoder string as the pilot clips.
- Font: system `C:/Windows/Fonts/arial.ttf`, 1,045,956 bytes, SHA256 `edfbd22a3d088fc2f5d7c79b8c9c732df6dc878a60f0a80be0f92a3c7a634404`. It is read at render time and is not bundled or redistributed.
- No package was installed and nothing was downloaded for this render.

### Verification on 2026-11-29

- Null-output decode of `seasons.mp4`: 240 frames, 20.00 seconds, 540×960, and no audio stream.
- Six frames (at 0, 5, 10, 11, 13 and 19 s) were inspected as a contact sheet. One revision moved the June label clear of Earth, and the clip was re-rendered once. The bytes above are from the final render.
- `node --test src/domain/video-captions.test.ts`: 9 tests pass, covering caption rules, the named legacy exceptions, VTT parity for all four clips, and the story link.
- `tests/video-legibility.spec.ts` (320 px width, enlarged text, focus order, failed-load retry) is **authored but not executed**. The parent integration runs it.
- Not run: app export, the local server, Playwright and the full test suite.

### Caption timing rules

`src/domain/video-captions.test.ts` checks each original clip. The reading-rate limit of **17 characters per second** and the **2-second** minimum cue duration are **PROPOSED engineering guards** named `MAX_READING_RATE_CPS` and `MIN_CUE_SECONDS`. They are not published standards. Rates count every character, spaces included. Overlap, gaps, out-of-range cues, and an end that does not match the clip duration are checked too.

The VTT timing and text of every original clip are compared with its transcript. Burned-in caption text is drawn from the same transcript array, but no test reads the rendered pixels, so burned-in parity is by construction only and is not verified.

Cues over the proposed 17 cps guard, measured 2026-11-29. They are listed in the test, not rewritten:

| Clip        | Cue (time)  | Characters | Duration | Rate (cps) |
| ----------- | ----------- | ---------: | -------: | ---------: |
| `selection` | 4 (15–20 s) |        116 |      5 s |      23.20 |
| `infrared`  | 2 (5–10 s)  |         86 |      5 s |      17.20 |
| `infrared`  | 4 (15–20 s) |         90 |      5 s |      18.00 |
| `contrast`  | 3 (10–15 s) |        103 |      5 s |      20.60 |
| `contrast`  | 4 (15–20 s) |         94 |      5 s |      18.80 |

Every seasons cue is at or below 14.00 cps. Fixing the legacy cues would change three existing clips and require re-rendering them, which this change did not do.

## Generator tools and rights

Checked **2026-11-29** at baseline `ff33eff`. Development-only tools are kept apart from bundled media rights. The tools were inspected read-only: the FFmpeg executable was run only with `-version`, `-L`, `-buildconf` and `-encoders`; nothing was rendered, installed or downloaded.

### Development-only status

| Tool                                    | Role                                                                                                    | Evidence it is development-only                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `@resvg/resvg-js` 2.6.2                 | Draws lesson frames (`scripts/generate-lesson-videos.mjs`) and icon PNGs (`scripts/generate-icons.mjs`) | `devDependencies` in `package.json`; `"dev": true` in `package-lock.json`; no resvg code in `dist/` or `dist-ios/`             |
| FFmpeg 9.0.2 executable (external)      | Encodes the PNG frame stream to MP4                                                                     | Not in `package.json` or the lockfile; the executable sits under gitignored `.expo/`; no FFmpeg code in `dist/` or `dist-ios/` |
| `imageio-ffmpeg` 0.8.2 (Python wrapper) | Source of the executable above                                                                          | Installed only under `.expo/media-tools`; not an npm dependency                                                                |

The generator resolves FFmpeg from `NOODLEPIP_FFMPEG`, then its first argument, then `ffmpeg` on `PATH`. In this checkout `NOODLEPIP_FFMPEG` is unset and no `ffmpeg` is on `PATH`, so the only FFmpeg found is the `.expo/media-tools` executable. No log in the repository names the path used for the original render, so that link is documented, not independently proven. The MP4 metadata is consistent with it (`encoder: Lavf63.1.102`, `Lavc63.1.102 libx264`, matching this build's library versions).

### Installed FFmpeg build

- Path: `.expo/media-tools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe`; 105,423,872 bytes; SHA256 `3256173f3f8bffd7df12227c68adf68025edb1832273a9530688a7bb1ed8edec`.
- That SHA256 matches the entry for this file in the wheel's `RECORD`, so the file is unmodified upstream wheel content.
- `-version`: `ffmpeg version 9.0.2-essentials_build-www.gyan.dev`, built with gcc 16.2.0 (MSYS2); `libavcodec 63.1.102`.
- `-L`: the build output states it is free software under the GNU General Public License version 3 (`--enable-gpl --enable-version3`).
- `-encoders` lists `libx264`. `--enable-nonfree` is not in the configuration.
- `-buildconf` configuration, verbatim:

```text
--enable-gpl --enable-version3 --enable-static --disable-w32threads --disable-autodetect --enable-cairo --enable-fontconfig --enable-iconv --enable-gnutls --enable-libxml2 --enable-gmp --enable-bzlib --enable-lzma --enable-zlib --enable-libsrt --enable-libssh --enable-libzmq --enable-avisynth --enable-sdl2 --enable-libwebp --enable-libx264 --enable-libx265 --enable-libxvid --enable-libaom --enable-libopenjpeg --enable-libvpx --enable-mediafoundation --enable-libass --enable-libfreetype --enable-libfribidi --enable-libharfbuzz --enable-libvidstab --enable-libvmaf --enable-libzimg --enable-amf --enable-cuda-llvm --enable-cuvid --enable-dxva2 --enable-d3d11va --enable-d3d12va --enable-ffnvcodec --enable-libvpl --enable-nvdec --enable-nvenc --enable-vaapi --enable-openal --enable-libgme --enable-libopenmpt --enable-libopencore-amrwb --enable-libmp3lame --enable-libtheora --enable-libvo-amrwbenc --enable-libgsm --enable-libopencore-amrnb --enable-libopus --enable-libspeex --enable-libvorbis --enable-librubberband
```

- The wrapper's own licence is BSD-2-Clause (`imageio_ffmpeg-0.8.2.dist-info/licenses/LICENSE`). That licence covers the Python wrapper, not the FFmpeg executable, whose terms are the GPL terms above.
- The wheel's `binaries/README.md` describes an upstream download workflow. It is upstream text, was not followed, and is not this repository's process.

### Encoder metadata inside the lesson MP4s

Each delivered MP4 carries an x264 encoder string in its H.264 SEI data: `x264 - core 165 r3223 0480cb0 - H.264/MPEG-4 AVC codec - Copyleft 2003-2025 ...`. Whether that string, or the GPL status of the encoder build, changes the MIT statement for the MP4s is a legal question this document does not resolve. It is an open item for the project owner (see below).

### resvg licence

- `@resvg/resvg-js` 2.6.2: `package.json` gives `"license": "MPL-2.0"`; the lockfile entry (`node_modules/@resvg/resvg-js`, `"dev": true`) gives the same version and licence.
- Native binding `@resvg/resvg-js-win32-x64-msvc` 2.6.2: `"license": "MPL-2.0"`.
- The packaged `LICENSE` is the Mozilla Public License Version 2.0.
- Licences of resvg's Rust dependencies were not checked. **Unknown.**

### Bundled media rights

The nine lesson files (MP4, poster PNG, WebVTT) are Noodlepip output. Their rights basis is the root MIT licence and the original-explainer statement above. The application bundle contains none of the FFmpeg or resvg code: the exported `dist/` and `dist-ios/` directories were searched for resvg and FFmpeg code and found none.

### THIRD_PARTY_NOTICES.md

No edit proposed. Neither FFmpeg nor resvg bytes are committed or exported, so neither tool's notice is required in the repository today. If an FFmpeg executable or the resvg binding is ever distributed, its notice and licence obligations (GPL version 3 for FFmpeg; MPL-2.0 for resvg) must be reviewed before release.

### Open items

- Project owner: whether the x264 encoder string in the MP4s needs any statement beyond the current wording.
- Not verified here: that the `.expo/media-tools` executable is byte-identical to the one used for the first render (no log records the path); that a rendered MP4 is reproduced byte-for-byte by a re-render.

## Curated publisher videos

These records are **online source-player links**, not bundled learning assets or MIT content. No remote thumbnail, transcript, audio or video file was copied. The app must load a publisher player only after a deliberate online-load action and clearly distinguish the external source from our original lesson. Availability, advertisements, tracking, geographic restrictions and platform behavior remain controlled by the publisher/YouTube. An external player is not an offline download feature.

The metadata includes short **original viewing guides**, explicitly labeled as guides rather than full transcripts. Source duration is left unspecified because it was not independently verified; the publisher's player reports its runtime.

| ID / YouTube ID                              | Verified publisher / title                                                                              | Primary cross-check                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source-natural-selection` / `sjeSEngKGrg`   | **biointeractive**, “Natural Selection and the Rock Pocket Mouse — HHMI BioInteractive Video”           | Live [YouTube oEmbed](https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DsjeSEngKGrg&format=json) returned this title, the official `@biointeractive` author URL and iframe embed markup. [Publisher's YouTube source](https://www.youtube.com/watch?v=sjeSEngKGrg). An attempted HHMI website page request was challenge-blocked; it was not bypassed.                                                           |
| `source-webb-infrared` / `s-RfPJjPM5Y`       | **European Space Agency, ESA**, “Webb's infrared universe”                                              | Live [YouTube oEmbed](https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Ds-RfPJjPM5Y&format=json) returned the official `@EuropeanSpaceAgency` author and embed markup. The [ESA media page](https://www.esa.int/media/webb-s-infrared-universe) confirms the subject, credits **ESA/ATG medialab**, and identifies the **ESA Standard Licence**. We do not redistribute that video under it or relicense it MIT. |
| `source-accessible-contrast` / `Hui87z2Vx8o` | **W3C Web Accessibility Initiative (WAI)**, “Web Accessibility Perspectives: Colors with Good Contrast” | Live [YouTube oEmbed](https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DHui87z2Vx8o&format=json) returned the official `@w3c-wai` author and embed markup. The [official W3C page](https://www.w3.org/WAI/perspective-videos/contrast/) includes this exact `data-youtube-id`, an original transcript and an audio-described alternative. Those publisher resources remain external.                             |

YouTube oEmbed's iframe response confirms that an embedding endpoint was returned on the check date. It does **not** prove playback succeeds on every device, network, account or region. No source video was watched end-to-end or run in the actual app by this asset task. Player failure must keep the original source link and viewing guide available.

### USGS High Plains Aquifer groundwater video

On December 6, 2026, Cody approved YouTube ID `3rSnf-u0bzc` for the unchanged, credited, tap-to-load U.S. catalog embed. This fourth publisher entry is `source-high-plains-groundwater`. The agency is credited as U.S. Geological Survey, Office of Communications. The 98-second upload has an original guide with three verified checkpoints. The app contains only the guide, citation and publisher ID. [Exact-upload terms, agency iframe, oEmbed and timing evidence](spec/usgs-video-rights-followup.md)

## Validation and remaining acceptance

- Fully decoded each MP4 through FFmpeg to a null output: **240 decoded frames**, **20.00 seconds**, no decode failure and no audio streams for all three.
- Visually inspected the selection poster and all three clips' decoded 16-second frames. Captions fit their panel, calculations match the visual state, and explanatory labels are not cropped. The intentionally poor-contrast sample is confined to its labeled demonstration; the explanatory captions retain clear contrast.
- Checked six unique video IDs, three valid existing idea references shared by original/source pairs, contiguous original cue ranges ending at 20 seconds, and three source YouTube IDs with live oEmbed metadata.
- Scoped ESLint and Prettier checks cover the generator, metadata and asset map. VTT `require` lines use narrow ESLint exceptions because Metro's newly registered VTT files are static asset dependencies, not runtime CommonJS module imports.

This task did not run the application, production browser journeys, offline-cache tests, Expo exports or a physical iPhone. Those belong to the parent integration. On-device caption readability, actual play/seek behavior, source-player failures and foreground ownership still require their respective acceptance journeys; neither successful decoding nor a provenance record replaces them.

## Generator guard integration after the seasons render

Root moved caption timing/read-rate rules into the public `src/domain/video-captions.ts` module. The generator calls the same structural timing guard; the invariant tests retain the five explicitly listed legacy reading-rate exceptions. The framebuffer/footer now derives the current cue index and total from the transcript rather than a hardcoded four-scene counter; the four current clips retain the same values.

`NOODLEPIP_FIXTURE=invalid` rejected an out-of-duration cue before rendering. `NOODLEPIP_FIXTURE=valid` rendered only seasons.mp4/png/vtt under the ignored `.expo/generator-fixture/` directory, printing each SHA256; null decoding showed24frames/2seconds,540x960. All12 canonical lesson asset hashes were unchanged by the fixture runs. This closes the generator-fixture gap without altering the existing render files. The production FFmpeg path still comes from NOODLEPIP_FFMPEG or the first positional argument. Fonts and generator executables remain development inputs, not bundled software.
