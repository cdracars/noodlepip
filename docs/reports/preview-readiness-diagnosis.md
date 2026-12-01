# Why two browser checks failed

2026-12-01. Investigation baseline `b6ca323`, branch `work/final-40`.
**Test repairs only; no production behavior, rights gate or outcome count changes.**

## Preview: the test timed browser encoding as app response

[CI at 6087eb9](https://github.com/cdracars/noodlepip/actions/runs/46584226701)
failed on disabled Download after five seconds. The original receipt did not
capture Canvas state. Twenty normal local repetitions, twenty with 6× CPU
throttling and twenty focused Linux repetitions passed. Those passes did not
explain the original failure.

Playwright's installed worker hash includes `repeatEachIndex`, so
`--repeat-each` creates separate browser-worker lifetimes. A diagnostic loop
using thirty ordinary tests in one worker reproduced the disabled button twice
in two runs, once on its very first case. Browser reuse therefore was a useful
reproduction variation, not an established necessary cause.

The measured matching failure had:

| Observation at five seconds       | Result                       |
| --------------------------------- | ---------------------------- |
| Latest title-only option selected | Yes                          |
| App error alert                   | None                         |
| App status                        | Preparing                    |
| Real Canvas requests              | Two                          |
| Real results delivered            | First only: 244,320-byte PNG |

Keeping that failed page alive showed the second native callback return a valid
**105,152-byte PNG after 5,051.3 ms**. Download then became enabled. The first
encode took 12.7 ms. Thus this reproduced failure occurred while the external
encoder was still working; the test's five-second app-readiness deadline included
that work. This matches the original CI symptom, but does not prove that run's
exact internal browser scheduling.

The [HTML Standard's toBlob steps](https://html.spec.whatwg.org/multipage/canvas.html#dom-canvas-toblob)
describe parallel serialization followed by a queued callback. S067 specifies
selected content, attribution, text equivalent and consent, not a five-second
PNG performance target. No particular Chromium scheduler path is claimed.

The repaired test controls delivery of **both real Blobs**. It gives each native
encoding stage a bounded 15-second allowance, verifies that the retired first
preview remains unavailable while the second result is withheld, then delivers
the latest result. The app still has the normal five-second readiness assertion
after that delivery. Its forty-five-second overall cap covers both external
stages and the journey. It still checks exactly two captures, latest selected
text, an actual download and unchanged library bytes. No app timeout or encoder
implementation changed.

Two isolated production-code mutations confirm that these assertions remain
sensitive:

- Restoring the pre-coalescing UI from `2794f37` fails because the latest capture
  never starts, even after the original settles.
- Removing the retired-result guard fails because Download becomes enabled for
  the obsolete first image while the latest result is still withheld.

Mutant exports used separate ignored directories and port 4174. The real source
was restored byte for byte after each export; final source SHA-256 is
`41a1471a78f4dc516195ae9418dc613e2c7115aa0e2c629d9b2a8196617bb93e`.
No mutant replaced normal `dist` or the frozen phone preview.

## Pack import: an ambiguous heading was not a readiness signal

[CI at b6ca323](https://github.com/cdracars/noodlepip/actions/runs/46586754227)
passed the focused preview repetitions and the preview case in the full suite,
but failed pack import. Its global `Content packs` heading locator matched both
the navigator title and authored page heading. The failure was a strict-locator
ambiguity, not an install result.

The journey now waits for the actual **Choose content pack file** control to be
enabled, matching the existing history, language and removal fixtures. That is
also stronger storage readiness than merely seeing a title. File selection,
preview, install, persistence, reading, saving, learning and revision-pinned
recall assertions remain intact. No heading was hidden and no application UI
was changed.

## Verification and limits

- Corrected preview and full pack-install journey: **20/20** local repetitions.
- Corrected preview in one reused browser: **30/30** local cases.
- Both defective preview variants: fail at the intended public assertion.
- Strict typecheck, scoped zero-warning ESLint, formatting and diff checks pass.
- The temporary repeated CI step is removed; failure-only readiness diagnostics
  remain in the preview test.
- Full Linux [run 46589931449](https://github.com/cdracars/noodlepip/actions/runs/46589931449)
  at `50817417a6511160e82b27e47c3fa36e8807a9de` passed December 1,
  completing at 06:32:37 UTC: `npm run check`, **463 browser cases**, **6 RTL
  cases**, and web, iOS and Android JavaScript exports. This verifies the repaired
  assertions in the complete CI workflow; it does not establish bounded browser
  encoding latency or native device acceptance.

Receipts are under ignored `.expo/preview-latency.log`,
`preview-fixtures-green.log`, `preview-boundary-green.log` and
`preview-fixture-*-test.log`. These are browser/test observations, not physical
iPhone acceptance, an image-speed guarantee or new completed outcomes.
