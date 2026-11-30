# Right-to-left layout audit (S227)

Implementation pass, 2026-11-30, starting from `27d7539`. **Root verified all six dedicated browser cases and the normal 414-case suite.** No Arabic or Hebrew translation, language-quality approval or native-device result is established by these changes.

The original source audit used `479c780`. Its missing-direction diagnosis was subsequently reproduced by root: the main tablist was visible, but no right-to-left ancestor existed. The actual RED receipt is `.expo/local25-rtl-root-red.log`. The journey now lives at `tests/rtl-layout.spec.ts`; it is no longer an unrun proposed file.

## App-owned direction

The installed versions are Expo 58.1.0, React Native 0.88.1 and react-native-web 0.21.4. Source inspection establishes two distinct direction paths:

- Native `I18nManager` supplies the OS direction. Its `forceRTL`/`allowRTL` changes require a reload; the app does not call them. Native restart and rendering acceptance need an actual device.
- RNW's `I18nManager` is a no-op and reports `isRTL: false` (`react-native-web/dist/exports/I18nManager/index.js`). RNW `View` resolves its own `dir`, then `lang`, then inherited locale context (`View/index.js`). `createElement/index.js` supplies the corresponding RNW locale provider. Merely changing `document.dir` would not establish the same context for logical styles.

Root's `LayoutDirectionProvider` supplies an explicit `dir` on a real root View for the `EXPO_PUBLIC_RTL_PREVIEW=1` web layout build. It otherwise retains normal web LTR and native OS direction. This is an explicit layout audit, not a new language choice or persisted preference. Main navigation keeps its actual English/Spanish `lang`, and now also supplies explicit direction: `lang="en"` or `lang="es"` alone would override an inherited RTL preview in RNW.

### Stack header integration

Expo 58 vendors React Navigation under `expo-router/build/react-navigation`; a top-level `@react-navigation/native` package is not present in this checkout. `elements/Header/HeaderBackButton.js` and `HeaderIcon.js` read their own `useLocale().direction`. The forked `NavigationContainer.js` defaults to native `I18nManager`, so a root RNW View alone cannot flip its web Back icon.

There is a supported public integration: `expo-router` exports `LocaleProvider` (`build/exports.d.ts`), whose public props are `{ direction: 'ltr' | 'rtl' }` (`build/LocaleProvider.d.ts`). Its implementation provides exactly the `LocaleDirContext` used by those header controls. Root aliases it as `RouterLocaleProvider` inside the app direction provider. This preserves the router's own Back behavior and avoids internal imports or a replacement Back button. Root's client-navigation journey verifies the rendered icon direction and placement in both browser-locale contexts.

## Semantic and physical layout

| Area                                 | Applied treatment                                                                                                                                                                                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main destination tabs                | Keep DOM order, handlers, language and accessible names. Explicit direction lets the horizontal row mirror: For you starts at the right in RTL.                                                                                                                                 |
| Feed dock                            | Keep index-based Next/Previous handlers and their accessible names. Remove horizontal chevrons from the vertical pager's visible labels. The dock row mirrors; the paging axis does not.                                                                                        |
| Feed takeaway                        | Use `borderStartWidth: 3` and `paddingStart: 12`; source-only; no current rendered consumer is claimed. `feed-takeaway` identifies the rendered panel.                                                                                                                          |
| Story/feed forward links             | Preserve LTR labels exactly. RTL puts a left-pointing forward arrow before the English fallback label. URLs, card identity and actions are unchanged.                                                                                                                           |
| Story Back to feed                   | Preserve the route. RTL uses `Back to feed →`; LTR retains `← Back to feed`. Both normal and unavailable-story states follow direction.                                                                                                                                         |
| Story learning segments              | Retain the ordered card array and existing learned-ID logic. The row begins at the logical start edge, so the first card's segment is rightmost in RTL. Hooks are `story-learning-track` and `story-learning-segment`. This is learned progress, not an invented reading score. |
| Reader palettes                      | Recolor logical `borderStartColor`/`borderEndColor` alongside physical border colors, preserving the approved paper/white/dark palette contract.                                                                                                                                |
| Safe-area edges                      | Keep physical left/right device insets.                                                                                                                                                                                                                                         |
| Original art and scientific geometry | Keep motif coordinates, symmetric padding and diagram/time axes physical. Do not mirror an illustration merely because navigation direction changes.                                                                                                                            |
| Vertical reader gestures             | Keep ArrowUp/ArrowDown and vertical scroll meaning. No horizontal gesture or grading rule is introduced.                                                                                                                                                                        |

These are root's bounded technical choices for this audit. They add no translation or portable-library field. Existing source consent, discovery ranking, deliberate position writes, private reflection data and review schedules are unchanged.

The takeaway edge conversion is source-only evidence: `buildFeed` currently derives that value from the body's first sentence, and the feed suppresses it when already contained in the body. There is therefore no current app-rendered takeaway panel for a computed-border assertion. The test does not invent a consumer or duplicate prose to claim one.

## Verification and remaining evidence

Root ran the maintained RTL command: **6/6 pass** with Arabic and Hebrew browser-locale contexts, then restored the normal web build. The normal full Chromium suite passes **414/414**, all eight computed contrast cases pass separately, and the complete check passes 677 Node tests with strict types and zero-warning lint. Fresh iOS/Android JavaScript exports pass. See [validation](../validation.md#version-025-rtl-layout-audit) for exact receipts, build identities and the initial failed runs.

The dedicated cases establish real RTL context, mirrored tabs/dock, unchanged Next/Previous/settled vertical paging and private learning state, directional story links, logical learned segments, and the actual Stack Back icon/return destination after client navigation. They do not assert an unreachable takeaway border. A diagnostic trace showed that scrolling while the preceding Previous animation was at 79 pixels tested an unsettled state; waiting for its actual zero offset made the existing pager pass without a behavior change. The normal contrast fixture was updated for the intended chevron-free Next label.

Native OS restart, physical gestures, RTL accessibility speech and actual Arabic/Hebrew copy remain unverified. The English/Spanish navigation preview does not become a qualified RTL-language release through a successful layout test.
