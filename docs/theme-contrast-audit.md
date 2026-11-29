# Rendered contrast audit — S203

Prepared 2026-11-29 against checkpoint `59a9089` plus the current swarm changes. Root's fresh-export rerun of [theme-contrast.spec.ts](../tests/theme-contrast.spec.ts) is **8/8 GREEN**, with **37 actual rendered pairs** passing their applicable thresholds; log: `.expo/swarm5-audits.log`. The first run was six passes and two failures: insufficient input boundaries and a lab selector error. Root fixed the shared input style and the selector was corrected before the green run.

## Applicable guidance

The primary [WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/#contrast-minimum) requires normal text contrast of at least 4.5:1 and large text of at least 3:1. [W3C's explanation](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) defines large Roman text as 18 points regular or 14 points bold; this audit converts at 96 CSS pixels per 72 points: 24 CSS pixels regular, or 18⅔ pixels at weight 700 or greater. Computed ratios are compared without rounding. Inactive controls and decorative material are excluded from these assertions.

[Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) applies a 3:1 requirement to visual information needed to identify active controls and states. A labelled button does not automatically require a contrasting enclosing border. An editable input's author-styled boundary is sampled separately because its label or entered text alone does not identify the editing area's extent. The audit does not test every border as normal text.

These pages were opened and read on 2026-11-29. The Understanding pages explain the Recommendation; they are not a separate conformance standard.

## Actual surfaces and samples

| Journey      | Explicit rendered samples                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Feed         | Wordmark, active card title and body, topic/status label, enabled Next label on gold, Unseen label on the dark surface |
| Explore      | Large heading, muted search instructions, entered query on white, primary filter button label, Watch chip link         |
| Story        | Card heading, full prose, optional prompt, exact source citation, Share idea label                                     |
| Review       | Heading, recall prompt, entered answer, Reveal label, over-limit validation error                                      |
| Library      | Heading, eyebrow, entered collection name, enabled Create collection label                                             |
| Settings     | Heading, card heading, selected and unselected interest labels, saved-selection status                                 |
| Inputs       | Explore search, Review answer and Library collection-name borders against their actual adjacent surfaces               |
| Contrast lab | Result heading, pass/fail explanation, exact-color explanation and text-size control; specimen recorded separately     |

The fixture has one bundled public card saved and due for recall. It contains no personal ideas or reflections. The tests exercise real app routes and controls; they do not mount isolated components or compare every theme token with every other token.

Each test attaches `rendered-contrast-pairs` JSON and logs its named pairs. The record includes actual computed foreground/background, font size and weight, unrounded ratio and applicable minimum. Transparent background layers and foreground alpha are composited to an explicitly opaque ancestor. Ancestor opacity, filters, blend modes, background images, unsupported computed colors and missing opaque backgrounds cause an explicit audit error rather than a guessed pass. Hex labels are rounded only for display; luminance uses the unrounded composite channels.

## Observed browser results

Root's first run logged 33 rendered pairs: 30 text pairs passed their applicable thresholds, and all three sampled input boundaries failed. The green run records those pairs plus four lab explanation/control pairs. Rounded ratios below summarize the logged unrounded values; assertions use the latter.

| Surface                               | Pairs recorded | Green-run ratio range | Outcome                        |
| ------------------------------------- | -------------: | --------------------: | ------------------------------ |
| Feed                                  |              6 |            9.11–16.83 | Pass                           |
| Explore text and labels               |              5 |            5.40–11.67 | Pass                           |
| Story                                 |              5 |                 11.67 | Pass                           |
| Review                                |              5 |            7.33–11.67 | Pass                           |
| Library                               |              4 |            5.40–11.67 | Pass                           |
| Settings                              |              5 |            5.89–11.67 | Pass                           |
| Editable-input boundaries             |              3 |             3.76–4.10 | Pass after style fix           |
| Contrast-lab explanation and controls |              4 |            9.84–10.70 | Pass after selector correction |

The rendered common `ui.input` border was `#D6DDD1`: **1.2721891894269854:1 against Explore's paper `#F7F5ED`**, and **1.3886593969859777:1 against white on Review and Library**. These actual pairs established RED before root changed the shared style. Root added `colors.controlLine: "#6F8274"` and applied it to `ui.input.borderColor`, preserving the separate decorative line color. The same rendered samples now measure **3.7567144349352963:1 against paper** and **4.100645442691976:1 against white**, exceeding 3:1. The audit owner changed no source styles.

The failed lab journey could not find a button named exactly `Normal`; its actual accessible name is `Text size: Normal`. This was a selector mistake, not a contrast failure. The correction targets that control's visible `Normal` text. The existing lab explanation and low-contrast specimen assertions remain unchanged.

## Deliberate specimen and limits

The contrast lab deliberately displays `#777777` text on white: approximately 4.478:1. The test confirms that this specimen remains below 4.5 while the readable explanation identifies its colors and failed threshold. Its exclusion is a teaching-demo scope choice, not a blanket claim that intentionally inaccessible text is exempt from every WCAG text requirement.

This sample audit does not establish whole-app WCAG conformance. Hover, pressed and focused states, placeholder rendering, all error/recovery states, every topic accent, icons, meaningful diagrams, video pixels, user overrides and native platform colors are outside this bounded sample. Physical VoiceOver/TalkBack, device font rendering and high-contrast modes remain separate checks. Disabled controls are excluded rather than recolored to satisfy an inapplicable threshold.

Root verification command, after a coordinated web export:

```powershell
npx playwright test tests/theme-contrast.spec.ts --workers=1
```

The boundary failure and correction above are observed RED-to-GREEN evidence. The six already-passing text journeys are regression evidence, not six newly implemented accessibility features.
