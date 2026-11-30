import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, newReview, parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

const card = ideas.find(
  (idea) => idea.id === "discovery-darwin-domestic-pigeons",
)!;
const note =
  "At dinner I will put my phone out of reach before I open my book.";

test("S090 a legacy reflection keeps its unknown source revision and unchanged practice after Keep and reload", async ({
  page,
}) => {
  const fixture = emptyLibrary();
  fixture.discovery.onboardingDone = true;
  fixture.collections[0].ideaIds = [card.id];
  fixture.readIds = [card.id];
  fixture.learningEvents = [
    { ideaId: card.id, learnedAt: Date.UTC(2019, 11, 31, 12) },
  ];
  fixture.reviews = [
    {
      ...newReview(card.id),
      reflection: note,
      reflectionRevision: null,
      assessmentRevision: null,
      lastReviewedAt: Date.UTC(2020, 0, 1, 12),
      dueAt: Date.UTC(2020, 0, 8, 12),
      attempts: 3,
      step: 2,
    },
  ];
  // Validate the actual current schema before the browser can inherit this
  // fixture. Seed only once: reload must retain the app's real stored result.
  const seeded = parseLibrary(JSON.stringify(fixture));
  expect(seeded.version).toBe(11);
  const raw = JSON.stringify(seeded);
  await page.addInitScript(
    ({ key, value }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    { key: storageKey, value: raw },
  );

  await page.goto("/review");
  await page
    .getByRole("link", {
      name: `Edit reflection: ${card.title}`,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/\/reflection\?id=/);
  await expect(
    page.getByRole("heading", { name: "Edit your reflection", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your reflection", exact: true }),
  ).toHaveValue(note);

  // Expected initial RED: this source-context heading does not exist yet.
  await expect(
    page.getByRole("heading", {
      name: "Source context for this reflection",
      exact: true,
    }),
  ).toBeVisible();
  const context = page.getByRole("region", {
    name: "Source context for this reflection",
    exact: true,
  });
  await expect(
    context.getByText("Revision not recorded.", { exact: true }),
  ).toBeVisible();
  // The current bundled card is known, but it cannot stand in for the unknown
  // original context. A separate Current card region may show it honestly.
  await expect(context.getByText(card.body, { exact: true })).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);

  await page
    .getByRole("button", { name: "Keep this reflection", exact: true })
    .click();
  await expect(
    page.getByText("Reflection kept.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Edit your reflection", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your reflection", exact: true }),
  ).toHaveValue(note);
  await expect(
    context.getByText("Revision not recorded.", { exact: true }),
  ).toBeVisible();
  await expect(context.getByText(card.body, { exact: true })).toHaveCount(0);
  const retained = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(retained).toBe(raw);
  expect(parseLibrary(retained!).reviews[0]).toEqual(seeded.reviews[0]);
});
