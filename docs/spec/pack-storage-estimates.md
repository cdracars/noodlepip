# Pack storage estimates (S189)

This is a rules/reporting module with native and web quota readers. It does not add an installer screen, allocate space, install a pack or change existing metadata. The existing registry and cancellation manager retain ownership of installed bytes and staging cleanup.

## Public interface

`estimatePackStorage` in `src/domain/pack-storage-estimate.ts` accepts an unknown manifest, a known expanded byte estimate or `null`, an explicit safety margin in bytes, a quota snapshot, the current time and an explicit maximum snapshot age. It validates the manifest with the existing parser. Budgets use non-negative safe-integer bytes/milliseconds; invalid caller budgets or an overflowing sum throw `RangeError`.

The result contains exact download, expanded, margin and estimated peak additional byte counts, the usable available-space estimate, its scope, a status and a plain-text description. One MiB means 1,048,576 bytes. The description retains exact bytes alongside rounded MiB. The current pack payload is JSON; the word download does not imply a compressed ZIP archive.

Peak additional storage assumes the download and an expanded copy coexist, plus the explicitly supplied margin. Already installed bytes already consume measured storage and remain in place. A move, copy, unpacking strategy, extra media, the HTTP cache or other processes can change real requirements. The margin is labeled a configurable heuristic, not a product-approved universal budget. Neither the margin nor the freshness limit has a hidden fixed default.

The statuses are `estimate-fits`, `estimate-shortfall` and `unknown`. A fit is not a reservation or successful-installation claim. The caller decides how to present a shortfall; this module starts no transfer. Unknown expanded size remains `null`, never a guessed zero. Unknown, stale, future-dated or invalid quota observations expose `availableBytes: null` and report unknown. Zero is a valid known observation. The description states that an estimate is not a guarantee.

## Platform readers

Both `src/platform/storage-quota.ts` and `.web.ts` export `readStorageQuota(): Promise<StorageQuotaSnapshot>`. A snapshot contains `availableBytes`, `checkedAtMs` and `scope`. Measurement time is captured before the platform call so a slow query is not treated as newly fresh on completion. Unsupported, throwing or malformed estimates return unknown rather than invent capacity.

Native uses the installed SDK58 `Paths.availableDiskSpace`, with `device` scope. Installed iOS `FileSystemModule.swift:35-42` queries filesystem free-size attributes and can return nil; Android `FileSystemModule.kt:101-103` returns the files directory's usable space. These are source observations, not hardware quota measurements or application-reserved capacity.

Web uses `navigator.storage.estimate()` quota minus usage, with `origin` scope. It does not report whole-device free space. Missing fields, inconsistent usage/quotas and unsafe values remain unknown. Browser eviction, future writes, HTTP cache behavior and allocation success are not guaranteed. A Chromium fixture exercises the actual browser API and leaves expanded size explicitly unknown.

## Failure evidence and limits

Seven pure-rule tests cover exact units and margin labeling, missing/short quota, stale/future data, unknown expansion, unsafe budgets, invalid platform values and input preservation. Two native-reader and two web-reader cases exercise known and unavailable estimates through external platform stand-ins. A native integration fixture supplies a fitting estimate, injects an ENOSPC write failure, checks the already verified registry and all prior pack bytes, then retries successfully. It uses real temporary files, hashes, registry and manager, with external Expo SDK stand-ins. It does not fill a real device or prove hardware behavior.

Observed REDs include the missing estimate module, missing-quota misclassification, stale quota, unknown expansion, unsafe budgets, missing native/web readers and rejected platform queries. The pure-rule loop had a verification mistake: after two completed RED/GREEN slices, more cases were added while an earlier stale-value regression remained red. The status was normalized but the returned byte field still exposed the raw value. Fixing that field made the complete seven-test suite green. Per-case RED/GREEN is not claimed for the intervening changes. Later adapter cycles ran with direct test exit status. The ENOSPC integration and Chromium case passed as characterization of the integrated behavior.

There is no visible installer/quota UI, background reservation or native storage-eviction proof. Callers must still handle writes failing after preflight. Cleanup failure remains explicit under the cancellation contract; an estimate does not justify changing previous valid packs or silently deleting bytes.
