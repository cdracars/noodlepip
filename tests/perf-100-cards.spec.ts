import { expect, test, type Page } from "@playwright/test";
import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import packageInfo from "../package.json";
import { ideas } from "../src/domain/catalog.ts";

export interface LongTaskEntry {
  duration: number;
  startTime: number;
}

export interface LoafEntry {
  duration: number;
  startTime: number;
}

export interface TransitionRecord {
  index: number;
  fromTitle: string;
  toTitle: string;
  recapEncountered: boolean;
  recapAction: "continue" | "refresh" | null;
  transitionLatencyMs: number;
  rafIntervalsCount: number;
  meanRafIntervalMs: number | null;
  longTasksCount: number;
  longAnimationFramesCount: number;
  success: boolean;
  error: string | null;
}

export interface PercentileStats {
  count: number;
  minMs: number;
  p50Ms: number;
  p90Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
  meanMs: number;
}

export interface PerfReport {
  schemaVersion: "1.0.0";
  task: "S211";
  title: "100-Card Navigation Benchmark";
  timestamp: string;
  fixture: {
    name: string;
    version: string;
    totalCatalogIdeas: number;
    feedFormat: string;
  };
  environment: {
    browser: string;
    browserVersion: string;
    userAgent: string;
    viewport: { width: number; height: number };
    platform: string;
    nodeVersion: string;
    apisSupported: {
      longtask: boolean;
      longAnimationFrame: boolean;
      requestAnimationFrame: boolean;
    };
  };
  summary: {
    totalTransitionsRequested: number;
    totalTransitionsCompleted: number;
    totalFailures: number;
    recapsEncountered: number;
    repeatSessionsTriggered: number;
    transitionLatency: PercentileStats;
    rafInterval: PercentileStats;
    longTasks: {
      totalDetected: number;
      transitionsWithLongTasks: number;
      maxDurationMs: number;
    };
    longAnimationFrames: {
      supported: boolean;
      totalDetected: number;
      transitionsWithLoaf: number;
      maxDurationMs: number;
    };
    notes: {
      latencyScope: string;
      rafScope: string;
      budgetPolicy: string;
    };
  };
  transitions: TransitionRecord[];
}

export function calculatePercentiles(values: number[]): PercentileStats {
  if (values.length === 0) {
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

  const getPercentile = (p: number): number => {
    if (n === 1) return sorted[0];
    const index = (p / 100) * (n - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  };

  const round = (num: number) => Math.round(num * 100) / 100;

  return {
    count: n,
    minMs: round(sorted[0]),
    p50Ms: round(getPercentile(50)),
    p90Ms: round(getPercentile(90)),
    p95Ms: round(getPercentile(95)),
    p99Ms: round(getPercentile(99)),
    maxMs: round(sorted[n - 1]),
    meanMs: round(sorted.reduce((acc, v) => acc + v, 0) / n),
  };
}

function activeCard(page: Page) {
  return page.getByTestId("active-card");
}

interface CollectorWindow {
  __perfCollector?: {
    start: () => void;
    getMetrics: () => {
      rafIntervals: number[];
      longTasks: LongTaskEntry[];
      longAnimationFrames: LoafEntry[];
    };
    supported: {
      longtask: boolean;
      loaf: boolean;
      raf: boolean;
    };
  };
}

export function buildReport(
  transitions: TransitionRecord[],
  targetTransitions: number,
  allRafIntervals: number[],
  allLongTasks: LongTaskEntry[],
  allLoafs: LoafEntry[],
  fixtureInfo: { version: string; totalCatalogIdeas: number },
  envInfo: {
    browser: string;
    browserVersion: string;
    userAgent: string;
    viewport: { width: number; height: number };
    apis: { longtask: boolean; loaf: boolean; raf: boolean };
  },
  recapsEncountered: number,
  repeatSessions: number,
): PerfReport {
  const completed = transitions.filter((t) => t.success);
  const failures = transitions.filter((t) => !t.success);
  const latencies = completed.map((t) => t.transitionLatencyMs);

  return {
    schemaVersion: "1.0.0",
    task: "S211",
    title: "100-Card Navigation Benchmark",
    timestamp: new Date().toISOString(),
    fixture: {
      name: "noodlepip-bundled-catalog",
      version: fixtureInfo.version,
      totalCatalogIdeas: fixtureInfo.totalCatalogIdeas,
      feedFormat: "all",
    },
    environment: {
      browser: envInfo.browser,
      browserVersion: envInfo.browserVersion,
      userAgent: envInfo.userAgent,
      viewport: envInfo.viewport,
      platform: process.platform,
      nodeVersion: process.version,
      apisSupported: {
        longtask: envInfo.apis.longtask,
        longAnimationFrame: envInfo.apis.loaf,
        requestAnimationFrame: envInfo.apis.raf,
      },
    },
    summary: {
      totalTransitionsRequested: targetTransitions,
      totalTransitionsCompleted: completed.length,
      totalFailures: failures.length,
      recapsEncountered,
      repeatSessionsTriggered: repeatSessions,
      transitionLatency: calculatePercentiles(latencies),
      rafInterval: calculatePercentiles(allRafIntervals),
      longTasks: {
        totalDetected: allLongTasks.length,
        transitionsWithLongTasks: transitions.filter(
          (t) => t.longTasksCount > 0,
        ).length,
        maxDurationMs:
          allLongTasks.length > 0
            ? Math.round(
                Math.max(...allLongTasks.map((t) => t.duration)) * 100,
              ) / 100
            : 0,
      },
      longAnimationFrames: {
        supported: envInfo.apis.loaf,
        totalDetected: allLoafs.length,
        transitionsWithLoaf: transitions.filter(
          (t) => t.longAnimationFramesCount > 0,
        ).length,
        maxDurationMs:
          allLoafs.length > 0
            ? Math.round(Math.max(...allLoafs.map((l) => l.duration)) * 100) /
              100
            : 0,
      },
      notes: {
        latencyScope:
          "Transition latency is wall-clock timing including Playwright orchestration, polling, action dispatch, and recap handling; not pure GPU/frame render cost.",
        rafScope:
          "rAF interval measures main-thread requestAnimationFrame callback timing; does not represent rendered GPU frame duration.",
        budgetPolicy:
          "No universal 16.6ms transition budget assumed; empirical baseline recorded.",
      },
    },
    transitions,
  };
}

test.describe("S211: 100-card navigation benchmark harness", () => {
  test("reproducible 100-card journey records card transition latency and rAF intervals", async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);

    const outputPath =
      process.env.PERF_REPORT_PATH || "test-results/perf-100-cards.json";

    // Read version dynamically from package.json
    const appVersion = packageInfo.version;
    const catalogCount = ideas.length;

    // Inject in-browser instrumentation
    await page.addInitScript(() => {
      interface WindowWithPerf {
        __perfCollector?: {
          rafIntervals: number[];
          lastRafTime: number;
          rafId: number | null;
          supported: { longtask: boolean; loaf: boolean; raf: boolean };
          start: () => void;
          getMetrics: () => {
            rafIntervals: number[];
            longTasks: LongTaskEntry[];
            longAnimationFrames: LoafEntry[];
          };
        };
      }

      const win = window as unknown as WindowWithPerf;
      const supported = {
        longtask: false,
        loaf: false,
        raf: typeof requestAnimationFrame !== "undefined",
      };

      const longTasks: LongTaskEntry[] = [];
      const longAnimationFrames: LoafEntry[] = [];

      if (typeof PerformanceObserver !== "undefined") {
        const types = PerformanceObserver.supportedEntryTypes || [];
        if (types.includes("longtask")) {
          supported.longtask = true;
          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                longTasks.push({
                  duration: entry.duration,
                  startTime: entry.startTime,
                });
              }
            }).observe({ entryTypes: ["longtask"] });
          } catch {
            // Guard against restricted observer environments
          }
        }
        if (types.includes("long-animation-frame")) {
          supported.loaf = true;
          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                longAnimationFrames.push({
                  duration: entry.duration,
                  startTime: entry.startTime,
                });
              }
            }).observe({
              type: "long-animation-frame",
              buffered: false,
            } as unknown as PerformanceObserverInit);
          } catch {
            // Guard against LoAF initialization failure
          }
        }
      }

      win.__perfCollector = {
        rafIntervals: [],
        lastRafTime: 0,
        rafId: null,
        supported,
        start() {
          this.rafIntervals = [];
          longTasks.length = 0;
          longAnimationFrames.length = 0;
          this.lastRafTime = 0;
          if (this.rafId !== null) cancelAnimationFrame(this.rafId);
          const loop = (time: number) => {
            const previous = this.lastRafTime;
            this.lastRafTime = time;
            // Only complete callback-to-callback intervals count. The first
            // callback after starting a sample is a partial interval.
            const delta = time - previous;
            if (previous !== 0 && Number.isFinite(delta) && delta > 0) {
              this.rafIntervals.push(delta);
            }
            this.rafId = requestAnimationFrame(loop);
          };
          if (supported.raf) {
            this.rafId = requestAnimationFrame(loop);
          }
        },
        getMetrics() {
          if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
          }
          const intervals = [...this.rafIntervals];
          const tasks = [...longTasks];
          const loafs = [...longAnimationFrames];
          this.rafIntervals = [];
          longTasks.length = 0;
          longAnimationFrames.length = 0;
          return {
            rafIntervals: intervals,
            longTasks: tasks,
            longAnimationFrames: loafs,
          };
        },
      };
    });

    await page.goto("/");

    // Await onboarding skip button if present on fresh context
    const skipButton = page.getByRole("button", {
      name: "Skip for now",
      exact: true,
    });
    try {
      await skipButton.waitFor({ state: "visible", timeout: 3000 });
      await skipButton.click();
    } catch {
      // Already onboarded or skip button not displayed
    }

    // Await initial active card
    await expect(activeCard(page)).toBeVisible({ timeout: 10_000 });
    let currentTitle = (
      await activeCard(page).getByRole("heading").first().innerText()
    ).trim();

    const targetTransitions = 100;
    const transitions: TransitionRecord[] = [];
    const allRafIntervals: number[] = [];
    const allLongTasks: LongTaskEntry[] = [];
    const allLoafs: LoafEntry[] = [];
    let recapsEncountered = 0;
    let repeatSessions = 0;

    const envData = await page.evaluate(() => {
      const win = window as unknown as CollectorWindow;
      return {
        userAgent: navigator.userAgent,
        apis: win.__perfCollector?.supported ?? {
          longtask: false,
          loaf: false,
          raf: false,
        },
      };
    });

    const envInfo = {
      browser: browser.browserType().name(),
      browserVersion: browser.version(),
      userAgent: envData.userAgent,
      viewport: page.viewportSize() ?? { width: 0, height: 0 },
      apis: envData.apis,
    };

    const fixtureInfo = {
      version: appVersion,
      totalCatalogIdeas: catalogCount,
    };

    // Execute 100 transitions
    for (let i = 1; i <= targetTransitions; i++) {
      const fromTitle = currentTitle;
      let toTitle = "";
      let recapHit = false;
      let recapAction: "continue" | "refresh" | null = null;
      let latencyMs = 0;
      let stepMetrics = {
        rafIntervals: [] as number[],
        longTasks: [] as LongTaskEntry[],
        longAnimationFrames: [] as LoafEntry[],
      };

      const startMark = performance.now();

      try {
        await page.evaluate(() => {
          const win = window as unknown as CollectorWindow;
          win.__perfCollector?.start();
        });

        const nextButton = page.getByRole("button", {
          name: "Next idea",
          exact: true,
        });
        await nextButton.click();

        const continueBtn = activeCard(page).getByRole("button", {
          name: "Continue exploring",
          exact: true,
        });
        const refreshBtn = activeCard(page).getByRole("button", {
          name: "Refresh feed",
          exact: true,
        });

        const deadline = Date.now() + 15_000;
        let settled = false;

        while (Date.now() < deadline && !settled) {
          const isContinueVisible = await continueBtn
            .isVisible()
            .catch(() => false);
          const isRefreshVisible = await refreshBtn
            .isVisible()
            .catch(() => false);
          const isRecapEyebrowVisible = await activeCard(page)
            .getByText("Session recap", { exact: true })
            .isVisible()
            .catch(() => false);

          if (isRecapEyebrowVisible) {
            recapHit = true;
            recapsEncountered++;

            if (isContinueVisible) {
              recapAction = "continue";
              await continueBtn.click();
            } else if (isRefreshVisible) {
              recapAction = "refresh";
              repeatSessions++;
              await refreshBtn.click();
            }

            await expect(
              activeCard(page).getByText("Session recap", { exact: true }),
            ).toHaveCount(0);
            await expect(activeCard(page)).toBeVisible({ timeout: 5000 });
            const heading = activeCard(page).getByRole("heading").first();
            const cand = (await heading.innerText().catch(() => "")).trim();
            if (cand && cand !== fromTitle) {
              toTitle = cand;
              settled = true;
            }
          } else {
            const cardVisible = await activeCard(page)
              .isVisible()
              .catch(() => false);
            if (cardVisible) {
              const heading = activeCard(page).getByRole("heading").first();
              const cand = (await heading.innerText().catch(() => "")).trim();
              if (cand && cand !== fromTitle) {
                toTitle = cand;
                settled = true;
              }
            }
          }

          if (!settled) {
            await page.waitForTimeout(16);
          }
        }

        if (!settled) {
          throw new Error(
            `Timeout advancing past card ${i} ("${fromTitle}") after 15000ms`,
          );
        }

        latencyMs = Math.round((performance.now() - startMark) * 100) / 100;

        stepMetrics = await page.evaluate(() => {
          const win = window as unknown as CollectorWindow;
          return (
            win.__perfCollector?.getMetrics() ?? {
              rafIntervals: [],
              longTasks: [],
              longAnimationFrames: [],
            }
          );
        });

        currentTitle = toTitle;

        allRafIntervals.push(...stepMetrics.rafIntervals);
        allLongTasks.push(...stepMetrics.longTasks);
        allLoafs.push(...stepMetrics.longAnimationFrames);

        const meanRaf =
          stepMetrics.rafIntervals.length > 0
            ? Math.round(
                (stepMetrics.rafIntervals.reduce((a, b) => a + b, 0) /
                  stepMetrics.rafIntervals.length) *
                  100,
              ) / 100
            : null;

        transitions.push({
          index: i,
          fromTitle,
          toTitle,
          recapEncountered: recapHit,
          recapAction,
          transitionLatencyMs: latencyMs,
          rafIntervalsCount: stepMetrics.rafIntervals.length,
          meanRafIntervalMs: meanRaf,
          longTasksCount: stepMetrics.longTasks.length,
          longAnimationFramesCount: stepMetrics.longAnimationFrames.length,
          success: true,
          error: null,
        });
      } catch (err) {
        // Stop on first failed transition, write partial report, and fail immediately
        const errorMsg = err instanceof Error ? err.message : String(err);
        latencyMs = Math.round((performance.now() - startMark) * 100) / 100;

        transitions.push({
          index: i,
          fromTitle,
          toTitle: toTitle || fromTitle,
          recapEncountered: recapHit,
          recapAction,
          transitionLatencyMs: latencyMs,
          rafIntervalsCount: 0,
          meanRafIntervalMs: null,
          longTasksCount: 0,
          longAnimationFramesCount: 0,
          success: false,
          error: errorMsg,
        });

        const partialReport = buildReport(
          transitions,
          targetTransitions,
          allRafIntervals,
          allLongTasks,
          allLoafs,
          fixtureInfo,
          envInfo,
          recapsEncountered,
          repeatSessions,
        );

        await mkdir(dirname(outputPath), { recursive: true });
        await writeFile(
          outputPath,
          JSON.stringify(partialReport, null, 2),
          "utf8",
        );

        throw new Error(
          `Transition ${i} failed. Partial benchmark report written to ${outputPath}. Reason: ${errorMsg}`,
        );
      }
    }

    // Write final complete report
    const report = buildReport(
      transitions,
      targetTransitions,
      allRafIntervals,
      allLongTasks,
      allLoafs,
      fixtureInfo,
      envInfo,
      recapsEncountered,
      repeatSessions,
    );

    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, JSON.stringify(report, null, 2), "utf8");

    expect(report.summary.totalTransitionsCompleted).toBe(targetTransitions);
    expect(repeatSessions).toBe(0);
    expect(
      new Set(transitions.flatMap((row) => [row.fromTitle, row.toTitle])).size,
    ).toBe(targetTransitions + 1);
    expect(report.summary.totalFailures).toBe(0);
  });
});
