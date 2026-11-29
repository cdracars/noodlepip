import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { learnIdea } from "../src/domain/discovery";
import { emptyLibrary, markRead, type Library } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { stories } from "../src/domain/stories";

test.use({ timezoneId: "America/New_York" });
const fixedNow = new Date("2024-03-15T12:00:00-04:00").getTime();
async function openHistory(page: Page, library: Library, now = fixedNow) {
  await page.clock.install({ time: now });
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/today");
  await expect(
    page.getByRole("heading", { name: "A little, every day.", exact: true }),
  ).toBeVisible();
}
function stored(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), storageKey);
}

test("month history handles leap February and year boundaries without rewriting dated or undated learning", async ({
  page,
}) => {
  let library = learnIdea(
    emptyLibrary(),
    ideas[0].id,
    new Date("2024-02-29T12:00:00-05:00").getTime(),
  );
  library = markRead(library, ideas[1].id);
  await openHistory(page, library);
  const before = await stored(page);
  await page
    .getByRole("button", { name: "Browse history by month", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "March 2024", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^View learning on / }),
  ).toHaveCount(31);
  await page
    .getByRole("button", { name: "Previous history month", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "February 2024", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^View learning on / }),
  ).toHaveCount(29);
  await page
    .getByRole("button", { name: /^View learning on .*Feb 29$/ })
    .click();
  await expect(
    page.getByRole("link", {
      name: `Read learned idea: ${ideas[0].title}`,
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "1 earlier learned idea has no recorded date. It is not counted as learning today.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Previous history month", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "January 2024", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^View learning on / }),
  ).toHaveCount(31);
  await page
    .getByRole("button", { name: "Previous history month", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "December 2023", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Next history month", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "January 2024", exact: true }),
  ).toBeVisible();
  expect(await stored(page)).toBe(before);
});

test("day search stays in the selected older day and opens the exact current idea without learning", async ({
  page,
}) => {
  const feb29 = new Date("2024-02-29T12:00:00-05:00").getTime();
  let library = learnIdea(emptyLibrary(), ideas[0].id, feb29);
  library = learnIdea(library, ideas[1].id, feb29 + 1000);
  library = learnIdea(
    library,
    ideas[2].id,
    new Date("2024-02-28T12:00:00-05:00").getTime(),
  );
  await openHistory(page, library);
  const before = await stored(page);
  await page
    .getByRole("button", { name: "Browse history by month", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Previous history month", exact: true })
    .click();
  const selectedDay = page.getByRole("button", {
    name: /^View learning on .*Feb 29$/,
  });
  await selectedDay.click();
  const query = page.getByRole("textbox", {
    name: "Search selected learning day",
    exact: true,
  });
  await query.fill(ideas[0].title.toUpperCase());
  await expect(
    page.getByText("1 of 2 learned ideas shown for this day", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: `Read learned idea: ${ideas[1].title}`,
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", {
      name: `Read learned idea: ${ideas[2].title}`,
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(selectedDay).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Clear day search", exact: true })
    .click();
  await expect(
    page.getByText("2 of 2 learned ideas shown for this day", { exact: true }),
  ).toBeVisible();
  await expect(selectedDay).toHaveAttribute("aria-pressed", "true");
  await query.fill("a title that is not in this selected day");
  await expect(
    page.getByText("No learned titles match this search on the selected day.", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear day search", exact: true })
    .click();
  expect(await stored(page)).toBe(before);
  await page
    .getByRole("link", {
      name: `Read learned idea: ${ideas[0].title}`,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(new RegExp(`[?&]idea=${ideas[0].id}(&|$)`));
  const after = JSON.parse((await stored(page))!);
  expect(after.readIds).toEqual(library.readIds);
  expect(after.learningEvents).toEqual(JSON.parse(before!).learningEvents);
  expect(after.reviews).toEqual(library.reviews);
});

test("a stale known-source place is explained and opens its surviving overview without reassigning learning", async ({
  page,
}) => {
  const story = stories[0];
  const otherIdea = ideas.find((idea) => !story.ideaIds.includes(idea.id))!;
  let library = learnIdea(
    emptyLibrary(),
    story.ideaIds[0],
    new Date("2024-03-14T12:00:00-04:00").getTime(),
  );
  library = {
    ...library,
    discovery: {
      ...library.discovery,
      storyPositions: { [story.id]: otherIdea.id },
    },
  };
  await openHistory(page, library);
  const before = await stored(page);
  await expect(
    page.getByRole("link", { name: `Resume ${story.title}`, exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText(`Saved place unavailable: ${story.title}`, { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "This card no longer belongs to this source. Your saved place was kept; opening the overview does not mark a replacement learned.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(await stored(page)).toBe(before);
  await page
    .getByRole("link", {
      name: `Open source overview: ${story.title}`,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(new RegExp(`/source\\?id=${story.id}$`));
  const after = JSON.parse((await stored(page))!);
  expect(after.discovery.storyPositions[story.id]).toBe(otherIdea.id);
  expect(after.readIds).toEqual(library.readIds);
  expect(after.learningEvents).toEqual(library.learningEvents);
  expect(after.reviews).toEqual(library.reviews);
});

test("month history has 28 days in an ordinary February and does not offer future months", async ({
  page,
}) => {
  await openHistory(
    page,
    emptyLibrary(),
    new Date("2023-03-15T12:00:00-04:00").getTime(),
  );
  await page
    .getByRole("button", { name: "Browse history by month", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Next history month", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Previous history month", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "February 2023", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^View learning on / }),
  ).toHaveCount(28);
  await expect(
    page.getByRole("button", { name: /^View learning on .*Feb 29$/ }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Next history month", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "March 2023", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Show last seven days", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /^View learning on / }),
  ).toHaveCount(7);
});
