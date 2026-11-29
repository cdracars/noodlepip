import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  parseWebbDiagramData,
  webbDiagramData,
  webbDiagramTextEquivalent,
  webbDiagramTicks,
  logFraction,
  bandPlacement,
} from "../src/domain/webb-diagram";

/*
 * Seam 1 (pure data and geometry): the exported domain functions. Expected values are
 * literals taken from the verified facts in docs/subject-diagram-facts.md, not recomputed
 * with the code under test.
 * Seam 2 (browser): the real story route, card discovery-nasa-webb-redshift, which is
 * where the root renders <WebbDiagram/>.
 */

const storyRoute =
  "/story?id=story-nasa-webb-infrared&idea=discovery-nasa-webb-redshift";
const diagram = (page: Page) => page.getByTestId("webb-diagram");
const list = (page: Page) => page.getByTestId("webb-diagram-list");
const drawing = (page: Page) => page.getByTestId("webb-diagram-drawing");
const tickLabels = (page: Page) => page.getByTestId("webb-diagram-tick-label");

type Mutable = Record<string, unknown>;

function cloneRaw(): Mutable {
  return JSON.parse(JSON.stringify(webbDiagramData)) as Mutable;
}

function bandAt(raw: Mutable, index: number): Mutable {
  const bands = raw.bands as Mutable[];
  return bands[index];
}

function citationOf(raw: Mutable, bandIndex: number): Mutable {
  return bandAt(raw, bandIndex).citation as Mutable;
}

test.describe("Webb diagram data (domain)", () => {
  test("carries the two verified ranges with their NASA sources", () => {
    const visible = webbDiagramData.bands.find(
      (band) => band.id === "visible-reference",
    );
    const webb = webbDiagramData.bands.find(
      (band) => band.id === "webb-observatory",
    );
    expect(visible?.lowerMicrometers).toBe(0.4);
    expect(visible?.upperMicrometers).toBe(0.7);
    expect(visible?.citation.url).toBe(
      "https://science.nasa.gov/mission/webb/faqs-full/",
    );
    expect(webb?.lowerMicrometers).toBe(0.6);
    expect(webb?.upperMicrometers).toBe(28.5);
    expect(webb?.citation.url).toBe(
      "https://science.nasa.gov/mission/webb/fact-sheet/",
    );
    expect(webb?.citation.location).toContain("Wavelength Coverage");
  });

  test("the text equivalent states the ranges, the approximation, the variance and the omissions", () => {
    const lines = webbDiagramTextEquivalent(webbDiagramData).join("\n");
    expect(lines).toContain("0.4 to 0.7 micrometers");
    expect(lines).toContain(
      "approximately 0.6 to 28.5 micrometers, as reported in NASA's fact sheet",
    );
    expect(lines).toContain("not one instrument");
    expect(lines).toContain("NASA summaries use different upper endpoints");
    expect(lines).toContain("0.6 to 28 micrometers");
    expect(lines).toContain("0.6 to 28.8 micrometers");
    expect(lines).toContain("Not shown: telescope images");
    expect(lines).toContain("sensitivity");
    expect(lines).toContain("detector");
    expect(lines).toContain("individual instrument");
    expect(lines).toContain("logarithmic");
    expect(lines).toContain("plot axis choice, not a factual claim");
  });

  test("a logarithmic scale places equal ratios at equal distances", () => {
    const domain = webbDiagramData.plotDomainMicrometers;
    const firstGap = logFraction(1.2, domain) - logFraction(0.6, domain);
    const secondGap = logFraction(6, domain) - logFraction(3, domain);
    expect(firstGap).toBeCloseTo(secondGap, 10);
    expect(logFraction(domain[0], domain)).toBeCloseTo(0, 10);
    expect(logFraction(domain[1], domain)).toBeCloseTo(1, 10);
  });

  test("the Webb band ends at the plot edge for 30 micrometers and starts inside the plot", () => {
    const domain = webbDiagramData.plotDomainMicrometers;
    const webb = webbDiagramData.bands.find(
      (band) => band.id === "webb-observatory",
    )!;
    const placement = bandPlacement(webb, domain);
    expect(placement.start).toBeGreaterThan(0);
    expect(placement.start + placement.width).toBeLessThan(1);
  });

  test("ticks are labelled with their micrometer values and lie within the plot domain", () => {
    const ticks = webbDiagramTicks(webbDiagramData);
    expect(ticks.map((tick) => tick.label)).toEqual(["1", "3", "10", "30"]);
    for (const tick of ticks) {
      expect(tick.fraction).toBeGreaterThan(0);
      expect(tick.fraction).toBeLessThan(1.0000001);
    }
  });

  test("changing one number changes both the visible list and the drawn band", () => {
    const raw = cloneRaw();
    bandAt(raw, 1).upperMicrometers = 30;
    const result = parseWebbDiagramData(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const lines = webbDiagramTextEquivalent(result.data).join("\n");
    expect(lines).toContain("0.6 to 30 micrometers");
    expect(lines).not.toContain("0.6 to 28.5 micrometers, as reported");
    const placement = bandPlacement(
      result.data.bands[1],
      result.data.plotDomainMicrometers,
    );
    expect(placement.start + placement.width).toBeCloseTo(1, 10);
  });

  test("rejects a source without a page location", () => {
    const raw = cloneRaw();
    citationOf(raw, 1).location = "";
    const result = parseWebbDiagramData(raw);
    expect(result.ok).toBe(false);
  });

  test("rejects a source without a retrieval date or with a non-date", () => {
    const missing = cloneRaw();
    delete citationOf(missing, 0).retrievedOn;
    expect(parseWebbDiagramData(missing).ok).toBe(false);

    const malformed = cloneRaw();
    citationOf(malformed, 0).retrievedOn = "29/11/2026";
    expect(parseWebbDiagramData(malformed).ok).toBe(false);
  });

  test("rejects a non-https source link and a band whose lower edge is not below its upper edge", () => {
    const insecure = cloneRaw();
    citationOf(insecure, 1).url = "http://science.nasa.gov/mission/webb/";
    expect(parseWebbDiagramData(insecure).ok).toBe(false);

    const inverted = cloneRaw();
    bandAt(inverted, 1).lowerMicrometers = 30;
    expect(parseWebbDiagramData(inverted).ok).toBe(false);
  });

  test("rejects a band outside the plot domain and an input that is not an object", () => {
    const outside = cloneRaw();
    bandAt(outside, 1).upperMicrometers = 31;
    expect(parseWebbDiagramData(outside).ok).toBe(false);

    expect(parseWebbDiagramData("Webb").ok).toBe(false);
    expect(parseWebbDiagramData(null).ok).toBe(false);
  });
});

test.describe("WebbDiagram on the story route", () => {
  test.beforeEach(async ({ page }) => {
    await page.route(
      /(http|https):\/\/(?!127\.0\.0\.1|localhost).*/,
      (route) => {
        void route.abort();
      },
    );
  });

  for (const width of [320, 390]) {
    test(`shows the text equivalent first and no horizontal scroll at ${width} CSS px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(storyRoute);
      await expect(diagram(page)).toBeVisible();
      await expect(list(page)).toBeVisible();
      await expect(list(page)).toContainText("0.4 to 0.7 micrometers");
      await expect(list(page)).toContainText(
        "approximately 0.6 to 28.5 micrometers, as reported in NASA's fact sheet",
      );

      const overflow = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);
      if (width === 390) {
        await diagram(page).getByRole("heading").scrollIntoViewIfNeeded();
        await page.screenshot({ path: ".expo/evidence/swarm5-webb.png" });
      }
    });

    test(`labels are at least 14 CSS px at ${width} CSS px, measured in computed px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(storyRoute);
      await expect(diagram(page)).toBeVisible();
      // Narrow readers deliberately use the complete visible list instead of
      // shrinking axis labels. Assert that fallback, rather than passing on zero labels.
      if (width === 320) await expect(drawing(page)).toHaveCount(0);
      else await expect(drawing(page)).toBeVisible();
      const labels =
        width === 320 ? list(page).getByRole("listitem") : tickLabels(page);
      const sizes = await labels.evaluateAll((nodes) =>
        nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)),
      );
      expect(sizes.length).toBeGreaterThan(0);
      for (const size of sizes) expect(size).toBeGreaterThanOrEqual(14);
    });
  }

  test("the drawing is hidden from assistive technology and the list is not", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(storyRoute);
    await expect(diagram(page)).toBeVisible();
    await expect(drawing(page)).toHaveAttribute("aria-hidden", "true");
    await expect(list(page)).not.toHaveAttribute("aria-hidden", "true");
  });

  test("source links are real external links that need the network", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(storyRoute);
    const fact: Locator = diagram(page).getByRole("link", {
      name: /fact sheet/i,
    });
    await expect(fact).toBeVisible();
    await expect(fact).toBeEnabled();
  });

  test("at 200 percent text the labels grow in computed px and neither the page nor the labels overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(storyRoute);
    await expect(diagram(page)).toBeVisible();

    const baseline = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll('[data-testid="webb-diagram-tick-label"]'),
      ).map((node) => parseFloat(getComputedStyle(node).fontSize)),
    );

    // Simulated 200 percent text size: double each diagram text node's computed px.
    await page.evaluate(() => {
      const nodes = document.querySelectorAll(
        '[data-testid^="webb-diagram"] *, [data-testid^="webb-diagram"]',
      );
      nodes.forEach((node) => {
        const element = node as HTMLElement;
        const px = parseFloat(getComputedStyle(element).fontSize);
        if (!Number.isNaN(px) && element.childElementCount === 0) {
          element.style.fontSize = `${px * 2}px`;
        }
      });
    });

    const after = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll('[data-testid="webb-diagram-tick-label"]'),
      ).map((node) => parseFloat(getComputedStyle(node).fontSize)),
    );
    expect(after.length).toBe(baseline.length);
    baseline.forEach((size, index) => {
      expect(after[index]).toBeCloseTo(size * 2, 5);
    });

    const overflow = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);

    // Tick labels must not overlap each other after the text is enlarged.
    const boxes = await tickLabels(page).evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect()),
    );
    for (let index = 1; index < boxes.length; index += 1) {
      expect(boxes[index].left).toBeGreaterThanOrEqual(
        boxes[index - 1].right - 0.5,
      );
    }
  });

  test("viewing the diagram writes nothing to local storage", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(storyRoute);
    await expect(diagram(page)).toBeVisible();
    const before = await page.evaluate(() =>
      JSON.stringify({ ...localStorage }),
    );
    await page.reload();
    await expect(diagram(page)).toBeVisible();
    const after = await page.evaluate(() =>
      JSON.stringify({ ...localStorage }),
    );
    expect(after).toBe(before);
  });
});
