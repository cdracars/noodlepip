import { expect, test } from "@playwright/test";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { cardId, raw, title } from "./fixtures/local-content-pack";

test("Library shows an installed saved card and keeps its unavailable reference after removal", async ({
  page,
}) => {
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.externalCards = [
    { id: cardId, title, packTitle: "Original local experiments" },
  ];
  library.collections[0].ideaIds = [cardId];
  library.discovery.seenIds = [cardId];
  const initial = JSON.stringify(parseLibrary(JSON.stringify(library)));
  await page.addInitScript(
    ({ key, value }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    { key: storageKey, value: initial },
  );
  await page.goto("/packs");
  const picker = page.getByLabel("Choose content pack file", { exact: true });
  await expect(picker).toBeEnabled();
  await picker.setInputFiles({
    name: "library.json",
    mimeType: "application/json",
    buffer: Buffer.from(raw),
  });
  await page
    .getByRole("button", { name: "Install this pack", exact: true })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toBeVisible();
  await page.goto("/settings");
  await expect(
    page.getByRole("link", { name: `Read ${title}`, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: `Read ${title}`, exact: true }),
  ).toHaveAttribute("href", `/pack-card?id=${encodeURIComponent(cardId)}`);
  await page.goto("/pocket");
  await expect(
    page.getByRole("link", { name: `Read ${title}`, exact: true }),
  ).toBeVisible();
  await page.goto("/packs");
  await page
    .getByRole("button", {
      name: "Remove pack: Original local experiments",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Confirm remove pack: Original local experiments",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toHaveCount(0);
  await page.goto("/settings");
  await expect(
    page.getByRole("link", {
      name: `Open unavailable saved idea: ${title}`,
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/pocket");
  const missing = page.getByRole("link", {
    name: `Open unavailable saved idea: ${title}`,
    exact: true,
  });
  await expect(missing).toBeVisible();
  await missing.click();
  await expect(
    page.getByText("This pack is not installed on this device.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);
});
