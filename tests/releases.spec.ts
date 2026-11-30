import { expect, test } from "@playwright/test";
import { releaseAStories } from "../src/domain/release-a";
import { releaseBStories } from "../src/domain/release-b";
import { releaseCStories } from "../src/domain/release-c";
import { ideas } from "../src/domain/catalog";
import { checksForStory } from "../src/domain/checks";

for (const story of [
  ...releaseAStories,
  ...releaseBStories,
  ...releaseCStories,
]) {
  test(`${story.id} opens its five cards and explained checks without auto-learning`, async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/source?id=${story.id}`);
    await expect(
      page.getByRole("heading", { name: story.title, exact: true }),
    ).toBeVisible();
    for (const id of story.ideaIds) {
      const card = ideas.find((idea) => idea.id === id)!;
      await expect(
        page
          .getByRole("link", { name: new RegExp(`^Read card \\d+: `) })
          .filter({ hasText: card.title }),
      ).toBeVisible();
    }
    await page
      .getByRole("link", { name: "Practice with checks", exact: true })
      .click();
    const check = checksForStory(story.id)[0];
    await expect(
      page.getByRole("heading", { name: check.prompt, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(check.explanation, { exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", {
        name: check.options.find(
          (option) => option.id === check.correctOptionId,
        )!.label,
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Submit choice", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Correct.", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(check.explanation, { exact: true }),
    ).toBeVisible();
    const progress = await context.newPage();
    await progress.goto(`/source?id=${story.id}`);
    await expect(
      progress.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
    ).toBeVisible();
    await progress.close();
    expect(errors).toEqual([]);
  });
}
