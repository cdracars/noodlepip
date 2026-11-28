# Architecture

Expo SDK 58 and Expo Router provide iOS, Android and web targets. The first milestone is a complete local reading and collection journey. The native app bundles its content and needs no account or content server. Web is a development and accessibility surface; it does not yet have a service worker or an offline-install guarantee.

`src/domain/catalog.ts` owns stable idea IDs and original essays. `library.ts` validates version 1 libraries and applies immutable changes. `storage.ts` owns loading, serialized writes and subscriptions. `src/ui/library-context.tsx` connects the store to AsyncStorage and React. Routes own view-specific input and error feedback.

Changes are queued and applied to the latest persisted snapshot. A failed write leaves the visible library unchanged; the queue accepts subsequent retries. A missing key creates a new library in memory. Read failures, malformed JSON and unsupported schemas lock mutations and expose retry; none writes defaults over existing bytes. AsyncStorage is unencrypted and is not a secrets store.

Initial reads are coalesced; repeat load requests on an open library are no-ops. React hydration uses a fixed initial snapshot, so early completion of a local read cannot change the HTML expected during hydration.

The Expo fingerprint tool's minimatch dependency has a scoped override to the patched 11.x line. The SDK's declared 10.x range triggers GHSA-g3hv-75wg-m249. Recheck this override when upgrading Expo; fingerprint generation and dependency checks must still pass.

Version 1 includes the built-in `pocket` collection, named collections and read IDs. Collection IDs are independent of names. Ideas may belong to several collections. Catalog removals and schema changes require migrations before release; the validator currently rejects unknown idea IDs to preserve data rather than silently drop it.

Next: versioned export and validated restore with preview, then due-based reviews. Sync, AI services, document imports and audio require separate privacy and recovery designs.

iOS JavaScript export runs on Windows. Signing, native compatibility and physical airplane-mode acceptance require a development build and an iPhone. Source checks and Metro bundles do not establish native device acceptance.
