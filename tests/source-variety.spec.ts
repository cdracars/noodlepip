import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, markRead, type Library } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { findStory } from "../src/domain/stories";

const darwinStory = "story-darwin-origin-of-species";
const relaxedReason = /Only one source fits this step's priorities/;

/** Hidden screens stay mounted in the navigator, so read only what is on show. */
function shown(page: Page, text: string) {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}
function press(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true }).click();
}
/** Writes the library the app would read on load, then opens the feed afresh. */
async function seedLibrary(page: Page, library: Library) {
  await page.goto("/settings");
  await page.evaluate(
    ([key, raw]) => localStorage.setItem(key, raw),
    [storageKey, JSON.stringify(library)],
  );
  await page.goto("/");
}

test("when one source is all a step offers, its cards say the source repeats and the other cards do not", async ({
  page,
}) => {
  // Every idea outside one five-card story is already learned, so that story is the only unlearned cohort.
  const darwin = findStory(darwinStory)!;
  let library = emptyLibrary();
  library.discovery.onboardingDone = true;
  for (const idea of ideas)
    if (!darwin.ideaIds.includes(idea.id)) library = markRead(library, idea.id);
  await seedLibrary(page, library);

  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  // The first card of the step has no earlier card, so it cannot carry the repeat reason.
  await press(page, "Why this card");
  await expect(
    page.getByText(relaxedReason).filter({ visible: true }),
  ).toHaveCount(0);
  await press(page, "Why this card");

  await press(page, "Next idea");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  await press(page, "Why this card");
  await expect(
    page.getByText(relaxedReason).filter({ visible: true }),
  ).toBeVisible();
});
