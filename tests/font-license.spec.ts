import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { emptyLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

test("the existing card-image font has a readable exact license without changing private data", async ({
  page,
}) => {
  const raw = JSON.stringify(emptyLibrary());
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
  await page.goto("/settings");
  await page
    .getByRole("link", { name: "Card-image font license", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Card-image font license", exact: true }),
  ).toBeVisible();
  const expected = await readFile(
    "assets/fonts/AtkinsonHyperlegible-OFL.txt",
    "utf8",
  );
  await expect
    .poll(() => page.getByTestId("card-font-license").textContent())
    .toBe(expected);
  await expect(
    page.getByText(
      /The font retains its own license, separately from the app's original MIT content\./,
    ),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});
