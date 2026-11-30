# Offline change queue and background sync: proposal

S237; baseline `ec81cb9`; revised after root review. Design only: no queue, schema, dependency, service, account or device behavior is created or approved. Builds on S235 [conflict resolution](sync-conflict-resolution.md), [deletion protocol](sync-deletion-protocol.md), S231 [encryption](sync-encryption-spec.md) and S232 [pairing](sync-device-pairing.md). Owner choices are OC-n; none is decided.

**Status: blocked.** No implementation until OPEN-1 to OPEN-3 are resolved.

**Manifest criteria (platform.md, S237).** Traces for retry, conflict, deletion and restart: see Journeys. Adapters with trade-offs, no library assumed: see Platform. Nothing deployed and no user library changed: this file only.

**Spec references.** D6 (product-spec §14) means no hosted queue is approved. D03 is read as the fail-and-retry row in `acceptance.md`, not product-spec's D3. Root should confirm.

## Current behavior

- `LibraryStore` (`src/domain/storage.ts`) serializes writes in one in-memory chain per instance, and `update` checks that active bytes still match the last persisted value.
- Ordinary library writes are limited by `parseLibrary` to 540,736 UTF-16 units (`src/domain/library.ts`). The 900,000-unit and 1,800,000-byte figures are a storage-adapter per-write guard, particularly binding for recovery journals, not the canonical library cap.
- By code reading (untested), a rejected write may still have persisted. The next write then reports "changed in another window". A rejection is an unknown outcome.
- Review fields are aggregates with no operation log. Legacy `attempts` cannot be split into causal grades, so the queue starts at a schema boundary.
- `package.json` and `app.json` declare no background, connectivity or push dependency or mode.

## Two state machines

**Local transaction** (in the journal; decided only by the single writer):

- `intent`: sequence number reserved, digests recorded, library not yet written.
- `committed`: active digest equals `resultDigest`. This is the local commit point.
- `frozen`: active digest equals `baseDigest` or neither digest. Nothing is sent or resolved automatically.

**Delivery** (committed operations only): `unsent` → `sent` (response unknown) → `receipted`, or `refused` (terminal) or `quarantined`. Only a server receipt sets `receipted`.

## Allocation and abort (OPEN-1)

The sequence number is reserved in the `intent` record, in the same write as the journal. The counter never decrements. A number is _exposed_ once any byte carrying it leaves the device.

A `frozen` operation consumes its number. Closing that gap would need a signed skip marker `(replica, seq, skip)` with no payload, sent in order and accepted by peers only as "no operation here". No grade is fabricated.

That is not safe yet. Deciding "aborted" reads active bytes, which is not atomic with other writers (OPEN-2), so an apparent abort could hide a committed effect. **OPEN-1 blocks any abort protocol.** Until it is resolved, no number is reused, no pending record is deleted, and a crashed `intent` freezes the replica.

## Single writer (OPEN-2)

The queue record and the library are two keys, and no two-key write is atomic with current storage. `LibraryStore`'s restore, fold and promotion writes are separate writes. Other windows, instances or legacy call sites can change the active bytes without the queue. A wrapper around `update` does not provide atomicity.

Only one queue-aware writer may own every mutating path. A digest mismatch from any other path freezes the replica into recover-only mode. Which code owns that writer is root's integration decision.

## Operations and receipts

Record: `{replica, seq, ctx, lamport, kind, wirePayload, baseDigest, resultDigest, tx, delivery}`.

- Identity is `(replica, seq)`. Resending the same payload is a no-op. Reusing a key with a different payload is refused, following [IETF Idempotency-Key draft-09](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-09.txt) §2.2. That draft is a Standards Track Internet-Draft expiring 25 May 2027: a pattern, not a standard.
- A server receipt attests that the server authenticated the sender, validated the envelope and stored the ciphertext durably. It does not show that the server decrypted or checked the grade, and it is not a peer's acknowledgement. HTTP 200 alone is not a receipt.
- `transportAttempts` must not reuse the review field `attempts`.

## Local representation (OPEN-3)

`wirePayload` is ciphertext under the S231 envelope, whose algorithm and nonce policy are unselected. The local record's form is open: plaintext, or encrypted under a local key that S231 leaves undecided. Until chosen, it is plaintext application data, as the library is today. This file makes no local-ciphertext claim.

## Failed sends

A failed send is not evidence of being offline. Causes include authentication, server, proxy, TLS and network. Classify by response, without inferring connectivity:

- **Retryable:** the response explicitly invites a retry. Resend the same `(replica, seq)`.
- **Terminal:** a refusal of the content. Quarantine it and block later sequence numbers from that replica, since their `ctx` depends on it.
- **Unknown:** no or unparseable response. Resend the same `(replica, seq)`; server idempotency is the only safe repeat.
- **Authentication failure** pauses all sends. It is not an operation failure.

## Backpressure and drafts

The cap (OC-2) is not derived from the library limit. It must leave room for a full library and its recovery copies under the per-`setItem` guard, and must be benchmarked. At the cap, new mutations are refused visibly; reading and export continue.

UI drafts are in memory and do not survive app kill. A failed write while mounted keeps the draft in the input. Crash recovery of authored text needs a separate persisted-draft policy (OC-9). This proposal promises no draft survival after a crash.

## Revocation and stale replicas

A revoked device sends nothing after observing revocation; its unreceipted operations stay exportable. A replica beyond absence horizon H (S235 OPEN-6, unset) is refused by the server, and its client quarantines the queue and offers export.

Recovery is never a replay through current `mergeLibraries`. The export is not a library backup or CRDT state. It is a list of changes for the user to review. Recovered content enters under a new replica ID after explicit review.

## Privacy

The server sees replica IDs, sequence numbers, sizes, timing and retry cadence. Jitter reduces the timing signal; padding costs storage (S231). Logs and error text exclude queue contents. Receipts attest storage, not erasure ([deletion protocol](sync-deletion-protocol.md)).

## Platform

- **Foreground only.** Flush on activation and on explicit sync. [React Native AppState](https://reactnative.dev/docs/appstate) documents `active` as the foreground state.
- **No background delivery is claimed.** It needs a native capability and its own proposal (OC-8). Apple's BGTaskScheduler text was not retrievable. [Android WorkManager](https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started) documents constraints and backoff, with no run-time guarantee found.
- **Web Background Sync is not adopted.** The [WICG text](https://wicg.github.io/background-sync/spec/) is a 2021 Draft Community Group Report, not a delivery guarantee, and browser support is unknown here.

| Adapter                             | Benefit           | Cost                                                                                                                 |
| ----------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| Current AsyncStorage                | No new dependency | [~2 MB per-read window](https://react-native-async-storage.github.io/2.0/advanced/Limits/); no cross-key transaction |
| SQLite (absent from `package.json`) | Transactions      | New dependency and native review                                                                                     |
| IndexedDB (web only)                | Transactions      | Web-only; separate native path                                                                                       |

No connectivity adapter exists. Options are foreground retry or a NetInfo-style library of unknown reliability.

## Owner choices

- **OC-1** Queue storage: separate key, or schema 7 with migration tests.
- **OC-2** Caps, set by benchmark.
- **OC-3** Strict per-replica sequence order (recommended), or parallel sends.
- **OC-4** Full queue: refuse mutations (recommended), or discard.
- **OC-5** Crashed `intent`: freeze for review (recommended), or auto-abort (blocked by OPEN-1).
- **OC-6** Revoked or stale operations: export only (recommended), or a merge path.
- **OC-7** Digest function and cost.
- **OC-8** Foreground only (recommended), or background after a native proposal.
- **OC-9** Persisted-draft policy.

## Worked journeys

**A. Lost receipt, then retry.** Offline, the phone grades I-7 "remembered". `intent` reserves `(phone, 41)`, the library write commits, and the record is `committed` and `unsent`. On foreground it is sent; the server stores it and returns a receipt, but the response is lost, so delivery stays `sent`. On the next foreground the client resends `(phone, 41)` with the same payload. The server returns the original receipt without applying it twice. The client persists the receipt, then prunes. The receipt attests storage only.

**B. Crash after intent.** The app is killed after `intent` but before the library write. On restart the active digest equals `baseDigest`, so the record is `frozen`. Sequence 41 stays consumed. Nothing is sent or aborted automatically, and the user sees "not saved; review". The UI draft is gone, so the user must re-grade.

**C. Stale laptop.** Offline past H with `committed` operations `(laptop, 100–113)`, the laptop is refused as stale on foreground. The client quarantines the queue, sends nothing and offers export. Any merge is the user's explicit choice through existing Merge.

## Unknowns

- Native quota and interruption behavior: no device tests.
- iOS and Android background limits: not verified.
- Browser Background Sync support.
- Receipt wire format, which depends on S236 (ready, not complete).
- Digest cost and cap sizes.
- The D03 reading.
- Before implementation: fault injection at intent, library write, receipt persist and prune, plus detection and freezing of a second writer. No tests are added here.

Other proposal citations (RFC 9420, RFC 9382, WebAuthn, the CRDT paper) were not re-fetched and are not used.
