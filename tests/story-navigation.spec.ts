import { expect, test } from "@playwright/test";

const webb = "story-nasa-webb-infrared";
const mirror = "Why Webb's 6.5-meter mirror uses beryllium coated in gold";

test("a link to a specific idea opens that card instead of the saved story position", async ({
  page,
}) => {
  await page.goto(`/story?id=${webb}`);
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();

  await page.goto(`/story?id=${webb}&idea=discovery-nasa-webb-gold-beryllium`);
  await expect(
    page.getByRole("heading", { name: mirror, exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Card 3 of 5", { exact: true })).toBeVisible();
});

test("opening a linked card saves its position for an ordinary story resume", async ({
  page,
}) => {
  await page.goto(`/story?id=${webb}&idea=discovery-nasa-webb-gold-beryllium`);
  await expect(
    page.getByRole("heading", { name: mirror, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Explore stories →", exact: true })
    .click();
  await page
    .getByRole("link", {
      name: "Resume story: James Webb Space Telescope: Why Infrared",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: mirror, exact: true }),
  ).toBeVisible();
});

test("an Explore text match opens the matching card and Back keeps the query", async ({
  page,
}) => {
  await page.goto("/explore");
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("48.25");
  await page
    .getByRole("link", { name: `Read matching card: ${mirror}`, exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: mirror, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Explore stories →", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toHaveValue("48.25");
});

test("an invalid or other-story idea falls back to the saved story position", async ({
  page,
}) => {
  await page.goto(`/story?id=${webb}`);
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  for (const idea of ["missing-idea", "discovery-shelley-waking-dream"]) {
    await page.goto(`/story?id=${webb}&idea=${idea}`);
    await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Infrared wavelengths pass straight through star-forming dust",
        exact: true,
      }),
    ).toBeVisible();
  }
});

test("a saved source-backed idea opens its exact card inside the source story", async ({
  page,
}) => {
  await page.goto(`/story?id=${webb}`);
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await page.getByRole("button", { name: "Save idea +", exact: true }).click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.goto("/pocket");
  await page.getByRole("link", { name: `Read ${mirror}`, exact: true }).click();
  await expect(page).toHaveURL(
    /\/story\?id=story-nasa-webb-infrared&idea=discovery-nasa-webb-gold-beryllium$/,
  );
  await expect(page.getByText("Card 3 of 5", { exact: true })).toBeVisible();
});
