import { expect, test } from "@playwright/test";

test("Pocket resumes a story at the card the reader reached", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  await page.goto("/pocket");
  await expect(
    page.getByRole("heading", { name: "Stories you're reading", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Card 2 of 5 · Science", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("link", { name: "Resume On the Origin of Species", exact: true })
    .click();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
});

test("saved search finds source authors and card text only in the selected collection", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page
    .getByRole("button", { name: "Save whole story to My pocket", exact: true })
    .click();
  await page.goto("/pocket");
  const search = page.getByRole("textbox", {
    name: "Search saved ideas",
    exact: true,
  });
  await search.fill("Charles Darwin");
  await expect(
    page.getByText("5 of 5 saved ideas", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Read How pigeon breeders proved traits can diverge",
      exact: true,
    }),
  ).toBeVisible();
  await search.fill("fancy pigeons");
  await expect(
    page.getByText("1 of 5 saved ideas", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Read Why rapid reproduction creates a struggle for life",
      exact: true,
    }),
  ).toHaveCount(0);
  await search.fill("not-a-real-card");
  await expect(
    page.getByText("No saved ideas match.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear saved search", exact: true })
    .click();
  await expect(search).toHaveValue("");
  await expect(
    page.getByText("5 of 5 saved ideas", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "New collection name" })
    .fill("Weekend");
  await page
    .getByRole("button", { name: "Create collection +", exact: true })
    .click();
  await search.fill("Charles Darwin");
  await expect(
    page.getByText("0 of 0 saved ideas", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Read How pigeon breeders proved traits can diverge",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "My pocket · 5", exact: true })
    .click();
  await expect(
    page.getByText("5 of 5 saved ideas", { exact: true }),
  ).toBeVisible();
});
