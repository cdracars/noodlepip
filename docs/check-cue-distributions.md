# Check cue distributions

Read-only report of where each comprehension check's keyed answer sits, how often
it is the longest or shortest option, and which checks trip the existing format
heuristics. It supports human editorial review. It is not a learning-validity
measure and does not change any check.

Snapshot: catalog at baseline `0846add`, reported 2026-11-29.

## Run it

```sh
node scripts/report-check-cues.mjs            # human-readable report
node scripts/report-check-cues.mjs --json     # stable JSON for manual comparison
node scripts/report-check-cues.mjs --fixture <file.json> [--json]
```

- Reads `src/domain/stories.ts`, `checks.ts` and `catalog.ts` through Node 24's
  built-in `.ts` import. It writes nothing, makes no network requests and
  changes no content.
- Node may print a `MODULE_TYPELESS_PACKAGE_JSON` notice on stderr. It is
  harmless and comes from importing the `.ts` sources.
- `--fixture` replaces the catalog with a JSON file of the same analysis, for
  tests or constructed cases. Shape: `{ "stories": [{ "id", "title"?, "kind"?,
"ideaIds": [...] }], "checks": [{ "id", "ideaId", "options": [{ "id", "label" }],
"correctOptionId" }] }`.
- Exit codes: `0` success; `1` invalid or unreadable fixture, or a check whose
  answer key does not identify exactly one option (the error names the check);
  `2` usage error.

## Definitions

- **Keyed slot** — the option ID of a check's correct answer (`a`, `b`, `c`).
  Slot counts are per story, across that story's linked checks.
- **Coverage** — `full`: every idea in the story has a check; `fragment`: some
  but not all ideas have checks; `none`: no linked checks, including a story
  with no ideas. Coverage is per story. The report uses "fragment" only in this
  sense. (Interpretation: this is the reading taken for "fragments/full checks";
  no other meaning of "fragment" is established in the repository.)
- **Longest / shortest** — the keyed option's trimmed code-point length compared
  with the other options. `unique` means the keyed option alone holds the
  extreme; `tied` means another option has the same length, reported explicitly.
  A check whose options all match in length counts only as `allEqual`. Otherwise
  it is `middle`.
- **Flagged cue** — a finding from the existing `auditCheckFormats` heuristics:
  `unique-longest`, `unique-qualifier` (a lexical hedge word unique to the keyed
  option) or `unique-terminal-period`. Flags are for human review; they are not
  factual, semantic or learning validation, and an unflagged check may still leak
  its answer.
- **Percentages** are `null` (shown `n/a`) when the denominator is zero; none
  divide by zero.
- **Source** — the `file:line` where the check's ID or authored slug is defined,
  searched in `checks.ts`, `release-a.ts`, `release-b.ts` and `discovery-content.ts`.
  The idea ID is not searched, because it also names the card, which would point
  reviewers at the wrong line. `null` means not located.

## Current catalog snapshot

**Totals:** 22 stories, 116 ideas, 80 checks, 0 orphan checks.
**Coverage:** 16 full stories, 0 fragment stories, 6 zero-check stories.
**Keyed slots across checks:** a 27, b 27, c 26.
**Extremes across checks:** longest unique 28, longest tied 0, shortest unique 24,
shortest tied 1, all-equal 1, middle 26 (sums to 80).
**Flagged:** 35 of 80 checks. Cues: `unique-longest` 28, `unique-qualifier` 15,
`unique-terminal-period` 0.

Zero-check stories (all original Noodlepip cards, not sourced checks):
`story-original-attention-1`, `story-original-attention-2`,
`story-original-learning-1`, `story-original-learning-2`,
`story-original-decisions-1`, `story-original-decisions-2`.

### Per story

| Story                                | Coverage | Checks / ideas | Keyed a / b / c | Longest unique / tied | Shortest unique / tied | All-equal / middle | Flagged checks |
| ------------------------------------ | -------- | -------------- | --------------- | --------------------- | ---------------------- | ------------------ | -------------- |
| `story-darwin-origin-of-species`     | full     | 5 / 5 (100%)   | 2 / 2 / 1       | 2 / 0                 | 0 / 0                  | 0 / 3              | 3 (60%)        |
| `story-epictetus-enchiridion`        | full     | 5 / 5 (100%)   | 2 / 1 / 2       | 0 / 0                 | 2 / 0                  | 0 / 3              | 1 (20%)        |
| `story-w3c-accessibility-principles` | full     | 5 / 5 (100%)   | 1 / 2 / 2       | 1 / 0                 | 3 / 0                  | 0 / 1              | 1 (20%)        |
| `story-nasa-webb-infrared`           | full     | 5 / 5 (100%)   | 2 / 1 / 2       | 0 / 0                 | 3 / 0                  | 0 / 2              | 1 (20%)        |
| `story-snow-cholera-1854`            | full     | 5 / 5 (100%)   | 2 / 2 / 1       | 4 / 0                 | 0 / 0                  | 0 / 1              | 4 (80%)        |
| `story-shelley-frankenstein-1831`    | full     | 5 / 5 (100%)   | 1 / 2 / 2       | 5 / 0                 | 0 / 0                  | 0 / 0              | 5 (100%)       |
| `story-release-a-seasons`            | full     | 5 / 5 (100%)   | 2 / 2 / 1       | 2 / 0                 | 1 / 0                  | 0 / 2              | 2 (40%)        |
| `story-release-a-tides`              | full     | 5 / 5 (100%)   | 2 / 1 / 2       | 3 / 0                 | 2 / 0                  | 0 / 0              | 3 (60%)        |
| `story-release-a-groundwater`        | full     | 5 / 5 (100%)   | 1 / 2 / 2       | 1 / 0                 | 2 / 0                  | 0 / 2              | 1 (20%)        |
| `story-release-a-plate-tectonics`    | full     | 5 / 5 (100%)   | 2 / 2 / 1       | 2 / 0                 | 2 / 0                  | 0 / 1              | 2 (40%)        |
| `story-release-a-weather-climate`    | full     | 5 / 5 (100%)   | 2 / 1 / 2       | 1 / 0                 | 1 / 1                  | 0 / 2              | 2 (40%)        |
| `story-release-b-wright-flyer`       | full     | 5 / 5 (100%)   | 2 / 1 / 2       | 1 / 0                 | 1 / 0                  | 1 / 2              | 2 (40%)        |
| `story-release-b-federalist-51`      | full     | 5 / 5 (100%)   | 2 / 2 / 1       | 2 / 0                 | 1 / 0                  | 0 / 2              | 3 (60%)        |
| `story-release-b-dewey-how-we-think` | full     | 5 / 5 (100%)   | 1 / 2 / 2       | 2 / 0                 | 1 / 0                  | 0 / 2              | 2 (40%)        |
| `story-release-b-poe-composition`    | full     | 5 / 5 (100%)   | 1 / 2 / 2       | 1 / 0                 | 4 / 0                  | 0 / 0              | 1 (20%)        |
| `story-release-b-w3c-webarch`        | full     | 5 / 5 (100%)   | 2 / 2 / 1       | 1 / 0                 | 1 / 0                  | 0 / 3              | 2 (40%)        |
| `story-original-attention-1`         | none     | 0 / 6 (0%)     | 0 / 0 / 0       | 0 / 0                 | 0 / 0                  | 0 / 0              | 0 (n/a)        |
| `story-original-attention-2`         | none     | 0 / 6 (0%)     | 0 / 0 / 0       | 0 / 0                 | 0 / 0                  | 0 / 0              | 0 (n/a)        |
| `story-original-learning-1`          | none     | 0 / 6 (0%)     | 0 / 0 / 0       | 0 / 0                 | 0 / 0                  | 0 / 0              | 0 (n/a)        |
| `story-original-learning-2`          | none     | 0 / 6 (0%)     | 0 / 0 / 0       | 0 / 0                 | 0 / 0                  | 0 / 0              | 0 (n/a)        |
| `story-original-decisions-1`         | none     | 0 / 6 (0%)     | 0 / 0 / 0       | 0 / 0                 | 0 / 0                  | 0 / 0              | 0 (n/a)        |
| `story-original-decisions-2`         | none     | 0 / 6 (0%)     | 0 / 0 / 0       | 0 / 0                 | 0 / 0                  | 0 / 0              | 0 (n/a)        |

### Flagged checks for human review

Each line gives the exact check ID, its cues and the local source line.

- `check-darwin-domestic-pigeons` — unique-longest — `src/domain/checks.ts:66`
- `check-darwin-struggle-existence` — unique-longest, unique-qualifier — `src/domain/checks.ts:98`
- `check-darwin-divergence-tree` — unique-qualifier — `src/domain/checks.ts:124`
- `check-epictetus-control-line` — unique-qualifier — `src/domain/checks.ts:150`
- `check-w3c-perceivable` — unique-longest — `src/domain/checks.ts:215`
- `check-nasa-webb-dust` — unique-qualifier — `src/domain/checks.ts:299`
- `check-snow-broad-street-cluster` — unique-longest — `src/domain/checks.ts:372`
- `check-snow-brewery-hampstead` — unique-longest, unique-qualifier — `src/domain/checks.ts:385`
- `check-snow-grand-experiment` — unique-longest — `src/domain/checks.ts:398`
- `check-snow-pump-handle-limit` — unique-longest, unique-qualifier — `src/domain/checks.ts:411`
- `check-shelley-rainy-constraint` — unique-longest — `src/domain/checks.ts:424`
- `check-shelley-blank-mornings` — unique-longest, unique-qualifier — `src/domain/checks.ts:437`
- `check-shelley-chaos-not-void` — unique-longest — `src/domain/checks.ts:450`
- `check-shelley-waking-dream` — unique-longest — `src/domain/checks.ts:463`
- `check-shelley-short-to-novel` — unique-longest, unique-qualifier — `src/domain/checks.ts:476`
- `check-a-seasons-distance` — unique-longest — `src/domain/release-a.ts:353`
- `check-a-seasons-flashlight` — unique-longest — `src/domain/release-a.ts:381`
- `check-a-tides-distance` — unique-longest — `src/domain/release-a.ts:423`
- `check-a-tides-lunar-day` — unique-longest — `src/domain/release-a.ts:437`
- `check-a-tides-coast-shape` — unique-longest — `src/domain/release-a.ts:465`
- `check-a-water-pores` — unique-longest — `src/domain/release-a.ts:507`
- `check-a-plates-echo` — unique-longest — `src/domain/release-a.ts:563`
- `check-a-plates-stripes` — unique-longest — `src/domain/release-a.ts:591`
- `check-a-climate-records` — unique-qualifier — `src/domain/release-a.ts:661`
- `check-a-climate-stations` — unique-longest — `src/domain/release-a.ts:675`
- `check-b-wright-control-first` — unique-qualifier — `src/domain/release-b.ts:334`
- `check-b-wright-december-flights` — unique-longest — `src/domain/release-b.ts:427`
- `check-b-fed51-unequal-branches` — unique-longest, unique-qualifier — `src/domain/release-b.ts:555`
- `check-b-fed51-compound-republic` — unique-longest — `src/domain/release-b.ts:586`
- `check-b-fed51-extended-republic` — unique-qualifier — `src/domain/release-b.ts:616`
- `check-b-dewey-reflective-thread` — unique-longest — `src/domain/release-b.ts:649`
- `check-b-dewey-concrete-familiar` — unique-longest — `src/domain/release-b.ts:740`
- `check-b-poe-single-sitting` — unique-longest, unique-qualifier — `src/domain/release-b.ts:835`
- `check-b-webarch-safe-interactions` — unique-qualifier — `src/domain/release-b.ts:1020`
- `check-b-webarch-orthogonal-errors` — unique-longest, unique-qualifier — `src/domain/release-b.ts:1082`

## Limits

- Flags and length counts are lexical and formatting heuristics. They do not
  measure comprehension, instructional quality or answer leakage by meaning.
  Reader testing and subject review remain separate work.
- "Fragment" coverage is defined above. The current catalog has none, so the
  fragment column is empty.
- Zero-check stories are the six original cards. The sourced stories are all full.
- Source lines come from text search. They were checked for the current catalog:
  all 35 flagged checks resolve to a line containing their own ID or authored
  slug. A future rename can make a line stale or leave it `null`; rerun the report.
- The JSON output is stable for a given catalog. It is for manual comparison,
  not a runtime API.

## Verification

- Fixture and public-CLI tests (9 cases) were written first and run against the
  absent script: RED, failing with `MODULE_NOT_FOUND`. After the script was added:
  GREEN, 9 of 9. Covered: uneven, neutral, missing and zero-idea fixtures,
  malformed key, usage and missing-file exits, byte-stable JSON, the live
  22/116/80 catalog, and the human-output limit text. The tests drive the CLI as
  a process and mock nothing internal. They live in a session scratch directory,
  not in the repository, so they are not committed.
- `eslint scripts/report-check-cues.mjs --max-warnings 0`: passes.
- `prettier --check scripts/report-check-cues.mjs`: passes after `--write`.

## Scope

Added only `scripts/report-check-cues.mjs` and this document. No check, story,
manifest or other file was changed. `docs/check-content.md` is not updated here;
its manifest entry is for the root reconciliation.
