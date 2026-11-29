import { expect, test } from "@playwright/test";

test("keyboard prediction moves focus to the explanation instead of losing it", async ({
  page,
}) => {
  await page.goto("/activity?id=redshift-lab");
  const skip = page.getByRole("button", {
    name: "Skip prediction and explore",
    exact: true,
  });
  await skip.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText("Prediction skipped. Explore the model.", { exact: true }),
  ).toBeFocused();
});

test("a selection lab changes the surviving mix, explains a check and resets without learning", async ({
  page,
}) => {
  await page.goto("/activity?id=selection-lab");
  await page
    .getByRole("button", { name: "Your prediction: Dark trait", exact: true })
    .click();
  await expect(
    page.getByText("Dark share among survivors: 80%", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Light survival: 80%", exact: true })
    .click();
  await expect(
    page.getByText("Dark share among survivors: 50%", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Check answer: Survivors can have different trait proportions",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("That follows from this model.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Reset activity", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Your prediction: Dark trait",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Dark share among survivors:", { exact: false }),
  ).toHaveCount(0);
  await page.goto("/pocket");
  await expect(
    page.getByText("0 saved · 0 read overall", { exact: true }),
  ).toBeVisible();
});

test("a redshift lab stretches wavelength and explains the one-plus-redshift factor", async ({
  page,
}) => {
  await page.goto("/activity?id=redshift-lab");
  await page
    .getByRole("button", { name: "Your prediction: Longer", exact: true })
    .click();
  await expect(
    page.getByText("Observed wavelength: 1.00 µm", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Redshift: z = 3", exact: true })
    .click();
  await expect(
    page.getByText("Observed wavelength: 2.00 µm", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Check answer: 2.00 µm", exact: true })
    .click();
  await expect(
    page.getByText("That follows from this model.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Reset activity", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Your prediction: Longer", exact: true }),
  ).toBeVisible();
});

test("a contrast lab keeps its low-contrast demonstration separate from usable controls", async ({
  page,
}) => {
  await page.goto("/activity?id=contrast-lab");
  await page
    .getByRole("button", { name: "Your prediction: Below 4.5:1", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Contrast ratio: 4.48:1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Below the 4.5:1 normal-text threshold", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Text color: Black", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Contrast ratio: 21.00:1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Meets the 4.5:1 normal-text threshold", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Check answer: No, use the unrounded ratio",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("That follows from this model.", { exact: true }),
  ).toBeVisible();
});
