import { expect, test } from "@playwright/test";

test("Explore orders documented source years with unknown years last", async ({
  page,
}) => {
  await page.goto("/explore");
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Oldest source first", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Oldest source first", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const sourceLinks = page.getByRole("link", { name: /^Source details: / });
  await expect(sourceLinks.nth(0)).toHaveAccessibleName(
    "Source details: Thinking for yourself, with limits",
  );
  await expect(sourceLinks.nth(1)).toHaveAccessibleName(
    "Source details: What could be shaping this explanation?",
  );
  await expect(
    page
      .getByText("1841 · First publication of Self-Reliance (English)", {
        exact: true,
      })
      .first(),
  ).toBeVisible();
  await expect(
    page
      .getByRole("link", { name: "Publication year evidence", exact: true })
      .first(),
  ).toHaveAttribute(
    "href",
    "https://archive.org/download/emersonralessays00emerrich/page/n8/mode/1up",
  );
  await expect(
    page
      .getByRole("heading", { name: "Unknown source year", exact: true })
      .first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Newest source first", exact: true })
    .click();
  await expect(sourceLinks.first()).toHaveAccessibleName(
    "Source details: Making room for an idea, then checking it",
  );
  await expect(sourceLinks.nth(3)).toHaveAccessibleName(
    "Source details: Thinking for yourself, with limits",
  );
  await expect(
    page
      .getByRole("heading", { name: "Unknown source year", exact: true })
      .first(),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Relevance", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
