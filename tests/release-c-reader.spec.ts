import { expect, test } from "@playwright/test";
import {
  releaseCSampleIdeas,
  releaseCSampleStory,
} from "../src/domain/release-c";
import { releaseCJamesChecks } from "../src/domain/release-c-james-checks";

test("Release C James opens its five cards and explained checks without auto-learning", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const sourcePath = `/source?id=${releaseCSampleStory.id}`;
  await page.goto(sourcePath);
  await expect(
    page.getByRole("heading", {
      name: "What would this idea change?",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^Read card \d+: / }),
  ).toHaveCount(5);
  for (const [index, card] of releaseCSampleIdeas.entries()) {
    await expect(
      page.getByRole("link", {
        name: `Read card ${index + 1}: ${card.title}`,
        exact: true,
      }),
    ).toBeVisible();
  }

  await page
    .getByRole("link", {
      name: "Read card 1: Find the difference hidden inside a word",
      exact: true,
    })
    .click();
  for (const [index, card] of releaseCSampleIdeas.entries()) {
    await expect(
      page.getByRole("heading", { name: card.title, exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("story-card-prose")).toHaveText(card.body);
    await expect(
      page.getByRole("button", { name: "Mark learned", exact: true }),
    ).toBeEnabled();
    const next = page.getByRole("button", { name: "Next card", exact: true });
    if (index < 4) await next.click();
    else await expect(next).toBeDisabled();
  }

  await page.goto(sourcePath);
  await expect(
    page.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Practice with checks", exact: true })
    .click();
  const check = releaseCJamesChecks[0];
  await expect(
    page.getByRole("heading", { name: check.prompt, exact: true }),
  ).toBeVisible();
  await expect(page.getByText(check.explanation, { exact: true })).toHaveCount(
    0,
  );
  await page
    .getByRole("button", {
      name: "Ask what each person means by reliable",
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
  await progress.goto(sourcePath);
  await expect(
    progress.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await progress.close();
  expect(errors).toEqual([]);
});

test("Release C James keeps Explore results on Back and resumes its exact card after reload", async ({
  page,
}) => {
  await page.goto("/explore");
  const search = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  const query = 'author:"William James"';
  await search.fill(query);
  const resultCards = page.getByRole("link", { name: /^Read / });
  await expect(resultCards).toHaveCount(10);
  for (const card of releaseCSampleIdeas) {
    await expect(
      page.getByRole("link", { name: `Read ${card.title}`, exact: true }),
    ).toBeVisible();
  }
  const originalResults = await resultCards.allTextContents();
  await page
    .getByRole("link", {
      name: "Open story: What would this idea change?",
      exact: true,
    })
    .click();
  await expect(page.getByText("Card 1 of 5", { exact: true })).toBeVisible();

  for (const [index, card] of releaseCSampleIdeas.entries()) {
    await expect(
      page.getByRole("heading", { name: card.title, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Mark learned", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Learned ✓", exact: true }),
    ).toBeDisabled();
    if (index < 4)
      await page
        .getByRole("button", { name: "Next card", exact: true })
        .click();
  }
  await expect(page.getByText("Card 5 of 5", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Quick check", exact: true }).click();
  const finalCheck = releaseCJamesChecks[4];
  await expect(
    page.getByRole("heading", { name: finalCheck.prompt, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(finalCheck.explanation, { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Identify the new difficulty and revisit an assumption",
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
    page.getByText(finalCheck.explanation, { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to idea", exact: true }).click();
  await page
    .getByRole("link", { name: "Explore stories →", exact: true })
    .click();
  await expect(search).toHaveValue(query);
  await expect(resultCards).toHaveText(originalResults);
  await expect(
    page.getByRole("link", {
      name: "Resume story: What would this idea change?",
      exact: true,
    }),
  ).toBeVisible();

  await page.reload();
  await page
    .getByRole("link", {
      name: "Continue: What would this idea change?",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Let new experience challenge the familiar plan",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByText("Card 5 of 5", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Learned ✓", exact: true }),
  ).toBeDisabled();
});
