#!/usr/bin/env node
/**
 * scripts/measure-perf.mjs
 *
 * Performance measurement and baseline analysis CLI for S211.
 * Consumes JSON reports produced by tests/perf-100-cards.spec.ts.
 *
 * Distinguishes card transition latency (wall-clock time including orchestration/recap)
 * from rAF intervals (main-thread callback timing) and observes long tasks / LoAF separately.
 * Enforces NO invented 16.6ms universal transition budget.
 */

import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";

export function calculatePercentiles(values) {
  if (!values || values.length === 0) {
    return {
      count: 0,
      minMs: 0,
      p50Ms: 0,
      p90Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      maxMs: 0,
      meanMs: 0,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;

  const getPercentile = (p) => {
    if (n === 1) return sorted[0];
    const index = (p / 100) * (n - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  };

  const minMs = sorted[0];
  const maxMs = sorted[n - 1];
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const meanMs = sum / n;

  const round = (num) => Math.round(num * 100) / 100;

  return {
    count: n,
    minMs: round(minMs),
    p50Ms: round(getPercentile(50)),
    p90Ms: round(getPercentile(90)),
    p95Ms: round(getPercentile(95)),
    p99Ms: round(getPercentile(99)),
    maxMs: round(maxMs),
    meanMs: round(meanMs),
  };
}

export function parseAndAnalyzeReport(rawJson) {
  let data;
  try {
    data = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
  } catch (err) {
    throw new Error(`Failed to parse benchmark JSON report: ${err.message}`);
  }

  if (!data || data.task !== "S211" || !Array.isArray(data.transitions)) {
    throw new Error(
      "Invalid benchmark report: Expected S211 report schema with transitions array.",
    );
  }

  const transitions = data.transitions;
  for (const row of transitions) {
    if (
      !row ||
      typeof row.success !== "boolean" ||
      !Number.isFinite(row.transitionLatencyMs) ||
      row.transitionLatencyMs < 0
    ) {
      throw new Error(
        "Invalid benchmark transition: expected success boolean and finite non-negative latency.",
      );
    }
  }
  const completed = transitions.filter((t) => t.success);
  const failures = transitions.filter((t) => !t.success);

  const latencies = completed.map((t) => t.transitionLatencyMs);
  const latencyStats = calculatePercentiles(latencies);

  return {
    fixture: data.fixture || {},
    environment: data.environment || {},
    summary: data.summary || {},
    counts: {
      totalRequested:
        data.summary?.totalTransitionsRequested ?? transitions.length,
      completed: completed.length,
      failures: failures.length,
      recapsEncountered:
        data.summary?.recapsEncountered ??
        transitions.filter((t) => t.recapEncountered).length,
      repeatSessionsTriggered: data.summary?.repeatSessionsTriggered ?? 0,
    },
    transitionLatency: latencyStats,
    rafInterval: data.summary?.rafInterval || calculatePercentiles([]),
    longTasks: data.summary?.longTasks || {
      totalDetected: 0,
      transitionsWithLongTasks: 0,
      maxDurationMs: 0,
    },
    longAnimationFrames: data.summary?.longAnimationFrames || {
      supported: false,
      totalDetected: 0,
      transitionsWithLoaf: 0,
      maxDurationMs: 0,
    },
    notes: data.summary?.notes || {
      latencyScope:
        "Transition latency is wall-clock timing including Playwright orchestration, polling, action dispatch, and recap handling; not pure GPU/frame render cost.",
      rafScope:
        "rAF interval measures main-thread requestAnimationFrame callback timing; does not represent rendered GPU frame duration.",
      budgetPolicy:
        "No universal 16.6ms transition budget assumed; empirical baseline recorded.",
    },
  };
}

export function formatTextReport(analysis) {
  const {
    fixture,
    environment,
    counts,
    transitionLatency,
    rafInterval,
    longTasks,
    longAnimationFrames,
    notes,
  } = analysis;

  const lines = [];
  lines.push("===============================================================");
  lines.push("           NOODLEPIP 100-CARD NAVIGATION BENCHMARK (S211)      ");
  lines.push("===============================================================");
  lines.push("");
  lines.push("1. FIXTURE & ENVIRONMENT");
  lines.push(
    `   - Fixture:         ${fixture.name || "unknown"} (v${fixture.version || "?"}, ${fixture.totalCatalogIdeas ?? "?"} catalog ideas)`,
  );
  lines.push(
    `   - Browser:         ${environment.browser || "unknown"} ${environment.browserVersion || ""}`.trim(),
  );
  lines.push(
    `   - Viewport:        ${environment.viewport ? `${environment.viewport.width}x${environment.viewport.height}` : "unknown"}`,
  );
  lines.push(
    `   - Platform / Node: ${environment.platform || process.platform} / ${environment.nodeVersion || process.version}`,
  );
  lines.push("");
  lines.push("2. EXECUTION SUMMARY");
  lines.push(
    `   - Transitions:     ${counts.completed} / ${counts.totalRequested} completed`,
  );
  lines.push(`   - Failures:        ${counts.failures}`);
  lines.push(`   - 5-Card Recaps:   ${counts.recapsEncountered}`);
  lines.push(`   - Repeat Sessions: ${counts.repeatSessionsTriggered}`);
  lines.push("");
  lines.push("3. TRANSITION LATENCY (Wall-clock interaction time, ms)");
  lines.push(`   * Note: ${notes.latencyScope}`);
  lines.push(`   - Count:           ${transitionLatency.count}`);
  lines.push(`   - Min:             ${transitionLatency.minMs.toFixed(2)} ms`);
  lines.push(`   - p50 (Median):    ${transitionLatency.p50Ms.toFixed(2)} ms`);
  lines.push(`   - p90:             ${transitionLatency.p90Ms.toFixed(2)} ms`);
  lines.push(`   - p95:             ${transitionLatency.p95Ms.toFixed(2)} ms`);
  lines.push(`   - p99:             ${transitionLatency.p99Ms.toFixed(2)} ms`);
  lines.push(`   - Max:             ${transitionLatency.maxMs.toFixed(2)} ms`);
  lines.push(`   - Mean:            ${transitionLatency.meanMs.toFixed(2)} ms`);
  lines.push("");
  lines.push("4. rAF INTERVAL (Main-thread requestAnimationFrame timing, ms)");
  lines.push(`   * Note: ${notes.rafScope}`);
  lines.push(`   - Callback Samples: ${rafInterval.count}`);
  if (rafInterval.count > 0) {
    lines.push(`   - Min:             ${rafInterval.minMs.toFixed(2)} ms`);
    lines.push(`   - p50 (Median):    ${rafInterval.p50Ms.toFixed(2)} ms`);
    lines.push(`   - p90:             ${rafInterval.p90Ms.toFixed(2)} ms`);
    lines.push(`   - p95:             ${rafInterval.p95Ms.toFixed(2)} ms`);
    lines.push(`   - p99:             ${rafInterval.p99Ms.toFixed(2)} ms`);
    lines.push(`   - Max:             ${rafInterval.maxMs.toFixed(2)} ms`);
    lines.push(`   - Mean:            ${rafInterval.meanMs.toFixed(2)} ms`);
  }
  lines.push("");
  lines.push("5. MAIN-THREAD LONG TASKS & ANIMATION FRAMES (>50ms)");
  lines.push(
    `   - Long Tasks (>50ms):      ${longTasks.totalDetected} detected across ${longTasks.transitionsWithLongTasks} transitions (max: ${longTasks.maxDurationMs} ms)`,
  );
  lines.push(
    `   - Long Anim Frames (LoAF): ${longAnimationFrames.supported ? `${longAnimationFrames.totalDetected} detected (max: ${longAnimationFrames.maxDurationMs} ms)` : "API unsupported in browser"}`,
  );
  lines.push("");
  lines.push("6. BUDGET POLICY");
  lines.push(`   * ${notes.budgetPolicy}`);
  lines.push("===============================================================");
  return lines.join("\n");
}

export function formatMarkdownReport(analysis) {
  const {
    fixture,
    environment,
    counts,
    transitionLatency,
    rafInterval,
    longTasks,
    longAnimationFrames,
    notes,
  } = analysis;

  const lines = [];
  lines.push("## Noodlepip 100-Card Navigation Benchmark Report (S211)");
  lines.push("");
  lines.push("### Fixture & Environment");
  lines.push(
    `- **Fixture**: ${fixture.name || "unknown"} (v${fixture.version || "?"}, ${fixture.totalCatalogIdeas ?? "?"} catalog ideas)`,
  );
  lines.push(
    `- **Browser**: ${environment.browser || "unknown"} ${environment.browserVersion || ""} (${environment.viewport ? `${environment.viewport.width}x${environment.viewport.height}` : ""})`,
  );
  lines.push(
    `- **Platform / Node**: ${environment.platform || process.platform} / ${environment.nodeVersion || process.version}`,
  );
  lines.push("");
  lines.push("### Measured Percentiles");
  lines.push("");
  lines.push(
    "| Metric | Samples | Min (ms) | p50 (ms) | p90 (ms) | p95 (ms) | p99 (ms) | Max (ms) | Mean (ms) |",
  );
  lines.push(
    "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
  );
  lines.push(
    `| **Transition Latency** (wall-clock) | ${transitionLatency.count} | ${transitionLatency.minMs.toFixed(2)} | ${transitionLatency.p50Ms.toFixed(2)} | ${transitionLatency.p90Ms.toFixed(2)} | ${transitionLatency.p95Ms.toFixed(2)} | ${transitionLatency.p99Ms.toFixed(2)} | ${transitionLatency.maxMs.toFixed(2)} | ${transitionLatency.meanMs.toFixed(2)} |`,
  );
  if (rafInterval.count > 0) {
    lines.push(
      `| **rAF Interval** (callback cadence) | ${rafInterval.count} | ${rafInterval.minMs.toFixed(2)} | ${rafInterval.p50Ms.toFixed(2)} | ${rafInterval.p90Ms.toFixed(2)} | ${rafInterval.p95Ms.toFixed(2)} | ${rafInterval.p99Ms.toFixed(2)} | ${rafInterval.maxMs.toFixed(2)} | ${rafInterval.meanMs.toFixed(2)} |`,
    );
  }
  lines.push("");
  lines.push("### Execution Details");
  lines.push(
    `- **Completed Transitions**: ${counts.completed} / ${counts.totalRequested}`,
  );
  lines.push(`- **Failures**: ${counts.failures}`);
  lines.push(`- **5-Card Recaps Encountered**: ${counts.recapsEncountered}`);
  lines.push(`- **Long Tasks (>50ms)**: ${longTasks.totalDetected}`);
  lines.push(
    `- **Long Animation Frames (LoAF)**: ${longAnimationFrames.supported ? longAnimationFrames.totalDetected : "unsupported"}`,
  );
  lines.push(`- **Latency Scope**: ${notes.latencyScope}`);
  lines.push(`- **rAF Scope**: ${notes.rafScope}`);
  lines.push(`- **Budget Policy**: ${notes.budgetPolicy}`);
  return lines.join("\n");
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Usage: node scripts/measure-perf.mjs [options] [path/to/report.json]

Options:
  --help, -h               Show this documentation
  --json                   Output structured JSON analysis to stdout
  --markdown               Output formatted Markdown table report
  
Arguments:
  [path/to/report.json]     Path to JSON report (defaults to test-results/perf-100-cards.json).
                           Pass '-' to read report from stdin.

Methodology:
  Distinguishes transition latency (wall-clock user navigation time including test
  orchestration and recap handling) from rAF intervals (main-thread requestAnimationFrame
  timing). Observes long tasks (>50ms) and long animation frames separately.
  No universal 16.6ms transition budget is assumed.
`);
    process.exit(0);
  }

  const isJson = args.includes("--json");
  const isMarkdown = args.includes("--markdown");
  const positional = args.filter(
    (a) => a === "-" || (!a.startsWith("--") && !a.startsWith("-")),
  );
  const inputTarget = positional[0] || "test-results/perf-100-cards.json";

  let rawContent;
  if (inputTarget === "-") {
    const chunks = [];
    for await (const chunk of process.stdin) {
      chunks.push(chunk);
    }
    rawContent = Buffer.concat(chunks).toString("utf8");
  } else {
    try {
      rawContent = await readFile(inputTarget, "utf8");
    } catch (err) {
      console.error(
        `Error reading performance report at "${inputTarget}": ${err.message}`,
      );
      console.error("Run the Playwright benchmark first.");
      process.exit(1);
    }
  }

  const analysis = parseAndAnalyzeReport(rawContent);

  if (isJson) {
    console.log(JSON.stringify(analysis, null, 2));
  } else if (isMarkdown) {
    console.log(formatMarkdownReport(analysis));
  } else {
    console.log(formatTextReport(analysis));
  }
}

if (
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"))
) {
  main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
}
