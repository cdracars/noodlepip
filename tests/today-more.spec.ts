import { expect, test } from "@playwright/test";
import { emptyLibrary, markRead } from "../src/domain/library";
import {
  learnIdea,
  recordExposure,
  setStoryPosition,
} from "../src/domain/discovery";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";
import { stories } from "../src/domain/stories";

test("Today can expand beyond first three saved places to reveal all five without duplicates and without creating learning", async ({
  page,
}) => {
  const now = new Date("2026-11-29T12:00:00").getTime();
  await page.clock.install({ time: now });
  let library = emptyLibrary();

  const testStories = stories.slice(0, 5);
  for (const story of testStories) {
    const targetIdeaId = story.ideaIds[1] ?? story.ideaIds[0];
    // Equal recorded times deliberately exercise the catalog-order tie break;
    // continuation-recency.spec.ts separately covers newest-first movement.
    library = setStoryPosition(library, story.id, targetIdeaId, now);
  }

  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });

  await page.goto("/today");

  // Initial view shows first 3 saved places
  for (let i = 0; i < 3; i++) {
    await expect(
      page.getByRole("link", {
        name: `Resume ${testStories[i].title}`,
        exact: true,
      }),
    ).toBeVisible();
  }
  await expect(
    page.getByRole("link", {
      name: `Resume ${testStories[3].title}`,
      exact: true,
    }),
  ).not.toBeVisible();
  await expect(
    page.getByRole("link", {
      name: `Resume ${testStories[4].title}`,
      exact: true,
    }),
  ).not.toBeVisible();

  const expandButton = page.getByRole("button", {
    name: "Show all 5 saved places",
    exact: true,
  });
  await expect(expandButton).toBeVisible();
  await expandButton.click();

  // All 5 are now visible without duplicates
  for (const story of testStories) {
    await expect(
      page.getByRole("link", {
        name: `Resume ${story.title}`,
        exact: true,
      }),
    ).toHaveCount(1);
  }

  // Expanding creates no learning
  const storedLibrary = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) || "{}"),
    storageKey,
  );
  expect(storedLibrary.readIds).toEqual([]);
  expect(storedLibrary.learningEvents).toEqual([]);

  // Each continuation opens its exact stored card
  const fifthStory = testStories[4];
  const expectedIdeaId = fifthStory.ideaIds[1] ?? fifthStory.ideaIds[0];
  await page
    .getByRole("link", {
      name: `Resume ${fifthStory.title}`,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/story\\?id=${fifthStory.id}&idea=${expectedIdeaId}$`),
  );
});

test("Today history details show local timezone and explain regrouping", async ({
  page,
}) => {
  const now = new Date("2026-11-29T12:00:00").getTime();
  await page.clock.install({ time: now });
  let library = emptyLibrary();
  library = learnIdea(library, ideas[0].id, now);

  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });

  await page.goto("/today");

  const expectedTz = await page.evaluate(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  await expect(
    page.getByText(`Local timezone: ${expectedTz}`, { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Timezone changes can regroup timestamps without changing stored first-learning events.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("Today history details show honest unavailable fallback when timezone resolution fails", async ({
  page,
}) => {
  const now = new Date("2026-11-29T12:00:00").getTime();
  await page.clock.install({ time: now });
  let library = emptyLibrary();
  library = learnIdea(library, ideas[0].id, now);

  await page.addInitScript(() => {
    const original = Intl.DateTimeFormat.prototype.resolvedOptions;
    Intl.DateTimeFormat.prototype.resolvedOptions = function () {
      const opts = original.call(this);
      return { ...opts, timeZone: "" };
    };
  });
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });

  await page.goto("/today");

  await expect(
    page.getByText("Local timezone unavailable", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Timezone changes can regroup timestamps without changing stored first-learning events.",
      { exact: true },
    ),
  ).toBeVisible();
});

test.describe("calendar counting through daylight-saving fallback", () => {
  test.use({ timezoneId: "America/New_York" });
  test("Today shows a calm seven-day total computed from calendar days, not elapsed 168 hours", async ({
    page,
  }) => {
    const now = new Date("2026-11-07T23:45:00-05:00").getTime();
    await page.clock.install({ time: now });
    let library = emptyLibrary();

    // Nov 7 in New York, after daylight saving ends.
    library = learnIdea(
      library,
      ideas[0].id,
      new Date("2026-11-07T10:00:00-05:00").getTime(),
    );
    // Nov 5 in the visible window.
    library = learnIdea(
      library,
      ideas[1].id,
      new Date("2026-11-05T15:30:00-05:00").getTime(),
    );
    // Nov 1 local midnight is included, although this event is 168.5 elapsed hours old.
    library = learnIdea(
      library,
      ideas[2].id,
      new Date("2026-11-01T00:15:00-04:00").getTime(),
    );
    // Oct 31 is outside the seven-calendar-day window.
    library = learnIdea(
      library,
      ideas[3].id,
      new Date("2026-10-31T23:50:00-04:00").getTime(),
    );

    await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
      key: storageKey,
      raw: JSON.stringify(library),
    });

    await page.goto("/today");

    await expect(
      page.getByText("Seven-calendar-day total: 3 ideas learned", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "A seven-calendar-day count, not a streak or mastery score.",
        { exact: false },
      ),
    ).toBeVisible();
  });
});

test("Today displays completed sources only when all current cards are explicitly learned, and opening preserves reviews", async ({
  page,
}) => {
  const now = new Date("2026-11-29T12:00:00").getTime();
  await page.clock.install({ time: now });
  let library = emptyLibrary();

  const completedStory = stories[0];
  const incompleteStory = stories[1];

  for (const ideaId of completedStory.ideaIds) {
    library = markRead(library, ideaId);
  }

  for (let i = 0; i < incompleteStory.ideaIds.length - 1; i++) {
    library = markRead(library, incompleteStory.ideaIds[i]);
  }
  const lastIdeaId =
    incompleteStory.ideaIds[incompleteStory.ideaIds.length - 1];
  library = recordExposure(library, lastIdeaId);

  const existingReview = {
    ideaId: completedStory.ideaIds[0],
    dueAt: now + 48 * 3600 * 1000,
    lastReviewedAt: now - 12 * 3600 * 1000,
    step: 2,
    attempts: 4,
    suspended: false,
    reflectionRevision: null,
    assessmentRevision: null,
    reflection: "Key perspective",
  };
  library.reviews = [existingReview];

  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });

  await page.goto("/today");

  await expect(
    page.getByRole("heading", { name: "Completed sources", exact: true }),
  ).toBeVisible();

  const completedLink = page.getByRole("link", {
    name: `Completed source: ${completedStory.title}`,
    exact: true,
  });
  await expect(completedLink).toBeVisible();

  await expect(
    page.getByRole("link", {
      name: `Completed source: ${incompleteStory.title}`,
      exact: true,
    }),
  ).not.toBeVisible();

  await completedLink.click();
  await expect(page).toHaveURL(
    new RegExp(`/source\\?id=${completedStory.id}$`),
  );

  const storedLibrary = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) || "{}"),
    storageKey,
  );
  expect(storedLibrary.reviews).toEqual([existingReview]);
  expect(storedLibrary.readIds).toEqual(library.readIds);
});
