import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import {
  emptyLibrary,
  markRead,
  parseLibrary,
  type Library,
} from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

function legacyLibrary(library: Library) {
  // Explicit legacy fixture runs against both the old preview and current migration.
  // Do not serialize newer preference fields into a version-5 record.
  return {
    version: 5,
    personalIdeas: library.personalIdeas,
    readIds: library.readIds,
    learningEvents: library.learningEvents,
    discovery: {
      onboardingDone: library.discovery.onboardingDone,
      interests: library.discovery.interests,
      dismissedIds: library.discovery.dismissedIds,
      seenIds: library.discovery.seenIds,
      resumeId: library.discovery.resumeId,
      storyPositions: library.discovery.storyPositions,
    },
    collections: library.collections.map(({ id, name, ideaIds }) => ({
      id,
      name,
      ideaIds,
    })),
    reviews: library.reviews.map(
      ({ ideaId, dueAt, lastReviewedAt, step, attempts, reflection }) => ({
        ideaId,
        dueAt,
        lastReviewedAt,
        step,
        attempts,
        reflection,
      }),
    ),
    preferences: {
      hiddenTopics: library.preferences.hiddenTopics,
      dailyGoal: library.preferences.dailyGoal,
      readerSize: library.preferences.readerSize,
    },
  };
}

async function seed(page: Page, library: Library) {
  const raw = JSON.stringify(legacyLibrary(library));
  parseLibrary(raw);
  await page.goto("/explore");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw,
  });
  await page.goto("/review");
}

/** Identify the card the reader actually sees, independently of queue sorting. */
async function displayedFixtureIdea(page: Page) {
  await expect(
    page.getByRole("button", { name: "Reveal idea", exact: true }),
  ).toBeVisible();
  const visible = [];
  for (const idea of ideas.slice(0, 3)) {
    if (
      await page
        .getByRole("heading", { name: idea.title, exact: true })
        .isVisible()
    )
      visible.push(idea);
  }
  expect(visible).toHaveLength(1);
  return visible[0];
}

test("a finished session recaps only saved remembered and again assessments, with skipped ideas still due", async ({
  page,
}) => {
  const library = markRead(
    markRead(markRead(emptyLibrary(), ideas[0].id), ideas[1].id),
    ideas[2].id,
  );
  await seed(page, library);
  const remembered = await displayedFixtureIdea(page);
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill("My remembered-card receipt.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  const again = await displayedFixtureIdea(page);
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill("My keep-practicing-card receipt.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Keep practicing · Tomorrow", exact: true })
    .click();
  const skipped = await displayedFixtureIdea(page);
  expect(new Set([remembered.id, again.id, skipped.id]).size).toBe(3);
  await page
    .getByRole("button", { name: "Skip for this session", exact: true })
    .click();
  const recap = page.getByTestId("recall-session-recap");
  await expect(
    recap.getByRole("heading", { name: "Session recap", exact: true }),
  ).toBeVisible();
  await expect(
    recap.getByText("Remembered: 1 saved assessment", { exact: true }),
  ).toBeVisible();
  await expect(
    recap.getByText("Keep practicing: 1 saved assessment", { exact: true }),
  ).toBeVisible();
  await expect(
    recap.getByText("Skipped: 1 · still due", { exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  const receipts = Object.fromEntries(
    saved.reviews.map(
      (review: { ideaId: string; attempts: number; reflection: string }) => [
        review.ideaId,
        { attempts: review.attempts, reflection: review.reflection },
      ],
    ),
  );
  expect(receipts).toEqual({
    [remembered.id]: { attempts: 1, reflection: "My remembered-card receipt." },
    [again.id]: { attempts: 1, reflection: "My keep-practicing-card receipt." },
    [skipped.id]: { attempts: 0, reflection: "" },
  });
  const beforeReset = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page
    .getByRole("button", { name: "Start a new recall session", exact: true })
    .click();
  await expect(recap).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: skipped.title, exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(beforeReset);
});

test("a failed last assessment keeps its draft active and enters the recap only after retry succeeds", async ({
  page,
}) => {
  await seed(
    page,
    markRead(markRead(emptyLibrary(), ideas[0].id), ideas[1].id),
  );
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  const answer = page.getByRole("textbox", {
    name: "Your recall answer",
    exact: true,
  });
  await answer.fill("My not-yet-saved final answer.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failRecapSave") === "yes")
        throw new Error("Final assessment write blocked");
      original.call(this, name, value);
    };
    sessionStorage.setItem("failRecapSave", "yes");
  }, storageKey);
  await page
    .getByRole("button", { name: "Keep practicing · Tomorrow", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Final assessment write blocked",
  );
  await expect(answer).toHaveValue("My not-yet-saved final answer.");
  await expect(page.getByTestId("recall-session-recap")).toHaveCount(0);
  await expect(
    page.getByText("1 due · 1 reviewed this session", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.evaluate(() => sessionStorage.removeItem("failRecapSave"));
  await page
    .getByRole("button", { name: "Keep practicing · Tomorrow", exact: true })
    .click();
  const recap = page.getByTestId("recall-session-recap");
  await expect(
    recap.getByText("Remembered: 1 saved assessment", { exact: true }),
  ).toBeVisible();
  await expect(
    recap.getByText("Keep practicing: 1 saved assessment", { exact: true }),
  ).toBeVisible();
  await expect(
    recap.getByText("Skipped: 0 · still due", { exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(
    saved.reviews.map((review: { attempts: number }) => review.attempts),
  ).toEqual([1, 1]);
  expect(saved.reviews[1].reflection).toBe("My not-yet-saved final answer.");
});

test("changing scope resets the recap only after an unfinished draft is explicitly discarded", async ({
  page,
}) => {
  const library = markRead(markRead(emptyLibrary(), ideas[0].id), ideas[1].id);
  library.collections.push({
    description: "",
    id: "graded-only",
    name: "Only graded",
    ideaIds: [ideas[0].id],
  });
  await seed(page, library);
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  const answer = page.getByRole("textbox", {
    name: "Your recall answer",
    exact: true,
  });
  await answer.fill("Keep until I confirm.");
  await page
    .getByRole("button", {
      name: "Recall collection: Only graded",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("1 due · 1 reviewed this session", { exact: true }),
  ).toBeVisible();
  await expect(answer).toHaveValue("Keep until I confirm.");
  await page
    .getByRole("button", { name: "Keep current recall draft", exact: true })
    .click();
  await expect(answer).toHaveValue("Keep until I confirm.");
  await page
    .getByRole("button", {
      name: "Recall collection: Only graded",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Discard draft and change collection",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("Current recall scope: Only graded", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("0 due · 0 reviewed this session", { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("recall-session-recap")).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Recall collection: All due ideas",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: ideas[1].title, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1 due · 0 reviewed this session", { exact: true }),
  ).toBeVisible();
});

test("replacing the library invalidates old session totals instead of attributing them to restored data", async ({
  page,
}) => {
  await seed(page, markRead(emptyLibrary(), ideas[0].id));
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(page.getByTestId("recall-session-recap")).toContainText(
    "Remembered: 1 saved assessment",
  );
  await page
    .getByRole("link", { name: "Learning settings", exact: true })
    .click();
  await page.getByRole("link", { name: /Backups & restore/ }).click();
  const replacement = legacyLibrary(emptyLibrary());
  parseLibrary(JSON.stringify(replacement));
  await page.getByLabel("Choose backup file").setInputFiles({
    name: "fresh-library.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        format: "noodlepip.backup",
        version: 1,
        exportedAt: "2026-11-29T12:00:00.000Z",
        library: replacement,
      }),
    ),
  });
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(
    page.getByText(
      "Library restored. Your previous library is available in Recovery below.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(page.getByTestId("recall-session-recap")).toHaveCount(0);
  await expect(
    page.getByText("0 due · 0 reviewed this session", { exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.reviews).toEqual([]);
});
