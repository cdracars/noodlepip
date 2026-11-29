import { expect, test } from "@playwright/test";
import { emptyLibrary, toggleSaved } from "../src/domain/library";
import { learnIdea } from "../src/domain/discovery";
import { storageKey } from "../src/domain/storage";

test("Explore normalizes an author query and combines kind filters without losing it", async ({
  page,
}) => {
  await page.goto("/explore");
  const search = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await search.fill("  CHÁRLES   DARWIN  ");
  await expect(
    page.getByRole("link", {
      name: "Read Natural selection edits populations without a plan",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(/Matched.*author: Charles Darwin/).first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  await page.getByRole("button", { name: "Books", exact: true }).click();
  await page.getByRole("button", { name: "Science", exact: true }).click();
  await expect(search).toHaveValue("  CHÁRLES   DARWIN  ");
  await page.getByRole("button", { name: "Articles", exact: true }).click();
  await expect(
    page.getByText(
      "No ideas match these filters. Try a different word or topic, or clear filters to start again.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await expect(search).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "All sources", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "All ideas", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("saved, learned and companion filters can explicitly include a hidden topic and retain state on Back", async ({
  page,
}) => {
  const id = "discovery-darwin-natural-selection";
  const library = learnIdea(
    toggleSaved(emptyLibrary(), id, "pocket"),
    id,
    1_795_953_600_000,
  );
  library.preferences.hiddenTopics = ["Science"];
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/explore");
  const search = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await search.fill("natural selection edits");
  const card = page.getByRole("link", {
    name: "Read Natural selection edits populations without a plan",
    exact: true,
  });
  await expect(card).toHaveCount(0);
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Include hidden topics", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Saved ideas only", exact: true })
    .click();
  await page.getByRole("button", { name: "Learned only", exact: true }).click();
  await page
    .getByRole("button", { name: "With interactive", exact: true })
    .click();
  await page.getByRole("button", { name: "Books", exact: true }).click();
  await expect(
    page.getByText("1 little idea · No rush", { exact: true }),
  ).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(
    /\/story\?id=story-darwin-origin-of-species&idea=discovery-darwin-natural-selection$/,
  );
  await expect(
    page.getByRole("button", { name: "Learned ✓", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("link", { name: "Explore stories →", exact: true })
    .click();
  await expect(search).toHaveValue("natural selection edits");
  for (const name of [
    "Include hidden topics",
    "Saved ideas only",
    "Learned only",
    "With interactive",
    "Books",
  ]) {
    await expect(
      page.getByRole("button", { name, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await page
    .getByRole("button", { name: "Unlearned only", exact: true })
    .click();
  await expect(card).toHaveCount(0);
});

test("Explore sorting and filter recovery remain keyboard reachable at 320 pixels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/explore");
  const filters = page.getByRole("button", {
    name: "Filter and sort",
    exact: true,
  });
  await filters.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Title A to Z", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Title A to Z", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Shortest first", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Shortest first", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("no-such-phrase-in-any-source-795329");
  const clear = page.getByRole("button", {
    name: "Clear filters",
    exact: true,
  });
  await clear.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toHaveValue("");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
