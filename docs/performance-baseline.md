# 100-card navigation baseline (S211)

This harness measures the real exported web feed. It is a browser benchmark, not a native performance result or a universal responsiveness budget.

## Run

Export the current source, then run this separately from other browser suites for a baseline:

```powershell
npm run export:web
$env:PERF_REPORT_PATH = '.expo/perf-100-cards.json'
npx playwright test tests/perf-100-cards.spec.ts
node scripts/measure-perf.mjs .expo/perf-100-cards.json
node scripts/measure-perf.mjs --json .expo/perf-100-cards.json
```

The default report path is `test-results/perf-100-cards.json`; subsequent Playwright runs may clear that directory. Use the ignored `.expo` path to retain local evidence. The reader command also accepts `--markdown` or stdin `-`. It does not launch the app or create synthetic benchmark results.

The fixture is a fresh context with onboarding skipped and all bundled formats. Catalog size, package version, browser version and actual viewport are recorded. It drives Next idea and the active recap's Continue exploring controls. Current 116-card data supports 100 advances through 101 distinct titles without refreshing. Assertions guard that fixture assumption; repeated titles or a smaller future catalog require an explicit fixture revision.

## Metrics and limits

- **Transition latency:** Node wall time around the real click, awaited card change and any recap. Includes Playwright dispatch, polling and orchestration; not pure render time.
- **rAF interval:** complete callback-to-callback intervals in the browser. The partial first interval is excluded; finite positive intervals are retained even above one second. This is scheduling cadence, not GPU presentation or display scanout.
- **Long tasks and long animation frames:** separate supported PerformanceObserver entry types. Only entries delivered during the sampling window are observed; zero is not proof that no slow presentation occurred.
- **Failures:** stop at the first failed transition, retain the partial report, then fail. This avoids losing all results to repeated timeouts.

The [Long Tasks document](https://www.w3.org/TR/longtasks-1/) is a discontinued draft as of October 2026; [Long Animation Frames](https://w3c.github.io/long-animation-frames/) is an editor's draft. These references explain the different entry types, not universal browser support. The harness feature-detects what the tested engine exposes.

Quantiles use linear interpolation between sorted samples. No 16.6ms card-transition target is imposed. Thresholds require representative repeated measurements and device evidence. Keep transition latency separate from frame cadence.

## Integration corrections

The first attempted run did not load because Playwright's module mode rejected `import.meta`; the harness now imports package metadata normally. The first runnable draft passed but reported 101 refreshes: it mistook the header Refresh feed action for a recap. That sample is invalid as a sequential-navigation baseline. Root scoped controls to the active recap and added zero-refresh and distinct-title guards.

The corrected standalone sample on Windows, Node 24.19.0, Chromium 159.0.8154.6 at 390x844 completed 100 advances with 20 recaps, zero refreshes and zero failures. Its wall-latency median was 66.04ms and p95 126.95ms. This sample predates the partial-first-rAF exclusion, so its rAF statistics are superseded by the final recorded run in [validation](validation.md). Local receipts: `.expo/swarm7-perf-corrected.log` and `.expo/swarm7-perf-100-cards-validated.json`.

## Native procedure still pending

Use the public lesson fixture to identify a signed build, device, OS, text size and motion preference. Traverse the same 101 cards with normal session controls, recording failures and observed timings through an appropriate platform profiler. Preserve raw traces and distinguish animation cadence, UI-thread work, memory and interaction latency. No native profiling command, physical-device result or memory budget has been validated by this task.
