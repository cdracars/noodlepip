import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { raw, title, cardId } from "./fixtures/local-content-pack";

async function install(page: Page) {
  await page.goto("/packs");
  const picker = page.getByLabel("Choose content pack file", { exact: true });
  await expect(picker).toBeEnabled();
  await picker.setInputFiles({
    name: "original.json",
    mimeType: "application/json",
    buffer: Buffer.from(raw),
  });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Install this pack", exact: true })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toBeVisible();
}
async function saved(page: Page) {
  return parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
}

test("removing and reinstalling a real pack preserves saved notes and exact overdue schedules", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-11-30T12:00:00.000Z"));
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  const initial = JSON.stringify(library);
  parseLibrary(initial);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: initial },
  );
  await install(page);
  await page.goto(`/pack-card?id=${encodeURIComponent(cardId)}`);
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page
    .getByTestId("pack-card-reader")
    .getByRole("button", { name: "Save idea +", exact: true })
    .click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect(
    page.getByText("Saved in My pocket.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page
    .getByRole("button", { name: "Mark this idea learned", exact: true })
    .click();
  await expect(
    page.getByText("Learned. Recall is scheduled.", { exact: true }),
  ).toBeVisible();
  const learned = await saved(page);
  await page.clock.setFixedTime(new Date(learned.reviews[0].dueAt + 1000));
  await page.goto("/review");
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  const note = "My private bridge note must survive removing this pack.";
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill(note);
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect
    .poll(async () => (await saved(page)).reviews[0].attempts)
    .toBe(1);
  const assessed = await saved(page);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.goto("/packs");
  await page
    .getByRole("button", {
      name: "Remove pack: Original local experiments",
      exact: true,
    })
    .click();
  await expect(
    page.getByText(/saved reference.*reflection.*schedule.*will be kept/),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Confirm remove pack: Original local experiments",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.clock.setFixedTime(new Date(assessed.reviews[0].dueAt + 1000));
  await page.goto("/review");
  await expect(
    page.getByText(
      "1 unavailable idea is kept out of recall. Its saved note and due date are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toHaveCount(0);
  expect((await saved(page)).reviews).toEqual(assessed.reviews);
  await page.goto(`/pack-card?id=${encodeURIComponent(cardId)}`);
  await expect(
    page.getByText("This pack is not installed on this device.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByText(note, { exact: true })).toBeVisible();
  await install(page);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.goto("/review");
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  expect((await saved(page)).reviews).toEqual(assessed.reviews);
  expect((await saved(page)).learningEvents).toEqual(assessed.learningEvents);
});

test("an unavailable saved card removes only its confirmed collection membership and retries a failed write", async ({
  page,
}) => {
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.externalCards = [
    { id: cardId, title, packTitle: "Original local experiments" },
  ];
  library.collections[0].ideaIds = [cardId];
  library.collections.push({
    id: "weekend",
    name: "Weekend",
    description: "Private weekend shelf",
    ideaIds: [cardId],
  });
  library.readIds = [cardId];
  library.reviews = [
    {
      ideaId: cardId,
      dueAt: 1796212800000,
      lastReviewedAt: 1796126400000,
      step: 1,
      attempts: 1,
      reflection: "Keep my private bridge note.",
      suspended: false,
      reflectionRevision: null,
      assessmentRevision: null,
    },
  ];
  library.learningEvents = [{ ideaId: cardId, learnedAt: 1796040000000 }];
  const initial = JSON.stringify(parseLibrary(JSON.stringify(library)));
  await page.addInitScript(
    ({ key, initial }) => {
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, initial);
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (
          name === key &&
          sessionStorage.getItem("failMissingCardRemoval") === "yes"
        )
          throw new Error("Disk full");
        original.call(this, name, value);
      };
    },
    { key: storageKey, initial },
  );
  await page.goto(`/pack-card?id=${encodeURIComponent(cardId)}`);
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Content not installed", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Remove from Weekend", exact: true })
    .click();
  await expect(
    page.getByText(
      "Remove this saved reference from Weekend only? Your note, recall schedule and learning history will be kept.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(await saved(page)).toEqual(parseLibrary(initial));
  await page.evaluate(() =>
    sessionStorage.setItem("failMissingCardRemoval", "yes"),
  );
  await page
    .getByRole("button", { name: "Confirm remove from Weekend", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: /could not be confirmed/ }),
  ).toBeVisible();
  expect(await saved(page)).toEqual(parseLibrary(initial));
  await page.evaluate(() =>
    sessionStorage.removeItem("failMissingCardRemoval"),
  );
  await page
    .getByRole("button", { name: "Confirm remove from Weekend", exact: true })
    .click();
  await expect(
    page.getByText("Removed from Weekend.", { exact: true }),
  ).toBeVisible();
  const expected = parseLibrary(initial);
  expected.collections[1].ideaIds = [];
  expect(await saved(page)).toEqual(expected);
  await expect(
    page.getByRole("button", { name: "Remove from My pocket", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remove from Weekend", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Keep my private bridge note.", { exact: true }),
  ).toBeVisible();
});
