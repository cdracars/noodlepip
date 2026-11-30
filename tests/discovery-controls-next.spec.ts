import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { findStory } from "../src/domain/stories";

/**
 * Staged tracer: move to tests/discovery-controls-next.spec.ts before running.
 * Agreed seam: rendered app + real LibraryStore; only browser storage can fail.
 * Proposed public labels: Focused, Balanced, Wide; Save discovery preset;
 * Retry discovery preset; "Discovery preset saved. Refresh the feed to apply it."
 * Preset buttons expose aria-pressed for the draft, as topic preferences do.
 */
function shown(page: Page, text: string) {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}
function press(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true }).click();
}
function activeTitle(page: Page) {
  return page
    .getByTestId("active-card")
    .getByRole("heading")
    .first()
    .innerText();
}
async function activeTopic(page: Page) {
  const title = await activeTitle(page);
  const idea = ideas.find((candidate) => candidate.title === title);
  if (!idea)
    throw new Error(`Active card is missing from the catalog: ${title}`);
  return idea.topic;
}

test("a failed preset save retains its draft and accepted choice, and a retry changes discovery only after Refresh", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (
        name === key &&
        sessionStorage.getItem("fail-discovery-preset") === "yes"
      )
        throw new Error("Discovery preference write failed");
      write.call(this, name, value);
    };
  }, storageKey);

  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.discovery.interests = ["History"];
  // Every card is in the same seen/unlearned cohort. Paging must not change
  // eligibility and accidentally masquerade as applying a discovery preset.
  library.discovery.seenIds = ideas.map((idea) => idea.id);
  await page.goto("/settings");
  await page.evaluate(
    ([key, raw]) => localStorage.setItem(key, raw),
    [storageKey, JSON.stringify(library)],
  );
  await page.goto("/");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  const first = await activeTitle(page);
  expect(await activeTopic(page)).toBe("History");
  await press(page, "Next idea");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  const second = await activeTitle(page);
  expect(await activeTopic(page)).toBe("History");

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  const focused = page.getByRole("button", { name: "Focused", exact: true });
  const wide = page.getByRole("button", { name: "Wide", exact: true });
  await expect(focused).toHaveAttribute("aria-pressed", "true");
  await press(page, "Wide");
  await page.evaluate(() =>
    sessionStorage.setItem("fail-discovery-preset", "yes"),
  );
  await press(page, "Save discovery preset");
  await expect(page.getByRole("alert")).toContainText(
    "Your selection is still here",
  );
  await expect(wide).toHaveAttribute("aria-pressed", "true");
  await expect(
    shown(page, "Discovery preset saved. Refresh the feed to apply it."),
  ).toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem("fail-discovery-preset"));

  // An independent app load reads the accepted value through the public UI,
  // while the original mounted editor keeps its unsaved Wide draft.
  const accepted = await page.context().newPage();
  try {
    await accepted.goto("/settings");
    await expect(
      accepted.getByRole("button", { name: "Focused", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  } finally {
    await accepted.close();
  }
  await expect(wide).toHaveAttribute("aria-pressed", "true");
  await press(page, "Retry discovery preset");
  await expect(
    shown(page, "Discovery preset saved. Refresh the feed to apply it."),
  ).toBeVisible();

  // Use navigation, not page.goto/reload: the original queue must stay mounted.
  await page.getByRole("link", { name: "← Back to feed", exact: true }).click();
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  expect(await activeTitle(page)).toBe(second);
  await press(page, "Previous idea");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  expect(await activeTitle(page)).toBe(first);
  await press(page, "Next idea");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  expect(await activeTitle(page)).toBe(second);

  await press(page, "Refresh feed");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  expect(await activeTopic(page)).toBe("History");
  await press(page, "Next idea");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  expect(await activeTopic(page)).not.toBe("History");

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(wide).toBeVisible();
  await page.reload();
  await expect(wide).toHaveAttribute("aria-pressed", "true");
});

test("source hiding confirms its real scope, keeps a failed choice, and restoring waits for Refresh", async ({
  page,
}) => {
  const story = findStory("story-snow-cholera-1854")!;
  const alternate = ideas.find((idea) => idea.id === "leave-a-door-open")!;
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.discovery.interests = ["History"];
  library.discovery.seenIds = ideas.map((idea) => idea.id);
  library.discovery.dismissedIds = ideas
    .filter(
      (idea) => !story.ideaIds.includes(idea.id) && idea.id !== alternate.id,
    )
    .map((idea) => idea.id);
  await page.addInitScript((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("fail-source-hide") === "yes")
        throw new Error("Source write failed");
      write.call(this, name, value);
    };
  }, storageKey);
  await page.goto("/settings");
  await page.evaluate(
    ([key, raw]) => localStorage.setItem(key, raw),
    [storageKey, JSON.stringify(library)],
  );
  await page.goto("/");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  const first = await activeTitle(page);
  await press(page, "Hide source");
  const confirmation = `Hide “${story.title}” from discovery? ${story.ideaIds.length} catalog cards.`;
  await expect(shown(page, confirmation)).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("fail-source-hide", "yes"));
  await press(page, "Confirm hide source");
  await expect(page.getByRole("alert")).toContainText(
    "Could not hide this source",
  );
  await expect(shown(page, confirmation)).toBeVisible();
  expect(await activeTitle(page)).toBe(first);
  await page.evaluate(() => sessionStorage.removeItem("fail-source-hide"));
  await press(page, "Retry hiding source");
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("heading", { name: alternate.title, exact: true }),
  ).toBeVisible();
  await expect(shown(page, confirmation)).toHaveCount(0);

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await press(page, `Restore source: ${story.title}`);
  await expect(
    shown(page, "Source restored. Refresh the feed to rediscover it."),
  ).toBeVisible();
  await page.getByRole("link", { name: "← Back to feed", exact: true }).click();
  expect(await activeTitle(page)).toBe(alternate.title);
  await press(page, "Next idea");
  await expect(
    page
      .getByRole("button", { name: "Refresh feed", exact: true })
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("heading", { name: alternate.title, exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Refresh feed", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  expect(await activeTopic(page)).toBe("History");
});
