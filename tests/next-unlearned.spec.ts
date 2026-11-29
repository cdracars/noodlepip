import { expect, test } from "@playwright/test";
import { emptyLibrary } from "../src/domain/library";
import { findStory } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";

const story = findStory("story-darwin-origin-of-species")!;

test("S022 contents jumps to the next unlearned card without marking it learned", async ({
  page,
}) => {
  await page.goto(`/story?id=${story.id}`);
  await page
    .getByRole("button", { name: "Story contents", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Read next unlearned card", exact: true })
    .click();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  const state = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(state.readIds).toEqual([]);
});

test("S022 contents wraps honestly and reports when every card is learned", async ({
  page,
}) => {
  await page.goto("/explore");
  const library = emptyLibrary();
  library.readIds = story.ideaIds.slice(1);
  library.discovery.storyPositions[story.id] = story.ideaIds[4];
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto(`/story?id=${story.id}`);
  await page
    .getByRole("button", { name: "Story contents", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Read first remaining unlearned card",
      exact: true,
    })
    .click();
  await expect(page.getByText("Card 1 of 5", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark learned", exact: true }).click();
  await page
    .getByRole("button", { name: "Story contents", exact: true })
    .click();
  await expect(
    page.getByText("Every card in this story is marked learned.", {
      exact: true,
    }),
  ).toBeVisible();
});
