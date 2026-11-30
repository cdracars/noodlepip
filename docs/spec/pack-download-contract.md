# Pack download contract (S187)

**Status:** the domain boundary, `src/domain/pack-download.ts`, is implemented and tested under Node 24 with real Web streams, an owned temporary filesystem and the S182 web verifier (40 tests). Both platform adapters are implemented; native behavior is source-checked and exercised through SDK stand-ins, not a device. No app integration or device run exists. It stages and verifies only: no activation, installation, catalog, library or payload parsing.

## API

```ts
stagePackDownload<T>(request, io): Promise<PackDownloadOutcome<T>>

request = { manifest: unknown; url: string; signal?; onProgress? }
io = { approvedOrigins; maxPayloadBytes;
  fetch(url, { method: "GET", credentials: "omit", redirect: "error", signal })
    → { status; body: ReadableStream<Uint8Array> | null };
  createStaging(packId) → { write(chunk); seal(): T; verify(manifest, T); discard() } }
outcome = { ok: true; manifest; staged: T; discard() }
  | { ok: false; reason; cleanup: { state: "not-needed" | "removed" | "unknown" }
      | { state: "failed"; error; retry() } }
```

## Behaviour

**Preflight**, in order, before any request or staging:

| Refusal            | Condition                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `manifest-invalid` | Parser rejects it; no manifest text is surfaced                                              |
| `input-over-cap`   | Cap is not a safe integer, or size exceeds it                                                |
| `url-not-approved` | Not plain HTTPS, has raw/parsed userinfo, whitespace, query or fragment, or origin not exact |
| `cancelled`        | Signal already aborted                                                                       |

The manifest is snapshotted before the first `await`. `approvedOrigins` is app-built, never request-controlled; empty denies all. Origins are canonical (`https://host[:port]`). The normalised URL is requested.

**Transfer.** Request first, then staging.

- A rejected request is `request-failed`; status other than 200 is `http-status`; a missing, locked, errored or non-byte body is `transfer-failed`.
- Empty chunks are skipped. A chunk passing manifest size is not written. Overrun or early end is `size-mismatch`. Size is at most the cap.
- One progress report follows each completed write, with bytes counted before the sink receives them. `percent` is floored; 100 means written, **not** verified.
- Synchronous `onProgress` throws are ignored. Async rejections belong to the caller.

**Completion.** Exact size, `seal`, then `verify` on that same `T`. S182 failure reasons pass through. Only `ok: true` means verified. A rejected creation, write, seal or verify call is `staging-failed`.

**Cancellation.**

- Cancellation aborts the internal request signal and cancels the body or reader. Every failure does the same.
- A pending request settles at once; a late response is cancelled unread.
- Pending creation, write, seal or verification is awaited before removal, so staging is never removed under it. A late attempt is discarded.
- If the caller had aborted when a step's result is observed, the reason is `cancelled`, even if that step rejected. No later report or success follows.
- The check after verification is the commit point. Later aborts change nothing, even before the caller receives `ok: true`; the caller can `discard()`.
- The caller's signal listener is removed on settlement. Reader locks and the internal reader-abort listener are released even if creation fails; root reproduced the missing-release defect before fixing it.

**Cleanup.** A failed creation reports `unknown`: without a returned attempt handle, the domain cannot prove partial bytes were removed. Root reproduced a factory leaving a partial file. Once an attempt exists, the first terminal reason survives cleanup failure and later aborts. `failed` keeps the adapter's error. `retry` and success `discard` share a running removal, do nothing after success, and may repeat after failure.

**Concurrency.** Calls share no domain state. Simultaneous downloads of one pack stay isolated.

## Adapter obligations (trusted, not enforced)

`io` is app code, not a sandbox. `write` stores the whole chunk or rejects. Each attempt is new and exclusive, and `discard` removes only it, closing any handle. A rejecting `createStaging` must attempt its own partial cleanup; its outer outcome is conservatively `unknown`, not a claim of an empty disk. `not-needed` is reserved for paths that never start creation. `staged` must stay unchanged; native files are not OS-immutable. Adapter errors are unsanitised, so do not display them.

## Limits

- **No timeout.** A silent request or body waits for the caller's abort. Hung storage calls stay pending even after abort. Endless synchronous empty chunks could starve timers.
- A request ignoring its signal may keep transferring.
- No approved or hosted origin exists. Only explicit user actions should call this; it never retries or schedules.
- Native streams, `AbortSignal`, URL parsing and the same-realm byte check are unexercised.

## Native adapter: source and probe evidence only

Not memory or disk guarantees. expo 58.1.0, expo-file-system 58.0.15, under `node_modules/`.

- Use `expo/fetch`, not `DownloadTask`: iOS background by default, no byte cap (`expo-file-system/src/NetworkTasks.types.ts:155-194`), Android progress after write.
- **Memory unbounded:** native queues and JS ignore backpressure (`expo/src/winter/fetch/FetchResponse.ts:239-252`). Reader cancel alone does not stop iOS; abort (`fetch.ts:86-91`).
- **HTTP cache:** Android's default client keeps a 10 MiB disk cache (`react-native/.../OkHttpClientProvider.kt:61-77`), outside staging. The adapter supplies a `Cache-Control: no-store` hint; its actual effect is untested.
- iOS `timeoutInterval = 0`; Android defaults are zero. `file:` URLs are accepted natively.
- Use `File.open(WriteOnly)`, `writeBytes`, `close` on a fresh file; verify with `verifyPackFile`. `writableStream()` left its sink unclosed after a rejected write in a Node probe.
- Layout: S186 `staging/<packId>/<attemptId>/`, ID from expo `uuid.v4()`.

`createNativePackDownloader({ approvedOrigins })` returns a verified staged file URI under `Paths.document/noodlepip-packs/staging/<packId>/<uuid>/payload`. Origins are copied. Each attempt exclusively creates its directory, writes through a FileHandle, closes before hashing, and removes only its owned directory. Setup failure attempts cleanup and conservatively reports unknown. No registry or active files are changed.

Eight Node tests use the actual adapter, engine and verifier with a real temporary filesystem and SHA-256; Expo filesystem/fetch/UUID are stand-ins. Root observed two further failures before fixing them: a close that marks itself closed before throwing could falsely succeed on retry, and `exists === false` could falsely imply deletion when permission was missing. Close failure is now sticky, and only successful deletion establishes removal. A repeated close cannot prove descriptor release; this remains a reported cleanup failure even after bytes are removed. A missing directory may therefore conservatively fail cleanup. No orphan sweep, native timeout or device proof exists.

Both platform modules also export `createPackDownloader({ approvedOrigins })`. Its staged result is typed `unknown`; platform-neutral callers must treat it as opaque. The named factories retain URI/Blob types.

## Web adapter (implemented)

`createWebPackDownloader({ approvedOrigins, fetch? })` returns a per-request function with an 8 MiB cap shared with `verifyPackBlob`. Origins are copied once; request fields cannot widen them. Each isolated attempt copies chunks, seals one Blob and verifies it. Discard releases internal references without erasing a Blob the caller still holds. Nothing is written to IndexedDB, the Cache API or installed storage.

Transport uses GET, no-store, omitted credentials, redirect-error and the domain abort signal. The factory accepts an app-trusted injected transport or defaults to global fetch. Cache behavior beyond this request is not controlled.

Ten Node tests exercise actual Blob/streams/WebCrypto, including an overlapping hash failure, an exact 8 MiB success and transferred buffers. Two Chromium API cases execute the real adapter against routed HTTP fixtures and verify bytes or named transport failure. Routing disables cache and can bypass CORS: these cases do not establish actual host CORS or cache compliance. The initial attempted CORS-negative fixture was invalid and was replaced, not called a product defect.

The child reported eight stub-RED tests as one batch rather than per-behavior cycles, plus three mutation checks. Root's two extra Node and two browser cases were characterization; no RED is claimed for those passing cases.

## Remaining

Live-host CORS/cache and device runs remain. The [S188 manager](pack-cancellation-contract.md) now supplies pack-scoped cancellation and previous-pack preservation checks. No app installer is wired.

Root follow-up also rejects empty userinfo before URL normalization erases it. Cleanup outcomes are snapshots: a later successful retry does not mutate an older `failed` object. Raw adapter errors must not be displayed or exported. Typed app-built adapters must return a valid S182 outcome; malformed JavaScript ports are not sandboxed.
