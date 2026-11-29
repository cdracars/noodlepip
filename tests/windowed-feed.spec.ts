import { expect, test, type Page, type ElementHandle } from "@playwright/test";
import { ideas } from "../src/domain/catalog.ts";
import { writeFile } from "node:fs/promises";
import packageInfo from "../package.json";

// Characterizes the feed's existing window: only the active card and its two
// neighbours mount card content (src/ui/swipe-feed.tsx); other pages are empty
// shells. Failed-save retry is covered by feed.spec.ts ("a failed feed write…");
// recap assessments by recall-recap.spec.ts; video pausing by video.spec.ts.
// Not imported from those files, because importing a spec would register its tests here.

const advances = 100;
const titles = new Set(ideas.map((idea) => idea.title));

interface Sample {
  step: number;
  recap: boolean;
  mounted: number;
  videos: number;
}

function activeCard(page: Page) {
  return page.getByTestId("active-card");
}

async function activeTitle(page: Page): Promise<string> {
  return (
    await activeCard(page).getByRole("heading").first().innerText()
  ).trim();
}

/** Titles of every mounted card, including aria-hidden neighbours. */
async function mountedTitles(page: Page): Promise<string[]> {
  const texts = await page
    .getByRole("heading", { includeHidden: true })
    .evaluateAll((headings) =>
      headings.map((heading) => heading.textContent?.trim() ?? ""),
    );
  return texts.filter((text) => titles.has(text));
}

/** Waits for the pager to settle on a new card or the session recap. */
async function settle(
  page: Page,
  previous: string,
  onRecap: () => Promise<void>,
): Promise<{ recap: boolean; title: string }> {
  const recap = activeCard(page).getByText("Session recap", { exact: true });
  let state = "";
  await expect
    .poll(
      async () => {
        if (await recap.isVisible()) return (state = "recap");
        const title = await activeTitle(page).catch(() => "");
        return (state = title !== "" && title !== previous ? title : "");
      },
      { timeout: 15_000 },
    )
    .not.toBe("");
  if (state !== "recap") return { recap: false, title: state };

  await onRecap();
  // The recap's ordinary control continues the session with a new card.
  await activeCard(page)
    .getByRole("button", { name: "Continue exploring", exact: true })
    .click();
  await expect(recap).toHaveCount(0);
  const title = await activeTitle(page);
  expect(title).not.toBe(previous);
  return { recap: true, title };
}

/** Heap is observed for the record only. Chromium-only; no budget is asserted. */
async function heapUsed(page: Page): Promise<number | null> {
  try {
    const session = await page.context().newCDPSession(page);
    await session.send("HeapProfiler.collectGarbage");
    const { usedSize } = await session.send("Runtime.getHeapUsage");
    await session.detach();
    return usedSize;
  } catch {
    return null;
  }
}

test("the feed mounts at most three card views across 100 ordinary advances and recaps", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(240_000);
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await expect(activeCard(page).getByRole("heading").first()).toBeVisible();

  const heapStart = await heapUsed(page);
  const samples: Sample[] = [];
  const seen = new Set<string>();
  let current = await activeTitle(page);
  let mediaStarts = 0;
  let mediaRetirements = 0;
  seen.add(current);

  // Every stable state (card or recap) is observed before the next advance.
  const observe = async (step: number, recap: boolean) => {
    const mounted = await mountedTitles(page);
    const videos = await page.locator("video").count();
    samples.push({ step, recap, mounted: mounted.length, videos });
    expect(
      mounted.length,
      `mounted cards at advance ${step}`,
    ).toBeLessThanOrEqual(3);
    if (!recap)
      expect(mounted, `mounted titles at advance ${step}`).toContain(current);
    // Media is mounted only for the card on show.
    expect(videos, `video elements at advance ${step}`).toBeLessThanOrEqual(1);
    await expect(activeCard(page)).toHaveCount(1);
  };

  await observe(0, false);
  for (let step = 1; step <= advances; step++) {
    let retiringVideo: ElementHandle<SVGElement | HTMLElement> | null = null;
    const play = activeCard(page).getByRole("button", {
      name: "Play video",
      exact: true,
    });
    if (mediaStarts === 0 && (await play.isVisible())) {
      await play.click();
      await expect(page.locator("video")).toHaveCount(1);
      await expect(page.locator("video")).toHaveJSProperty("paused", false);
      retiringVideo = await page.locator("video").elementHandle();
      mediaStarts++;
    }
    await page.getByRole("button", { name: "Next idea", exact: true }).click();
    const result = await settle(page, current, () => observe(step, true));
    current = result.title;
    if (retiringVideo) {
      expect(await retiringVideo.evaluate((node) => node.isConnected)).toBe(
        false,
      );
      expect(
        await retiringVideo.evaluate(
          (node) => node instanceof HTMLVideoElement && node.paused,
        ),
      ).toBe(true);
      await retiringVideo.dispose();
      mediaRetirements++;
    }
    seen.add(current);
    await observe(step, false);
  }

  // Titles advance one card at a time and recaps add none. Mirrors the fixture
  // guard in perf-100-cards.spec.ts: no repeats within 100 advances.
  expect(seen.size).toBe(advances + 1);
  const recaps = samples.filter((sample) => sample.recap).length;
  expect(recaps).toBeGreaterThan(0);

  expect(mediaStarts).toBe(1);
  expect(mediaRetirements).toBe(1);
  const heapEnd = await heapUsed(page);
  const measurements = JSON.stringify(
    {
      fixture: {
        version: packageInfo.version,
        catalogCards: ideas.length,
        browser: browser.version(),
        viewport: page.viewportSize(),
      },
      advances,
      mediaStarts,
      mediaRetirements,
      distinctTitles: seen.size,
      recaps,
      maxMounted: Math.max(...samples.map((sample) => sample.mounted)),
      maxVideos: Math.max(...samples.map((sample) => sample.videos)),
      heapUsedBytes: { start: heapStart, end: heapEnd },
      samples,
    },
    null,
    2,
  );
  const reportPath = testInfo.outputPath("windowed-feed.json");
  await writeFile(reportPath, measurements, "utf8");
  await testInfo.attach("windowed-feed.json", {
    contentType: "application/json",
    path: reportPath,
  });
});
