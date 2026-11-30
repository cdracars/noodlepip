# Pack registry store contract (S185)

`ContentPackRegistry` in `src/domain/pack-registry.ts` is platform-independent. Its only metadata authority is two complete pointer snapshots; there is no AsyncStorage list. This foundation does not activate DynamicCatalog content or modify personal Library references.

## Public API

Construct one `new ContentPackRegistry(io)` per host writer. All methods return promises:

- `listPacks(): Promise<readonly ContentPackManifest[]>`
- `getPack(packId: string): Promise<ContentPackManifest | undefined>`
- `registerPack(input: unknown): Promise<void>` validates and detaches the manifest before awaiting, verifies placed payload bytes, and replaces metadata with the same pack ID.
- `unregisterPack(packId: string): Promise<void>` removes only metadata. It never deletes payload files. An absent ID still commits the resulting snapshot.
- `getState(): Promise<PackRegistryState>` returns frozen `{ health, generation, packs }`. Health is `fresh`, `ready`, or `degraded`; generation is null when no unambiguous snapshot exists. Returned records and arrays are frozen and detached.

`PackRegistryIO` is the external boundary:

```ts
readPointer(slot: "a" | "b"): Promise<string | null>;
writePointer(slot: "a" | "b", text: string): Promise<void>;
sha256(text: string): Promise<string>;
observePayload(identity: { readonly packId: string; readonly sha256: string }):
  Promise<{ readonly sizeBytes: number; readonly sha256: string }>;
```

The host must distinguish confirmed absence (`null`) from every IO/permission/partial read failure (reject). It must bound pointer reads to `packRegistryLimits.pointerBytes` before allocating untrusted files. The store independently checks text length and UTF-8 byte count after reading. `sha256` hashes exact UTF-8 text and returns lowercase hexadecimal. `observePayload` observes exact immutable placed bytes identified only by validated pack ID and hash; it must verify actual size and digest, never echo manifest claims. The registry uses the existing manifest parser and `verifyPackPayload` for comparison. Neither checksum establishes authenticity or content rights.

## Pointer format and publication

Each slot contains exactly `{formatVersion: 1, generation, packs, checksum}`. A positive safe-integer generation increases by one per mutation; exhaustion rejects. At most 100 unique pack IDs and 262144 UTF-8 bytes fit a slot. Unknown top-level or manifest fields, malformed manifests, duplicate IDs, unsafe generations and incorrect checksums invalidate the complete slot.

Checksum input is `JSON.stringify({formatVersion: 1, generation, packs})`, with packs sorted ascending by pack ID using JavaScript string comparison. Each manifest is reconstructed by `parseContentPackManifest`, whose fixed property order is packId, version, title, description, sizeBytes, sha256 (lowercase), license, cardCount, minAppVersion. This fixed version-1 encoding must remain compatible when changing the parser or introducing a future format.

Both absent slots mean `fresh`. The first explicit mutation writes the same generation-1 snapshot to A, re-reads and verifies it, then writes and verifies B. Reads never perform this bootstrap. Interrupted bootstrap can leave one valid slot, whose verified metadata remains readable under `degraded` health. Further mutations are blocked.

With two valid slots, the higher generation wins; equal generations require identical canonical snapshots. An equal-generation conflict exposes no ambiguous metadata and blocks writes. With exactly one valid slot, its independently verified payload metadata may serve reads but health is degraded. Neither invalid slot is overwritten automatically. With no valid slot, no installed metadata is served. The caller can continue to use its independently bundled catalog.

Every read independently checks payload size and SHA-256 for the selected snapshot. Unreadable or mismatched payloads are omitted; verified siblings can still be read, and mutations are blocked. No automatic rollback resurrects metadata from the older snapshot when the selected snapshot's payload is unavailable.

Normal mutations write only the alternate slot, preserving the previous valid snapshot. Success requires write completion and re-read checksum/content verification. Operations, including reads, serialize within one instance; a failed operation does not poison the queue. There is no cached disk assumption: every subsequent operation reloads both slots. A write can reject after persisting bytes, so rejection does not promise rollback. Callers must reload to reconcile the authoritative outcome before presenting success/failure or retry controls.

## Recovery and host integration prerequisites

No repair method is provided. Recovery requires an explicit host flow that preserves both original slot byte streams (including corrupt ones) in separate durable evidence, distinguishes unreadable storage from absent storage, verifies the user's chosen whole snapshot and its bytes, and only then installs a consistent pair. If preservation or trusted selection cannot succeed, leave the registry read-only. Merely restarting, removing the corrupt slot, or overwriting it with the other slot is not recovery.

The host must enforce a single writer across instances/processes/tabs and immutable placed payload ownership for the entire verification/read lifetime. Serialization here provides no cross-instance lock or transaction and no compare-and-swap protection against an external writer. Payload placement, staging cleanup, byte deletion, visible recovery UI, adapters and app integration belong to the host. No native filesystem atomicity, power-loss durability, physical-device acceptance or app journey is claimed by these domain tests.

## Local evidence

Scoped command: `node --test src/domain/pack-registry.test.ts`. Tests use real temporary directories, file reads/writes and Node SHA-256; failures are injected at external IO ports. Observed RED then GREEN: missing registry module; partial writes incorrectly accepted; missing metadata-only unregister; concurrent writes racing and failing persistence verification. Failure/retry, corruption/hash rejection, immutability and malformed-pointer characterization cases passed the implementation already introduced for those slices; they are not claimed as independent RED observations.

Root owns adapter integration, complete checks/exports, review, completion evidence and repository backup. This contract and the domain checks alone do not mark S185 complete.

## Integrated platform adapters

`createNativePackRegistry()` uses `Paths.document/noodlepip-packs/state/pointer-{a,b}.json` and observes `packs/<packId>/<sha256>/payload`. It shares a writer within the JS runtime. `File.info()` checks permission before reporting absence in installed iOS/Android source; the ambiguous `exists` property is not used for pointer absence. Reads reject a declared pointer above 262144 bytes before text allocation, then verify the UTF-8 count. Concurrent external file growth is still a time-of-check/read limit. Placed payloads above 64 MiB are rejected before hashing. File writes remain in-place and lack a durability guarantee. Other native processes must not write these pointers concurrently.

The native checksum uses MIT-licensed `expo-crypto` 58.0.9, matched by Expo SDK58's bundledNativeModules.json and [SDK58 Crypto documentation](https://docs.expo.dev/versions/v58.0.0/sdk/crypto/). Only SHA-256 text hashing is used; no sync encryption scheme is selected. The initial Expo install command selected the matching package but its nested npm launcher failed; ordinary npm install completed the selected dependency. The native adapter runs only through external SDK stand-ins and a real Node temporary filesystem/hash here, not on hardware.

`createWebPackRegistry()` uses database `noodlepip-packs-v1`, with `pointers` and `payloads` stores. Pointer rows are Blobs at keys `a`/`b`; payload Blobs use `<packId>/<sha256>`. It uses the same alternating-pointer protocol, with each pointer write waiting for its IndexedDB transaction to complete. It is not one atomic install transaction. The module does not place or delete payloads. New-database schema creation is separate from corrupt metadata recovery; existing malformed storage is not reset. Web payload hashing shares the 8 MiB engineering cap of the downloader. Stored Blobs are checked before reading their bytes; unrelated malformed values are rejected after IndexedDB cloning.

Whole web mutations hold a named Web Lock across cooperating tabs. Missing Web Locks disables mutations, with reads still available. The [Web Locks Editor's Draft](https://w3c.github.io/web-locks/), checked 2026-11-29, describes cooperative storage-bucket coordination. It is not a security boundary against another script that bypasses the protocol. Browser eviction, power-loss durability and non-Chromium behavior are unproven.

Four Chromium API cases exercise real IndexedDB, Blob, WebCrypto and Web Locks: persistent metadata with metadata-only unregister, missing-lock refusal, corrupt-pointer preservation/read-only fallback, and concurrent writes from two tabs followed by reload. They are API fixtures, not app installation journeys. Root observed additional RED/GREEN for the missing native adapter, oversized pointer pre-read refusal, over-cap payload pre-hash refusal, native factory writer races and missing web-lock refusal. No recovery UI or pack activation is added.
