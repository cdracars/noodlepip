import { expect, test, type Page } from "@playwright/test";
import { ideas, ideaTopics } from "../src/domain/catalog";
import { emptyLibrary, markRead, type Library } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { stories } from "../src/domain/stories";

/** Hidden screens stay mounted in the navigator, so read only what is on show. */
function shown(page: Page, text: string) {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}
function pressVisible(page: Page, name: string) {
  return page
    .getByRole("button", { name, exact: true })
    .filter({ visible: true })
    .click();
}
function activeCard(page: Page) {
  return page.getByTestId("active-card");
}
function activeTitle(page: Page) {
  return activeCard(page).getByRole("heading").first().innerText();
}
async function startSession(page: Page) {
  await page.goto("/");
  await pressVisible(page, "Skip for now");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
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
async function storedLibrary(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), storageKey);
}

test("a books-only session shows only book-backed cards, and All brings every kind back", async ({
  page,
}) => {
  const book = stories.find((story) => story.kind === "book")!;
  const article = stories.find((story) => story.kind === "article")!;
  const eligible = new Set([book.ideaIds[0], article.ideaIds[0]]);
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.discovery.dismissedIds = ideas
    .filter((idea) => !eligible.has(idea.id))
    .map((idea) => idea.id);
  await seedLibrary(page, library);
  await pressVisible(page, "Books");
  await expect(activeCard(page)).toContainText(book.title);
  await expect(shown(page, "Card 1 of 1")).toBeVisible();
  await pressVisible(page, "All sources");
  await expect(activeCard(page)).toContainText(book.title);
  const counter = page.getByText(/^Card [12] of 2$/).filter({ visible: true });
  await expect(counter).toBeVisible();
  const position = await counter.innerText();
  await pressVisible(
    page,
    position.startsWith("Card 1 ") ? "Next idea" : "Previous idea",
  );
  await expect(activeCard(page)).toContainText(article.title);
});

test("choosing a source kind writes nothing, and a card that still belongs stays on show", async ({
  page,
}) => {
  await startSession(page);
  const before = await storedLibrary(page);
  await pressVisible(page, "Books");
  const onShow = await activeTitle(page);
  await pressVisible(page, "All sources");
  await expect(
    activeCard(page).getByRole("heading", { name: onShow, exact: true }),
  ).toBeVisible();
  await pressVisible(page, "Books");
  await expect(
    activeCard(page).getByRole("heading", { name: onShow, exact: true }),
  ).toBeVisible();
  expect(await storedLibrary(page)).toBe(before);
});

test("an unavailable kind offers a reachable reset that keeps learning history", async ({
  page,
}) => {
  // Only Science is left in this feed, and no original series is about Science.
  const science = ideas.find((idea) => idea.topic === "Science")!;
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.preferences.hiddenTopics = ideaTopics.filter(
    (topic) => topic !== "Science",
  );
  await seedLibrary(page, markRead(library, science.id));
  await pressVisible(page, "Original series");
  await expect(
    shown(page, "No cards from this source kind right now."),
  ).toBeVisible();
  await pressVisible(page, "Show all sources");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  const after = JSON.parse((await storedLibrary(page)) ?? "null") as Library;
  expect(after.readIds).toContain(science.id);
});

test("turning unseen off keeps a books-only five-card recap instead of using raw feed positions", async ({
  page,
}) => {
  await startSession(page);
  await pressVisible(page, "Books");
  for (let position = 2; position <= 3; position++) {
    await pressVisible(page, "Next idea");
    await expect(shown(page, `Card ${position} of 5`)).toBeVisible();
  }
  const title = await activeTitle(page);
  await pressVisible(page, "Unseen only");
  await expect(activeCard(page)).toContainText(title);
  await pressVisible(page, "Unseen only");
  await expect(shown(page, "Card 3 of 5")).toBeVisible();
  await expect(activeCard(page)).toContainText(title);
});
