# Validation — 2026-11-28

Environment: Windows, Node 24.19.0, npm 12.2.2, Expo SDK 58.1.0.

Version 0.2.0 adds 36 original reads, backups/recovery, recall practice and offline web support. Current local coverage: 34 domain tests and 13 browser journeys.

## Local evidence

- Strict TypeScript and ESLint checks pass.
- Domain tests cover persistence across reopening, concurrent writes/initialization, collection independence, v1 migration, backup round trips, merge collisions, stale previews, recovery write ordering, corrupt-data recovery, due gates and duplicate review submissions.
- Chromium journeys run against a freshly exported static app at a 390 × 844 viewport: read/save/reopen; corrupt data locked; failed-write retry; actual backup file download/import, cancellation, replacement and recovery; merge; invalid files; protected recall drafts; due-date return; and offline cold launch, reading, saving, recall and backup download.
- The main journey asserts no browser page errors and no horizontal document overflow. Its screenshot was visually inspected. This is a phone-sized browser test, not an iPhone test.
- Backup and recall screenshots were inspected at phone width. Web selection buttons now expose pressed state; the restore journey asserts it. Empty Pocket navigation and corrupt-recovery disabled states are covered in the journeys.
- Web static export and iOS/Android Hermes JavaScript exports pass. These do not build or sign native binaries.
- Expo Doctor: 20/20 checks passed.
- npm audit: zero reported vulnerabilities after the scoped fingerprint/minimatch override. Fingerprint generation was exercised with the override.

The initial browser run caught React hydration errors despite a completed save journey. A fixed initial server snapshot resolved the mismatch; the same page-error assertion passes after rebuilding.

An independent Claude audit reproduced a failed-undo defect that the original forward-restore tests missed: recovery could overwrite the copy it needed before an active write failed. The replacement recovery journal retains prior and pending copies, resolves the committed state against active bytes, and is tested through failure, restart and retry. Additional corrections preserve nonempty reflections during merge, pin active recall drafts during queue refresh, bind recovery confirmation to the displayed copy, and expose in-app reload. Content expansion preserved the original 12 idea objects exactly; the 24 additions have 89–96 words and produce 12 reads per topic.

A focused follow-up verified the original five findings were fixed and found an unreadable-journal save lock and false refresh message. Regression tests now cover confirmed damaged-history reset with raw-byte preservation, recovery-read failure, failed preservation, optional commit-marker failure, later active-key damage, and merging two distinct reflections. Browser tests exercise the reset and failed-refresh status. These final corrections were implemented and tested by the parent agent; they did not receive another independent review pass.

## Still to validate

No physical device or simulator was used. Test installation, cold launch, airplane-mode reading, persistence after force-close/update, VoiceOver, large text, safe areas and native collection sheets on iPhone. Android is also untested on a device. The Expo project is linked; Apple signing, TestFlight and App Store setup remain deferred while development stays local.

The exported web target now has a generated service worker and install manifest. Chromium network-off tests establish offline operation after successful installation; Safari/iPhone Add to Home Screen is still untested. The first cache test exposed an internal `_expo/.routes.json` file returning 404, and a subsequent cold-launch test exposed encoded bracket paths failing cache lookup. Excluding internal dotfiles and normalizing cache paths fixed those reproductions.

Data and recovery copies are device-local and unencrypted. Export a backup before uninstalling or clearing site data. Native Files/share-sheet behavior requires physical iPhone testing. Cloud sync, external AI, arbitrary document imports and narration are not part of this milestone. Review usefulness has not been measured against Deepstash or in a retention study.

GitHub Actions runs the checks, browser journeys and both platform exports on each push. Its current result is visible in the repository's Actions tab.

## Cloud build configuration

EAS CLI 27.11.0's own schema reader and profile resolver accepted all three iOS profiles: internal preview, unsigned simulator and store distribution. Each resolves the tested Node 24.19.0 runtime; the simulator flag is confined to the simulator profile. Checks and iOS JavaScript export pass with the added configuration.

The project is linked to `@cdracars/noodlepip` (ID `28a48170-14b6-4383-8d4a-e9b780acc3d8`), and authenticated `eas config --platform ios --profile preview --json` passed. Physical-device signing still needs an active Apple membership and a registered device. No certificate, provisioning profile, native `.ipa` or successful cloud build is claimed by these checks. Follow [the setup guide](ios-builds.md).
