# Image and asset cache audit (S213 prerequisite)

Scope: audit only. No runtime code, configuration, or tests were changed.
Baseline: `fbd187144fec2dde30efbebc44e089d72f2d39c7`.
Installed versions: `expo` 58.1.0, `expo-image` 58.0.19 (`package.json` pins `~58.0.19`), Glide 5.0.5 for Android (`node_modules/expo-image/android/build.gradle:43`).
Evidence: installed `node_modules/expo-image` source and this repo's `src/`. No official docs were needed; no builds, servers, or device runs were performed.

## Verdict

The S213 brief is wrong in its API names, its file list, and its acceptance wording. The cache limits it asks for cannot be set as written. Today the app has no `expo-image` consumer, so any bound configured now would govern nothing. Do not mark S213 complete on the strength of this audit.

## What the brief claims vs. what the installed SDK provides

| Brief says                                | Installed reality                                                                                                | Source                                                                               |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `expo-image` `maxMemoryCacheSize` (32 MB) | Does not exist. The only memory knobs are `maxMemoryCost` (bytes) and `maxMemoryCount` (object count), iOS only. | `node_modules/expo-image/build/Image.types.d.ts:809`, `:814`                         |
| `expo-image` `maxDiskCacheSize` (128 MB)  | Does not exist. The disk knob is `maxDiskSize` (bytes), iOS only.                                                | `node_modules/expo-image/build/Image.types.d.ts:803`                                 |
| Configure via cache options               | `Image.configureCache(config: ImageCacheConfig)`, a static method documented `@platform ios`.                    | `node_modules/expo-image/src/Image.tsx:220-222`, `build/Image.d.ts:107`              |
| (not mentioned)                           | Native iOS applies only the fields that are provided. Android has no equivalent call. Web is a no-op.            | `ios/ImageModule.swift:385-395`, `node_modules/expo-image/src/ImageModule.web.ts:44` |

Other cache APIs that exist and are real:

- `Image.clearMemoryCache()` and `Image.clearDiskCache()`: `src/Image.tsx:151`, `:163`.
- `Image.prefetch(urls, cachePolicy)`: `src/Image.tsx:110-140`. Its default policy is `'memory-disk'`.
- Per-view `cachePolicy`: `'none' | 'disk' | 'memory' | 'memory-disk'`: `src/Image.types.ts:296`.
- `Image.writeToCacheAsync` and `readFromCacheAsync` (changelog line 152), and `getCachePathAsync`.

These are not size bounds. They do not enforce a cap.

## Platform mechanisms

- **iOS:** `ImageCacheConfig` fields are `maxDiskSize`, `maxMemoryCost`, and `maxMemoryCount`, applied to `SDImageCache.shared.config` (`ios/ImageModule.swift:385-395`, `ios/ImageCacheConfig.swift`). The cache is SDWebImage. Eviction policy and whether limits apply to disk versus memory are SDWebImage behavior. The SDWebImage source is not in this tree, so that eviction behavior is unverified here.
- **Android:** `ExpoImageAppGlideModule.kt:26-27` sets `InternalCacheDiskCacheFactory` with no size argument, so the disk size is Glide's default. The default size was not verified in this checkout. The memory cache is Glide's default, sized from device memory. No application-level bound is configured. Glide's codegen expects a single `AppGlideModule`, and expo-image already ships one, so overriding it from app code would need a native-level change that is not established here.
- **Web:** `configureCache` is a no-op. Bounds come from the browser HTTP cache, which the app does not control.

## Consumers in this repo

Search covered `src/`, `tests/`, `scripts/`, `app.json`, `package.json`, `eas.json`.

- **`expo-image` consumers: none.** No file in `src/` imports `expo-image`. `app.json` does not list it as a plugin. The only reference is the `package.json` dependency line `"expo-image": "~58.0.19"`. This audit establishes no application-level expo-image consumer.
- **Story art (`src/ui/story-art.tsx`, 1019 lines):** no raster images. It draws the illustrations with React Native `View` primitives (`Box`, `Pip`, `ScienceMotif`). It has no `Image`, `require` of an image, `uri`, or `react-native-svg`. Consumers are `src/app/source.tsx:126` and `src/app/story.tsx:638`. There are no "topic art" or "story illustration" raster assets to evict.
- **Lesson posters:** `src/ui/video-assets.ts:6-24` `require`s four bundled PNGs (`assets/lessons/{selection,infrared,contrast,seasons}.png`). They are rendered by React Native's `Image` at `src/ui/learning-video.tsx:8` and `:222-223` (not expo-image), and by a `<video poster>` on web at `src/ui/learning-video.web.tsx:186`. Bundled files ship with the app and are not downloaded expo-image cache entries. Their decoded pixels can still occupy native/browser memory; bundling does not establish memory release.
- **Remote images:** none. The inspected video embed URL is not an image consumer.
- **Other image assets:** `assets/images/tabIcons`, `assets/noodlepip.svg`, and app icons. The app does not render them through expo-image.

## Corrected brief criteria (proposal for root to decide)

1. **Replace** "Configures expo-image `maxMemoryCacheSize` (32MB) and `maxDiskCacheSize` (128MB)" with: "On iOS, calls `Image.configureCache({ maxMemoryCost: 33554432, maxDiskSize: 134217728 })` (bytes; 32 MiB and 128 MiB), or documents why it is not called." Decide whether to set `maxMemoryCount`.
2. **Decide the Android position explicitly.** Either accept Glide's default and record it as a known gap, or open a separate native task. The brief should not imply the cap applies on both platforms.
3. **Decide the web position.** Record that the browser HTTP cache is not bounded by the app.
4. **Drop or rewrite** "Older topic art and story illustrations are evicted when cache bounds are reached." No such raster images exist. A testable version: "When a remote or large raster consumer is introduced, its images use `expo-image` with a bounded policy." Otherwise the criterion is vacuous.
5. **Rewrite** "Bundled SVG icons and local assets bypass cache eviction." No `expo-image` consumer exists, so this holds trivially. The honest form is: "Bundled `require` assets are not managed by the expo-image cache." It is not an eviction test.
6. **Correct the file list.** `src/platform/image-cache.ts` does not exist. `src/ui/story-art.tsx` needs no change for caching. If the bound is kept, the `configureCache` call belongs in an app entry point that root should identify. I did not verify which module runs first at startup.
7. **Add an explicit no-consumer outcome.** For example: "If no `expo-image` consumer exists at completion, S213 is recorded as satisfied by a documented N/A, with no cache call added." Root should decide between that and keeping the call as a guard for future consumers.

## Unknowns that block acceptance

- Native eviction behavior of SDWebImage under the iOS limits (the SDWebImage source is not in this tree).
- Glide 5.0.5 default disk and memory sizes on Android, confirmed from the actual dependency.
- Whether any device-level memory measurement is expected. The S212 progress note says it is not image-cache evidence, and S214/S215 are gated on devices.
- Whether the S213 gate should depend on a consumer existing first.

## Safe next step

Root decides between two paths, and I recommend the first:

1. Re-scope S213 to a documented decision: record that there is no `expo-image` consumer, that the named APIs do not exist, and that the iOS `configureCache` is the only real bound. Add no runtime change until a consumer exists.
2. Keep S213 as an iOS-only `configureCache` call with the corrected byte values, and handle Android and web as recorded gaps. Verify the Android position with a separate native task before claiming it.

Either way the manifest entry (`docs/spec/swarm/platform-tasks.json:1168-1183`, `docs/spec/swarm/platform.md:1045-1063`, and the `S213` entry in `progress.json`) should be corrected by root. This audit did not edit them.
