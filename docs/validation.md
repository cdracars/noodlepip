# Validation — 2026-11-28

Environment: Windows, Node 24.19.0, npm 12.2.2, Expo SDK 58.1.0.

## Local evidence

- Strict TypeScript and ESLint checks pass.
- Domain tests cover persistence across reopening, concurrent writes, concurrent initialization, collection independence, malformed and future schemas, read failures, write failures and retries.
- Three Chromium journeys pass against a freshly exported static app at a 390 × 844 viewport: read/save/reopen with two collections; corrupt data preserved with saving locked; failed storage write followed by successful retry.
- The main journey asserts no browser page errors and no horizontal document overflow. Its screenshot was visually inspected. This is a phone-sized browser test, not an iPhone test.
- Web static export and iOS Hermes JavaScript export pass. The latter does not build or sign a native binary.
- Expo Doctor: 20/20 checks passed.
- npm audit: zero reported vulnerabilities after the scoped fingerprint/minimatch override. Fingerprint generation was exercised with the override.

The initial browser run caught React hydration errors despite a completed save journey. A fixed initial server snapshot resolved the mismatch; the same page-error assertion passes after rebuilding.

## Still to validate

No physical device or simulator was used. Test installation, cold launch, airplane-mode reading, persistence after force-close/update, VoiceOver, large text, safe areas and native collection sheets on iPhone. Android is also untested on a device. No EAS account, signing credentials, TestFlight release or App Store listing is configured.

The web target has no service worker. Data is device-local and unencrypted. Export/restore is not implemented, so uninstall or clearing site data can remove the library. Cloud sync, AI, document imports, narration and spaced reviews are not part of this milestone.

GitHub Actions runs the checks, browser journeys and both platform exports on each push. Its current result is visible in the repository's Actions tab.

## Cloud build configuration

EAS CLI 27.11.0's own schema reader and profile resolver accepted all three iOS profiles: internal preview, unsigned simulator and store distribution. Each resolves the tested Node 24.19.0 runtime; the simulator flag is confined to the simulator profile. Checks and iOS JavaScript export pass with the added configuration.

The project is linked to `@cdracars/noodlepip` (ID `28a48170-14b6-4383-8d4a-e9b780acc3d8`), and authenticated `eas config --platform ios --profile preview --json` passed. Physical-device signing still needs an active Apple membership and a registered device. No certificate, provisioning profile, native `.ipa` or successful cloud build is claimed by these checks. Follow [the setup guide](ios-builds.md).
