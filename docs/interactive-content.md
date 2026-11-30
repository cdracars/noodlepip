# Interactive lesson provenance

Checked 2026-11-29. These independently authored Noodlepip lessons, diagrams, model code and questions are original AI-assisted editorial work released under the repository's MIT license. The grant covers our contributions, not the linked third-party sites or their branding. No third-party illustrations, recordings, protected card text or unlicensed clone code was imported.

Each lesson lets a learner predict or skip prediction, change parameters, inspect an explained result, answer an optional open-book check and reset. It saves no answers, awards no XP, changes no review schedule and does not mark its idea learned. State is discarded on leaving/reset. These are proposed Noodlepip learning tools; they do not establish Deepstash simulation parity or learning outcomes.

## Selection lab

- Stable ID: `selection-lab`; linked idea: `discovery-darwin-natural-selection`.
- Conceptual source: [Darwin, On the Origin of Species, first edition, chapter IV](https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1), also documented in the existing [discovery provenance](discovery-content.md).
- Our arithmetic expectation model starts with 100 organisms. Dark survivors equal starting dark count multiplied by dark survival probability; light survivors are calculated separately. The surviving dark share uses the surviving total as denominator. A zero-survivor case has no defined share.
- The lesson demonstrates differential survival and changed proportions. It explicitly omits reproduction, inheritance, mutation, chance, environmental change and population prediction. We do not attribute this formula to Darwin or present one survival round as a complete model of evolution. The authored check rejects both intentional trait change and a universally superior trait.

## Redshift lab

- Stable ID: `redshift-lab`; linked idea: `discovery-nasa-webb-redshift`.
- Primary sources: [NASA Webb FAQs](https://science.nasa.gov/mission/webb/faqs-full/) and [NASA JPL, Math of the Expanding Universe](https://www.jpl.nasa.gov/edu/resources/lesson-plan/math-of-the-expanding-universe/).
- Rule: observed wavelength equals emitted wavelength multiplied by `(1 + z)`. The NASA FAQ explains the doubled/tripled wavelength meaning of redshifts one/two. Inputs and output are in micrometers. The authored check uses an emitted 0.50 µm at `z = 3`, giving 2.00 µm.
- The static dot-wave diagram is schematic. The lesson does not infer distance, cosmic age, brightness or telescope-image appearance. It describes longer wavelengths becoming infrared without rendering an alleged photograph or precise spectrum.

## Contrast lab

- Stable ID: `contrast-lab`; linked idea: `discovery-w3c-perceivable`.
- Primary source: [W3C WCAG 2.2 Understanding SC 1.4.3, Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), especially the definitions and rounding note.
- Our implementation uses six-digit sRGB colors, linearizes channels with the `0.04045` threshold, weights relative luminance by `0.2126`, `0.7152`, `0.0722`, then divides the lighter luminance plus `0.05` by the darker plus `0.05`. The normal-text comparison uses the unrounded value and the `4.5:1` threshold.
- Black/white gives `21:1`; `#777777`/white is about `4.48:1` and fails this threshold. Large text and other exceptions are not evaluated. A passing pair is not a claim of whole-page accessibility. Only the deliberately labeled demonstration text may have poor contrast; controls/readouts use the app's regular colors.

## Verification and limits

Six domain tests exercise known mathematical examples, invalid input rejection, identity lookup, zero survivors, the gray threshold and contrast symmetry. Five behaviors were developed through observed red/green cycles; the final boundary regression passed existing behavior. Three real app journeys are supplied for the parent-coordinated production run, covering changed outputs, authored explanations, reset and no learning side effects. At this writing those browser journeys have not been run by this contributor. Native touch, VoiceOver and instructional effectiveness remain unverified.

## Next-lab decision: tides (S139)

On 2026-11-29 Cody selected **Tides: Sun-Moon alignment** in the explicit next-lab question, accepting the recommended second-agent primary-source check. Groundwater and sampling variability were not selected.

Review before this lab ships: a second agent checks source fidelity, the model's worked cases and limitations, and whether prediction/change/result wording teaches the stated comparison. Record that as AI-assisted instructional review, not human expert certification or measured reader comprehension. A lab without that review cannot claim learning value; this review itself does not establish learning gains.

The bounded preview compares four canonical phase alignments: new/full (aligned) and first/third quarter (right angle), with an optional relative lunar-distance comparison. Reference lunar forcing is 1; solar forcing is derived from NOAA's rounded 27-million mass ratio and 390 distance ratio. The output is a relative tide-generating index, not meters, dates, local timing or a coastal forecast. It omits coastlines, depth, friction, orbital inclination and weather. Diagrams are original schematics, not copied NOAA art.

Root refinement of S140: replace the earlier unspecified day-count simulation with explicit alignments. An invented calendar or period is unnecessary for Cody's selected comparison. Only the two canonical alignment cases are modeled; continuous intermediate-angle or elapsed-day predictions are not implied.

Primary text directly read by root on 2026-11-29: [NOS cause](https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html), paragraphs beginning Tidal forces and Our sun (inverse cube; 27 million; 390), and [NOS variations](https://oceanservice.noaa.gov/education/tutorial_tides/tides06_variations.html), first three paragraphs (aligned spring, right-angle neap and distance influence). The source's ratios are rounded; our derived arithmetic is not a precise measured constant. The second-agent check remains required before integration is called complete.

### Tides model review evidence

The five public rules tests passed after observed missing-module, distance, full-phase, invalid-distance and invalid-phase failures. See [the second-agent review](spec/tide-lab-review.md). Root applied its model naming and idealization fixes; screen/copy/diagram checks remain required before S141 is complete. The reference solar fraction is derived from rounded NOS inputs, not a precise observation. UI controls will use 0.95, 1 and 1.05 relative lunar distances; other mathematical distances are hypothetical.

Root independently read [tidal cycle patterns](https://oceanservice.noaa.gov/education/tutorial_tides/tides07_cycles.html) and [other tidal influences](https://oceanservice.noaa.gov/education/tutorial_tides/tides08_othereffects.html), supporting the linked Release A coast/weather discussion. The local optional lab question is in `src/domain/tide-lesson.ts`; a fixture run of `report-check-cues.mjs` gives one middle-length key and zero flagged lexical/format cues (`.expo/tide-check-audit.json`). This is a shortcut screen, not factual, semantic or comprehension validation. It is separate from the catalog's 80 scheduled checks.

## Tides lab implementation (0.18)

`tide-lab` attaches to `discovery-a-tides-spring-neap`. The original model and static diagram compare four canonical alignments and relative lunar distances 0.95, 1 and 1.05. Lunar contribution is `(1/d)^3`; the solar reference uses NOAA's rounded 27 million mass and 390 distance ratios. Aligned contributions add; quarter contributions differ in an explicitly equatorial, zero-declination idealization. This sum/difference model is authored here, not quoted as a NOAA equation.

The UI reports an index to about two significant figures, explains the Sun's much stronger overall gravitational pull, and excludes coastal heights, timing and forecasts. The diagram has no ocean bulges; visible descriptions accompany its hidden schematic drawing. Prediction is optional, comparisons are explicit, and reset preserves keyboard focus. Neither exploration nor the local open-book check writes learning or review state. The check is separate from the 80 scheduled catalog questions.

Source/model and implemented-screen reviews are retained in [model review](spec/tide-lab-review.md) and [UI review with root dispositions](spec/tide-lab-ui-review.md). They are AI-assisted reviews, not human expert approval or evidence of improved comprehension. The fixture for the lexical check audit imports the shipped `tideLessonCheck` directly: option lengths 47/43/41, middle keyed option, zero heuristic flags. Those heuristics do not establish question validity.
