import { expect, test, type Page } from "@playwright/test";
import { ideas, ideaTopics } from "../src/domain/catalog";
import { emptyLibrary, markRead, type Library } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { findStory } from "../src/domain/stories";

const snowStory = "story-snow-cholera-1854";

/** Hidden screens stay mounted in the navigator, so read only what is on show. */
function shown(page: Page, text: string) {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}
function press(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true }).click();
}
function activeCard(page: Page) {
  return page.getByTestId("active-card");
}
function activeTitle(page: Page) {
  return activeCard(page).getByRole("heading").first().innerText();
}
async function startSession(page: Page) {
  await page.goto("/");
  await press(page, "Skip for now");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
}
/** A reader who has finished onboarding, with the library shaped by the test. */
function onboarded(change: (library: Library) => void = () => {}): Library {
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  change(library);
  return library;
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
/** Moves through the feed until a card offers the named link. */
async function reachCardOffering(page: Page, name: string) {
  const link = page.getByRole("link", { name, exact: true }).filter({
    visible: true,
  });
  for (let step = 0; step < 150; step++) {
    if ((await link.count()) > 0) return;
    if (
      (await page
        .getByRole("button", { name: "Next idea", exact: true })
        .filter({ visible: true })
        .count()) > 0
    )
      await press(page, "Next idea");
    else await press(page, "Continue exploring");
  }
  throw new Error(`No card offered the link: ${name}`);
}

test("why this card lists only real signals and opening it changes neither the card nor learning", async ({
  page,
}) => {
  await startSession(page);
  const first = await activeTitle(page);
  await press(page, "Why this card");
  await expect(
    page.getByText(/Not marked learned yet$/).filter({ visible: true }),
  ).toBeVisible();
  // A fresh library has no chosen interests and no saved topics to cite.
  await expect(page.getByText(/Matches your chosen interest/)).toHaveCount(0);
  await expect(
    page.getByText(/Shares a topic with ideas you saved/),
  ).toHaveCount(0);
  await press(page, "Why this card");
  await expect(page.getByText(/Not marked learned yet$/)).toHaveCount(0);
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  expect(await activeTitle(page)).toBe(first);
  await expect(
    page.getByRole("button", { name: "Mark learned", exact: true }),
  ).toBeEnabled();
});

test("unseen-only keeps the five-card session stable while recording its own exposures", async ({
  page,
}) => {
  await startSession(page);
  await press(page, "Unseen only");
  const first = await activeTitle(page);
  await press(page, "Next idea");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Previous idea", exact: true }),
  ).toBeEnabled();
  await press(page, "Previous idea");
  expect(await activeTitle(page)).toBe(first);
  for (let index = 0; index < 5; index++) await press(page, "Next idea");
  await expect(
    page.getByRole("button", { name: "Continue exploring", exact: true }),
  ).toBeVisible();
});

test("switching unseen mode off keeps a later active card in its visible window", async ({
  page,
}) => {
  await startSession(page);
  for (let i = 0; i < 5; i++) await press(page, "Next idea");
  await press(page, "Continue exploring");
  for (let i = 0; i < 5; i++) await press(page, "Previous idea");
  await press(page, "Unseen only");
  await press(page, "Next idea");
  const current = await activeTitle(page);
  await press(page, "Unseen only");
  expect(await activeTitle(page)).toBe(current);
});

test("all-hidden discovery keeps its direct settings recovery in unseen mode", async ({
  page,
}) => {
  await seedLibrary(
    page,
    onboarded((library) => {
      library.preferences.hiddenTopics = [...ideaTopics];
    }),
  );
  await press(page, "Unseen only");
  await expect(
    page.getByRole("link", { name: "Manage hidden topics", exact: true }),
  ).toBeVisible();
  await expect(shown(page, "No unseen cards are left.")).toHaveCount(0);
});

test("when every topic is hidden the empty discovery page links to topic settings and recovers after refresh", async ({
  page,
}) => {
  await seedLibrary(
    page,
    onboarded((library) => {
      library.preferences.hiddenTopics = [...ideaTopics];
    }),
  );
  await expect(shown(page, "Nothing in this feed right now.")).toBeVisible();
  await page
    .getByRole("link", { name: "Manage hidden topics", exact: true })
    .click();
  await expect(page).toHaveURL(/\/settings$/);
  await page
    .getByRole("button", { name: "Show all topics", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save hidden topics", exact: true })
    .click();
  await page.goto("/");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
});

test("unseen-only keeps the card on show and offers all eligible cards when none are unseen", async ({
  page,
}) => {
  await startSession(page);
  await press(page, "Next idea");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  const second = await activeTitle(page);
  await press(page, "Unseen only");
  await expect(
    activeCard(page).getByRole("heading", { name: second, exact: true }),
  ).toBeVisible();
  // Exposures recorded by moving on must not rebuild the queue under the reader.
  await press(page, "Next idea");
  expect(await activeTitle(page)).not.toBe(second);

  const everySeen = onboarded((library) => {
    library.discovery.seenIds = ideas.map((idea) => idea.id);
  });
  await seedLibrary(page, everySeen);
  const opening = await activeTitle(page);
  await press(page, "Unseen only");
  await expect(
    activeCard(page).getByRole("heading", { name: opening, exact: true }),
  ).toBeVisible();
  await press(page, "Next idea");
  await expect(shown(page, "No unseen cards are left.")).toBeVisible();
  await press(page, "All eligible cards");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
});

test("previewing the next session shows its real mix and changes no count", async ({
  page,
}) => {
  await startSession(page);
  for (const position of [2, 3, 4, 5]) {
    await press(page, "Next idea");
    await expect(shown(page, `Card ${position} of 5`)).toBeVisible();
  }
  await press(page, "Next idea");
  await expect(shown(page, "5 ideas seen")).toBeVisible();
  await press(page, "Preview next session");
  await expect(shown(page, "Next 5 cards")).toBeVisible();
  const mix = await page
    .getByText(/^Read \d+ · Watch \d+ · Try \d+$/)
    .filter({ visible: true })
    .innerText();
  const counts = mix.match(/\d+/g)?.map(Number) ?? [];
  expect(counts.reduce((sum, count) => sum + count, 0)).toBe(5);
  await expect(shown(page, "5 ideas seen")).toBeVisible();
  await press(page, "Hide next session");
  await expect(shown(page, "Next 5 cards")).toHaveCount(0);
});

test("continuing a source opens its first unlearned card, whatever position was saved", async ({
  page,
}) => {
  const story = findStory(snowStory)!;
  await seedLibrary(
    page,
    onboarded((library) => {
      library.preferences.hiddenTopics = [];
      library.discovery.interests = ["History"];
      library.discovery.dismissedIds = ideas
        .filter((item) => !story.ideaIds.includes(item.id))
        .map((item) => item.id);
      library.readIds = [story.ideaIds[0], story.ideaIds[1]];
      library.discovery.storyPositions = { [snowStory]: story.ideaIds[4] };
    }),
  );
  await reachCardOffering(page, "Continue source from first unlearned card");
  await page
    .getByRole("link", {
      name: "Continue source from first unlearned card",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(new RegExp(`idea=${story.ideaIds[2]}(&|$)`));
  const third = ideas.find((idea) => idea.id === story.ideaIds[2])!;
  await expect(
    page.getByRole("heading", { name: third.title, exact: true }),
  ).toBeVisible();
});

test("a fully learned source offers a start-again label and keeps every learned mark", async ({
  page,
}) => {
  const story = findStory(snowStory)!;
  let library = onboarded((draft) => {
    draft.discovery.interests = ["History"];
    draft.discovery.dismissedIds = ideas
      .filter((item) => !story.ideaIds.includes(item.id))
      .map((item) => item.id);
  });
  for (const id of story.ideaIds) library = markRead(library, id);
  await seedLibrary(page, library);
  await reachCardOffering(page, "Start this source again from its first card");
  await page
    .getByRole("link", {
      name: "Start this source again from its first card",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(new RegExp(`idea=${story.ideaIds[0]}(&|$)`));
  const stored = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}").readIds.length,
    storageKey,
  );
  expect(stored).toBe(story.ideaIds.length);
});
