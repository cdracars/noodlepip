import { expect, test } from "@playwright/test";
import { checkForIdea } from "../src/domain/checks";
import { ideas } from "../src/domain/catalog";

test("returning to a feed card after a quick check restores its front controls", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await page.getByRole("button", { name: "Watch", exact: true }).click();
  const active = page.getByTestId("active-card");
  const watchLink = active.getByRole("link", {
    name: /^Open full video and transcript|^Watch source video:/,
  }).first();
  await expect(watchLink).toBeVisible();
  const watchHref = await watchLink.getAttribute("href");
  expect(watchHref).toContain("/watch?id=");
  await active
    .getByRole("button", { name: "Quick check", exact: true })
    .click();
  await expect(
    active.getByRole("button", { name: "Listen", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Next idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Previous idea", exact: true })
    .click();
  await expect(
    active.getByRole("button", { name: "Quick check", exact: true }),
  ).toBeVisible();
  await expect(
    active.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await expect(watchLink).toBeVisible();
  expect(await watchLink.getAttribute("href")).toBe(watchHref);
});

test("card backs hide the reading answer, explain choices, and never auto-learn", async ({
  page,
}) => {
  const id = "discovery-darwin-natural-selection";
  const idea = ideas.find((item) => item.id === id)!;
  const check = checkForIdea(id)!;
  await page.goto(`/story?id=story-darwin-origin-of-species&idea=${id}`);
  await expect(page.getByText(idea.body, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Quick check", exact: true }).click();
  await expect(page.getByText(idea.body, { exact: true })).toHaveCount(0);
  await expect(page.getByText(check.explanation, { exact: true })).toHaveCount(
    0,
  );
  await page
    .getByRole("button", {
      name: check.options.find((option) => option.id !== check.correctOptionId)!
        .label,
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Submit choice", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Not quite.", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(check.takeaway, { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Mark learned", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Try check again", exact: true })
    .click();
  await expect(page.getByText(check.takeaway, { exact: true })).toHaveCount(0);
  await page
    .getByRole("button", {
      name: check.options.find((option) => option.id === check.correctOptionId)!
        .label,
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Submit choice", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Correct.", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", {
      name: "Source details: On the Origin of Species",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
});

test("original series open the same exact-card story reader as sourced ideas", async ({
  page,
}) => {
  await page.goto("/explore");
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("reversible");
  await page
    .getByRole("link", {
      name: "Read Check whether the door swings back",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/\/story\?id=story-original-decisions-1&idea=/);
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Mark learned", exact: true }),
  ).toBeVisible();
});

test("a source-backed story exposes both video and lab companions on the active card", async ({
  page,
}) => {
  await page.goto(
    "/story?id=story-darwin-origin-of-species&idea=discovery-darwin-natural-selection",
  );
  await expect(
    page.getByRole("link", { name: "Watch this idea", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Try this idea", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Practice with checks", exact: true }),
  ).toBeVisible();
});
