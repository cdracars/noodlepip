import { expect, test } from "@playwright/test";

test("a reader can choose Watch and Try directly from discovery", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await page.getByRole("button", { name: "Watch", exact: true }).click();
  const card = page.getByTestId("active-card");
  const watchControl = card
    .getByRole("button", { name: "Play video", exact: true })
    .or(card.getByRole("button", { name: "Load source video", exact: true }));
  await expect(watchControl).toBeVisible();
  await watchControl.scrollIntoViewIfNeeded();
  await expect(watchControl).toBeInViewport();
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("link", { name: /^Open interactive:/ }),
  ).toBeVisible();
});
