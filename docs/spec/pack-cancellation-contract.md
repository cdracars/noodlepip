# Pack cancellation contract (S188)

`src/domain/pack-download-manager.ts` wraps an existing per-request downloader.
It stages and verifies downloads through that port. It does not install packs,
change a registry, or write to previous pack files. App integration remains a
separate step.

## API

```ts
const manager = createPackDownloadManager(download);
await manager.startDownload({ manifest, url, signal, onProgress });
await manager.cancelDownload(packId);
```

`download` accepts `PackDownloadRequest` and returns
`Promise<PackDownloadOutcome<T>>`. Both existing platform downloaders satisfy
this port. The manager treats `T` as opaque.

`startDownload` returns the existing download outcome or
`{ ok: false, reason: "busy", cleanup: { state: "not-needed" } }`.
It validates and copies the manifest before reserving its pack ID. An invalid
manifest returns `manifest-invalid`, even when its apparent ID is busy. Caller
mutation of the original manifest cannot change the reserved identity. One
manager permits one active attempt per pack ID. Other pack IDs remain independent.

`cancelDownload` returns either `{ state: "not-active" }` or
`{ state: "cancelled", cleanup: PackDownloadCleanup }`. It aborts the selected
attempt and waits for its outcome, including any pending storage and removal.
Concurrent cancellation calls observe the same cleanup. Repeating cancellation
after completed removal returns `not-active`.

## Cancellation and publication

The manager forwards the caller's abort signal into its own controller. A
pre-aborted caller remains aborted at the downloader. The manager removes the
caller listener when `startDownload` settles, including failed cleanup.

The [download engine contract](pack-download-contract.md) governs request,
reader, creation, write, seal and verification cancellation. Storage operations
must settle before removal begins. Cancellation cannot interrupt a hung storage
operation. The manager does not claim removal while that operation is pending.

The engine commits its success after verification. The manager has a later
publication check when it receives that outcome. If its signal is already
aborted, it awaits the returned `discard()` and returns `cancelled` with the
cleanup result. It never publishes that staged handle. No await separates an
accepted successful outcome from release of the manager's reservation. After
that publication decision, cancellation returns `not-active` and the successful
caller owns `discard()`.

## Cleanup and retry

| Cleanup state | Meaning                                                                  |
| ------------- | ------------------------------------------------------------------------ |
| `not-needed`  | No staging attempt was started.                                          |
| `removed`     | The attempt's removal completed successfully.                            |
| `failed`      | Removal failed. The outcome carries its error and an explicit `retry()`. |
| `unknown`     | No usable cleanup handle exists. Removal is unproven.                    |

A failed removal keeps that pack busy. Repeated cancellation returns the same
failed cleanup without retrying automatically. The caller must explicitly await
`cleanup.retry()`. Concurrent retries share one removal. A failed retry permits
another explicit retry. A successful retry releases the reservation; invoking
the old successful retry again cannot release a newer attempt. Cleanup outcomes
are snapshots and do not change after retry.

`unknown` releases the reservation because the manager has no cleanup operation
to retry. A rejecting downloader returns `staging-failed` with `unknown` cleanup,
or `cancelled` with `unknown` cleanup if its signal was aborted. The manager does
not expose the rejection as an unhandled promise. Unknown cleanup requires host
recovery if partial storage exists. It is not proof of an empty disk.

Adapter errors in failed cleanup remain internal diagnostic values. Callers must
not display or export them as user-facing messages.

## Evidence and limits

The public manager tests use the real `stagePackDownload`, an owned temporary
filesystem, real streams and the web SHA-256 verifier. An external transport
fixture supplies the published `abc` digest example. Storage gates delay real
creation, writes, verification and deletion. A downloader wrapper delays an
actual verified outcome to reproduce cancellation before manager publication.
Every case checks that a previous-pack sentinel retains its original bytes.

Sequential RED/GREEN cycles established concurrency, awaited cancellation,
caller abort propagation, late success discard, failed cleanup retention and
named port rejection. Manifest identity, malformed input, pre-abort, cancellation
after success, repeated retry, late discard failure and pending reader checks
are characterization of the resulting implementation. The pending reader fixture
uses `highWaterMark: 0` so its gate observes demand after staging creation rather
than the stream's eager initial pull.

This boundary has no global singleton, automatic retry, background work, orphan
sweep, crash guarantee or native device evidence. It relies on the downloader
and storage adapter to isolate each staging attempt. No app flow, library,
registry, or native acceptance is established by these Node tests.

## Platform integration and review

Both downloader modules export `createManagedPackDownloader`. It returns one manager for explicit starts and cancellation, using the actual platform staging adapter; its staged handle remains opaque. The web host can inject its external transport, as before. These factories do not add a visible app installer.

Root reproduced a review finding where a mutable caller object replaced its signal after start, leaving a listener on the original signal. The manager now captures that signal once for attachment/removal. The public regression passed after the fix. Native integration tests also create a verified registry/placed payload, cancel a new transfer after its first write, and verify the prior metadata and all prior file bytes remain unchanged. Those tests use external Expo stand-ins, not native hardware. A web adapter case cancels a real Blob staging transfer. No crash, orphan sweep or guaranteed native cleanup is implied by the successful cases.
