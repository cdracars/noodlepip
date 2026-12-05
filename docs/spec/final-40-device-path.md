# Final 40: device and signing path

## Availability follow-up — 2026-12-04

Cody reported that the Mac mini model and macOS version and the phone's exact iOS version are unavailable. This session has no linked Mac. A compatible Xcode host and the exact iPhone OS remain prerequisites for evaluating Personal Team testing. S218–S220 still require the authorized Apple Developer Team and the configured ad hoc distribution evidence.

## Current follow-up — 2026-12-01

Cody identifies an **iPhone 12 Pro Max**, reports its iOS as **“Latest”** and
confirms **no active Apple Developer Program membership**. The exact iOS version
is not yet verified; do not infer it from the report or today's release listings.
Cody also confirms access to **a Mac**. Its model, macOS, Xcode installation and
connection to the phone have not been inspected. These answers authorize route
assessment, not enrollment, signing changes, installation, cloud builds or
spending. No account credentials or device identifiers were requested in chat.

The configured EAS ad hoc internal preview is blocked by the membership
prerequisite. [Expo's internal-distribution guidance](https://docs.expo.dev/build/internal-distribution/)
explicitly requires a paid developer account for ad hoc provisioning. An
alternative exists for assessment: [Apple's Personal Team guidance](https://developer.apple.com/help/account/basics/about-your-developer-account)
allows personal-device installation/testing through Xcode without paid program
membership. Profiles expire after seven days and require rebuilding/reinstalling.
Both primary pages were read December 1. This is a local testing alternative,
not EAS ad hoc signing, App Store distribution or a completed S218–S220 route.

Next, inspect the Mac's macOS/Xcode and the phone's exact iOS with read-only
access. Apple's [Xcode compatibility table](https://developer.apple.com/xcode/system-requirements)
must match those actual versions. Installed React Native source declares Xcode
16.1 as a floor (`scripts/cocoapods/helpers.rb`); that does not establish which
Xcode supports the reported phone OS or satisfies every installed native module.
No free-signing build, installation or device pass has been attempted. Preserve
the release-build and exact-device requirements of each task; do not substitute
Expo Go or this source assessment for them.

Runtime source is now fixed at `bb2103dc3d9cd963efe0cefdc60dbf7aacc631cc`,
version 0.27.0. Commits through `6087eb9` only add owner/approval documentation.
The [clean Linux run](https://github.com/cdracars/noodlepip/actions/runs/46583445201)
passes the full check, normal browser suite, RTL suite and three JavaScript
exports. This is reproducible source evidence, not a signed installation.

The current noninteractive cached EAS CLI 27.11.0 `account:view` call exits 1,
“Not logged in.” A repeated bounded Windows device-name query finds no connected
iPhone. This does not contradict the owner's report of an available phone and
does not establish a USB/Wi-Fi connection. No auth values, email, serial or UDID
are published. No login, identifier registration, signing, cloud build or phone
operation has occurred.

Local Expo config introspection and Apple autolinking resolution completed
without generating `ios/`, installing dependencies or building. The autolinker
selects 27 Expo packages, including release-enabled `CryptoModule` and
`AesCryptoModule`. See the [updated declaration evidence](final-40-encryption-declaration.md#follow-up-executable-source-preflight)
for the exact source/template limits. These results narrow the declaration
inventory, but still do not resolve Pods, final linkage, Release Info.plist or
the signed binary.

The sequence below remains proposed until its respective owner permissions and
account prerequisites are supplied. The frozen v0.18 preview was not changed.

## Initial preflight

Prepared 2026-11-30 against `2794f3730b988227ca8c38b13d3237ab5c7786bc`
(main, clean at initial inspection), app 0.26.0. This is a preflight and proposed
execution sequence, not a device pass, signing verification or release approval.
The approved count remains 200/240 engineering outcomes. Cody's permission to
count the preceding 15 archive/pack outcomes retains their physical-phone
lifecycle acceptance as a release gate; it does not waive these final-40 gates.

## Observed prerequisites

| Boundary            | Observation                                                                                                                                                                                               | What remains unknown                                                                                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build identity      | `app.json`: owner `cdracars`, slug `noodlepip`, EAS project `28a48170-14b6-4383-8d4a-e9b780acc3d8`; iOS bundle ID and Android package `com.cdracars.noodlepip`; scheme `noodlepip`; orientation `default` | Current Expo project access and authorized Apple-team ownership have not been queried                                                                                                   |
| Local runtime       | Windows; Node `v24.19.0`, npm `12.2.2`; `node_modules` exists                                                                                                                                             | Dependency existence alone does not establish candidate validation                                                                                                                      |
| EAS executable      | `eas` is absent from PATH; two existing npm-cache copies of `eas-cli` report `27.11.0` in their package manifests; executable entry is `bin/run`                                                          | No EAS account/project/credential/build command was run                                                                                                                                 |
| Expo authentication | `EXPO_TOKEN` absent in this process; default `~/.expo/state.json` contains analytics identifiers and no auth record                                                                                       | Authentication in another process, browser, secret manager or custom Expo home was not inspected; historical authenticated configuration in `ios-builds.md` is not current access proof |
| iOS profile         | `preview`: internal distribution, remote credentials, remote auto-incrementing build number, Node `24.19.0`; simulator profile explicitly sets simulator; production is store/Release                     | Apple enrollment/team, registered identifier, distribution certificate, device list, profile validity, queue/quota and successful native build                                          |
| Android tools       | `adb` and `java` absent from PATH; `ANDROID_HOME` and `ANDROID_SDK_ROOT` absent; default `%LOCALAPPDATA%/Android/Sdk/platform-tools/adb.exe` absent                                                       | Nondefault SDKs were not searched globally; no ADB device inventory was possible                                                                                                        |
| Connected hardware  | Windows PnP name scan for iPhone/Android/ADB/Apple Mobile/MTP/Pixel/Samsung found only a Samsung SSD                                                                                                      | No connected phone was identified by this bounded scan; it cannot exclude a locked/unrecognized/non-USB phone                                                                           |
| iOS local tools     | `xcodebuild` absent from PATH on this Windows host                                                                                                                                                        | Physical RAM profiling still needs a supported device performance monitor, normally a Mac with Xcode/Instruments                                                                        |

No credential values, device serials or UDIDs were printed. No login, installation,
native generation, device installation, signing change, cloud build, submission,
browser interaction or remote-machine access occurred. Public Expo documentation
was read; no authenticated Expo/Apple service lookup occurred. The frozen
`.expo/verified-previews/v0.18-e90113d` server on port 8082, PID 26172, was not
operated on or used as evidence for this candidate.

## Shortest concrete route after the missing gates clear

1. Identify one test iPhone, its model/iOS, and an isolated installation with
   disposable data. Record a physical Android model/OS and TalkBack availability
   separately for S205. Do not uninstall or reset an everyday library to arrange
   a fixture. A phone seen through a browser viewport is not a native test target.
2. Obtain authorized Expo access through the host's secure secret request flow
   (`request_secret`), if the owner chooses token authentication. The coordinator
   must request the token there, never in ordinary chat, source or command text.
   Use a process-only `EXPO_TOKEN` with sufficient rights in the intended account.
   Current Expo docs support restricted tokens and token use without `eas login`.
   First run read-only account/project checks with the already cached CLI; verify
   identity, project ID and effective role before any mutation. CLI availability
   does not establish build authorization, quota or Apple access.
3. Resolve the S217 owner declaration against the actual candidate and current
   Apple requirements. The existing encryption proposal covers a prior 0.20
   source baseline and explicitly lacks the final native artifact. Reconcile it
   with the candidate rather than carrying its conclusion forward silently.
   Keep legal/content expert approvals separate from this owner decision.
4. S218: the authorized Apple account holder establishes active membership, team
   identity and whether `com.cdracars.noodlepip` already belongs to that team.
   Record observed registration; do not interpret the public app config as Apple
   registration. Creating/changing registration needs separate authorization.
5. S219: after signing changes are authorized, register the agreed test iPhone
   through `ios:devices`; use official Apple authentication prompts for Apple
   credentials/verification. Verify the EAS-managed certificate and ad hoc
   profile actually include this device. Keep UDIDs and signing material out of
   public evidence. A newly registered device may require a refreshed profile;
   an old valid profile is insufficient by itself.
6. Capture the exact source checkpoint and S151 lesson fixture, run candidate
   checks/exports in outputs isolated from the frozen preview, and request the
   authorized `preview` cloud build (`npm run build:ios`). It can upload source,
   consume quota and create signing state, so it is a future action here. Expo
   builds the iOS native project on its macOS worker; this Windows host does not
   need local Xcode for that cloud build. The remote process includes native
   generation and dependency resolution; this preflight did neither locally.
7. S220: retain build receipt, source identity, version/build number, profile and
   artifact identity; install the signed preview through its Expo link on the
   registered iPhone. Launch with no Metro server, then test offline. Internal
   preview is the shortest configured route; TestFlight/App Store submission is
   a separate process. Simulator artifacts cannot install on a physical iPhone.
8. For Android, the existing cross-platform `preview` profile has internal
   distribution and no custom Gradle override: Expo documents an installable APK
   for that configuration. After Android build/signing authorization, use the
   pinned cached CLI equivalent of `eas build --platform android --profile
preview`; install through the build link on the isolated physical Android.
   Cloud APK plus direct installation avoids making local SDK/ADB setup a
   prerequisite for TalkBack acceptance. Keystore creation/reuse, cloud quota
   and permission to install that APK remain owner-controlled gates. This command
   has not been run. Expo Go is useful for exploratory checks but does not replace
   acceptance on the exact standalone binary.

Use the existing [iPhone instructions](../ios-builds.md) for reviewed command
details. Both cached CLI roots were found under
`%LOCALAPPDATA%/npm-cache/_npx/{6bc7bae5c2059953,d8adebe72cddf977}/node_modules/eas-cli`.
Invoking `node <chosen-root>/bin/run ...` avoids an implicit `npx` installation;
recheck its package version first. No proposed command above is an execution
receipt.

## One sequenced acceptance session

Use the exact [lesson fixture](lesson-device-fixture.md), including all four
original clips and labs. Publisher embeds need a separate consented online
segment. Record device, OS, build/source identity, fixture digest, date, method,
expected result, observed result and retained evidence for every row; report
failures and untested portions individually in `docs/validation.md` when executed.

| Order and scope            | Acceptance work                                                                                                                                                                                                                                                                                                                                       | Dependency or evidence limit                                                                                                                                                                                                                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 — S220, S214             | Confirm standalone launch; repeat terminated cold launches and suspended warm returns to the first usable card. Define that criterion and retain individual measurements before proposing budgets.                                                                                                                                                    | S214 depends on S211. No approved universal four/two-second target; development-server timing is not signed-build timing.                                                                                                                                                                                  |
| 2 — S123                   | On each of the four original clips, verify poster, explicit tap to play, advancing playback, captions on/off and reachable transcript.                                                                                                                                                                                                                | Signed iPhone build and S151 fixture required; original clips are silent, so silence is not a narration failure.                                                                                                                                                                                           |
| 3 — S134                   | With online consent, play every currently listed publisher embed; verify no autoplay, leaving stops playback with no auto-resume, and failure exposes an opening source link.                                                                                                                                                                         | Live publisher state is external and mutable; record each entry/date. Do not claim an offline publisher-embed pass.                                                                                                                                                                                        |
| 4 — S153                   | While a clip/lab audio is playing, background, foreground, lock, and invoke a real Siri/call interruption; verify ownership, no double playback, no unintended resume and documented lock controls.                                                                                                                                                   | Injected model events do not prove actual OS event delivery. Arrange interruptions without affecting unrelated personal sessions.                                                                                                                                                                          |
| 5 — S180                   | Test narration with the physical silent switch/control and lock the phone during a queue; record audible outcome and lock/pause behavior separately.                                                                                                                                                                                                  | S177 is still an owner-policy/engineering dependency: current queue closes on every non-active AppState, with no Now Playing bridge. Lock-screen continuation cannot currently be promised. S153 stop-on-background applies to lesson media; do not use it to redefine S180's narration continuation goal. |
| 6 — S154, S205             | Complete the five-minute loop by VoiceOver swipe/double-tap only; check media names/states/order/source labels, modal focus containment and focus return. Repeat the complete loop on physical Android with TalkBack.                                                                                                                                 | iPhone-only evidence cannot clear S205's Android scope; an accessibility tree/source audit is preparation.                                                                                                                                                                                                 |
| 7 — S155, S206             | At largest iOS accessibility text and the specified 200% case, inspect lab readouts/limits/checks/transcript, card body, action reachability, headers and navigation.                                                                                                                                                                                 | Record actual device setting; browser zoom is not native Dynamic Type.                                                                                                                                                                                                                                     |
| 8 — S207, S209             | Rotate reader and video portrait/landscape; inspect notch/status/home-indicator clearances, full-width video controls and restored exact reader offset after rotating back.                                                                                                                                                                           | S209 follows S207; record model-specific safe areas and offset observations.                                                                                                                                                                                                                               |
| 9 — S210                   | Exercise system edge-back, vertical paging and nested long-text scrolling in both orientations.                                                                                                                                                                                                                                                       | Reproduce conflicts before selecting a fix; no assumed universal edge width or replacement gesture library.                                                                                                                                                                                                |
| 10 — S208                  | After S206, run a separately identified 320 CSS-pixel viewport journey covering complete cards, wrapped actions and no horizontal document scroll.                                                                                                                                                                                                    | This row specifies a viewport test, not a reason to require an unsupported old iPhone. Browser evidence can address its CSS criteria while remaining distinct from the preceding native display rows.                                                                                                      |
| 11 — S152, S190            | With required clips/packs already local, enable airplane mode and explicitly disable Wi-Fi/data. Terminate/reopen offline; play every original clip, search/save downloaded content, and navigate installed pack cards/checks.                                                                                                                        | Record radio state and actual local content, not just a simulated offline request setting. Preserve search and saved data after restart.                                                                                                                                                                   |
| 12 — prior 15 release gate | On the same candidate/device, exercise native selected-file archive/pack install and cancellation, restart/relaunch and re-verification, removal/reinstall, exact revision change, retained private notes/schedules/collection references and backup export/restore reconnection. Include cancelled share sheets and failure/retry without data loss. | Reuse the detailed [archive acceptance map](../reports/archive26-acceptance-map.md); this is release evidence for previously counted outcomes, not another 15 engineering completions.                                                                                                                     |
| 13 — S215                  | Attach a supported physical iPhone performance monitor; run 100 cards, retain actual process-memory observations, background five minutes, resume and confirm state/no crash/blank screen.                                                                                                                                                            | Depends on S212/S214. Windows browser heap measurements and a manual no-crash observation cannot substitute for native memory metrics; arrange a Mac/Instruments or a demonstrably supported monitor separately.                                                                                           |

## Gates remain separate

- **Owner:** selected devices/data isolation, Expo access and cloud consumption,
  Apple membership/team identity, S217 declaration, S177 audio policy and
  acceptance of proposed performance budgets. Device tests cannot silently make
  these choices.
- **Signing/operator:** verified identifier ownership, device registration,
  certificate/profile and actual standalone installation (S218–S220). A cached
  CLI or successful export clears none of these.
- **Expert/content:** named scientific/editorial, rights and territorial review
  remains governed by its own outstanding tasks. A hardware pass does not grant
  rights, validate a legal declaration or replace expert sign-off.
- **Runtime evidence:** each physical iPhone/Android row and the prior-15
  lifecycle release gate must have exact candidate evidence. Browser, Expo Go,
  emulator, simulator, source and JS exports must keep their own labels.

No backlog state was changed by this document. No physical acceptance has been
performed in this preflight, and no authenticated access or account readiness is
claimed.

## Primary-source checks

Consulted 2026-11-30: [Expo internal distribution](https://docs.expo.dev/build/internal-distribution/)
documents internal APKs, iOS ad hoc device allow-lists and profile refresh;
[Expo iOS build process](https://docs.expo.dev/build-reference/ios-builds/)
documents local preparation followed by a remote macOS worker;
[Expo programmatic access](https://docs.expo.dev/accounts/programmatic-access/)
documents token scope and `EXPO_TOKEN` authentication without login. Existing
repository guides and final-40 specifications supply the candidate-specific
requirements; these service docs do not establish this account's current access.
