import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";

// Explicit legacy data reaches the old export's feature RED while the parallel
// preference owner migrates the live Library interface.
function legacyLibrary(resumeId: string) {
  return {
    version: 5,
    collections: [
      { id: "pocket", name: "Reading nook", ideaIds: [] },
      { id: "research", name: "Research", ideaIds: [] },
    ],
    readIds: [],
    reviews: [],
    personalIdeas: [],
    discovery: {
      onboardingDone: true,
      interests: [],
      dismissedIds: [],
      seenIds: [],
      resumeId,
      storyPositions: {},
    },
    learningEvents: [],
    preferences: { dailyGoal: 5, readerSize: "standard", hiddenTopics: [] },
  };
}

async function seedLibrary(page: Page, ideaId: string) {
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(legacyLibrary(ideaId)),
  });
}

test("feed paging identifies the complete current card in one persistent polite status without changing its visible counter", async ({
  page,
}) => {
  const opening = ideas.find(
    (idea) => idea.id === "discovery-darwin-domestic-pigeons",
  )!;
  await seedLibrary(page, opening.id);
  await page.goto("/?format=read");
  const status = page.getByRole("status", {
    name: "Current card",
    exact: true,
  });
  await expect(status).toHaveCount(1);
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(status).toHaveAttribute("aria-atomic", "true");
  await expect(status).toHaveText(`Card 1 of 5: ${opening.title}`);
  const originalStatus = await status.elementHandle();
  const visibleCounter = page.getByText("Card 1 of 5", { exact: true });
  await expect(visibleCounter).toBeVisible();
  await expect(visibleCounter).not.toHaveAttribute("aria-live", "polite");

  await page.getByRole("button", { name: "Next idea", exact: true }).click();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  const title = await page
    .getByTestId("active-card")
    .getByRole("heading")
    .first()
    .innerText();
  await expect(status).toHaveText(`Card 2 of 5: ${title}`);
  expect(
    await status.evaluate(
      (current, original) => current === original,
      originalStatus,
    ),
  ).toBe(true);
  await expect(
    page.getByRole("status", { name: "Current card", exact: true }),
  ).toHaveCount(1);

  // Save and disclosure actions are separate events, not new card announcements.
  await page
    .getByTestId("active-card")
    .getByRole("button", { name: "Why this card", exact: true })
    .click();
  await expect(status).toHaveText(`Card 2 of 5: ${title}`);
  await page
    .getByRole("button", { name: "Previous idea", exact: true })
    .click();
  await expect(status).toHaveText(`Card 1 of 5: ${opening.title}`);
});

test("collection save announcements name the selected custom or renamed permanent collection after success", async ({
  page,
}) => {
  const id = "discovery-darwin-domestic-pigeons";
  await seedLibrary(page, id);
  await page.goto(`/story?id=story-darwin-origin-of-species&idea=${id}`);
  await page.getByRole("button", { name: "Save idea +", exact: true }).click();
  const status = page.getByRole("status", {
    name: "Collection save status",
    exact: true,
  });
  await expect(status).toHaveText("");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await page.getByRole("button", { name: "+ Research", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "✓ Research", exact: true }),
  ).toBeVisible();
  await expect(status).toHaveText("Saved in Research.");
  const savedInResearch = await page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key)!).collections.find(
        (collection: { id: string; ideaIds: string[] }) =>
          collection.id === "research",
      ).ideaIds,
    storageKey,
  );
  expect(savedInResearch).toEqual([id]);
  await page
    .getByRole("button", { name: "+ Reading nook", exact: true })
    .click();
  await expect(status).toHaveText("Saved in Reading nook.");
  await page.getByRole("button", { name: "✓ Research", exact: true }).click();
  await expect(status).toHaveText("Removed from Research.");
  expect(await status.innerText()).not.toContain("Pocket");
});

test("failed collection persistence announces an error without a saved result and retry reports the real destination", async ({
  page,
}) => {
  const id = "discovery-darwin-domestic-pigeons";
  await seedLibrary(page, id);
  await page.addInitScript((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (
        name === key &&
        sessionStorage.getItem("failAnnouncementSave") === "yes"
      )
        throw new Error("Storage quota fixture");
      return write.call(this, name, value);
    };
  }, storageKey);
  await page.goto(`/story?id=story-darwin-origin-of-species&idea=${id}`);
  await page.getByRole("button", { name: "Save idea +", exact: true }).click();
  const status = page.getByRole("status", {
    name: "Collection save status",
    exact: true,
  });
  await expect(status).toHaveText("");
  await page.evaluate(() =>
    sessionStorage.setItem("failAnnouncementSave", "yes"),
  );
  await page.getByRole("button", { name: "+ Research", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save that change. Please try again.",
  );
  await expect(status).toHaveText("");
  await expect(
    page.getByRole("button", { name: "+ Research", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "✓ Research", exact: true }),
  ).toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem("failAnnouncementSave"));
  await page.getByRole("button", { name: "+ Research", exact: true }).click();
  await expect(status).toHaveText("Saved in Research.");
  await expect(page.getByRole("alert")).toHaveCount(0);
});
