# Pack storage design (S186)

- **Task:** S186, "Design filesystem storage layout for downloaded packs across platforms" (`docs/spec/swarm/platform-tasks.json`; `docs/spec/swarm/platform.md` section S186). Related: O01 (offline install) and D04 (no oversized single native storage row).
- **Baseline:** `ff33eff`. Unrelated uncommitted changes were left alone.
- **Researched:** 2026-11-29.
- **Status:** research and proposal. Nothing here is implemented. **Crash atomicity is not proven** for any operation discussed below.

## Evidence labels

Same as `docs/spec/audio-session-research.md`: **Confirmed (source)**, **Confirmed (doc)**, **Proposal**, **Untested**, **Unknown**.

## Constraints from the repo

- `AGENTS.md`: publish changes only after persistence succeeds. Failed or invalid reads must preserve original bytes and block writes until recovery. Persistence changes need failure-and-retry coverage.
- `docs/architecture.md:65`: native writes are bounded to fit AsyncStorage's approximately 2 MB per-row limit, as cited there from upstream docs. Pack payloads must therefore live in files, not in an AsyncStorage row.
- `src/domain/content-pack-types.ts:16-26`: the manifest records `sizeBytes` and `sha256`. The hash covers the exact downloaded payload bytes, not the manifest. The size cap is `contentPackLimits.sizeBytes` = 64 MiB (`:8-14`).
- No pack download code exists yet. S187 will add it.

## Installed filesystem API (expo-file-system 58.0.15)

Use the current API, not the legacy one.

- **Confirmed (source):** `node_modules/expo-file-system/src/index.ts` exports `Paths`, `File`, `Directory`, `UploadTask`, `DownloadTask`. The legacy surface is at `expo-file-system/legacy` (`src/legacy/`). Deprecated functions such as `moveAsync`, `getInfoAsync` and `writeAsStringAsync` throw at runtime (`src/legacyWarnings.ts`; official deprecation notes).
- **Confirmed (doc), v58 filesystem:** `Paths.document` is "safe from being deleted by the system". `Paths.cache` may be cleared by the system when storage is low. `Paths.bundle` holds bundled assets. Source: <https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/>.
- **Confirmed (source), current use:** `src/platform/backup-files.ts:11` writes an export into `Paths.cache`, which suits temporary export files only. Packs should not follow that pattern.
- **Digest:** `File.digest(algorithm)` exists (`src/internal/NativeFileSystem.types.ts:234-239`). Algorithms are `MD5 | SHA-1 | SHA-256 | SHA-384 | SHA-512` (`src/File.types.ts:261`). The iOS implementation was read (`ios/FileSystemFile.swift:59-74`). The Android implementation exists (`android/src/main/java/expo/modules/filesystem/FileSystemFile.kt:186-205`) but was not run.
- **Durability:** no `flush`, `fsync` or `sync` API appears in the TypeScript types or the native code read. Durability after power loss is **Unknown**.

## Native operations: what the code does

| Operation                        | Installed evidence                                                                                                                                                | Consequence                                                                                           | Status                               |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `File.write` (string)            | `ios/FileSystemFile.swift:116-119` uses `atomically: false`                                                                                                       | Writes in place; a crash can leave partial content                                                    | Code read; crash result **untested** |
| `File.write` (bytes)             | `ios/FileSystemFile.swift:127-148` uses `data.write(to:)` with no atomic option                                                                                   | Same as above                                                                                         | Code read; **untested**              |
| `File.write` (Android)           | `android/.../FileSystemFile.kt:119-137` opens `FileOutputStream(javaFile, append)`                                                                                | Truncates and rewrites in place                                                                       | Code read; **untested**              |
| `move` or `copy` overwrite (iOS) | `ios/FileSystemPath.swift:80-104` calls `removeItem` on the destination, then `moveItem` or `copyItem`                                                            | Two steps; a crash between them loses the old destination and has no new one                          | Code read; **untested**              |
| `move` overwrite (Android)       | `CopyMoveStrategy.kt` `prepareAsDestination` deletes the existing target before the move                                                                          | Two steps, same concern                                                                               | Code read; **untested**              |
| Android rename                   | `CopyMoveStrategy.kt` `LocalFile.tryNativeMove` tries `File.renameTo`, then `Files.move` with `REPLACE_EXISTING` (`NioUtilities.kt:20-27`), then copy plus delete | A code comment calls the fast path "atomic rename". That claim is not verified against Java docs here | **Unproven**                         |
| iOS rename                       | `FileManager.moveItem` (`FileSystemPath.swift:103`)                                                                                                               | Apple's `FileManager` doc was not fetched successfully                                                | **Unproven**                         |

**Conclusion:** no native operation in the installed package is shown to be an atomic replace. Overwrites delete first. Writes are in place. The design below therefore does not depend on rename or write atomicity. It uses an immutable, verified commit point instead.

## Native layout (proposal)

```text
Paths.document/noodlepip-packs/
  staging/<packId>/<attemptId>/     partial downloads; never read by the app
  packs/<packId>/<sha256>/          immutable payload directories, verified before use
  state/pointer-a.json              active pointer copy A
  state/pointer-b.json              active pointer copy B
```

- **Immutable, content-addressed directories.** A pack version is written once to `packs/<packId>/<sha256>/`. No directory is ever overwritten in place. If the destination already exists and verifies, the new copy is skipped.
- **The pointer is the commit.** A pointer records `packId`, `version`, `sha256`, `sizeBytes`, `minAppVersion` and a self-checksum over its own contents.
- **Alternating pointers.** Activation writes the new pointer to whichever slot is not the current valid one. Only one slot changes per commit. If that write is torn, the other slot still names the previous valid pack.
- **Reader rule.** If both pointers verify, the newer one is active. If exactly one verifies, it may serve reads, but the app keeps both pointer files unchanged and blocks new activation until a visible recovery step runs. If neither verifies, no pack is served. This follows the `AGENTS.md` rule that invalid reads preserve bytes and block writes.

### Staging, verified activation, cleanup and restart (native)

1. **Stage.** Download into `staging/<packId>/<attemptId>/`. Progress is reported from bytes written. A partial attempt is never referenced.
2. **Verify.** Compare `File.digest('SHA-256')` and the byte size against the manifest. Failure deletes that attempt only.
3. **Place.** Move the verified directory to `packs/<packId>/<sha256>/`. Because the destination is new, this does not need an overwrite. A torn move can leave a partial directory in `packs/`, so the next step must re-verify before trusting it.
4. **Activate.** Write the new pointer to the alternate slot. The pointer write is the only commit.
5. **Cleanup.** After the new pointer is confirmed on the next read, delete staging attempts that nothing references. Keep the previous pack directory until the following activation, so there is a rollback target. Delete older packs only after that.
6. **Restart reconciliation.**
   - Read both pointers and verify their self-checksums.
   - Verify the chosen pack's files against the manifest. Hashing up to 64 MiB on every launch may be too costly. Propose recording a verification marker per `sha256` and re-verifying on app-version change or on any read error.
   - If no valid pointer exists, mark the pack unavailable and offer a re-download. Do not delete candidate directories automatically.
   - Delete orphaned staging attempts only after the pointer state is known.

### Failure cases (proposal, untested)

| Failure                     | Expected state after restart                                                                          |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| Killed during download      | Staging attempt is incomplete and unreferenced; the previous pack still works                         |
| Killed during verify        | Same as above                                                                                         |
| Killed during place         | Partial directory in `packs/`; not referenced by any pointer; re-verified before any later activation |
| Killed during pointer write | One slot may be torn; the other still names the previous valid pack                                   |
| Power loss                  | Unknown. No flush API is exposed, so the write may not be durable                                     |

## Web layout (proposal)

- **Option W-A (recommended): IndexedDB with a single commit transaction.**
  - **Confirmed (doc):** the W3C IndexedDB page fetched (<https://www.w3.org/TR/IndexedDB/>) is **Indexed Database API 3.0, W3C Working Draft, 30 October 2026**, not a Recommendation. It says that when a transaction is aborted, "the implementation must undo (roll back) any changes". The durability hint is `default`, `strict` or `relaxed`.
  - **Confirmed (doc), MDN:** `IDBTransaction.durability`. `relaxed` may report commit once data reaches the OS without verification. <https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/durability>
  - **Proposal:** stage payload chunks in a staging store. Verify with SHA-256 (`SubtleCrypto.digest`, not fetched). Then commit the payload and the pointer row in one `readwrite` transaction. Request `strict` durability for the pointer commit, as a hint only.
  - **Untested:** browser implementations, quota errors, and abort behavior under each engine.
- **Option W-B: Origin Private File System with `createWritable`.**
  - **Confirmed (doc), WHATWG File System:** changes written through the stream are not visible until the stream closes. The typical implementation writes to a temporary file and replaces the target on close. Source: <https://fs.spec.whatwg.org/> (section 2.3.2). The standard notes that behavior "needs to be better specified", and the abort path is not described in the text read.
  - **Proposal:** use this only per file. Cross-file activation still needs a pointer, as in native.
- **Persistence (confirmed, MDN):** data is best-effort by default. `navigator.storage.persist()` requests persistent storage. Firefox shows a prompt. Safari and Chromium decide without a prompt. Source: <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>.
- **Quotas (confirmed, MDN):** Chrome uses up to 80% of total disk. On iOS 17 and macOS 14 or later, a Safari browser-app origin can store around 60% of total disk, and an embedded WebView origin around 15%.
- **Eviction (confirmed, WebKit):** Safari deletes all of a site's script-writable storage (IndexedDB, LocalStorage, Cache, service-worker registrations) after seven days of Safari use without user interaction on that site. Home-screen web apps have a separate counter. Source: <https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/>.
- **Implication:** on iOS web, packs can disappear without any failure. A missing pack is "unavailable, re-download", not corruption. Reconciliation must treat that case separately from an invalid pointer.
- **Existing web storage:** `src/platform/cache-health.web.ts:58`, `:116` uses `caches.open` and `caches.delete` for the static app precache. Proposal: keep packs out of the Cache API and out of this precache, so cache cleanup cannot touch them.

## Atomicity: what is proven and what is not

- **Proven by source (not by test):** an in-place write has no atomic commit in the installed native code. An overwrite move deletes before moving.
- **Proven by spec text (not by device test):** an IndexedDB transaction rolls back on abort. A File System Access writable publishes on close.
- **Unproven:** native rename atomicity on iOS and Android; whether a torn write is visible after restart; whether IndexedDB commits survive power loss in each engine; whether the iOS Safari eviction rule applies to any data this app stores.
- **Unknown:** durability after power loss on native (no flush API).

Under this design, no safety claim depends on the unproven items. Each one is covered by pointer verification at restart.

## Test plan (proposal, not run)

- **Unit (JavaScript):** pointer self-checksum; choosing between two pointers; handling an invalid pointer; reconciliation of staging, placed and referenced states. These are pure domain tests.
- **Failure injection (JavaScript):** simulate a failed write, failed digest, failed move and failed pointer write at each step; assert the previous pointer still resolves and no valid bytes were changed.
- **Native device:** kill the app during download, during place and during pointer write, on iOS and Android. Record results separately from JavaScript exports.
- **Web:** kill during staging and commit, reload, and clear storage. Confirm that a missing pack shows "unavailable". Do not run Playwright as part of this research.

## Acceptance mapping (S186)

- **"Cite matching Expo documentation and installed APIs rather than assuming legacy filesystem names":** met. The installed `File`, `Directory` and `Paths` classes and the v58 docs are cited above.
- **"Describe staging, verified activation, cleanup and restart reconciliation separately for native and web":** met as proposals. Native uses pointers over immutable directories. Web uses an IndexedDB commit or per-file writable plus a pointer.
- **"Explicitly test or mark unproven rename/transaction atomicity":** met. Native rename and write atomicity are marked unproven. The IndexedDB rollback rule is cited from a Working Draft, not a Recommendation.

## Limits

- No device, runtime or test was run. All atomicity and durability claims are from code reading and spec text.
- The Java `File.renameTo` and `Files.move` contracts were not fetched, so Android rename behavior rests on the installed code and its comment.
- Apple's `Data.WritingOptions.atomic` and `FileManager.replaceItem` pages returned HTTP 404 at the URLs tried. The `FileManager.moveItem` page was not tried. iOS behavior rests on the installed code only.
- The IndexedDB and File System specs are drafts. Their status should be rechecked before the design is adopted.

## Sources

- Expo SDK 58 FileSystem: <https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/>
- Expo SDK 58 FileSystem legacy: <https://docs.expo.dev/versions/v58.0.0/sdk/filesystem-legacy/>
- W3C Indexed Database API 3.0 (Working Draft, 30 Oct 2026): <https://www.w3.org/TR/IndexedDB/>
- MDN `IDBTransaction.durability`: <https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/durability>
- WHATWG File System standard: <https://fs.spec.whatwg.org/>
- MDN `FileSystemWritableFileStream`: <https://developer.mozilla.org/en-US/docs/Web/API/FileSystemWritableFileStream>
- MDN Storage quotas and eviction criteria: <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>
- WebKit, Full Third-Party Cookie Blocking and More: <https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/>
- Installed: `node_modules/expo-file-system/` (58.0.15): `src/index.ts`, `src/legacyWarnings.ts`, `src/internal/NativeFileSystem.types.ts`, `ios/FileSystemFile.swift`, `ios/FileSystemPath.swift`, `android/src/main/java/expo/modules/filesystem/FileSystemFile.kt`, `android/src/main/java/expo/modules/filesystem/fsops/CopyMoveStrategy.kt`, `android/src/main/java/expo/modules/filesystem/fsops/NioUtilities.kt`
- Repo: `src/domain/content-pack-types.ts`, `src/platform/backup-files.ts`, `src/platform/cache-health.web.ts`, `docs/architecture.md`
- Retrieved: 2026-11-29
