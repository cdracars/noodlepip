import { expect, test } from "@playwright/test";

test("downloaded learning routes and new source cards cold-open offline, including query and trailing slash", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByText("Available offline on this device", { exact: true }),
  ).toBeVisible({ timeout: 15_000 });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.goto("/story?id=story-darwin-origin-of-species");
  await expect(page.getByText("Card 1 of 5", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await page.reload();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  await page.goto("/settings");
  await expect(
    page.getByRole("heading", { name: "Your interests", exact: true }),
  ).toBeVisible();
  await page.goto("/explore");
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toBeVisible();
  await page.goto("/idea/discovery-nasa-webb-redshift");
  await expect(
    page.getByRole("heading", {
      name: "Expanding space stretches ancient starlight into infrared",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/story/?id=story-darwin-origin-of-species");
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
