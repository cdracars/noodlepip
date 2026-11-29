import { expect, test } from "@playwright/test";
import { storageKey } from "../src/domain/storage";

const storyId = "story-darwin-origin-of-species";
test("long-card position uses the actual visible text and scrolling never learns it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`/story?id=${storyId}`);
  await page
    .getByRole("button", { name: "Largest text size", exact: true })
    .click();
  const prose = page.getByTestId("story-card-prose");
  const position = page.getByTestId("story-text-position");
  await expect(prose).toBeVisible();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await prose.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await expect(position).toContainText("More below");
  await prose.evaluate((element) => element.scrollIntoView({ block: "end" }));
  await expect(position).toHaveText("Card text end reached");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await expect(prose).toContainText("Extending Malthus");
  await prose.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await expect(position).toContainText("More below");
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.readIds).toEqual([]);
  expect(saved.reviews).toEqual([]);
});

test("text position is remeasured after reader reflow instead of keeping an old end state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`/story?id=${storyId}`);
  const prose = page.getByTestId("story-card-prose");
  await expect(prose).toBeVisible();
  await prose.evaluate((element) => element.scrollIntoView({ block: "end" }));
  await expect(page.getByTestId("story-text-position")).toHaveText(
    "Card text end reached",
  );
  await page
    .getByRole("button", { name: "Largest text size", exact: true })
    .click();
  await prose.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await expect(page.getByTestId("story-text-position")).toContainText(
    "More below",
  );
  await prose.evaluate((element) => element.scrollIntoView({ block: "end" }));
  await expect(page.getByTestId("story-text-position")).toHaveText(
    "Card text end reached",
  );
});
