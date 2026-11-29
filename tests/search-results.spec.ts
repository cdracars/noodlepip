import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, type Library } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

function libraryWithPersonalCards(
  cards: readonly (readonly [string, string, string])[],
) {
  let library: Library = emptyLibrary();
  cards.forEach(([id, title, body], index) => {
    library = savePersonalIdea(
      library,
      { title, body, topic: "Learning", prompt: "Why?" },
      id,
      index + 1,
      null,
    );
  });
  return library;
}

async function openExplore(page: Page, library?: Library) {
  if (library) {
    await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
      key: storageKey,
      raw: JSON.stringify(library),
    });
  }
  await page.goto("/explore");
}

async function searchFor(page: Page, query: string) {
  const searchInput = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await searchInput.fill(query);
}

test("S034: Search results show accessible body excerpt with highlighted words and no HTML injection", async ({
  page,
}) => {
  const library = libraryWithPersonalCards([
    [
      "personal-finches",
      "Galapagos Notes",
      "During the voyage Darwin observed diverse finches across the islands. More observations were recorded.",
    ],
  ]);
  await openExplore(page, library);
  await searchFor(page, "diverse finches");

  const searchBox = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await expect(searchBox).toHaveValue("diverse finches");

  // Filter to personal writing to isolate our card
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Personal writing", exact: true })
    .click();

  // Excerpt is rendered with coherent sentence accessibilityLabel
  const sentence =
    "During the voyage Darwin observed diverse finches across the islands.";
  const excerptText = page.getByLabel(sentence);
  await expect(excerptText).toBeVisible();

  // Highlight contains the matched phrase
  await expect(excerptText.getByText("diverse finches")).toBeVisible();

  // Ensure no raw HTML tags leaked into the DOM text
  const innerHTML = await excerptText.innerHTML();
  expect(innerHTML).not.toContain("<mark>");
  expect(innerHTML).not.toContain("<b>");
  expect(innerHTML).not.toContain("&lt;");
});

test("S035: Switching between flat list and group by source preserves query and separates personal writing", async ({
  page,
}) => {
  const library = libraryWithPersonalCards([
    [
      "personal-evolution",
      "My Evolution Reflection",
      "Reflecting on the evolution of natural traits.",
    ],
  ]);
  await openExplore(page, library);
  await searchFor(page, "evolution");

  const flatButton = page.getByRole("button", {
    name: "Flat list",
    exact: true,
  });
  const groupButton = page.getByRole("button", {
    name: "Group by source",
    exact: true,
  });

  await expect(flatButton).toHaveAttribute("aria-pressed", "true");
  await expect(groupButton).toHaveAttribute("aria-pressed", "false");

  // Switch to grouped mode
  await groupButton.click();
  await expect(groupButton).toHaveAttribute("aria-pressed", "true");
  await expect(flatButton).toHaveAttribute("aria-pressed", "false");

  // Query is retained
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toHaveValue("evolution");

  // Separates private writing under its own header
  await expect(page.getByText("Your private writing").first()).toBeVisible();
  await expect(page.getByText("My Evolution Reflection")).toBeVisible();

  // Switch back to flat list
  await flatButton.click();
  await expect(flatButton).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toHaveValue("evolution");
});

test("S039: Initial idea results are bounded, Show more expands, and returning from story retains query and expanded state", async ({
  page,
}) => {
  await openExplore(page);

  // Full catalog count is reported
  await expect(page.getByText(/\d+ little ideas · No rush/)).toBeVisible();

  // "Show more" button is visible initially when catalog exceeds bounded initial page
  const showMore = page.getByRole("button", {
    name: "Show more",
    exact: true,
  });
  await expect(showMore).toBeVisible();

  // Perform a search that has multiple results across pages
  await searchFor(page, "the");
  await expect(showMore).toBeVisible();

  // Expand results
  await showMore.click();

  // Open an idea card
  const readLinks = page.getByRole("link", { name: /^Read / });
  const count = await readLinks.count();
  expect(count).toBeGreaterThan(12);

  const laterCard = readLinks.nth(13);
  await expect(laterCard).toBeVisible();
  await laterCard.click();

  // On story page
  await expect(page).toHaveURL(/\/story\?/);

  // Return to Explore
  const returnButton = page.getByRole("button", {
    name: "Return",
    exact: true,
  });
  if (await returnButton.isVisible()) {
    await returnButton.click();
  } else {
    await page.getByRole("link", { name: "Explore stories →" }).click();
  }

  // Exact query is retained
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toHaveValue("the");

  // Expanded page count is retained (more than initial 12 cards still visible)
  const afterCount = await page.getByRole("link", { name: /^Read / }).count();
  expect(afterCount).toBeGreaterThanOrEqual(14);
});

test("S040: Spelling suggestion offered on empty search and selecting it explicitly updates query; unrelated query has no suggestions", async ({
  page,
}) => {
  await openExplore(page);

  // Search for misspelled topic "sciense"
  await searchFor(page, "sciense");

  // Suggestion box appears with "Did you mean:" and suggestion for "Science"
  await expect(
    page.getByText("No ideas match “sciense”. Did you mean:"),
  ).toBeVisible();
  const suggestionButton = page.getByRole("button", {
    name: "Search for Science",
    exact: true,
  });
  await expect(suggestionButton).toBeVisible();

  // Explicitly selecting suggestion updates query and finds results
  await suggestionButton.click();
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toHaveValue("Science");
  await expect(page.getByText(/\d+ little ideas · No rush/)).toBeVisible();

  // Unrelated query has a clean no-suggestion state
  await searchFor(page, "zzzz-completely-unrelated-no-results-987");
  await expect(
    page.getByText(
      "No ideas match these filters. Try a different word or topic, or clear filters to start again.",
    ),
  ).toBeVisible();
  await expect(page.getByText("Did you mean:")).toHaveCount(0);
});
