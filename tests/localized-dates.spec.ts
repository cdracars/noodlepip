import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { learnIdea } from "../src/domain/discovery";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

test.use({ locale: "en-US", timezoneId: "America/New_York" });

test("manual Spanish formats history dates without moving calendar learning or review instants", async ({
  page,
}) => {
  const now = Date.parse("2024-03-15T12:00:00-04:00");
  const learnedAt = Date.parse("2024-03-10T00:30:00-05:00");
  const library = learnIdea(emptyLibrary(), ideas[0].id, learnedAt);
  library.reviews[0].dueAt = Date.parse("2024-03-16T12:00:00-04:00");
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.clock.install({ time: now });
  await page.addInitScript(
    ({ key, bytes }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, bytes);
    },
    { key: storageKey, bytes: raw },
  );
  await page.goto("/settings");
  await page
    .getByRole("button", { name: "Español (AI draft)", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save language", exact: true })
    .click();
  await expect(
    page.getByText("Language saved.", { exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page
    .getByRole("link", { name: "Today and learning history", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A little, every day.", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/^Next due:/)).toContainText(
    "16/3/24, 12:00 · mañana",
  );
  await page
    .getByRole("button", { name: "Browse history by month", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "marzo de 2024", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^View learning on / }),
  ).toHaveCount(31);
  await page
    .getByRole("button", { name: /^View learning on .*10 mar$/ })
    .click();
  await expect(
    page.getByRole("link", {
      name: `Read learned idea: ${ideas[0].title}`,
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(saved);
  const reopened = parseLibrary(saved!);
  expect(reopened.preferences.language).toBe("es");
  expect(reopened.learningEvents).toEqual(library.learningEvents);
  expect(reopened.readIds).toEqual(library.readIds);
  expect(reopened.reviews).toEqual(library.reviews);
});
