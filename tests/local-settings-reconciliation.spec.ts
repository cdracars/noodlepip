import { expect, test } from "@playwright/test";
import { emptyLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

test("reconciling another window keeps unsaved discovery and reading-plan choices for explicit retry", async ({
  page,
}) => {
  const library = emptyLibrary();
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/settings");
  const wide = page.getByRole("button", { name: "Wide", exact: true });
  const minutes = page.getByRole("button", {
    name: "Plan by estimated minutes",
    exact: true,
  });
  const ten = page.getByRole("button", {
    name: "Reading budget: 10 minutes",
    exact: true,
  });
  await wide.click();
  await minutes.click();
  await ten.click();
  const other = await page.context().newPage();
  await other.goto("/settings");
  await other.evaluate((key) => {
    const current = JSON.parse(localStorage.getItem(key)!);
    current.preferences.dailyGoal = 3;
    localStorage.setItem(key, JSON.stringify(current));
  }, storageKey);
  await other.close();
  await page
    .getByRole("button", { name: "Save discovery preset", exact: true })
    .click();
  await expect(
    page.getByText(
      "Your library changed in another window. Reload before saving.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Try again", exact: true }),
  ).toHaveCount(0);
  await expect(wide).toHaveAttribute("aria-pressed", "true");
  await expect(minutes).toHaveAttribute("aria-pressed", "true");
  await expect(ten).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Retry discovery preset", exact: true })
    .click();
  await expect(
    page.getByText("Discovery preset saved. Refresh the feed to apply it.", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save reading plan", exact: true })
    .click();
  await expect(
    page.getByText("Reading plan saved.", { exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.discovery.explorationPreset).toBe("wide");
  expect(saved.preferences).toMatchObject({
    dailyGoal: 3,
    planMode: "minutes",
    readingMinutes: 10,
  });
});
