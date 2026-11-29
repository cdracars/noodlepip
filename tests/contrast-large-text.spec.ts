import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { learnIdea } from "../src/domain/discovery";
import { emptyLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

test("large contrast mode changes the real specimen and threshold without changing learning", async ({
  page,
}) => {
  const library = learnIdea(emptyLibrary(), ideas[0].id, Date.now());
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/activity?id=contrast-lab");
  await page
    .getByRole("button", { name: "Skip prediction and explore", exact: true })
    .click();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await expect(
    page.getByText("Below the 4.5:1 normal-text threshold", { exact: true }),
  ).toBeVisible();
  const specimen = page.getByText("Learning should be legible.", {
    exact: true,
  });
  await expect(specimen).toHaveCSS("font-size", "18px");
  await page
    .getByRole("button", { name: "Text size: Large", exact: true })
    .click();
  await expect(
    page.getByText("Meets the 3:1 large-text threshold", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Contrast ratio: 4.48:1", exact: true }),
  ).toBeVisible();
  await expect(specimen).toHaveCSS("font-size", "24px");
  await expect(specimen).toHaveCSS("font-weight", "400");
  await expect(
    page.getByText(/Large text starts at 18 pt regular or 14 pt bold/),
  ).toBeVisible();
  const sources = page.getByRole("link", {
    name: /^Read the source .*needs internet/,
  });
  await expect(sources.first()).toBeVisible();
  for (const link of await sources.all())
    await expect(link).toHaveAttribute(
      "href",
      "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
    );
  await page
    .getByRole("button", { name: "Text size: Normal", exact: true })
    .click();
  await expect(
    page.getByText("Below the 4.5:1 normal-text threshold", { exact: true }),
  ).toBeVisible();
  await expect(specimen).toHaveCSS("font-size", "18px");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("reset returns contrast to the normal specimen without saving experiment state", async ({
  page,
}) => {
  await page.goto("/activity?id=contrast-lab");
  await page
    .getByRole("button", { name: "Skip prediction and explore", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Text size: Large", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Reset activity", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Skip prediction and explore",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Learning should be legible.", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Skip prediction and explore", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Text size: Normal", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Below the 4.5:1 normal-text threshold", { exact: true }),
  ).toBeVisible();
});
