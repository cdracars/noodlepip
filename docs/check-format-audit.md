# Authored check formatting audit

Observed 2026-11-29 against source baseline `06ff8bb`. This is S144: a read-only editorial warning report, not an automatic rewrite or a gate requiring the current catalog to have zero warnings.

## Result

The public rule inspected **80 authored checks** and returned **43 warnings across 35 checks**. Its `passed` value is `false`: editorial inspection is needed. A flag does not establish that an answer is wrong, that a reader can exploit it, or that a question must be changed. No check wording, keys or runtime behavior was changed.

| Cue                    | Warnings |
| ---------------------- | -------: |
| unique-longest         |       28 |
| unique-qualifier       |       15 |
| unique-terminal-period |        0 |

## Rules and limits

- `unique-longest`: the keyed option has strictly more Unicode code points after trimming edge whitespace than every alternative. Ties do not flag. This is character length, not word count, reading time or visual width.
- `unique-qualifier`: only the keyed option contains a case-insensitive English whole-word watchlist match: **may, might, could, can, sometimes, often, usually, generally, typically, approximately, roughly, reportedly, not necessarily, in some cases**. Whitespace may separate words in the two phrases. This is a lexical heuristic, not a determination that a claim is qualified. Negation, word sense and context can cause false positives; qualifications outside this small list are missed. It is not a multilingual detector.
- `unique-terminal-period`: after trimming trailing whitespace, only the keyed option ends in the literal `.` character. A period followed by a closing quote is outside this exact rule.

The rule **does not detect semantic answer leaks**: it cannot judge factual truth, plausible distractors, source support, grammatical compatibility with the stem, repeated wording, or unintended hints in explanations or surrounding UI. It does not replace source review, editorial judgment or real-reader testing. It assumes structurally validated check records; an answer key naming zero or several options raises an explicit error rather than returning a clean report.

## Review queue

Each row identifies the keyed option for a person to inspect. Preserve factual caveats and meaningful distinctions when reviewing: removing a qualification merely to silence a warning can make an answer false. Any wording change needs a separate reviewed edit with source support; this audit performs none.

| Check ID                          | Option ID | Cue              |
| --------------------------------- | --------- | ---------------- |
| check-darwin-domestic-pigeons     | a         | unique-longest   |
| check-darwin-struggle-existence   | b         | unique-longest   |
| check-darwin-struggle-existence   | b         | unique-qualifier |
| check-darwin-divergence-tree      | a         | unique-qualifier |
| check-epictetus-control-line      | c         | unique-qualifier |
| check-w3c-perceivable             | b         | unique-longest   |
| check-nasa-webb-dust              | c         | unique-qualifier |
| check-snow-broad-street-cluster   | a         | unique-longest   |
| check-snow-brewery-hampstead      | c         | unique-longest   |
| check-snow-brewery-hampstead      | c         | unique-qualifier |
| check-snow-grand-experiment       | b         | unique-longest   |
| check-snow-pump-handle-limit      | a         | unique-longest   |
| check-snow-pump-handle-limit      | a         | unique-qualifier |
| check-shelley-rainy-constraint    | c         | unique-longest   |
| check-shelley-blank-mornings      | b         | unique-longest   |
| check-shelley-blank-mornings      | b         | unique-qualifier |
| check-shelley-chaos-not-void      | a         | unique-longest   |
| check-shelley-waking-dream        | b         | unique-longest   |
| check-shelley-short-to-novel      | c         | unique-longest   |
| check-shelley-short-to-novel      | c         | unique-qualifier |
| check-a-seasons-distance          | b         | unique-longest   |
| check-a-seasons-flashlight        | c         | unique-longest   |
| check-a-tides-distance            | c         | unique-longest   |
| check-a-tides-lunar-day           | b         | unique-longest   |
| check-a-tides-coast-shape         | c         | unique-longest   |
| check-a-water-pores               | c         | unique-longest   |
| check-a-plates-echo               | b         | unique-longest   |
| check-a-plates-stripes            | c         | unique-longest   |
| check-a-climate-records           | b         | unique-qualifier |
| check-a-climate-stations          | c         | unique-longest   |
| check-b-wright-control-first      | a         | unique-qualifier |
| check-b-wright-december-flights   | a         | unique-longest   |
| check-b-fed51-unequal-branches    | c         | unique-longest   |
| check-b-fed51-unequal-branches    | c         | unique-qualifier |
| check-b-fed51-compound-republic   | b         | unique-longest   |
| check-b-fed51-extended-republic   | a         | unique-qualifier |
| check-b-dewey-reflective-thread   | c         | unique-longest   |
| check-b-dewey-concrete-familiar   | c         | unique-longest   |
| check-b-poe-single-sitting        | c         | unique-longest   |
| check-b-poe-single-sitting        | c         | unique-qualifier |
| check-b-webarch-safe-interactions | c         | unique-qualifier |
| check-b-webarch-orthogonal-errors | b         | unique-longest   |
| check-b-webarch-orthogonal-errors | b         | unique-qualifier |

## Reproduce and verify

Run from the repository root with its required Node version:

```powershell
node --test src/domain/check-format-audit.test.ts
node --input-type=module -e "import {checks} from './src/domain/checks.ts';import {auditCheckFormats} from './src/domain/check-format-audit.ts';console.log(JSON.stringify(auditCheckFormats(checks),null,2))"
```

The report command prints current warnings without writing check content. Re-run it after source changes; the table above is a dated snapshot, not a live claim. Source SHA-256 at report time:

| File                    | SHA-256                                                          |
| ----------------------- | ---------------------------------------------------------------- |
| src/domain/checks.ts    | bf67147fb11509635a5b11e52be2073ab3b97cf4a95186499b7d72091c33d14e |
| src/domain/release-a.ts | 298757957a3ee70017fef5e2ca15a8092abcd95582ac29ae1e2944d82b3c9a29 |
| src/domain/release-b.ts | e70fa26a1dc738b1ce2cb9172cacc33b65b11110792fd920045a1614bbe6d1ba |

The seven focused rule tests pass. Observed RED then GREEN cycles cover missing-module/unique-length, unique qualifier, unique terminal period and unresolved answer key; tie handling, combined cues, Unicode length and lexical boundaries were added as passing regression pins afterward. The constructed leak returns `passed: false` and names its check and option IDs; the test suite itself passes when that detection works. Current warnings are not asserted to be absent. No browser, native device, export, installation or full-suite validation was run for this bounded task.
