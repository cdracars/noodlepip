# Final40: S217 encryption declaration preparation

Prepared **2026-11-30** for owner review; **no approval, submission answer or task credit**. S217 requires an owner-reviewable declaration grounded in current Apple instructions and actual app/dependency behavior, with uncertainties presented before metadata changes. Its decision gate requires owner confirmation against the actual build. The authoritative brief is [S217](swarm/platform-tasks.json); dependencies run S216 → S217 → S218 → S219 → S220.

## Follow-up: executable source preflight

Root subsequently froze runtime source at `bb2103dc3d9cd963efe0cefdc60dbf7aacc631cc`.
The later font-approval and manual-voice-deferral commits through `6087eb9`
change no `src/`, assets, app/package/lock or EAS configuration bytes.
The [clean Linux CI run](https://github.com/cdracars/noodlepip/actions/runs/46583445201)
passes the complete check, normal/RTL browser checks and web/iOS/Android
JavaScript exports at that runtime source. None is a signed native build.

Read-only local commands, without installs or native-folder generation:

```sh
node node_modules/expo/bin/cli config --type introspect --json
node node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js resolve --platform apple --json
```

The installed Apple autolinker selects **27 Expo packages**. Its `expo-crypto`
58.0.9 entry selects `ExpoCrypto`, `CryptoModule` and `AesCryptoModule`, with
`debugOnly: false`. This strengthens the source-candidate inventory: AES is
selected for registration even though app code only calls hashing. It does not
prove final linkage, stripping, generated registration or runtime invocation.
This Expo inventory is not the complete React Native/CocoaPods/framework graph.

The in-memory Info.plist result has version `0.27.0`; its bundle identifier is
the build variable `$(PRODUCT_BUNDLE_IDENTIFIER)`. Both `UIBackgroundModes` and
`ITSAppUsesNonExemptEncryption` are omitted. The introspection template also
contains `NSAllowsArbitraryLoads: true` and a localhost exception, traceable to
`@expo/config-plugins/build/plugins/withIosBaseMods.js`'s
`getInfoPlistTemplate()`. These are **template/mod results**, not proof of a
Release artifact's transport policy or ownership of an Apple identifier. Retain
them as reconciliation points; no configuration was changed to force an answer.

Cody reports an iPhone is available. A bounded Windows device-name check did not
identify a connected iPhone; no device identifier was read into public evidence.
Pinned cached EAS CLI 27.11.0's noninteractive read-only `account:view` exits 1
with “Not logged in.” Account details remain private; no login, signing change,
Apple lookup, device enrollment, cloud build or submission was attempted.
Membership and phone model/iOS questions are pending. The actual-build review,
owner declaration and all original S217–S220 gates remain open.

## Candidate and evidence boundary

Observed checkout: `C:/Users/cdrac/code/noodlepip`, branch `work/final-40`; supplied comparison baseline `2794f3730b988227ca8c38b13d3237ab5c7786bc`. Both `package.json` and `app.json` now say **0.27.0**, bundle identifier `com.cdracars.noodlepip`. Concurrent cache/font-notice source work is not a frozen native candidate. The [older declaration](../ios-encryption-declaration.md) reviewed v0.20; its inactive-pack description cannot cover today's wired local-pack lifecycle. The frozen v0.18 preview is also a different candidate.

Installed package manifests and lockfile agree on Expo **58.1.0**, React Native **0.88.1**, Expo Crypto **58.0.9**, File System **58.0.15**, Video **58.0.14**, Web Browser **58.1.0**, WebView **14.0.1**, and AsyncStorage **2.2.0**. These are package inputs, not a resolved native graph. No `ios/` directory exists here; generated module registration, CocoaPods resolution, Release linkage, signed artifact and final `Info.plist` were unavailable. No account, build or device evidence was obtained. [Build guidance](../ios-builds.md) distinguishes JavaScript exports from signed installation and leaves any EAS export-compliance prompt for review.

## Observed source and installed capabilities

Paths below are repository-relative; installed implementation paths begin `node_modules/`.

| Surface                  | Observed behavior and limit                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Active local packs       | `src/app/_layout.tsx` mounts `PackProvider`. `src/ui/pack-context.tsx` and `src/platform/pack-lifecycle.ts` call Expo Crypto `digest(SHA256, bytes)`; `pack-registry.ts` calls `digestStringAsync(SHA256, text)` and `File.digest("SHA-256")`. `pack-integrity.ts` also exposes file hashing. These check content/integrity, not confidentiality or publisher authentication. File System's `ios/FileSystemFile.swift` uses Apple CryptoKit `SHA256`.                                                 |
| Storage and backups      | `src/ui/library-context.tsx` constructs `LibraryStore(AsyncStorage)`; `src/domain/backup.ts` serializes JSON. `src/platform/backup-files.ts` writes supplied text and opens the OS share sheet. No app encryption of these files was found. OS data protection and selected sharing destinations were not verified.                                                                                                                                                                                   |
| Optional online surfaces | `src/ui/learning-video.tsx` loads a YouTube-nocookie HTTPS embed on request and offers publisher links; installed `react-native-webview/apple/RNCWebViewImpl.m` uses `WKWebView`. Bundled clips use Expo Video. Publisher scripts/media behavior is not exhaustively characterized by this source review.                                                                                                                                                                                             |
| Narration                | `src/platform/narration.ts` invokes Expo Speech; installed `expo-speech/ios/SpeechModule.swift` uses `AVSpeechSynthesizer`. Potential voice-service traffic was not observed; no app-managed speech encryption was found.                                                                                                                                                                                                                                                                             |
| Remote pack foundation   | `src/platform/pack-downloader.ts` uses `expo/fetch`, files and Expo `uuid.v4()` staging names; domain rules restrict approved HTTPS origins. Searches found no external app/UI import activating this downloader. Unlike the active local lifecycle, this is not evidence of a production download service. Installed `expo/ios/Expo/Fetch/ExpoURLSessionTask.swift` wraps Apple `URLSession`.                                                                                                        |
| Crypto dependency        | Installed `expo-crypto/ios/CryptoModule.swift` imports CommonCrypto, uses `SecRandomCopyBytes` and Foundation UUID. `ios/AES/AesCryptoModule.swift` calls CryptoKit `AES.GCM.seal/open`; `EncryptionKey.swift` supports 128/192/256-bit symmetric keys. `expo-module.config.json` registers both crypto modules; `ios/ExpoCrypto.podspec` includes native sources recursively. **AES capability may be included despite no app AES call.** JavaScript tree shaking does not establish native removal. |

No app AES encrypt/decrypt calls or runtime encrypted sync/key-management implementation were identified. Sync design documents remain proposals. Web variants use WebCrypto hashing; that does not establish iOS behavior. No independent algorithm implementation was identified in the selected native paths; the remaining dependency graph is unverified. `app.json` still omits `usesNonExemptEncryption`; no Expo Updates runtime setup is configured. Neither observation establishes exemption.

## Refreshed primary guidance

All URLs checked **2026-11-30**; recheck for the actual candidate/submission.

- [Apple overview](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/) includes OS cryptography in the determination and leaves classification responsibility with the developer.
- [Apple documentation table](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption/) requires no App Store Connect document for OS-limited encryption. It lists a French declaration for standard algorithms outside Apple's OS when distributing in France; proprietary algorithms add CCATS documentation.
- [Apple export guidance](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations.md) includes linked libraries, describes OS HTTPS as typically exempt from document upload, and flags possible annual US self-classification reporting. HTTPS alone does not settle this candidate's obligations.
- [Apple Boolean reference](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption.md) distinguishes no/only-exempt encryption from non-exempt encryption. [Questionnaire procedure](https://developer.apple.com/help/app-store-connect/manage-app-information/determine-and-upload-app-encryption-documentation/) uses App Information → App Encryption Documentation, or Manage beside a build; required roles are Account Holder, Admin or App Manager.
- Matching [Expo SDK58 Crypto](https://docs.expo.dev/versions/v58.0.0/sdk/crypto/) documents hashing, AES and UUID APIs. [SDK58 configuration](https://docs.expo.dev/versions/v58.0.0/config/app/#usesnonexemptencryption) maps `ios.config.usesNonExemptEncryption` to the standalone artifact's Boolean. Configuration supplies metadata, not classification.

## Proposed owner-review worksheet

These semantic proposals are **not answers entered into Apple or EAS**. Match actual question wording before using any proposal.

| Question topic                          | Proposed position, conditional on candidate reconciliation                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Any cryptographic functionality?        | Yes: hashing, OS HTTPS and potentially included AES capability. This differs from asking about non-exempt encryption.                                        |
| Proprietary algorithms?                 | None identified; proposed No, subject to full native inventory.                                                                                              |
| Standard encryption outside Apple's OS? | Proposed No only if the complete candidate confirms OS implementations throughout; wrappers alone do not prove an independent implementation.                |
| Non-exempt encryption Boolean?          | Proposed `false` only after owner confirmation. No metadata edit is authorized here.                                                                         |
| Territories/documents/reporting?        | Owner supplies intended territories, including France, and resolves remaining obligations. No ECCN, CCATS, reporting exemption or Apple code is established. |

## Staging and residual checklist

Requiring S220's signed artifact before even reviewing S217 creates a dependency cycle. Proposed staging, requiring root/owner acceptance:

1. **Source-candidate review:** freeze commit, lockfile/config identities and intended profile; owner reviews this inventory, territories and conditional worksheet. Record the precise scope of any authorization to pursue S218 identifier ownership, S219 signing and S220 preview creation. This is not final binary confirmation, gate completion or permission supplied by this document. If EAS asks a declaration before building, obtain owner review of that exact prompt first.
2. **Native reconciliation:** once separately authorized outputs exist, retain resolved Pods, generated modules, linked frameworks/libraries and exact build identity. Reconcile all native crypto/network/media capabilities, including Expo AES, and all changes since the reviewed source.
3. **Final binary/submission confirmation:** inspect final `Info.plist` and artifact identity; owner confirms actual questionnaire responses against that binary/current requirements before submission. A store rebuild needs its own reconciliation. Record decision/date/evidence and any reporting/document obligations; unexpected libraries or changed algorithms reopen review.

Only this preparation file was authored. No tests, exports, installs, signing, cloud builds, credentials, submissions or task-state changes were performed. S217 and S218–S220 remain unresolved here.
