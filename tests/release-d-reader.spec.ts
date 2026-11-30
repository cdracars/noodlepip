import { expect, test } from "@playwright/test";
import {
  releaseDStories,
  releaseDIdeas,
  releaseDChecks,
} from "../src/domain/release-d";
import { storageKey } from "../src/domain/storage";

for (const story of releaseDStories) {
  test(`Release D ${story.id} exposes its five readings and explained check without automatic learning`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/source?id=${story.id}`);
    await expect(
      page.getByRole("heading", { name: story.title, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /^Read card \d+: / }),
    ).toHaveCount(5);
    const first = releaseDIdeas.find((card) => card.id === story.ideaIds[0])!;
    await page
      .getByRole("link", { name: `Read card 1: ${first.title}`, exact: true })
      .click();
    for (const [index, id] of story.ideaIds.entries()) {
      const card = releaseDIdeas.find((item) => item.id === id)!;
      await expect(
        page.getByRole("heading", { name: card.title, exact: true }),
      ).toBeVisible();
      await expect(page.getByTestId("story-card-prose")).toHaveText(card.body);
      if (index < 4)
        await page
          .getByRole("button", { name: "Next card", exact: true })
          .click();
    }
    await page
      .getByRole("button", { name: "Quick check", exact: true })
      .click();
    const check = releaseDChecks.find(
      (item) => item.ideaId === story.ideaIds[4],
    )!;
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
    const saved = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    );
    expect(saved.readIds).toEqual([]);
    expect(saved.reviews).toEqual([]);
    expect(saved.learningEvents).toEqual([]);
    expect(errors).toEqual([]);
  });
}
