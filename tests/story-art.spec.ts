import { expect, test } from "@playwright/test";
import { findStory } from "../src/domain/stories";

const practicalStories = [
  {
    id: "story-original-attention-1",
    topic: "Attention",
    title: "Take back your attention",
  },
  {
    id: "story-original-learning-1",
    topic: "Learning",
    title: "Remember more of what you read",
  },
  {
    id: "story-original-decisions-1",
    topic: "Decisions",
    title: "Think before the leap",
  },
] as const;

test("practical essay source pages present original artwork with heading-accompanying decorative semantics", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  for (const item of practicalStories) {
    const story = findStory(item.id);
    expect(story).toBeDefined();

    await page.goto(`/source?id=${item.id}`);

    // Verify heading and eyebrow hierarchy
    await expect(
      page.getByRole("heading", { name: item.title, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(`Original series · ${item.topic}`, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("By Noodlepip Editorial", { exact: true }),
    ).toBeVisible();

    // Verify editorial illustration disclosure
    await expect(
      page.getByText(
        "Original Noodlepip illustration, not the source cover art.",
        { exact: true },
      ),
    ).toBeVisible();

    // Art container maintains decorative semantics to prevent duplicate heading announcements
    const artPlate = page.locator('[aria-hidden="true"]').filter({
      has: page.locator('[style*="position: absolute"]'),
    });
    await expect(artPlate.first()).toBeAttached();
  }

  expect(errors).toEqual([]);
});

test("story reader keeps source navigation after opening and closing contents", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const target = practicalStories[0];
  await page.goto(`/story?id=${target.id}`);

  // Open story contents modal
  await page.getByRole("button", { name: "Story contents" }).click();
  const dialog = page.getByRole("dialog", { name: "Story contents" });
  await expect(dialog).toBeVisible();

  await dialog
    .getByRole("button", { name: "Close contents", exact: true })
    .click();
  // Source details remain reachable after closing the contents sheet.
  await page
    .getByRole("link", { name: `Source details: ${target.title}`, exact: true })
    .click();

  await expect(page).toHaveURL(new RegExp(`/source\\?id=${target.id}`));
  await expect(
    page.getByRole("heading", { name: target.title, exact: true }),
  ).toBeVisible();

  expect(errors).toEqual([]);
});

test("classic topic source pages preserve existing explicit artwork treatments", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  // Science story
  await page.goto("/source?id=story-darwin-origin-of-species");
  await expect(
    page.getByRole("heading", {
      name: "On the Origin of Species",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Original Noodlepip illustration, not the source cover art.",
      { exact: true },
    ),
  ).toBeVisible();

  expect(errors).toEqual([]);
});
