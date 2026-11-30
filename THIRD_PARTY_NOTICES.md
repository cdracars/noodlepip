# Third-party notices

Noodlepip is [MIT-licensed](LICENSE). This file records third-party code that
has been adapted into this repository. Dependencies installed from package
registries keep their own license files.

## Atkinson Hyperlegible Regular

- Copyright 2020 Braille Institute of America, Inc.
- Source: [Google Fonts repository](https://github.com/google/fonts/blob/main/ofl/atkinsonhyperlegible/AtkinsonHyperlegible-Regular.ttf), retrieved 2026-11-30 for local card-image rendering.
- Bundled unmodified at `assets/fonts/AtkinsonHyperlegible-Regular.ttf`.
- SHA-256: `7fb917c89019896d0b52ee84b7cbb3304c18cb90b19a62f5e32712bd23e97669`.
- License: SIL Open Font License 1.1; the complete copyright and license notice is retained in [AtkinsonHyperlegible-OFL.txt](assets/fonts/AtkinsonHyperlegible-OFL.txt).
- This font retains its own license and is not relicensed under Noodlepip's MIT license.

## Stash

- Author and copyright holder: safwanpp
- Project: <https://github.com/safwanpp/stash>
- Pinned commit: `1787c668674620725e70e3251a63e0992f0aa1b5`
- Source file: [`app/src/main/java/app/stash/SessionScreen.java`](https://github.com/safwanpp/stash/blob/1787c668674620725e70e3251a63e0992f0aa1b5/app/src/main/java/app/stash/SessionScreen.java)
- License at that commit: [`LICENSE`](https://github.com/safwanpp/stash/blob/1787c668674620725e70e3251a63e0992f0aa1b5/LICENSE) (MIT)
- Adapted into: [`src/domain/lesson.ts`](src/domain/lesson.ts)

### What was adapted

This is an MIT-derived translation of a small set of behaviour from Java into
TypeScript. It is not a port of the Stash app or of its session screen.

Translated from the session queue:

- The item at the head of the queue is the one being answered.
- A missed item goes back to the end of the queue.
- Each missed item is noted once, however often it is missed.
- Completion advances only on a successful answer.

Written for Noodlepip: the immutable `Lesson` state, the list of completed IDs,
rejection of answers that are not for the current idea, input validation, the
100-idea limit and the tests. The remembered-or-missed input is a plain boolean
supplied by the caller.

Left out: new-idea cards, quiz generation and answer checking, grading and review
scheduling, read marking, XP, bonuses, combos, achievements, lesson completion
records, timing, accuracy, shuffling, sound, haptics, animation and all UI.

No Stash content, user-facing text, artwork, icons, sounds or name branding is
included.

### License

```text
MIT License

Copyright (c) 2026 safwanpp

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Media playback dependencies

The Read/Watch/Try preview uses the MIT-licensed `expo-video` 58.0.14,
`expo-asset` 58.0.21 and `react-native-webview` 14.0.1 packages rather than an
unlicensed clone player. These notices cover the software, not linked publisher
videos. See docs/media-provenance.md for the separate original/external asset
rights and source records.

### Expo Video and Expo Asset

Source: https://github.com/expo/expo/tree/sdk-58/packages/expo-video and
https://github.com/expo/expo/tree/sdk-58/packages/expo-asset . Both carry the
following MIT notice:
The MIT License (MIT)

Copyright (c) 2015-present 650 Industries, Inc. (aka Expo)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### React Native WebView

Source: https://github.com/react-native-webview/react-native-webview .

MIT License

Copyright (c) 2015-present, Facebook, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
