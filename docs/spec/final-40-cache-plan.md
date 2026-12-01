# Final 40: actual raster cache boundary proposal

Status: scoped implementation and automated evidence; root owns S213 credit.
The original proposal below is historical. The reviewed implementation replaces
its in-memory pending URI with one fixed on-disk identity and base64 capture.

Independent integration review found that changing image choices during an
unfinished web preparation could lose the replacement preview to admission
refusal. Root reproduced this with a delayed real Canvas Blob callback: Download
stayed disabled after the first attempt settled. The UI now holds one active
preparation and one replaceable latest-selection callback. Superseded results
never publish, intermediate selections do not start captures, and Close stays
available. Source review found no further scheduling defect; runtime receipts
are recorded in the version 0.27 validation checkpoint.

## Reviewed implementation and evidence

Root approved the 8 MiB encoded PNG admission guard and fixed-file policy.
Native `saveCardImage` now acquires the shared `image-cache.ts` lease before
asynchronous work, removes only `Paths.cache/noodlepip-card-image-export-v1.png`
before capture, and refuses capture on failed/unconfirmed retirement. It requests
base64, validates canonical transport, PNG signature and decoded length without
allocating another decoded JavaScript buffer, writes that one fixed file,
verifies recorded size, shares the same bytes, and retires it in `finally`.
The fixed identity allows a later runtime to retire an earlier process's partial
or completed file. There is no pending-URI inventory to lose and no SDK-directory
scan. Existing view-identity checks, consent, share-sheet uncertainty and text
fallback remain in place.

Source verification: installed view-shot iOS `RNViewShot.mm:196-211` routes
`base64` through `base64EncodedStringWithOptions` before the tmpfile branch.
Android `RNViewShotModule.java:92-94` creates an output file only for `tmpfile`;
`ViewShot.java:250-252,321` routes `base64` to an in-memory stream/string.
This avoids _new SDK tmpfiles from this consumer_, but creates native encoded
buffers and a base64 bridge/string allocation before admission. The 8 MiB guard
does not bound capture or decoded RAM. Android `ViewShot.java:329` also
retains its grown stream buffer for reuse. Historical tmpfiles remain SDK/OS-owned.

Web preparation acquires the same lease before asynchronous font/canvas work,
rejects oversize/empty generated Blobs before data-URI conversion, and releases
on settlement. Web download checks the exact prepared Blob, holds a lease while
its real object URL is live, removes the download link, revokes that URL after
one second even on click failure, then releases. Preview Blob/data-URI lifetimes,
browser HTTP/decoder caches and garbage collection are outside this policy.

Observed RED: updated public native adapter tests failed the original tmpfile
capture options and lack of fixed-file retirement. Rule test first failed
because the boundary module did not exist. Observed GREEN: 18 scoped tests
across `image-cache.test.ts`, `card-image.test.ts`, `card-image.web.test.ts`.
Native tests use real owned Node temporary files and external Expo/view-shot
stand-ins; web tests use real Blob and Node object URLs with external DOM/font/
bundler-boundary stand-ins. Fresh native module import confirms persisted fixed
file retirement, not actual OS process-death behavior. Cases cover repeated
throw/silent cleanup failures refusing additional capture, access failure,
concurrent callers, invalid/oversize capture, retired views, share rejection,
exact Blob handoff and URL retirement including click rejection. Pure public
rule checks include exactly 8 MiB and one byte above.

No native/device/browser delivery, memory reclamation or cache eviction claim is
made. A process interruption can leave a partial fixed file; the next export
must retire it before capture. A single JS runtime lease does not coordinate
multiple OS processes. `File.write` is not an fsync/crash-atomic publication.
No servers, exports, installs, Git mutations or full-suite run were performed
by this worker.
Baseline: `main` at `2794f3730b988227ca8c38b13d3237ab5c7786bc`, clean when
inspected. Initial investigation owned this document only. Root subsequently assigned
`image-cache.ts`, native/web card-image adapters and their scoped tests. No
dependency installation, server, export, browser or device run occurred.

## Finding and recommended scope

The existing [audit](../image-cache-audit.md) correctly rejects unused
`expo-image` configuration, but misses a real generated-raster consumer:
native card-image export. Bound its temporary-file lifecycle at the public
`saveCardImage` adapter, where capture, sharing and cleanup already meet.
Do not introduce a general image cache or modify View-based story art.

The current S213 acceptance in `swarm/platform-tasks.json` requires policy for a
real consumer, supported platform bounds/eviction, bundled-asset availability,
and no completion credit from consumer absence. The proposed work can establish
an application-controlled native export admission/retirement policy. It cannot
establish platform image-cache byte limits or physical memory release. Root must
decide whether this concrete temporary-raster policy satisfies the intended
engineering outcome; otherwise S213 stays open pending a different real consumer
or native work. This proposal does not silently reinterpret it as complete.

## Consumers and installed controls

| Consumer                      | Observed behavior and supported control                                                                                                                                                                                      | Limit of evidence                                                                                                                             |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Four lesson PNG posters       | `src/ui/video-assets.ts:6-24` registers bundled `require` assets; `learning-video.tsx:222` uses React Native `Image`; web `learning-video.web.tsx:186` uses the video `poster` attribute. Encoded files total 186,970 bytes. | Fixed bundled source set, not a downloaded image cache. Neither file bytes nor unmount proves decoded-memory release.                         |
| Native card-image export      | `src/platform/card-image.ts:54-76` requests a 1080×1350 PNG `tmpfile`, shares it, then deletes that exact URI through Expo `File`.                                                                                           | Size is presently unchecked. Cleanup failure returns a warning but allows later exports. SDK-created files are separate from bundled posters. |
| Web card-image preview/export | `card-image.web.ts:28-64` holds a 1080×1350 canvas while generating both a data URI and Blob; `:78-92` creates an object URL for download and schedules revocation after one second, including click failure.                | DOM, Blob and decoded-image memory are browser-managed. The UI clears prepared state on close/reset; garbage collection is not measured.      |
| Story art and icons           | Story illustrations use Views; app icon/SVG/bundled assets are not routed through `expo-image`.                                                                                                                              | No raster-eviction claim follows from this.                                                                                                   |

React Native `ImageSource.js:52-69` exposes request cache strategies
(`default`, `reload`, `force-cache`, `only-if-cached`), not an application-wide
byte cap. `Image.ios.js` and `Image.android.js` expose prefetch/query methods;
these do not bound the actual bundled poster consumer. No poster migration is
justified by this investigation.

Installed `expo-image` 58.0.19 still has the iOS-only
`Image.configureCache({ maxMemoryCost, maxDiskSize, maxMemoryCount })` supported
by `ios/ImageModule.swift:385-395` and `ImageCacheConfig.swift`. Web configuration
is a no-op and Android uses its Glide integration defaults (see the earlier
audit). There is no application import of `expo-image`. Do not call it for
credit, invent `maxMemoryCacheSize`/`maxDiskCacheSize`, or attribute its iOS caps
to React Native `Image` or view-shot files.

## Demonstrated gap in native export

`CardImageButton` has a per-instance `writing` ref. It does not provide one
process-wide adapter lease: another mounted button or direct public-adapter
caller can capture concurrently. More seriously, when `File.delete()` throws
or the file still exists, `saveCardImage` only returns cleanup-warning text.
The next call can create another capture. Repeating that failure admits an
unbounded sequence of captured files. Existing tests cover successful cleanup,
share rejection and retired/replaced views, but not this repeated-failure path
or cross-caller admission.

Installed SDK evidence:

- view-shot `src/index.tsx:214-263` delegates capture and exposes
  `releaseCapture(uri): void`; that function offers no completion or deletion
  confirmation. Calling it is not proof of eviction.
- iOS `RNViewShot.mm:209-220` writes encoded PNG data to `RCTTempFilePath` and
  returns a path. Its `releaseCapture` implementation targets direct temporary
  children; do not assume the URI has a `file://` scheme.
- Android `RNViewShotModule.java:179-201` creates tmpfiles in internal or external
  cache, choosing the available directory with more free space. `Paths.cache`
  alone does not cover both. Its module startup/invalidation cleanup targets the
  SDK filename prefix; the application should not duplicate broad scanning.
- Expo File System `internal/NativeFileSystem.types.ts:224-245,321-323` provides
  synchronous `delete`, `info`, `exists`, `size`. `exists=false` can also mean
  unreadable and `size=0` can mean inaccessible; use throwing `info()` plus
  validated metadata, following the existing pack adapter's fail-closed pattern.

## Validation and remaining limits

Observed on the implemented scoped worktree:

- `node --test src/platform/card-image.test.ts src/platform/card-image.web.test.ts src/platform/image-cache.test.ts`: 18 passed, zero failures/skips.
- `npx tsc --noEmit`: passed.
- Scoped ESLint with `--max-warnings 0`: passed for the six changed TypeScript files.
- Prettier formatted those files and this document; final check is recorded by the worker handoff.

The initial three native refusal tests continue to prove retired/replaced views
never reach sharing. The current-view test verifies capture dimensions, base64
mode and share metadata. Added tests prove exact 8 MiB file-byte equality,
one-byte-over refusal, partial-write cleanup/retry, retirement before a new
capture, repeated cleanup refusal and unaffected unrelated fixture bytes.
Web save tests verify the exact prepared Blob via actual Node object URLs and
check URL retirement on success and click rejection. These tests establish
adapter rules and owned-file lifecycle; they do not execute native SDKs.

The original pending-URI proposal is superseded: fixed-file preflight provides
bounded file identity across JS/runtime restarts, subject to filesystem and
single-process assumptions. This does not assert atomic writes, fsync,
concurrent-process exclusion, physical memory release, browser cache eviction,
or SDK cleanup of historical tmpfiles. Failed cleanup blocks later captures.

Root owns integration, outcome credit and full repository validation. Device
acceptance still requires repeated native capture/share/cancel, app termination,
storage/access failure, poster availability and separate decoded-memory
measurements on iOS/Android. No native decoder-cache, Glide, SDWebImage or browser
HTTP-cache cap has been added or claimed.
