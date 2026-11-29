# Feed windowing (S212)

Status: verified characterization of the existing feed window against the v0.14 `fbd1871` web export. This adds regression evidence, not a new paging implementation.

## Current window

`src/ui/swipe-feed.tsx` renders one `Page` per feed entry, so the pager keeps its full geometry. Card content mounts only when `|position - index| <= 1`: the card on show and its two neighbours. Other pages are empty shells of the same height.

- **Accessibility:** each `Page` marks its non-active card `aria-hidden`, `accessibilityElementsHidden`, `no-hide-descendants`, and `inert` on web. Neighbours stay in the DOM but cannot be reached.
- **Media:** `LearningVideo` mounts only for the active card in the watch presentation, so at most one video element exists.
- **Failed writes:** saving the place, hiding an idea, marking learned and saving to collections each keep the card and offer a retry. These are already covered by `tests/feed.spec.ts` ("a failed feed write keeps the card, says so, and its retry saves" and the story save test). This spec does not repeat them.
- **Video pausing:** this journey starts one real original clip, verifies playback, then checks that moving away detaches and pauses it. Broader playback journeys remain in `tests/video.spec.ts`.

## What the new spec observes

`tests/windowed-feed.spec.ts` runs 100 Next-idea advances, continuing through recaps with the active card's "Continue exploring" control. The active card is scoped, so the global "Refresh feed" control is never matched, as in the S211 harness. After every stable state (card or recap) it asserts:

- at most three mounted card titles, counting aria-hidden neighbours (headings matched to catalog titles);
- the active title is among them, except on a recap;
- at most one `<video>` element;
- exactly one active card.

It also checks that 101 distinct titles appear across the run, and that at least one recap occurred.

Evidence is attached to the test as `windowed-feed.json`: per-step samples, maxima, distinct-title and recap counts, and Chromium `Runtime.getHeapUsage` before and after a forced collection. Heap values are recorded only. They carry no threshold.

## What this does not claim

- No memory budget, including the rejected 50 MB figure.
- No native process memory. That belongs to S215.
- No GPU, texture or image-cache release. Image cache bounding is S213.
- A single browser run is not a leak test.

## Observed result

Root ran the journey successfully after strengthening media and evidence checks:
100 advances, 101 distinct titles, 20 recaps, at most three mounted card contents,
at most one video, and one verified media start and retirement. Forced-GC heap
samples were 7,844,112 and 11,242,876 bytes in one run; these observations establish
neither a memory budget nor leak freedom.

The test writes `windowed-feed.json` to its Playwright output directory and attaches
that file. Root retained the coordinated report locally as
`.expo/swarm8-window-final-measurements.json`. The existing implementation passed;
this is characterization evidence, not a red-green feature cycle.

```powershell
npm run export:web
npx playwright test tests/windowed-feed.spec.ts
```

## Limits

- Titles are matched against catalog titles. A repeated title would fail the distinct-title check rather than pass silently.
- Heap sampling runs in Chromium only. Other engines record `null`.
- Recap handling uses "Continue exploring" only, so a recap that offers a different ordinary control would fail the run.
