import { expect, test, type Locator, type TestInfo } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, newReview } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

const card = ideas.find(
  (idea) => idea.id === "discovery-darwin-domestic-pigeons",
)!;

interface Pair {
  name: string;
  foreground: string;
  background: string;
  fontSize: number;
  fontWeight: number;
  ratio: number;
  minimum: number;
  kind: "text" | "input-boundary";
}

/**
 * Explicit real text/control samples, not every token against every token.
 * Resolve transparent backgrounds and color alpha through the ancestor stack.
 * Refuse unsupported effects instead of silently claiming a computed pass.
 */
async function renderedPair(
  locator: Locator,
  name: string,
  kind: Pair["kind"] = "text",
): Promise<Pair> {
  await expect(locator).toBeVisible();
  const value = await locator.evaluate((element, boundary) => {
    type Rgba = [number, number, number, number];
    function rgba(css: string): Rgba {
      const match = /^rgba?\(([^)]+)\)$/.exec(css);
      if (!match) throw new Error(`Unsupported computed color: ${css}`);
      const parts = match[1]
        .split(/[\s,\/]+/)
        .filter(Boolean)
        .map(Number);
      if (parts.length < 3 || parts.some((part) => !Number.isFinite(part)))
        throw new Error(`Invalid color: ${css}`);
      return [parts[0], parts[1], parts[2], parts[3] ?? 1];
    }
    function over(front: Rgba, back: Rgba): Rgba {
      const alpha = front[3] + back[3] * (1 - front[3]);
      if (alpha === 0) return [0, 0, 0, 0];
      return [
        (front[0] * front[3] + back[0] * back[3] * (1 - front[3])) / alpha,
        (front[1] * front[3] + back[1] * back[3] * (1 - front[3])) / alpha,
        (front[2] * front[3] + back[2] * back[3] * (1 - front[3])) / alpha,
        alpha,
      ];
    }
    function background(start: Element | null): Rgba {
      const layers: Rgba[] = [];
      let current = start;
      let opaque = false;
      while (current) {
        const style = getComputedStyle(current);
        if (
          Number(style.opacity) !== 1 ||
          style.backgroundImage !== "none" ||
          style.filter !== "none" ||
          style.mixBlendMode !== "normal"
        )
          throw new Error(
            "This sample needs a separate opacity/image/filter/blend audit.",
          );
        if (!opaque) {
          const layer = rgba(style.backgroundColor);
          layers.push(layer);
          opaque = layer[3] === 1;
        }
        current = current.parentElement;
      }
      const result = layers
        .reverse()
        .reduce((back, front) => over(front, back), [0, 0, 0, 0] as Rgba);
      if (result[3] !== 1)
        throw new Error("No explicit opaque background found for sample.");
      return result;
    }
    const style = getComputedStyle(element);
    if (element.closest('[aria-disabled="true"], :disabled'))
      throw new Error("Do not audit an inactive control as active.");
    const backdrop = background(boundary ? element.parentElement : element);
    if (
      boundary &&
      (Number.parseFloat(style.borderTopWidth) === 0 ||
        style.borderTopStyle === "none")
    )
      throw new Error("Expected an author-styled input boundary.");
    const foreground = over(
      rgba(boundary ? style.borderTopColor : style.color),
      backdrop,
    );
    const hex = (color: Rgba) =>
      `#${color
        .slice(0, 3)
        .map((part) => Math.round(part).toString(16).padStart(2, "0"))
        .join("")}`;
    function luminance(color: Rgba) {
      const [red, green, blue] = color.slice(0, 3).map((part) => {
        const channel = part / 255;
        return channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    }
    const frontLuminance = luminance(foreground);
    const backLuminance = luminance(backdrop);
    return {
      // Hex strings are presentation only. The ratio uses unrounded composited channels.
      foreground: hex(foreground),
      background: hex(backdrop),
      ratio:
        (Math.max(frontLuminance, backLuminance) + 0.05) /
        (Math.min(frontLuminance, backLuminance) + 0.05),
      fontSize: Number.parseFloat(style.fontSize),
      fontWeight: Number.parseInt(style.fontWeight, 10),
    };
  }, kind === "input-boundary");
  const large =
    value.fontSize >= 24 ||
    (value.fontSize >= (14 * 96) / 72 && value.fontWeight >= 700);
  return {
    name,
    ...value,
    kind,
    minimum: kind === "input-boundary" || large ? 3 : 4.5,
  };
}

async function assertPairs(testInfo: TestInfo, pairs: Pair[]) {
  await testInfo.attach("rendered-contrast-pairs", {
    contentType: "application/json",
    body: JSON.stringify(pairs, null, 2),
  });
  console.log(JSON.stringify({ contrastAudit: testInfo.title, pairs }));
  for (const pair of pairs) {
    expect
      .soft(
        pair.ratio,
        `${pair.name}: ${pair.foreground} on ${pair.background}; required ${pair.minimum}:1`,
      )
      .toBeGreaterThanOrEqual(pair.minimum);
  }
}

test.beforeEach(async ({ page }) => {
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.discovery.resumeId = card.id;
  library.collections[0].ideaIds = [card.id];
  library.readIds = [card.id];
  library.reviews = [newReview(card.id)];
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
});

test("rendered feed text and labelled controls contrast with their actual surfaces", async ({
  page,
}, info) => {
  await page.goto("/?format=read");
  const active = page.getByTestId("active-card");
  await assertPairs(info, [
    await renderedPair(
      page.getByRole("heading", { name: "For you", exact: true }),
      "Feed wordmark",
    ),
    await renderedPair(
      active.getByRole("heading", { name: card.title, exact: true }),
      "Feed card title",
    ),
    await renderedPair(
      active.getByText(card.body, { exact: true }),
      "Feed body",
    ),
    await renderedPair(
      active.getByText("Science · Learned", { exact: true }),
      "Feed topic/status",
    ),
    await renderedPair(
      page
        .getByRole("button", { name: "Next idea", exact: true })
        .getByText("Next ›", { exact: true }),
      "Feed next control label",
    ),
    await renderedPair(
      page
        .getByRole("button", { name: "Unseen only", exact: true })
        .getByText("Unseen only", { exact: true }),
      "Feed unseen control label",
    ),
  ]);
});

test("rendered Explore heading, explanation, active filter and query text have sufficient contrast", async ({
  page,
}, info) => {
  await page.goto("/explore");
  const query = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await query.fill("pigeon");
  await assertPairs(info, [
    await renderedPair(
      page.getByRole("heading", {
        name: "Pick a thread. Follow it through.",
        exact: true,
      }),
      "Explore heading",
    ),
    await renderedPair(page.getByText(/^Search tips:/), "Explore search help"),
    await renderedPair(query, "Explore entered query"),
    await renderedPair(
      page
        .getByRole("button", { name: "Filter and sort", exact: true })
        .getByText("Filter and sort", { exact: true }),
      "Explore primary control",
    ),
    await renderedPair(
      page.getByRole("link", { name: "Watch video lessons", exact: true }),
      "Explore labelled chip",
    ),
  ]);
});

test("rendered Story prose, source citation, prompt and actions retain contrast", async ({
  page,
}, info) => {
  await page.goto(`/story?id=story-darwin-origin-of-species&idea=${card.id}`);
  await assertPairs(info, [
    await renderedPair(
      page.getByRole("heading", { name: card.title, exact: true }),
      "Story card heading",
    ),
    await renderedPair(
      page
        .getByTestId("story-card-prose")
        .getByText(card.body, { exact: true }),
      "Story prose",
    ),
    await renderedPair(
      page.getByText(card.prompt, { exact: true }),
      "Story optional prompt",
    ),
    await renderedPair(
      page.getByRole("link", {
        name: `Open card source for ${card.title} (external website, needs internet)`,
        exact: true,
      }),
      "Story source citation",
    ),
    await renderedPair(
      page
        .getByRole("button", { name: "Share idea", exact: true })
        .getByText("Share idea", { exact: true }),
      "Story share control",
    ),
  ]);
});

test("rendered Review prompt, answer, action and validation error are readable", async ({
  page,
}, info) => {
  await page.goto("/review");
  const answer = page.getByRole("textbox", {
    name: "Your recall answer",
    exact: true,
  });
  await answer.fill("An answer I can read.");
  const pairs = [
    await renderedPair(
      page.getByRole("heading", { name: "A little recall.", exact: true }),
      "Review heading",
    ),
    await renderedPair(
      page.getByText(card.prompt, { exact: true }),
      "Review prompt",
    ),
    await renderedPair(answer, "Review entered answer"),
    await renderedPair(
      page
        .getByRole("button", { name: "Reveal idea", exact: true })
        .getByText("Reveal idea", { exact: true }),
      "Review primary action",
    ),
  ];
  await answer.fill("x".repeat(4001));
  pairs.push(
    await renderedPair(
      page
        .getByRole("alert")
        .filter({ hasText: "Your full answer is still here." }),
      "Review validation error",
    ),
  );
  await assertPairs(info, pairs);
});

test("rendered Library text, enabled collection control and entered name are readable", async ({
  page,
}, info) => {
  await page.goto("/pocket");
  const name = page.getByRole("textbox", {
    name: "New collection name",
    exact: true,
  });
  await name.fill("A collection");
  await assertPairs(info, [
    await renderedPair(
      page.getByRole("heading", { name: "Your pocket.", exact: true }),
      "Library heading",
    ),
    await renderedPair(
      page.getByText("Good thoughts, kept close", { exact: true }),
      "Library eyebrow",
    ),
    await renderedPair(name, "Library entered name"),
    await renderedPair(
      page
        .getByRole("button", { name: "Create collection +", exact: true })
        .getByText("Create collection +", { exact: true }),
      "Library enabled primary control",
    ),
  ]);
});

test("rendered Settings selected and unselected interest labels are readable", async ({
  page,
}, info) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Science", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Science", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await assertPairs(info, [
    await renderedPair(
      page.getByRole("heading", { name: "Settings & profile", exact: true }),
      "Settings heading",
    ),
    await renderedPair(
      page.getByRole("heading", { name: "Your interests", exact: true }),
      "Settings card heading",
    ),
    await renderedPair(
      page
        .getByRole("button", { name: "Science", exact: true })
        .getByText("✓ Science", { exact: true }),
      "Settings selected interest label",
    ),
    await renderedPair(
      page
        .getByRole("button", { name: "History", exact: true })
        .getByText("History", { exact: true }),
      "Settings unselected interest label",
    ),
    await renderedPair(
      page.getByText("1 topic chosen.", { exact: true }),
      "Settings status/helper text",
    ),
  ]);
});

test("author-styled editable inputs have an identifiable boundary against the adjacent surface", async ({
  page,
}, info) => {
  const pairs: Pair[] = [];
  for (const [route, name] of [
    ["/explore", "Search ideas"],
    ["/review", "Your recall answer"],
    ["/pocket", "New collection name"],
  ]) {
    await page.goto(route);
    pairs.push(
      await renderedPair(
        page.getByRole("textbox", { name, exact: true }),
        `${route} input boundary`,
        "input-boundary",
      ),
    );
  }
  await assertPairs(info, pairs);
});

test("contrast lab keeps its intentionally failing specimen while explanatory text and controls remain readable", async ({
  page,
}, info) => {
  await page.goto("/activity?id=contrast-lab");
  await page
    .getByRole("button", { name: "Skip prediction and explore", exact: true })
    .click();
  const specimen = await renderedPair(
    page.getByText("Learning should be legible.", { exact: true }),
    "Essential low-contrast teaching specimen",
  );
  expect(specimen.ratio).toBeLessThan(4.5);
  // This essential demonstration is deliberately excluded from the readable-text assertions.
  await info.attach("intentional-low-contrast-specimen", {
    contentType: "application/json",
    body: JSON.stringify(specimen, null, 2),
  });
  await assertPairs(info, [
    await renderedPair(
      page.getByRole("heading", { name: /^Contrast ratio:/ }),
      "Lab result heading",
    ),
    await renderedPair(
      page.getByText("Below the 4.5:1 normal-text threshold", { exact: true }),
      "Lab pass/fail explanation",
    ),
    await renderedPair(
      page.getByText(/^Foreground #777777/),
      "Lab exact color explanation",
    ),
    await renderedPair(
      page
        .getByRole("button", { name: "Text size: Normal", exact: true })
        .getByText("Normal", { exact: true }),
      "Lab text-size control",
    ),
  ]);
});
