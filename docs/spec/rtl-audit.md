# Right-to-left layout audit (S227, first phase)

Status: partial source audit; S223 is a confirmed prerequisite. No runtime behaviour changed.

The proposed journey is preserved in [rtl-layout.spec.ts.proposed](rtl-layout.spec.ts.proposed), outside Playwright discovery. Move it back to tests only after implementing an actual locale launch path; its old relative imports assume that location. It is not a passing or skipped acceptance test.
Baseline: `479c780`. Versions read from installed packages: Expo `58.1.0`,
React Native `0.88.1`, react-native-web `0.21.4`.

Evidence level: **source-read** unless marked **tracer**. The tracer has been
linted, formatted and typechecked. It has not been executed in a browser.

## 1. How RTL reaches the app (established from installed source)

### 1.1 Native `I18nManager` is not the web path

- React Native `I18nManager.forceRTL` / `allowRTL` take effect only on the next
  app reload (`node_modules/react-native/Libraries/ReactNative/I18nManager.js:42-61`).
  Native behaviour therefore needs a native restart check; a browser run cannot
  prove it.
- On web, react-native-web's `I18nManager` is a stub: `getConstants()` always
  returns `isRTL: false`, and `allowRTL` / `forceRTL` are no-ops
  (`node_modules/react-native-web/dist/exports/I18nManager/index.js`).

### 1.2 What RNW uses for direction

- `View` computes `componentDirection = props.dir || langDirection` and
  `writingDirection = componentDirection || contextDirection`
  (`react-native-web/dist/exports/View/index.js:86-87`). The `dir` attribute on
  the DOM is set only from `props.dir` or `props.lang`. For `View`, RNW does
  **not** emit a default `dir="ltr"`, so the premise that an explicit `dir=ltr`
  overrides `document.dir` does not hold for `View`. Root `Text` (`Text/index.js:95-97`)
  and `TextInput` (`TextInput/index.js:348`) default to `dir="auto"`, not `ltr`.
- The context default is `direction: 'ltr'`
  (`react-native-web/dist/modules/useLocale/index.js:12-15`).
- A `dir` or `lang` prop wraps the element in `LocaleProvider`
  (`react-native-web/dist/exports/createElement/index.js:27-31`). This is the
  only RNW-supplied route to RTL on web, and it is per element. Nothing in the
  app sets it.
- Style localisation (`start`/`end` family) is resolved against
  `writingDirection` through `customStyleq` (`react-native-web/dist/exports/StyleSheet/index.js:33-38`).
  That is the context value, not the document's `dir`.
- `*Start` border and margin properties are mapped to CSS inline logical
  properties, for example `borderStartWidth` to `borderInlineStartWidth`
  (`react-native-web/dist/exports/StyleSheet/preprocess.js:97-104`). Whether
  those follow the DOM `dir` or the context has to be confirmed by a computed
  style check once RTL is supplied.

### 1.3 Consequence for the tracer

- Setting `document.dir = "rtl"` alone is **rejected**. It flips CSS flex
  row order and text direction. It leaves physical margins, `left`/`right`, and
  context-resolved `start`/`end` styles in LTR. The result is mixed, and it does
  not match a real RTL launch.
- Rewriting CSS after render is **rejected**. It would fake the behaviour the
  tracer is meant to prove.
- The only honest supply path is an app-owned `dir="rtl"` on the root View,
  which the RNW source above supports. The app has no such plumbing.

## 2. Locale plumbing is a prerequisite

Searched the app source (`src/`, `app/`): no `I18nManager`, `LocaleProvider`,
`isRTL`, `writingDirection`, or `dir` use.

- `src/app/+html.tsx:11` hard-codes `<html lang="en">`. It sets no `dir`.
- `src/domain/i18n.ts` loads only `src/locales/en.json`. There is no locale or
  direction concept. `t()` is English-only.
- Device locale detection and manual override are S223 (`ready`, not built).
  Fallback is S224 (`dependency`). Story and Explore copy is still hard-coded
  English and is not in the catalogue.

**Conclusion.** S227 cannot be proven in a browser until S223 provides an
app-owned way to launch with a right-to-left locale, and the root renders with
`dir="rtl"`. That is root's runtime integration, not this phase. I have not
invented a launch seam.

## 3. Tracer

`tests/rtl-layout.spec.ts` is one real browser journey, expected **RED**.

- Precondition: a `[dir="rtl"]` ancestor contains the main tablist, and the
  tablist's computed `direction` is `rtl`. It fails here until plumbing exists,
  with a message that names the missing prerequisite.
- Once RTL is supplied, the same test checks that the logical first main
  destination (`For you`) sits to the right of `Review`, and that `Next idea` sits
  left of `Previous idea` (the dock row mirrors).
- Vertical meaning: Next and Previous still move one card each way, and a
  settled vertical pager move still advances one card.
- No accidental writes: `readIds` and `discovery.dismissedIds` are unchanged
  across the button and swipe moves. Those moves do write the saved place
  (`recordExposure`, `src/ui/swipe-feed.tsx:186-193`, `goTo` at `:202`). That write is
  expected and is not asserted against.
- Story: the back link keeps `href="/"`. The glyph direction is not asserted, because it is an open decision (§5).

Not covered by the tracer: native behaviour, text in other locales, horizontal
wheel gestures, and the reading ruler (`src/ui/reading-ruler.tsx`), which is an
untracked file in another change.

## 4. Classification inventory

Key: **P** physical by design (symmetric geometry, device insets) · **S** semantic
spacing or edge that should become start/end · **A** directional glyph ·
**G** gesture axis · **M** mirrors automatically once direction is set.

| Location                          | Element                                          | Class | Recommendation                                                                                                |
| --------------------------------- | ------------------------------------------------ | ----- | ------------------------------------------------------------------------------------------------------------- |
| `src/ui/main-navigation.tsx:44`   | `SafeAreaView edges={["bottom","left","right"]}` | P     | Device insets are physical; keep.                                                                             |
| `src/ui/main-navigation.tsx:86`   | Tab `row`                                        | M     | No change; order mirrors. Tracer asserts it.                                                                  |
| `src/ui/swipe-feed.tsx:509`       | Pager `pagingEnabled`, vertical `ScrollView`     | G     | Vertical axis is unaffected by RTL. Keep.                                                                     |
| `src/ui/swipe-feed.tsx:1503-1504` | Dock `controlsWide`/`controlRow` `row`           | M     | Previous lands on the right and Next on the left in RTL. DOM order and handlers unchanged.                    |
| `src/ui/swipe-feed.tsx:604, 626`  | `text="‹ Previous"`                              | A     | Decision D1.                                                                                                  |
| `src/ui/swipe-feed.tsx:637`       | `text="Next ›"`                                  | A     | Decision D1.                                                                                                  |
| `src/ui/swipe-feed.tsx:1469`      | `takeaway: borderLeftWidth: 3, paddingLeft: 12`  | S     | Accent sits on the start edge: use `borderStartWidth` / `paddingStart`, then verify computed style under RTL. |
| `src/app/story.tsx:135, 612`      | `← Back to feed`                                 | A     | Decision D2.                                                                                                  |
| `src/app/story.tsx:132, 615`      | `Explore stories →`                              | A     | Decision D2.                                                                                                  |
| `src/app/story.tsx:912-919`       | `Previous card` / `Next card` (no glyph)         | M     | Labels only; order mirrors. Meaning is index-based and unchanged.                                             |
| `src/app/story.tsx:577-580`       | `ArrowUp`/`ArrowDown` key capture                | G     | Vertical only, no left/right keys. Keep.                                                                      |
| `src/app/story.tsx:1062`          | Progress `track` `row`                           | M     | Segments fill from the start edge in RTL. Accept as semantic; confirm in D3.                                  |
| `src/app/story.tsx:1051`          | `band` `width: 96` accent                        | P     | Symmetric art. Keep.                                                                                          |
| `src/ui/swipe-feed.tsx:1520`      | `textAlign: "center"`                            | P     | Centre is symmetric. Keep.                                                                                    |
| `src/app/+html.tsx:11`            | `<html lang="en">`                               | S     | Prerequisite: locale plumbing (§2).                                                                           |

Snow and Webb diagrams: no physical left/right styles found. Their SVG
coordinate geometry was not audited in this phase.

## 5. Decisions for root / Cody

- **D1. Feed Previous and Next glyphs.** `‹` and `›` are horizontal arrows on a
  vertical card order. Options: (a) keep as-is, which points the wrong way in RTL;
  (b) mirror the glyph under RTL with the row; (c) drop the glyph and keep the
  labels. Recommendation: (c). The vertical meaning is preserved without
  depending on a horizontal arrow.
- **D2. Story back and forward glyphs.** `← Back to feed` and `Explore stories →`
  carry direction. Recommendation: mirror glyphs under RTL, or use a direction-neutral
  label. Story copy is not localised yet (§2), so this can wait for S223.
- **D3. Progress track fill direction.** Recommendation: fill from the start edge
  (flows right-to-left in RTL). Confirm with Cody.
- **D4. Launch seam.** Root chooses how S223 supplies `dir="rtl"` to the root View.
  The tracer's precondition will pass only through that real path.

## 6. Verification performed

- `npx eslint tests/rtl-layout.spec.ts --max-warnings 0`: pass.
- `npx prettier --check tests/rtl-layout.spec.ts`: pass (after formatting).
- `npx tsc --noEmit` (project typecheck): pass.
- Playwright was **not** run. No server, export, or full suite was started.
- Source evidence was read from the installed packages above. No claim here
  depends on a live RTL render.

## 7. Next checks

- After S223 lands: run the tracer after a fresh `export:web` (not the stale
  `dist/`), with a distinct `outputDir`. Confirm the precondition passes first,
  then the mirrored assertions.
- Confirm computed style of `takeaway` under RTL, to settle §4's `borderStart`
  mapping.
- Native: verify `I18nManager` after an app restart on device. Record it
  separately from browser results.
