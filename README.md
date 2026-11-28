# Noodlepip

**Tiny ideas. Good for your noodle.**

<img src="assets/noodlepip.svg" alt="A noodle shaped like an n with a small golden seed" width="96" />

An open-source learning app for keeping a little of what you read. Built with Expo and React Native, starting with iPhone and shared Android/web targets. MIT licensed, including the original starter content.

## First working slice

- Twelve original one-minute reads on attention, learning and decisions.
- Search, topic filters, a full reader and a reflection prompt for every idea.
- Named collections, saving an idea to multiple collections, and read progress.
- Local persistence with validated data, serialized writes and recovery-aware failures.
- No account, backend, analytics or AI service required at runtime.

This is an early foundation, not a published App Store app. Backup/restore and spaced reviews are next. Web does not yet support an offline installation; native device behavior awaits testing.

## Run locally

Use Node 24 LTS and npm.

```sh
npm ci
npm start
# Or start the web development target:
npm run web
```

Use a compatible SDK 58 Expo Go client for a quick device check, or make a standalone iPhone build. Cloud build profiles and commands are ready; account linking and Apple signing are setup steps. See the [iPhone build and signing guide](docs/ios-builds.md). Native builds run on Expo's macOS workers, so local Xcode is not needed for cloud builds.

```sh
npm run check
npm run export:web
npm run export:ios
npm run test:web
```

The iOS export checks JavaScript bundling, not signing or native operation. See [validation](docs/validation.md) for exactly what was tested.

Browser tests use Chromium: install it once with `npx playwright install chromium`. The test command exports fresh web output before running the journeys. Regenerate the original vector-based icons with `npm run assets`.

## Build with us

Next: safe backup/restore, due-based reviews and physical iPhone acceptance. See the [roadmap](docs/roadmap.md), [architecture](docs/architecture.md), [content provenance](docs/content.md) and [name story](docs/name.md). Contributions should keep data local by default and preserve existing libraries when something fails.

Noodlepip is independent of Deepstash and other learning apps. No third-party app content is included. Code and original starter content use the [MIT license](LICENSE); dependencies retain their own licenses.
