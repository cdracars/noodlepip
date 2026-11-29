import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";

test("a saved reader size applies to discovery without creating learning", async ({
  page,
}) => {
  await page.goto("/idea/leave-a-door-open");
  await page
    .getByRole("button", { name: "Largest text size", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Largest text size", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  const active = page.getByTestId("active-card");
  const title = await active.getByRole("heading").first().textContent();
  const idea = ideas.find((item) => item.title === title);
  expect(idea).toBeDefined();
  await expect(active.getByText(idea!.body, { exact: true })).toHaveCSS(
    "font-size",
    "27px",
  );
  await expect(active.getByText(idea!.body, { exact: true })).toHaveCSS(
    "line-height",
    "42px",
  );
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(
    page.getByText("0 learned today", { exact: true }),
  ).toBeVisible();
});
