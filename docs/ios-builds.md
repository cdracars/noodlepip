# iPhone builds and signing

The first target is a standalone internal-distribution build. It bundles the app's JavaScript and original content and does not require a Metro development server to read ideas. Its signed provisioning profile must include each iPhone that installs it.

## Setup status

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

| Profile | Command | Result |
| --- | --- | --- |
| `preview` | `npm run build:ios` | Standalone, signed internal build for registered physical devices. |
| `simulator` | `npm run build:ios:simulator` | Simulator-only artifact; no physical iPhone installation and no Apple signing. Running it needs a Mac simulator. |
| `production` | `npm run build:ios:production` | Store-signed build for later TestFlight/App Store submission. |

`npm run submit:ios` is a separate, manual submission command. Its first use needs App Store Connect configuration and authentication. No app record, App Store Connect API key or automatic submission has been configured. Building alone does not publish an app.

## Device acceptance

Test cold launch and reading in airplane mode; create a collection, save an idea and mark it read; practice recall, force-close and reopen; install a newer build and confirm the library persists. Exercise backup export, cancelled share sheets, file import, merge/replace preview and recovery. Check VoiceOver, large text, safe areas and collection sheets. Native file sharing has not yet been accepted on a physical device, so use disposable test data.

## Sources

- [Expo build setup](https://docs.expo.dev/build/setup/)
- [Build profiles](https://docs.expo.dev/build/eas-json/)
- [Internal distribution](https://docs.expo.dev/build/internal-distribution/)
- [Programmatic access](https://docs.expo.dev/accounts/programmatic-access/)
- [Apple enrollment requirements](https://developer.apple.com/programs/enroll/)
- [Apple membership pricing](https://developer.apple.com/help/account/membership/program-enrollment)
