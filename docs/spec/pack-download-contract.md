# Pack download contract (S187)

**Status:** proposal at `1f0ed36`. One tracer test, RED; no runtime code, native or device run. Stages and verifies only: no activation, installation, catalog, library or payload parsing.

## Public API (`src/domain/pack-download.ts`)

```ts
stagePackDownload<T>(request: PackDownloadRequest, io: PackDownloadIO<T>):
  Promise<PackDownloadOutcome<T>>

PackDownloadRequest = { manifest: unknown; url: string; signal?: AbortSignal;
  onProgress?: (report: PackDownloadProgress) => void }
PackDownloadProgress = { bytesWritten: number; totalBytes: number; percent: number }
PackDownloadIO<T> = { // built once by app code
  approvedOrigins: readonly string[]; maxPayloadBytes: number;
  fetch(url, init: { method: "GET"; credentials: "omit"; redirect: "error";
    signal: AbortSignal }): Promise<{ status: number;
    body: ReadableStream<Uint8Array> | null }>;
  createStaging(packId: string): Promise<PackStagingAttempt<T>> }
PackStagingAttempt<T> = {
  write(chunk: Uint8Array): Promise<void>; // whole chunk or reject
  seal(): Promise<T>;                      // close; no further writes
  verify(manifest, staged: T): Promise<PackIntegrityOutcome>; // S182
  discard(): Promise<void> }               // close; remove this attempt only
PackDownloadOutcome<T> =
  | { ok: true; manifest; staged: T; discard(): Promise<void> }
  | { ok: false; reason; cleanup: { state: "not-needed" | "removed" }
      | { state: "failed"; error: unknown; retry(): Promise<void> } }
```

`reason`: S182 reasons, `url-not-approved`, `cancelled`, `request-failed`, `http-status`, `transfer-failed`, `staging-failed`.

## Rules

- **Snapshot and preflight:** parse a detached manifest before the first `await`. Invalid manifest, size over `maxPayloadBytes`, or unapproved URL: no request or staging.
- **URL trust:** HTTPS; no userinfo, query or fragment; `URL.origin` exactly matches an approved entry. Origins live in the host-built `io`, not the request, and never come from manifests, responses or typed text; empty rejects all. No header or auth options. Only an explicit user action starts a call; no retry or background scheduling.
- **Bytes:** require status 200 and a body. Total is snapshotted `sizeBytes`; the port exposes no headers. A chunk that would exceed it is not written. Await each write. Short or long transfers are `size-mismatch`.
- **Progress:** one report per completed non-empty write; `percent` is floored. 100 means all bytes are written, **not** verified; only `ok: true` means completion.
- **Callback errors:** `onProgress` is synchronous and observational. Throws are ignored; async rejections belong to the caller. No reports after abort or settlement.
- **Completion:** exact count, `seal`, then verify and return that same `T`. The adapter must keep it unchanged; native files are not OS-immutable.
- **Failure and cancel:** keep the first reason; abort the internal signal, cancel the reader, await in-flight write or verify, discard once. Drop late responses and chunks; cancel their bodies. Abort after success does nothing. A hung storage promise leaves the call pending.
- **Cleanup failure:** report `failed` with `retry`; never claim removal.
- **Concurrency:** every call creates a new exclusive attempt, even for one pack. No sharing, overwriting or orphan sweeping.

## Installed SDK findings (source read only)

expo 58.1.0, expo-file-system 58.0.15. Bare file names resolve under `node_modules/`: fetch in `expo/ios/Expo/Fetch/`, `expo/android/src/main/java/expo/modules/fetch/` and `expo/src/winter/fetch/`; filesystem in `expo-file-system/{src,ios,android/src/main/java/expo/modules/filesystem}/`.

**`DownloadTask`: not selected.** iOS defaults to background (`expo-file-system/src/NetworkTasks.types.ts:183-185`; `ios/FileSystemDownloadTask.swift:239,270`). Its options (`:155-194` in the types) have no byte cap. Android reports progress after writing (`android/.../FileSystemDownloadTask.kt:232-241`), too late for a pre-write cap.

**`expo/fetch`: proposed.**

- Defaults are `include` and `follow`; set both explicitly (`expo/src/winter/fetch/fetch.ts:76-81`). Omit disables cookies (`expo/ios/Expo/Fetch/ExpoURLSessionTask.swift:28-35`; `expo/android/.../fetch/NativeRequest.kt:41-43`). Other ambient auth is unverified.
- Redirect errors: iOS `NativeResponse.swift:206-214`; Android `NativeRequest.kt:44-47`, `NativeResponse.kt:148-158`.
- **Memory is not bounded.** Both sinks queue without limit before reading (`ResponseSink.swift:13-16`, `ResponseSink.kt:13-16`); JS enqueues regardless of backpressure (`FetchResponse.ts:239-252`). iOS can deliver the queue as one chunk (`NativeResponse.swift:50-53`). Our cap bounds staging writes only.
- Reader cancel does not cancel the iOS task (`FetchResponse.ts:332-338`; `NativeResponse.swift:61-72`). Abort the signal (`fetch.ts:86-91`).
- iOS sets `timeoutInterval = 0` (`ExpoURLSessionTask.swift:27`); React Native's Android defaults are zero (`react-native/ReactAndroid/.../OkHttpClientProvider.kt:52-54`). No stall bound is established.
- Android adds a 10 MiB HTTP disk cache unless a custom factory replaces it (`OkHttpClientProvider.kt:43-45,61-77`). **Bytes may land outside staging.**
- Android decompresses and drops `Content-Length` (`TransparentCompressionInterceptor.kt:58-76`).
- Native accepts `file:` URLs (`ExpoFetchModule.kt:29`; `NativeResponse.swift:232-241`), so HTTPS checking is required.

**Staging writes:** use `File.open(FileMode.WriteOnly)`, `writeBytes`, explicit `close`. Avoid `writableStream()` (`File.ts:266-269`; `internal/streams.ts:42-60`): in a Node 24 probe of both Node's stream and `expo/virtual/streams.js`, neither sink `close` nor `abort` ran after a rejected write, leaving no prompt handle release. WriteOnly does not truncate (`FileSystemFileHandle.swift:64-76`, `.kt:63-78`), so create a fresh file. Place it at S186's `staging/<packId>/<attemptId>/`, ID from `uuid.v4()` (`expo/src/Expo.ts:29`), directory non-idempotent (`FileSystemDirectory.swift:20-32`, `.kt:54-75`). Verify with `verifyPackFile`.

## Web proposal

Session-only: copy chunks into memory, `seal` into a Blob, verify with `verifyPackBlob`, cap at 8 MiB. Lost on reload. Browser `fetch`, subject to CORS; its HTTP cache is not controlled here. No IndexedDB, Cache API, installation or background work. `expo-file-system` is a web stub (`ExpoFileSystem.web.ts:1-100`).

## Remaining slices, one RED/GREEN each

Short and oversized bodies; wrong hash; preflight refusals; request policy, status and redirect; interrupted stream; create/write/close/verify failures; cleanup failure and retry; cancellation at each await with late events; throwing callback; concurrent attempts; then native and web adapters. S188 keeps `cancelDownload(packId)` and previous-pack preservation.

## Open blockers

No origin is approved or hosted. Android caching needs a decision (a fixed `no-store` header is untested). Native memory, close failures, caching and device behavior are unproven. Root should confirm the 100% meaning.
