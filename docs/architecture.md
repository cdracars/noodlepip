# Architecture

Expo SDK 58 and Expo Router provide iOS, Android and web targets. Native apps bundle their original content and need no account or content server. The static web export precaches its application files for offline use on a dedicated HTTPS origin or localhost. Development mode does not register a service worker.

`src/domain/catalog.ts` owns stable idea IDs and original essays. `library.ts` validates and migrates libraries; `reviews.ts` owns due checks and review intervals; `backup.ts` owns the portable envelope and merge rules. `storage.ts` owns loading, serialized writes, restore confirmation checks and recovery copies. `src/ui/library-context.tsx` connects the store to AsyncStorage and React. Platform-specific file modules isolate browser downloads from native Files/share sheets. Routes own view-specific input and error feedback.

Changes are queued and applied to the latest persisted snapshot. A failed write leaves the visible library unchanged; the queue accepts subsequent retries. A missing key creates a new library in memory. Read failures, malformed JSON and unsupported schemas lock mutations and expose retry; none writes defaults over existing bytes. AsyncStorage is unencrypted and is not a secrets store.

Initial reads are coalesced; repeat load requests on an open library are no-ops. React hydration uses a fixed initial snapshot, so early completion of a local read cannot change the HTML expected during hydration.

The Expo fingerprint tool's minimatch dependency has a scoped override to the patched 11.x line. The SDK's declared 10.x range triggers GHSA-g3hv-75wg-m249. Recheck this override when upgrading Expo; fingerprint generation and dependency checks must still pass.

Version 2 adds review schedules and last reflections to the built-in `pocket` collection, named collections and read IDs. Version 1 libraries migrate in memory without an automatic write: existing reads enter the due queue. The original storage key is retained so upgrades find existing data. Collection IDs are independent of names; ideas may belong to several collections. Catalog removals and schema changes require migrations. Unknown idea IDs are rejected rather than silently dropped.

Restore validates an entire backup before entering the write queue. Confirmation is tied to the previewed snapshot. Before changing the main key, the store checks for intervening writes and writes a recovery journal containing both the prior recovery and a pending pre-restore copy plus exact target bytes. The active bytes identify whether the pending operation committed. Failed recovery operations therefore retain the copy they were trying to recover, even after restart. Before ordinary writes change the active bytes again, a pending journal is folded into its resolved recovery copy. No-op restores do not replace recovery history; recovery confirmation is also tied to the displayed copy. A failed journal write cannot change the active key. This remains an ordered two-key protocol, not a transaction across browser windows. Simultaneous editing across windows is unsupported.

Review intervals are exact elapsed days (24 hours), driven by the device clock: 1, 3, 7, 14, 30, 60, then 120 days. A difficult recall resets to one day. Grading before `dueAt` is rejected inside the serialized mutation, including duplicate submissions. Input or reveal pins the active card so queue reordering cannot discard a draft. If a refreshed schedule makes it ineligible, the user must explicitly discard the draft to continue. Reflections are local text, not AI-evaluated answers or a claimed measure of retention. Merge preserves a non-empty reflection if the newer schedule has no written answer.

`scripts/build-offline.mjs` hashes the exported public files and generates a versioned service worker. Internal dotfiles and source maps are excluded. Installation caches the whole public app before it is marked ready. New workers wait for old clients to close; there is no forced activation that could discard a draft. Static files are cached, never personal library responses or backups. Deploy at the root of a dedicated origin; subpath hosting needs additional base-path work.

Next: user-authored ideas and better original collections. Sync, external AI, arbitrary document imports and audio require separate privacy and recovery designs.

iOS JavaScript export runs on Windows. Signing, native compatibility and physical airplane-mode acceptance require a development build and an iPhone. Source checks and Metro bundles do not establish native device acceptance.
