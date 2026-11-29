# Subject illustration design brief

Status: design proposal for S113 and S114. Not an approval of any figure, and not a finished drawing.
Task: S111 (`docs/spec/swarm/content.md`, seam `research`). Owner of verified figures: S112.
Baseline: `59a9089`.

## 1. Decision summary

- Subject diagrams are **informative**. They carry specific, sourced facts that the story text refers to. They are not decoration.
- The existing `StoryArt` header motif stays **decorative**. It remains `aria-hidden` beside the heading.
- Each diagram ships with a **visible data list** that is its primary text equivalent. The drawing is `aria-hidden` and adds no information the list lacks.
- Every number in a drawing comes from one typed data object. The list and drawing share factual inputs; rendering and value agreement still need verification.
- No figure appears in a drawing until S112 records its primary-text location and retrieval date. Until then, the diagram shows labeled slots only.
- Two diagrams are planned: Snow's case comparison (S113) and Webb's wavelength coverage (S114). No tidal diagram is planned, even though S112 covers the tidal ratios.

## 2. Current state the design must fit

Read from the repository at `59a9089`:

| Item                                     | Where                                                                        | Relevance                                                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Eight topic kinds plus a `book` fallback | `src/domain/story-art-kind.ts` (`storyArtKinds`, `topicToArtKindMap`)        | Header art is already distinct per topic. Snow sits in the History topic and Webb in Science (`docs/discovery-content.md`).   |
| Motif descriptors and text labels        | `storyArtMotifDescriptors`, `buildStoryArtLabel`                             | Existing header labels describe the motif, not the facts.                                                                     |
| Header component                         | `src/ui/story-art.tsx`, `StoryArt`                                           | Decorative by default (`aria-hidden`, `no-hide-descendants`). An explicit `accessibilityLabel` switches it to `role="image"`. |
| Drawing primitives                       | `story-art.tsx` (absolute `View`s scaled by `sc(s, …)`)                      | Drawing uses plain React Native Views. No SVG library is declared in `package.json`.                                          |
| Palette and contrast                     | `buildPalette`, `evaluatePaletteContrast`, `computeContrastRatio`            | An existing contrast check to reuse for any new graphic.                                                                      |
| Reduced motion                           | `src/ui/swipe-feed.tsx`                                                      | An existing reduced-motion path. Diagrams should not need motion at all (see §7).                                             |
| Snow and Webb records                    | `docs/discovery-content.md`, `docs/check-content.md`, `src/domain/checks.ts` | These hold candidate numbers that S112 has not verified. This brief uses none of them.                                        |

Lesson applied: `.local/learning/private-live-dashboards.md` records that SVG `viewBox` scaling shrank chart labels, and that a page-overflow check alone missed it. So the phone rules in §7 measure label size in CSS pixels at each width, not only whether the page overflows.

## 3. Sources and rights

- Snow: John Snow, _On the Mode of Communication of Cholera_ (2nd ed., 1855), archive record `https://archive.org/details/b28985266`. The repository records the 1855 text as public domain in the US and UK. The record says the full OCR download timed out. S112 must therefore state exactly which copy it read (page images, OCR, or a named transcription). A transcription is not the primary text.
- Webb: NASA, _James Webb Space Telescope Fact Sheet_ (`https://science.nasa.gov/mission/webb/fact-sheet/`). The repository records that NASA artwork is not bundled and that NASA media rules still apply.
- No map, scan, photograph or third-party drawing is copied or redrawn. The Snow drawing is a schematic of the counts, not a redraw of his map.
- All drawing code, labels and captions are original. Source links are cited, not embedded.
- No third-party image or code is needed for this design. If S113 or S114 later wants a scanned image, that is a rights question for the owner, and it is not part of this brief.

## 4. Informative versus decorative

| Element                                              | Class               | Why                                        | Accessible treatment                                       |
| ---------------------------------------------------- | ------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| Snow bars or dots, labels and values                 | Informative         | Carries the case comparison                | Visible list is the text equivalent; drawing `aria-hidden` |
| Snow period label and denominator (`houses`)         | Informative         | Changes the meaning of the comparison      | Visible text, always shown                                 |
| Snow caption and citation                            | Informative         | Required to read the figures               | Visible text                                               |
| Webb band and axis ticks                             | Informative         | Carries the coverage claim                 | Visible list and caption; drawing `aria-hidden`            |
| Webb "what this omits" line                          | Informative         | Prevents over-reading an approximate chart | Visible text                                               |
| Existing `StoryArt` header motif                     | Decorative          | Topic identity only                        | `aria-hidden`, as now                                      |
| Gridlines beyond required ticks, rules, corner marks | Decorative          | Visual structure                           | `aria-hidden`                                              |
| Color differences between bars or bands              | Never the only code | Color alone fails for some readers         | Each bar or band is named in text                          |

Rule: a visual element is informative if removing it would remove a fact or a limit stated in the text. Anything else is decorative.

## 5. Diagram A: Snow case comparison (S113)

Intent: compare the period-specific rate of deaths per 10,000 houses between two water-supply groups, as Snow reported it. This is a schematic of Snow's counts, not his map.

### 5.1 Sketch (narrow layout, 320 CSS px)

Labels sit above each bar, not beside it, so long company names wrap instead of squeezing the bar.

```
[SNOW_TITLE]                                  <- caption, visible
Period: [SNOW_PERIOD]                         <- required label
Metric: [SNOW_METRIC_LABEL]                   <- wording confirmed against the text

Southwark and Vauxhall              [SV_RATE]
|##############################|              <- length = SV_RATE / max rate
Lambeth                             [LAM_RATE]
|###|                                         <- length = LAM_RATE / max rate
Denominator: houses, not people.              <- required label
Source: [SNOW_CITE], [SNOW_LOCATION], retrieved [DATE]
```

The `#` lengths are illustrative only. The real bar lengths are computed from the data object.

### 5.2 Text equivalent (visible; this is the primary equivalent)

```
Southwark and Vauxhall: [SV_HOUSES] houses, [SV_DEATHS] deaths, [SV_RATE] per 10,000 houses.
Lambeth: [LAM_HOUSES] houses, [LAM_DEATHS] deaths, [LAM_RATE] per 10,000 houses.
Period: [SNOW_PERIOD]. Denominator: houses. Source: [SNOW_CITE], [SNOW_LOCATION], retrieved [DATE].
```

### 5.3 Data slots and mapping requirements

Each slot is filled only from S112 output. Each row needs one primary-text location and one retrieval date.

| Slot                         | Meaning                             | Mapping requirement                                               |
| ---------------------------- | ----------------------------------- | ----------------------------------------------------------------- |
| `SNOW_TITLE`                 | Caption                             | Wording written by the owner; must not claim more than the period |
| `SNOW_PERIOD`                | Period the comparison covers        | Exact period as Snow states it, with the epidemic year            |
| `SNOW_METRIC_LABEL`          | What the rate counts                | Wording taken from the primary text                               |
| `SV_HOUSES`, `LAM_HOUSES`    | Houses supplied, per company        | One location each                                                 |
| `SV_DEATHS`, `LAM_DEATHS`    | Deaths, per company, for the period | One location each                                                 |
| `SV_RATE`, `LAM_RATE`        | Rate as Snow states it              | Verified against the stated text, not recomputed silently         |
| `SNOW_CITE`, `SNOW_LOCATION` | Edition and page or section         | Named copy (see §3)                                               |

Rule for S113: if a rate is recomputed from counts, the drawing must say so. Otherwise it plots the rate as printed.

### 5.4 Known pitfalls to carry into S113

- Snow's denominator is houses, not people. The label must say so in the drawing and the list.
- The comparison covers a specific period. A label that implies the whole epidemic is wrong.
- Snow's rate is not a claim that removing the pump handle alone ended the outbreak. The caption must not imply it.

## 6. Diagram B: Webb wavelength band (S114)

Intent: an approximate band chart of the wavelength range Webb covers, optionally beside visible light. It is labeled as approximate and is not a telescope image.

### 6.1 Sketch (narrow layout)

```
Wavelength, micrometers (log scale)
  0.1      0.3       1        3       10       30
  |--------|---------|--------|--------|--------|
  [VIS_LO ------ VIS_HI]        <- drawn only if S112 sources the band
           [WEB_LO ----------------------- WEB_HI]
  Webb coverage (approximate)
  Not shown: images, sensitivity, detectors, mirror, sunshield.
  Source: [WEBB_CITE], [WEBB_LOCATION], retrieved [DATE]
```

Tick positions are computed from `log10(λ)` over the chart domain. Each tick is labeled with its value. The axis domain and tick set are a routine root choice, as long as they cover every sourced value.

### 6.2 Text equivalent (visible)

```
Approximate band chart. Webb's stated wavelength coverage is [WEB_LO] to [WEB_HI] micrometers.
[If sourced: visible light is about [VIS_LO] to [VIS_HI] micrometers.]
This chart does not show images, sensitivity, detector details or mirror details.
Source: [WEBB_CITE], [WEBB_LOCATION], retrieved [DATE].
```

### 6.3 Data slots and mapping requirements

| Slot                         | Meaning                         | Mapping requirement                                                                                                  |
| ---------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `WEB_LO`, `WEB_HI`           | Stated coverage, in micrometers | Primary NASA page location and retrieval date                                                                        |
| `VIS_LO`, `VIS_HI`           | Visible band edges              | **No source is recorded yet.** If S112 cannot source them, the visible band is not drawn and the sentence is removed |
| `WEBB_CITE`, `WEBB_LOCATION` | Page and section                | One exact location                                                                                                   |

Rule for S114: if `VIS_LO` or `VIS_HI` is unverified, the chart still ships with Webb alone. It must not show an unsourced visible band.

## 7. Phone, reduced motion and text size

These rules apply to both diagrams. They take precedence over the sketches if they conflict.

- **Widths:** test at 320 and 390 CSS px, and also check 200 percent text size. The story page must have no horizontal scroll at either width.
- **Label size:** measure label text in CSS px on the rendered drawing at each width. Do not rely on page overflow alone (see §2).
- **Narrow fallback:** if a label cannot fit above its bar at 320 px with 200 percent text, the visible list replaces the drawing for that diagram. It must not shrink the text to fit.
- **Scaling:** draw from the measured container width, with a redraw on resize. Do not use a fixed-size canvas scaled down.
- **Reduced motion:** the diagrams have no animation. If a later change adds one, it must be off when the reduced-motion setting is on, reusing the existing check in `src/ui/swipe-feed.tsx`.
- **Contrast:** text needs at least 4.5:1 against its background. Non-text graphics (bars, band edges, axis lines) need at least 3:1 against the adjacent colour. Use `evaluatePaletteContrast` for each palette used. These are checks on the components, not a whole-image conformance claim.
- **Touch:** the diagrams take no input. Nothing in them should react to touch.

## 8. Implementation shape for S113 and S114

Recommendations, within the routine scope the root may choose. No new dependency is recommended.

- Draw with the same plain React Native `View` primitives `story-art.tsx` already uses. Do not add an SVG library in this work. The brief does not add one.
- Keep all numbers and labels in one typed object in `src/domain/subject-diagrams.ts`. The drawing and the visible list both read from it.
- Keep the drawing component `aria-hidden` beside the visible list. The list is the accessible content.
- Keep the existing `StoryArt` header unchanged.

Pipeline:

```mermaid
flowchart LR
  S112["S112 facts table<br/>value, primary location, retrieval date"] --> D["subject-diagrams.ts<br/>typed data object"]
  D --> L["Visible data list<br/>primary text equivalent"]
  D --> G["Drawn bars or band<br/>View primitives, aria-hidden"]
  L --> P["Story page"]
  G --> P
  H["StoryArt header<br/>decorative, aria-hidden"] --> P
```

Verification to run in S113 and S114, not now:

- A unit test that the visible list and the drawn values come from the same object, and that changing one count changes both.
- A unit test that a missing source location or retrieval date fails the diagram's data validation.
- Browser checks at 320 and 390 px, and at 200 percent text, for no horizontal scroll and readable label size.
- Contrast checks through `evaluatePaletteContrast` for each palette used.

## 9. Options considered and not chosen

- **Redrawing Snow's map or Broad Street map:** rejected. It risks copying a rights-bearing image, and the planned schematic does not need a map.
- **Pie or donut chart for Snow:** rejected. Two rates are better compared as bars on a shared scale.
- **Linear axis for Webb:** not chosen as the default. A linear axis from 0 to about 30 micrometers compresses the visible band into a sliver. A log axis keeps both readable. The root may still choose linear if it labels the scale.
- **Animated draw-in:** rejected for now. It adds motion with no informational gain.
- **Mermaid or chart library at runtime:** rejected. Mermaid is used in this document only, to show the data path.

## 10. Decisions for the root (routine, no user gate)

Taken from the brief without a user gate:

- Bars or dot strip for Snow (the brief prefers bars).
- Log or linear axis for Webb (the brief prefers log).
- Exact palette tokens, caption wording beyond the required slots, and tick values.
- Whether to show the visible-light band when it is sourced.

If S112 finds the Snow edition can only be read as a transcription, the root should decide whether that is acceptable for S113. The brief recommends a named primary copy and does not decide it for the owner.

## 11. Remaining fact dependencies

These must be closed by S112 before S113 or S114 can draw anything.

| Dependency                                         | Status                                                                                                    | What closes it                                             |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Snow: houses, deaths and rate for each company     | Unverified. Candidate values exist in `docs/discovery-content.md` and must not be copied without checking | Primary-text location in a named copy, plus retrieval date |
| Snow: exact period and epidemic year               | Unverified                                                                                                | Quoted period in the primary text                          |
| Snow: metric wording                               | Unverified                                                                                                | Wording confirmed against the text                         |
| Snow: which copy was read                          | Open. The OCR download timed out in an earlier check                                                      | S112 names the copy and says how it was read               |
| Webb: stated wavelength coverage (lower and upper) | Unverified. Candidate values exist in `docs/discovery-content.md` (fact sheet)                            | Live NASA page location and retrieval date                 |
| Visible-light band edges                           | No source recorded                                                                                        | Primary source, or the visible band is dropped             |
| Tidal ratios from Release A                        | In S112 scope; no diagram planned here                                                                    | Nothing needed for S113 or S114                            |

No figure in this brief is verified. Every value stays a labeled slot until S112 records it.

## 12. Files and scope

- This file is the only one created by S111: `docs/spec/subject-illustration-brief.md`.
- The task's manifest names `docs/content.md`. This brief uses the path assigned in the request, so the root should reconcile the two.
- No code, tests, builds, exports, dependencies, commits or pushes were part of this work.
- The working tree already had unrelated changes before this work (for example `docs/spec/swarm/progress.json`, `src/app/(tabs)/review.tsx` and two new test files). They were not touched.
