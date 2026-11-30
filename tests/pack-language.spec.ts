import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";
import { buildLocalPackFixture } from "./fixtures/local-content-pack";

test.use({ locale: "es-MX" });
const enTitle = "Original English routing fixture";
const esTitle = "Original Spanish-tag routing fixture";
async function install(
  page: Page,
  language: string,
  packId: string,
  title: string,
) {
  await page.goto("/packs");
  await expect(
    page.getByLabel("Choose content pack file", { exact: true }),
  ).toBeEnabled();
  await page
    .getByLabel("Choose content pack file", { exact: true })
    .setInputFiles({
      name: `${packId}.noodlepip.json`,
      mimeType: "application/json",
      buffer: Buffer.from(
        buildLocalPackFixture({ packId, language, title, packTitle: title }),
      ),
    });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Install this pack", exact: true })
    .click();
  await expect(page.getByTestId(`installed-pack-${packId}`)).toContainText(
    "1.0.0",
  );
}
test.beforeEach(async ({ page }) => {
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.readIds = ideas.map((idea) => idea.id);
  library.preferences.language = "en";
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
  await install(page, "en-US", "language-en", enTitle);
  await install(page, "es-ES", "language-es", esTitle);
});
test("device language chooses installed feed text, independent of English navigation; removal drops it", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("heading", { name: esTitle, exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).discovery.resumeId,
        storageKey,
      ),
    )
    .toBe("pack:language-es:card:one");
  const seen = parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
  expect(seen.readIds).not.toContain("pack:language-es:card:one");
  expect(seen.reviews).toEqual([]);
  expect(seen.learningEvents).toEqual([]);
  await page.goto("/packs");
  await page
    .getByRole("button", { name: `Remove pack: ${esTitle}`, exact: true })
    .click();
  await page
    .getByRole("button", {
      name: `Confirm remove pack: ${esTitle}`,
      exact: true,
    })
    .click();
  await expect(page.getByTestId("installed-pack-language-es")).toHaveCount(0);
  await page.goto("/");
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("heading", { name: enTitle, exact: true }),
  ).toBeVisible();
  const removed = parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
  expect(removed.readIds).toEqual(seen.readIds);
  expect(removed.reviews).toEqual([]);
  expect(removed.discovery.seenIds).toContain("pack:language-es:card:one");
});
test("Explore language composes with query and presets explicitly restore All languages", async ({
  page,
}) => {
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("routing fixture");
  await expect(
    page.getByRole("link", { name: `Read ${enTitle}`, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: `Read ${esTitle}`, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Content language: es", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: `Read ${esTitle}`, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: `Read ${enTitle}`, exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText(
      "Content language is not stored in saved searches. Applying a saved search resets it to All languages.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Saved search name", exact: true })
    .fill("Routing examples");
  await page
    .getByRole("button", { name: "Save current search", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Apply saved search: Routing examples",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Apply saved search: Routing examples",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("link", { name: `Read ${enTitle}`, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: `Read ${esTitle}`, exact: true }),
  ).toBeVisible();
});
