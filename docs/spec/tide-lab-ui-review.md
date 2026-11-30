# Tide lab UI review (S141, read-only)

Status: **AI-assisted, read-only source review, one reviewer.** Not human expert review. No learners, no measured comprehension. Nothing was built, run, exported or approved. Root owns fixes and any ship decision.

Baseline: `ec81cb9` plus uncommitted WIP. This file is the only new file written.

## Scope and checks

Read: `src/domain/tide-model.ts`, `src/domain/tide-lesson.ts`, `src/domain/activities.ts` (tide-lab entry), `src/ui/learning-activity.tsx` (`TidesLab`, `Prediction`, `Check`, `Choices`, `LearningActivity`), `src/ui/tide-diagram.tsx`, `tests/tide-lab.spec.ts`, `docs/spec/tide-lab-review.md`, `src/domain/release-a.ts` (story and provenance), and the Home lessons in `.local/learning/coding-workflows.md`.

Arithmetic, by reading: the test's expected indexes (1.5, 0.54, 1.6, 1.3) match `tideModel` and `toPrecision(2)`. The 177 figure matches the Sun-to-Moon attraction ratio, 27e6 / 390².

NOAA pages fetched by curl and grepped only, saved to the scratchpad. `tides05_lunarday` was not in the prior review. It confirms 24 h 50 min, 12 h 25 min and the same-direction explanation. `tides08_othereffects` confirms the wind and pressure paraphrases. No quotations are used here.

Not run: browser, server, Playwright, full suite, exports, git mutations, dependency changes, subagents.

## R1–R9 against the shipped UI

| Condition                                                | Status                                                                                                                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1, 177× gravity vs about-half tidal effect              | Met. Result copy states both. The parenthetical that explains the ratio is garbled (defect 3).                                                            |
| R2, idealized index, not water height or forecast        | Partial. "Not a water height, local tide, or forecast" is shown. "Not a spring/neap ratio for any coast" is not.                                          |
| R3, distance prediction                                  | Met by omission: no distance prediction exists. Explanation of the quarter widening is missing (defect 4).                                                |
| R4, diagram rules                                        | Mostly met: no bulges, text equivalent, "not to scale" label, `aria-hidden` on the canvas. The equatorial idealization is not labeled beside the diagram. |
| R5, two significant figures                              | Met. `toPrecision(2)`; no "2.7 times" claim.                                                                                                              |
| R6, no day, date, season or timing language in lab copy  | Met for lab copy. The linked story fails it (defect 1).                                                                                                   |
| R7, optional check                                       | Implemented with the keyed answer in the middle. See defect 8.                                                                                            |
| R8, journey at 320px with keyboard and unchanged storage | Code paths look right. Reset focus is unverified and likely broken (defect 2). Root's journey must confirm.                                               |
| R9, link story only after R1–R6 wording                  | **Not met.** The lab links the story now (defect 1).                                                                                                      |

## Defects, most important first

1. **Story link is premature (R9).** `story-release-a-tides` is linked from the lab. Its lunar-day paragraph says "noon tomorrow" and "near 12:50", and its season paragraph says "a week later" and "November". The NOAA facts behind them check out. The problem is the gate: R6 and R9 require this wording to be gone before linking. Fix the story or remove the link.

2. **Reset probably drops keyboard focus.** `LearningActivity` keys `ActivitySession` on a reset counter. That unmounts the focused "Reset activity" button and remounts the prediction view without moving focus. The test checks storage after reset, not focus. This matches the Home lesson on focus return across asynchronous UI states. Fix: after reset on web, focus the "Predict first" heading, as `Prediction` already does with `tabIndex={-1}`. Root's journey should assert focus.

3. **Garbled copy.** `TidesLab` line 715–716 reads "(390 cubed is about 59 million, dividing 27 million times the mass)". It is unparseable. Suggested: "27 million divided by 390 cubed (about 59 million) is about 0.46."

4. **Quarter widening is unexplained.** At quarter alignment the index is 0.54 at 1.00, 0.71 at 0.95 and 0.41 at 1.05. A nearer Moon widens the quarter index because the lunar term then exceeds the solar term. The copy only says the lunar contribution rises by about 17%. Add one sentence saying so.

5. **R2 wording gap.** The UI never says the index is not a spring or neap ratio for any coast. The label "Spring alignment: reinforced tidal force" also calls the index "force", while the model and limit describe an index. Align the terms.

6. **Diagram lacks its label.** The equatorial idealization appears only in the result copy, not beside the diagram. Add "equatorial plane, not to scale" to the diagram caption.

7. **Prediction promises a comparison it never shows.** The message says "Now compare it with the model." Nothing says whether the chosen prediction matched. Either show a one-line comparison or change the wording.

8. **Check audit is not on the shipped text.** The shipped option lengths are 47, 43 and 41, not the 43/47/42 in R7. `.expo/tide-check-audit.json` audits a fixture named `tide-lab-review`, not the shipped check. Rerun the lexical audit on the shipped text. The keyed option and the explanation share "reinforce", but only after answering. Lexical only; not a validity test.

## Nonblocking limits

- The "Moon" 9px label in a 20px node may spill past the circle. Not rendered here; check in the journey screenshot.
- The `Result` live region re-announces the whole block on each change. Verbose, not wrong.
- `toPrecision` can return exponential notation for out-of-range inputs. The UI offers only 0.95, 1 and 1.05, so this is domain-only.
- The check's "reinforces the lunar contribution" is slightly imprecise: the solar and lunar contributions reinforce each other.

## What is correct

- `tideModel` is the sum/difference of `(1/d)³` and `27e6/390³` at aligned and right-angle phases, which matches the equatorial semidiurnal derivation. The sum/difference step is this project's idealization, not a NOAA equation.
- Diagram angles are correct: new moon toward the Sun, full moon away, quarters at right angles.
- The lab writes no storage, and reset remounts state. Storage stays unchanged.
- `tideLessonCheck` is the single source for the check.

## Verdict

No approval or deployment action is taken here. Fix defects 1–3 and 2's focus behavior before the UI is treated as complete. Defects 4–8 are small. Root should verify focus-after-reset and 320px layout in the fresh journey. The file is uncommitted; root must back it up under the Home backup rule if it is kept.

## Root disposition and observed verification

The findings above record the reviewed implementation, before these fixes.

- Reset focus was reproduced by a failing browser assertion. The session shell and Reset button now stay mounted; only model state remounts. The same button retains keyboard focus after reset. The Tide and existing activity journeys pass.
- Division wording, quarter-distance explanation, index terminology, coastal-ratio limits, diagram idealization and explicit prediction comparison are corrected. Static explanatory prose is outside the changing result live region.
- Diagram labels now use 14px text outside the markers. Root inspected the rendered diagram at 320px; positions and labels remain legible, with no ocean bulges and an explicit schematic caption.
- Finding 1 is not accepted as a story-removal requirement. S141 requires the story link; R6 limits the timeless model's claims, while R9 requires verification of linked factual claims. The linked story separately teaches verified lunar-day and coastal context. Its dates are not model outputs or tide forecasts. The prior source review checked the relevant NOS pages.
- Finding 8 misidentifies the audit input. Root generated the fixture directly from the shipped `tideLessonCheck` export; `tide-lab-review` is only its synthetic story label. Actual option lengths are 47, 43 and 41, with the key in the middle and zero lexical flags. The earlier planning-length shorthand was inaccurate. The audit does not validate semantics or learning effectiveness.

The focused fresh-export run passes 13 cases, including the Tide reset-focus assertion, existing activity regressions, pasted-text flows and source-variety explanation. Full coordinated results are recorded in [validation](../../validation.md). No physical-device, human-expert or learner-effectiveness acceptance is claimed.
