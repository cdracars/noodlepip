import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, type Library } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

const syntaxMessage =
  "Add a closing quotation mark to search for an exact phrase, or delete the opening one. Your search is still here.";

function libraryWith(cards: readonly (readonly [string, string, string])[]) {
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

async function openExplore(page: Page, library: Library) {
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/explore");
}

async function searchFor(page: Page, query: string) {
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill(query);
}

async function showOnlyPersonalWriting(page: Page) {
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Personal writing", exact: true })
    .click();
}

async function readIdeaCount(page: Page): Promise<number> {
  const text = await page
    .getByText(/^\d+ little ideas? · No rush$/u)
    .textContent();
  return Number(text?.split(" ")[0]);
}

test("an exact phrase requires contiguous words and ignores the same words spread apart", async ({
  page,
}) => {
  await openExplore(
    page,
    libraryWith([
      [
        "personal-contiguous",
        "Field notes",
        "Natural selection favours traits",
      ],
      ["personal-separated", "Other notes", "Selection of natural traits"],
    ]),
  );
  await searchFor(page, '"natural selection"');
  await showOnlyPersonalWriting(page);
  await expect(
    page.getByRole("link", { name: "Read Field notes", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read Other notes", exact: true }),
  ).toHaveCount(0);
});

test("an unclosed quote shows a recovery message and keeps the query and saved library", async ({
  page,
}) => {
  await openExplore(
    page,
    libraryWith([["personal-contiguous", "Field notes", "Natural selection"]]),
  );
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  const search = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await searchFor(page, '"natural selection');
  await expect(page.getByText(syntaxMessage, { exact: true })).toBeVisible();
  await expect(search).toHaveValue('"natural selection');
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await searchFor(page, '"natural selection"');
  await expect(page.getByText(syntaxMessage, { exact: true })).toHaveCount(0);
});

test("exclusions remove a term and an exclusion-only search names what it leaves out", async ({
  page,
}) => {
  await openExplore(
    page,
    libraryWith([
      ["personal-green", "Green tea notes", "Green tea with mint"],
      ["personal-black", "Black tea notes", "Black tea with milk"],
    ]),
  );
  await showOnlyPersonalWriting(page);
  await searchFor(page, "tea -mint");
  await expect(
    page.getByRole("link", { name: "Read Black tea notes", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read Green tea notes", exact: true }),
  ).toHaveCount(0);
  await searchFor(page, "-milk");
  await expect(
    page.getByText("Showing ideas without “milk”.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read Green tea notes", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read Black tea notes", exact: true }),
  ).toHaveCount(0);
});

test("a title prefix matches only the card title and reports that reason", async ({
  page,
}) => {
  await openExplore(
    page,
    libraryWith([
      ["personal-title", "Tea notes", "Coffee beans"],
      ["personal-body", "Coffee notes", "Tea with milk"],
    ]),
  );
  await showOnlyPersonalWriting(page);
  await searchFor(page, "title:tea");
  await expect(
    page.getByRole("link", { name: "Read Tea notes", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Matched title", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read Coffee notes", exact: true }),
  ).toHaveCount(0);
  await searchFor(page, "author:tea");
  await expect(
    page.getByText(
      "No ideas match these filters. Try a different word or topic, or clear filters to start again.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("card length ranges are visible, nonoverlapping and restored by clearing filters", async ({
  page,
}) => {
  await openExplore(page, emptyLibrary());
  const total = await readIdeaCount(page);
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  const bandButtons = page.getByRole("button", {
    name: /^(Short|Medium|Long) · \d+(?:–\d+|\+) words$/u,
  });
  await expect(bandButtons).toHaveCount(3);
  const ranges = (await bandButtons.allTextContents()).map((label) => {
    const match = label.match(/(\d+)(?:–(\d+)|\+)/u);
    if (!match) throw new Error(`Missing visible word-count range: ${label}`);
    return [Number(match[1]), match[2] ? Number(match[2]) : Infinity];
  });
  const [short, medium, long] = ranges;
  expect(short[0]).toBe(1);
  expect(long[1]).toBe(Infinity);
  expect(medium?.[0]).toBe((short?.[1] ?? 0) + 1);
  expect(long?.[0]).toBe((medium?.[1] ?? 0) + 1);
  const counts: number[] = [];
  for (const name of [/^Short · /u, /^Medium · /u, /^Long · /u]) {
    const band = page.getByRole("button", { name });
    await band.click();
    await expect(band).toHaveAttribute("aria-pressed", "true");
    counts.push(await readIdeaCount(page));
  }
  expect(counts.reduce((sum, count) => sum + count, 0)).toBe(total);
  await page.getByRole("button", { name: /^Long · /u }).click();
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Any length", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(await readIdeaCount(page)).toBe(total);
});
