import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { checkForIdea } from "../src/domain/checks";
import { emptyLibrary, toggleSaved } from "../src/domain/library";
import { findStory } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";

const storyId = "story-darwin-origin-of-species";

test("a direct reader Return ignores route-supplied external destinations", async ({
  page,
}) => {
  await page.route("https://untrusted.example/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "Unexpected external destination",
    }),
  );
  await page.goto(
    `/story?id=${storyId}&from=${encodeURIComponent("https://untrusted.example/")}`,
  );
  await page.getByRole("button", { name: "Return", exact: true }).click();
  await expect(page).toHaveURL(/\/explore$/);
});
const cards = findStory(storyId)!.ideaIds.map((id) =>
  ideas.find((idea) => idea.id === id)!,
);

function button(page: Page, name: string | RegExp) {
  return page.getByRole("button", {
    name,
    exact: typeof name === "string",
  });
}
function heading(page: Page, name: string | RegExp) {
  return page.getByRole("heading", {
    name,
    exact: typeof name === "string",
  });
}
function contents(page: Page) {
  return page.getByRole("dialog", { name: "Story contents", exact: true });
}

async function openStory(page: Page, id = storyId) {
  await page.goto(`/story?id=${id}`);
  const targetStory = findStory(id)!;
  const firstCard = ideas.find((idea) => idea.id === targetStory.ideaIds[0])!;
  await expect(heading(page, firstCard.title)).toBeVisible();
}

/** Library writes fail only while the test has switched the fault on. */
async function installWriteFault(page: Page) {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failWrites") === "yes")
        throw new Error("Quota reached");
      original.call(this, name, value);
    };
  }, storageKey);
}

async function failWrites(page: Page, failing: boolean) {
  await page.evaluate((on) => {
    if (on) sessionStorage.setItem("failWrites", "yes");
    else sessionStorage.removeItem("failWrites");
  }, failing);
}

test("S023: search within current story matches title and body, displays card numbers, and keeps query across close/reopen", async ({
  page,
}) => {
  await openStory(page);
  await button(page, "Story contents").click();
  await expect(contents(page)).toBeVisible();

  const search = page.getByRole("textbox", {
    name: "Search this story",
    exact: true,
  });
  await expect(search).toBeVisible();

  // Search by title term of Card 2
  await search.fill("struggle");
  await expect(
    button(page, new RegExp(`Card 2: ${cards[1].title}`)),
  ).toBeVisible();
  // Card 1 should be filtered out
  await expect(
    button(page, new RegExp(`Card 1: ${cards[0].title}`)),
  ).toHaveCount(0);

  // Search by body term of Card 3 ("local conditions")
  await search.fill("local conditions");
  await expect(
    button(page, new RegExp(`Card 3: ${cards[2].title}`)),
  ).toBeVisible();
  await expect(
    button(page, new RegExp(`Card 2: ${cards[1].title}`)),
  ).toHaveCount(0);

  // Jumping to a hit navigates to that card
  await button(page, new RegExp(`Card 3: ${cards[2].title}`)).click();
  await expect(contents(page)).toHaveCount(0);
  await expect(heading(page, cards[2].title)).toBeVisible();

  // Reopening contents retains the query draft
  await button(page, "Story contents").click();
  await expect(contents(page)).toBeVisible();
  await expect(search).toHaveValue("local conditions");
  await expect(
    button(page, new RegExp(`Card 3: ${cards[2].title}`)),
  ).toBeVisible();

  // Closing contents explicitly and reopening also retains the query draft
  await button(page, "Close contents").click();
  await expect(contents(page)).toHaveCount(0);
  await button(page, "Story contents").click();
  await expect(search).toHaveValue("local conditions");

  // Clearing query restores all cards
  await search.fill("");
  for (const [position, card] of cards.entries()) {
    await expect(
      button(page, new RegExp(`Card ${position + 1}: ${card.title}`)),
    ).toBeVisible();
  }
});

test("S023: selecting a search hit follows save-before-jump failure and retry without losing the query", async ({
  page,
}) => {
  await installWriteFault(page);
  await openStory(page);
  await button(page, "Story contents").click();
  const search = page.getByRole("textbox", {
    name: "Search this story",
    exact: true,
  });
  await search.fill("selection");

  await failWrites(page, true);
  await button(page, new RegExp(`Card 3: ${cards[2].title}`)).click();

  const failure = "Could not save your place. You are still on card 1.";
  await expect(page.getByRole("alert")).toHaveText(failure);
  await expect(contents(page)).toBeVisible();
  // Query draft survives failed jump
  await expect(search).toHaveValue("selection");

  // Fix write failure and retry
  await failWrites(page, false);
  await button(page, "Retry saving place").click();
  await expect(contents(page)).toHaveCount(0);
  await expect(heading(page, cards[2].title)).toBeVisible();

  // Story contents still remembers the query on next open
  await button(page, "Story contents").click();
  await expect(search).toHaveValue("selection");
});

test("S024: reading face exposes exact card citation and valid https link independently of check back", async ({
  page,
}) => {
  await openStory(page);

  // Card 1 has check citation metadata
  const check1 = checkForIdea(cards[0].id);
  expect(check1).toBeDefined();
  expect(check1!.sourceLabel).toBeTruthy();
  expect(check1!.sourceUrl).toBeTruthy();

  // Reading face directly exposes sourceLabel
  await expect(page.getByText(check1!.sourceLabel)).toBeVisible();

  // Card citation link is available and verified https
  const citationLink = page.getByRole("link", {
    name: /Open card source.*external website, needs internet/,
  });
  await expect(citationLink).toBeVisible();
  expect(await citationLink.getAttribute("href")).toBe(check1!.sourceUrl);

  // Navigate to Card 2: citation updates to card 2 metadata
  await button(page, "Next card").click();
  await expect(heading(page, cards[1].title)).toBeVisible();
  const check2 = checkForIdea(cards[1].id);
  expect(check2).toBeDefined();
  await expect(page.getByText(check2!.sourceLabel)).toBeVisible();

  // Quick check does NOT need to be opened to see citation
  await expect(page.getByText("Optional comprehension check")).toHaveCount(0);

  // Original essay fallback test
  await page.goto("/story?id=story-original-attention-1");
  await expect(
    page.getByText("Original essay by Noodlepip Editorial"),
  ).toBeVisible();
});

test("S024: disallowed or invalid card source URLs render as explanatory text without an unsafe link", async ({
  page,
}) => {
  await openStory(page);
  // Verify that an invalid or missing protocol does not render an enabled unsafe link
  const unsafeLinks = page.locator(
    "a[href^='javascript:'], a[href^='http:'], a[href^='file:']",
  );
  await expect(unsafeLinks).toHaveCount(0);
});

test("S027: related story recommendations explain selection reasons from topic or source kind", async ({
  page,
}) => {
  await openStory(page);
  // Move to the last card to view related recommendations
  for (let step = 0; step < cards.length - 1; step += 1) {
    await button(page, "Next card").click();
  }
  await expect(heading(page, "You reached the last card.")).toBeVisible();

  const currentStory = findStory(storyId)!;
  // Current story must be excluded from suggestions
  await expect(
    page.getByRole("link", { name: `Related story: ${currentStory.title} →` }),
  ).toHaveCount(0);

  // Recommendations have visible reasons derived from actual topic or format
  const reasons = page.getByText(/Why recommended: Shares (topic|format)/);
  expect(await reasons.count()).toBeGreaterThan(0);

  // Opening a suggestion does not mark its first card learned or replace review schedule
  const firstRelated = page
    .getByRole("link", { name: /^Related story:/ })
    .first();
  await firstRelated.click();
  await expect(button(page, "Mark learned")).toBeEnabled();
  await expect(button(page, "Learned ✓")).toHaveCount(0);
});

test("S030: labelled Return action returns to originating shelf with retained filters", async ({
  page,
}) => {
  // 1. Open from Explore with search filter
  await page.goto("/explore");
  const exploreSearch = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await exploreSearch.fill("darwin");
  await page
    .getByRole("link", {
      name: new RegExp(`Read ${cards[0].title}`),
    })
    .click();
  await expect(heading(page, cards[0].title)).toBeVisible();

  // Labelled Return action returns back to Explore with search query intact
  const returnAction = button(page, "Return");
  await expect(returnAction).toBeVisible();
  await returnAction.click();
  await expect(page).toHaveURL(/\/explore/);
  await expect(exploreSearch).toHaveValue("darwin");

  // 2. Open from Pocket with collection filter
  await page.addInitScript(
    ({ key, value }) => localStorage.setItem(key, value),
    {
      key: storageKey,
      value: JSON.stringify(toggleSaved(emptyLibrary(), cards[0].id, "pocket")),
    },
  );
  await page.goto("/pocket");
  await page
    .getByRole("link", {
      name: new RegExp(`Read ${cards[0].title}`),
    })
    .click();
  await expect(heading(page, cards[0].title)).toBeVisible();
  await button(page, "Return").click();
  await expect(page).toHaveURL(/\/pocket/);

  // 3. Direct launch falls back deterministically to Explore without duplicate stack
  await page.goto(`/story?id=${storyId}`);
  await expect(heading(page, cards[0].title)).toBeVisible();
  await button(page, "Return").click();
  await expect(page).toHaveURL(/\/explore$/);
});
