# Interactive lesson provenance

Checked 2026-11-29. These three independently authored Noodlepip lessons, diagrams, model code and questions are original AI-assisted editorial work released under the repository's MIT license. The grant covers our contributions, not the linked third-party sites or their branding. No third-party illustrations, recordings, protected card text or unlicensed clone code was imported.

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
