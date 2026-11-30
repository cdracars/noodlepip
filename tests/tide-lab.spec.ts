import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, markRead, parseLibrary } from "../src/domain/library";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";

/**
 * Open the tide lab route with an initial library state.
 *
 * Establishes UI readiness by asserting that the title heading is visible.
 * Negative assertions and comparator baseline checks run only after readiness.
 */
async function open(page: Page) {
  const library = markRead(emptyLibrary(), ideas[0].id);
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/activity?id=tide-lab");
  await expect(
    page.getByRole("heading", {
      name: "Tides lab: Sun and Moon",
      exact: true,
    }),
  ).toBeVisible();
  return {
    library,
    raw: await page.evaluate((key) => localStorage.getItem(key), storageKey),
  };
}

test("a keyboard reader predicts, changes tide phase and distance, reads 2-sigfig index at 320px, and resets without learning", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const { library: before, raw: beforeRaw } = await open(page);

  // Negative assertion after UI ready: output is not displayed before prediction
  await expect(page.getByTestId("tide-index")).toHaveCount(0);

  // Optional prediction prompt and buttons are visible before controls
  const prediction = page.getByRole("button", {
    name: "Your prediction: Wider aligned index",
    exact: true,
  });
  await expect(prediction).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Skip prediction and explore",
      exact: true,
    }),
  ).toBeVisible();

  // Keyboard navigation: focus prediction button and choose via Enter
  await prediction.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText(
      "Starting prediction: Wider aligned index. Now compare it with the model.",
      { exact: true },
    ),
  ).toBeFocused();

  // Reference configuration: New moon and Reference 1 distance initially selected
  const newMoon = page.getByRole("button", {
    name: "Moon alignment: New moon",
    exact: true,
  });
  const distReference = page.getByRole("button", {
    name: "Relative lunar distance: Reference 1",
    exact: true,
  });
  await expect(newMoon).toHaveAttribute("aria-pressed", "true");
  await expect(distReference).toHaveAttribute("aria-pressed", "true");

  // Output relative index using 2 significant figures (~1.5 aligned)
  await expect(page.getByTestId("tide-index")).toHaveText(
    "Tide-generating index: 1.5",
  );

  // Phase buttons: switch to First quarter neap alignment via keyboard (~0.54 quarter)
  const firstQuarter = page.getByRole("button", {
    name: "Moon alignment: First quarter",
    exact: true,
  });
  await firstQuarter.focus();
  await page.keyboard.press("Enter");
  await expect(firstQuarter).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("tide-index")).toHaveText(
    "Tide-generating index: 0.54",
  );

  // Phase buttons: switch to Full moon (aligned spring repeats ~1.5)
  const fullMoon = page.getByRole("button", {
    name: "Moon alignment: Full moon",
    exact: true,
  });
  await fullMoon.click();
  await expect(fullMoon).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("tide-index")).toHaveText(
    "Tide-generating index: 1.5",
  );

  // Phase buttons: switch to Third quarter (right-angle neap repeats ~0.54)
  const thirdQuarter = page.getByRole("button", {
    name: "Moon alignment: Third quarter",
    exact: true,
  });
  await thirdQuarter.click();
  await expect(thirdQuarter).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("tide-index")).toHaveText(
    "Tide-generating index: 0.54",
  );

  // Return to New moon to test distance sensitivity on aligned index
  await newMoon.click();
  await expect(page.getByTestId("tide-index")).toHaveText(
    "Tide-generating index: 1.5",
  );

  // Optional lunar distance: Nearer 0.95 increases lunar term ((1/0.95)^3 + 0.455... ≈ 1.6)
  const distNearer = page.getByRole("button", {
    name: "Relative lunar distance: Nearer 0.95",
    exact: true,
  });
  await distNearer.click();
  await expect(distNearer).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("tide-index")).toHaveText(
    "Tide-generating index: 1.6",
  );

  // Optional lunar distance: Farther 1.05 decreases lunar term ((1/1.05)^3 + 0.455... ≈ 1.3)
  const distFarther = page.getByRole("button", {
    name: "Relative lunar distance: Farther 1.05",
    exact: true,
  });
  await distFarther.click();
  await expect(distFarther).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("tide-index")).toHaveText(
    "Tide-generating index: 1.3",
  );

  // Return distance to Reference 1
  await distReference.click();
  await expect(page.getByTestId("tide-index")).toHaveText(
    "Tide-generating index: 1.5",
  );

  // Visible model limits: equilibrium index, equatorial plane, no water height or local forecast
  await expect(
    page.getByText(
      /An illustrative equilibrium index, with the reference lunar-only contribution set to 1/,
    ),
  ).toBeVisible();
  await expect(
    page.getByText(/not a water height, local tide or forecast/),
  ).toBeVisible();

  // Honest physics: Sun's overall gravitational pull is ~177x greater while tidal force is ~half
  await expect(page.getByText(/177/)).toBeVisible();

  // External NOAA source link
  const sourceLink = page.getByRole("link", {
    name: "Read the source · needs internet ↗",
    exact: true,
  });
  await expect(sourceLink).toBeVisible();
  await expect(sourceLink).toHaveAttribute(
    "href",
    /https:\/\/oceanservice\.noaa\.gov\/education\/tutorial_tides\//,
  );

  // Internal story link to Release A tides story
  const storyLink = page.getByRole("link", {
    name: "Read the tides story",
    exact: true,
  });
  await expect(storyLink).toBeVisible();
  await expect(storyLink).toHaveAttribute(
    "href",
    "/story?id=story-release-a-tides",
  );

  // Optional open-book check
  const checkAnswer = page.getByRole("button", {
    name: "Check answer: Alignment reinforces the lunar contribution",
    exact: true,
  });
  await checkAnswer.click();
  await expect(
    page.getByText("That follows from this model.", { exact: true }),
  ).toBeVisible();

  // Responsive layout: no horizontal overflow at 320 CSS pixels
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);

  // Reset activity: discards selections, returns to prediction view, clears tide-index
  await page
    .getByRole("button", { name: "Reset activity", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Your prediction: Wider aligned index",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("tide-index")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Reset activity", exact: true }),
  ).toBeFocused();

  // Storage verification: readIds, reviews, and learningEvents are unchanged
  const afterRaw = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(afterRaw).toBe(beforeRaw);
  const after = parseLibrary(afterRaw ?? "");
  expect(after.readIds).toEqual(before.readIds);
  expect(after.reviews).toEqual(before.reviews);
  expect(after.learningEvents).toEqual(before.learningEvents);
});
