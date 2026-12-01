# iPhone builds and signing

The first target is a standalone internal-distribution build. It bundles the app's JavaScript and original content and does not require a Metro development server to read ideas. Its signed provisioning profile must include each iPhone that installs it.

## Setup status

**Owner update, December 1, 2026:** Cody has no active Apple Developer Program
membership and has an iPhone 12 Pro Max plus access to a Mac. iOS is reported as
“Latest”; its exact version and the Mac's macOS/Xcode remain unverified. The EAS
ad hoc route below therefore cannot proceed yet. A free local Xcode Personal
Team testing route is being assessed separately in the
[device path](spec/final-40-device-path.md); it is not ad hoc distribution and
does not complete the configured signing/build tasks. Enrollment, payment,
account changes, signing and installation have not been authorized by these
hardware answers. Historical authenticated configuration below is not evidence
of a current signed build or current authentication.

Prepared on 2026-11-28: build profiles, a pinned EAS CLI version, remote build numbering, an existing bundle identifier (`com.cdracars.noodlepip`), and build/signing commands. The bundle identifier has not yet been checked or registered with Apple. No Apple signing certificate or provisioning profile is committed to the repository.

The maintainer's project is linked to [@cdracars/noodlepip on Expo](https://expo.dev/accounts/cdracars/projects/noodlepip), and its authenticated iOS preview configuration has been validated. Fork owners should replace the Expo owner/project ID with their own before building.

Each app owner must complete Apple enrollment and authenticated Expo project linking. Configuration and a successful JavaScript export alone do not produce an installable `.ipa`.

## 1. Apple enrollment — account holder

Start at [Apple Developer enrollment](https://developer.apple.com/programs/enroll/), or enroll using Apple's Developer app. Apple lists US$99/year, with local pricing where available. Complete identity verification, agreements and payment directly with Apple. Wait until the membership is active before provisioning a physical-device build.

Choose the seller identity deliberately: individual enrollment displays your legal name as the App Store seller; an organization enrollment has additional eligibility and verification requirements. Do not use a nickname in place of the required legal identity. An open-source repository does not by itself establish eligibility for a fee waiver.

## 2. Link Expo

Create or sign in to an [Expo account](https://expo.dev/signup). Start on the Free plan; this setup does not require a paid Expo subscription. Build availability is subject to the account's current quota and queue.

For local interactive use:

```sh
npx --yes eas-cli@27.11.0 login
npm run ios:project
```

For automation, use a token from [Expo access tokens](https://expo.dev/settings/access-tokens), restricted to the intended account and necessary permissions. Pass it through `EXPO_TOKEN` in the invoking process. Keep it out of app config, source files, terminal history and command output.

The effective account role must be **Developer** or higher to create the project, start builds and manage credentials. A Viewer token can authenticate successfully while these operations are denied. For a robot token, assign the robot the Developer role in the intended account's Members settings. See [Expo's role privileges](https://docs.expo.dev/accounts/account-types/#manage-access).

Project initialization writes a public project ID to app.json. Choose the account that should own Noodlepip; an open-source contributor should create their own project rather than reuse somebody else's signing identity.

## 3. Register the iPhone and create the first signed build

After the Apple membership is active:

```sh
npm run ios:devices
npm run build:ios
```

Open the device-registration URL produced by EAS on the iPhone and complete registration. EAS then needs authenticated access to the correct Apple Developer team to register the identifier, create or reuse a distribution certificate, and generate an ad hoc provisioning profile containing that iPhone. Use EAS-managed remote credentials for this project. Keep Apple authentication and verification codes in official authentication prompts, never in GitHub issues or chat messages.

EAS CLI may ask about export compliance. Review the actual app and dependencies before making the declaration; do not guess to get past the prompt. This setup does not silently provide an answer.

Install the completed build from its Expo build page on the registered iPhone. If iOS requires Developer Mode, follow [Expo's instructions](https://docs.expo.dev/guides/ios-developer-mode/). Registering an additional iPhone requires a new build or re-signing with a provisioning profile that includes it. New Apple memberships can have device-processing delays.

Internal build URLs permit access by URL by default. The owner can require authorized Expo sign-in in the project's settings. Device signing restrictions still apply.

## Profiles

| Profile      | Command                        | Result                                                                                                           |
| ------------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `preview`    | `npm run build:ios`            | Standalone, signed internal build for registered physical devices.                                               |
| `simulator`  | `npm run build:ios:simulator`  | Simulator-only artifact; no physical iPhone installation and no Apple signing. Running it needs a Mac simulator. |
| `production` | `npm run build:ios:production` | Store-signed build for later TestFlight/App Store submission.                                                    |

`npm run submit:ios` is a separate, manual submission command. Its first use needs App Store Connect configuration and authentication. No app record, App Store Connect API key or automatic submission has been configured. Building alone does not publish an app.

## Local configuration verification — S216

Verified on 2026-11-29 against the already cached **EAS CLI 27.11.0** and its **@expo/eas-json 27.11.0** dependency. No package installation, Expo authentication, project lookup, credential access, build or submission was performed for this check. The project-linking statement above is historical setup evidence, not a fresh account-permission or Apple-team check.

The three profiles pass the pinned library's `EasJsonAccessor.readAsync()` schema validator and `EasJsonUtils.getBuildProfileAsync()` inheritance resolver:

| iOS profile  | Resolved distribution              | Simulator     | Build configuration               |
| ------------ | ---------------------------------- | ------------- | --------------------------------- |
| `preview`    | `internal`                         | false/omitted | Expo's documented Release default |
| `simulator`  | `internal`, inherited from preview | true          | Expo's documented Release default |
| `production` | `store`                            | false/omitted | Explicit `Release`                |

Production now states `ios.buildConfiguration: "Release"` explicitly; the earlier file already relied on that Expo default. Schema validation does not prove an Xcode scheme named Release exists in a generated project or that a cloud worker can build it. Profile inheritance is supported by the [build-profile documentation](https://docs.expo.dev/build/eas-json/#sharing-configuration-between-profiles), and [the EAS configuration reference](https://docs.expo.dev/eas/json/#buildconfiguration) defines the iOS configuration and distribution fields.

No profile sets `channel`. That property selects an **Expo Update** channel, not App Store versus internal distribution. This checkout has no `expo-updates` runtime dependency and no `updates.url` or `runtimeVersion` configuration; adding a production channel alone would not enable a working update service. `distribution: "store"` is the intended production distribution setting here. Keep OTA channel selection with an actual future Update setup and compatibility policy; see [Using Expo Update](https://docs.expo.dev/build/updates/). For this checkout, record the OTA channel as not configured/not applicable in S216, rather than inventing one.

To repeat the **offline** validator in PowerShell, first set `$easCliRoot` to an existing directory containing the pinned `eas-cli/package.json`. On this Windows host it was found beneath the npm cache's `_npx` directories. Check available cached copies without downloading one:

```powershell
$easCacheRoot = (npm config get cache).Trim()
Get-ChildItem -LiteralPath (Join-Path $easCacheRoot '_npx') -Directory | ForEach-Object {
  $candidate = Join-Path $_.FullName 'node_modules/eas-cli'
  if (Test-Path -LiteralPath (Join-Path $candidate 'package.json')) {
    $candidate
  }
}
```

Choose a printed path and assign it as a literal string to `$easCliRoot`. Then run from the repository root:

```powershell
@'
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const cliRequire = createRequire(path.join(process.argv[2], 'package.json'));
assert.equal(cliRequire('./package.json').version, '27.11.0');
assert.equal(cliRequire('@expo/eas-json/package.json').version, '27.11.0');
const { EasJsonAccessor, EasJsonUtils } = cliRequire('@expo/eas-json');
(async () => {
  const original = fs.readFileSync('eas.json');
  const accessor = EasJsonAccessor.fromProjectPath(process.cwd());
  const raw = await accessor.readAsync();
  assert.equal(raw.cli.version, '27.11.0');
  assert.equal(raw.cli.appVersionSource, 'remote');
  assert.equal(raw.build.production.ios.buildConfiguration, 'Release');
  for (const name of ['preview', 'simulator', 'production']) {
    const profile = await EasJsonUtils.getBuildProfileAsync(accessor, 'ios', name);
    assert.equal(profile.distribution, name === 'production' ? 'store' : 'internal');
    assert.equal(profile.simulator === true, name === 'simulator');
    assert.equal(profile.node, '24.19.0');
    assert.equal(profile.credentialsSource, 'remote');
    assert.equal(profile.channel, undefined);
    console.log(`${name}: valid; ${profile.distribution}; simulator=${profile.simulator === true}`);
  }
  const invalid = JSON.parse(original.toString('utf8'));
  invalid.build.production.distribution = 'invalid-distribution';
  await assert.rejects(
    EasJsonAccessor.fromRawString(JSON.stringify(invalid)).readAsync(),
    /distribution/,
  );
  assert.deepEqual(fs.readFileSync('eas.json'), original);
  console.log('Negative schema fixture rejected; eas.json bytes unchanged.');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
'@ | node - $easCliRoot
```

The controlled invalid-distribution fixture exists only in memory. It demonstrates that the real validator rejects invalid profile data; it does not modify `eas.json`. If no cached 27.11.0 copy is available, stop this offline procedure and arrange the pinned CLI installation separately. Do not use a network-triggering `npx` fallback as though it were offline validation.

This check establishes configuration shape and local inheritance only. A valid public project ID does not prove current account access; remote version numbering still needs Expo service access; remote credentials still need the correct Apple team, certificates and profiles. A signed build and installation remain separate gates. `eas config` was deliberately not used here because its normal full-config path can involve authenticated project/environment access; the pinned schema/resolver is sufficient for this bounded check.

## Device acceptance

Test cold launch and reading in airplane mode; create a collection, save an idea and mark it read; practice recall, force-close and reopen; install a newer build and confirm the library persists. Exercise backup export, cancelled share sheets, file import, merge/replace preview and recovery. Check VoiceOver, large text, safe areas and collection sheets. Native file sharing has not yet been accepted on a physical device, so use disposable test data.

## Sources

- [Expo build setup](https://docs.expo.dev/build/setup/)
- [Build profiles](https://docs.expo.dev/build/eas-json/)
- [Internal distribution](https://docs.expo.dev/build/internal-distribution/)
- [Programmatic access](https://docs.expo.dev/accounts/programmatic-access/)
- [Apple enrollment requirements](https://developer.apple.com/programs/enroll/)
- [Apple membership pricing](https://developer.apple.com/help/account/membership/program-enrollment)
