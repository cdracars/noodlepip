import { expect, test } from "@playwright/test";

test("a reader can choose Watch and Try directly from discovery", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await page.getByRole("button", { name: "Watch", exact: true }).click();
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("button", { name: "Play video", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("button", { name: "Play video", exact: true }),
  ).toBeInViewport();
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("link", { name: /^Open interactive:/ }),
  ).toBeVisible();
});
