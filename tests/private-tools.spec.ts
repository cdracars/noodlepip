import { expect, test, type Page } from "@playwright/test";
import {
  addCollection,
  emptyLibrary,
  maxLibraryCharacters,
  toggleSaved,
} from "../src/domain/library";
import { learnIdea } from "../src/domain/discovery";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { gradeReview } from "../src/domain/reviews";
import { storageKey } from "../src/domain/storage";

function starter() {
  let library = emptyLibrary();
  library = savePersonalIdea(
    library,
    {
      title: "Zulu note",
      body: "A paper route for another day.",
      prompt: "What would you keep?",
      topic: "Learning",
    },
    "personal-zulu",
    1000,
    null,
  );
  library = savePersonalIdea(
    library,
    {
      title: "Alpha note",
      body: "A quiet place for a draft.",
      prompt: "What would you try?",
      topic: "Attention",
    },
    "personal-alpha",
    2000,
    null,
  );
  library = savePersonalIdea(
    library,
    {
      ...library.personalIdeas[0],
      body: "A paper route for another day, updated.",
    },
    "personal-zulu",
    3000,
    library.personalIdeas[0],
  );
  library = addCollection(library, "Weekend", "weekend");
  library = toggleSaved(library, "personal-zulu", "weekend");
  library = learnIdea(library, "personal-zulu", 1000);
  return gradeReview(
    library,
    "personal-zulu",
    "remembered",
    "Keep this private reflection.",
    86_401_001,
    library.personalIdeas[0],
  );
}

async function seed(page: Page, library = starter()) {
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (
          name === key &&
          sessionStorage.getItem("failPrivateWrite") === "yes"
        )
          throw new Error("Quota reached");
        original.call(this, name, value);
      };
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  return library;
}

test("S051 deletion confirms its consequences, keeps failed intent and removes only the selected writing", async ({
  page,
}) => {
  const library = await seed(page);
  await page.goto("/personal?id=personal-zulu");
  await page
    .getByRole("button", { name: "Delete this idea", exact: true })
    .click();
  await expect(
    page.getByText(/all collections.*review.*learning history/i),
  ).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("failPrivateWrite", "yes"));
  await page
    .getByRole("button", { name: "Confirm delete idea", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Could not delete");
  await expect(
    page.getByRole("heading", { name: "Zulu note", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(library);
  await page.evaluate(() => sessionStorage.removeItem("failPrivateWrite"));
  await page
    .getByRole("button", { name: "Confirm delete idea", exact: true })
    .click();
  await expect(page).toHaveURL(/\/personal$/);
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.personalIdeas.map((idea: { id: string }) => idea.id)).toEqual([
    "personal-alpha",
  ]);
  expect(
    saved.collections.every(
      (item: { ideaIds: string[] }) => !item.ideaIds.includes("personal-zulu"),
    ),
  ).toBe(true);
  expect(saved.readIds).toEqual([]);
  expect(saved.reviews).toEqual([]);
  expect(saved.learningEvents).toEqual([]);
});

test("S051 a stale delete preview cannot delete writing edited in another window", async ({
  page,
  context,
}) => {
  await seed(page);
  await page.goto("/personal?id=personal-zulu");
  await page
    .getByRole("button", { name: "Delete this idea", exact: true })
    .click();
  const other = await context.newPage();
  await other.goto("/write?id=personal-zulu");
  await other
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill("A newer explanation from the other window.");
  await other.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(other).toHaveURL(/\/personal\?id=personal-zulu$/);
  await page
    .getByRole("button", { name: "Confirm delete idea", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Try again", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Confirm delete idea", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Confirm delete idea", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("writing changed");
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(
    saved.personalIdeas.find(
      (idea: { id: string }) => idea.id === "personal-zulu",
    ).body,
  ).toBe("A newer explanation from the other window.");
  expect(saved.personalIdeas).toHaveLength(2);
  await other.close();
});

test("S055 duplicate respects the personal idea count limit without changing the source", async ({
  page,
}) => {
  let library = starter();
  for (let index = 2; index < 100; index++)
    library = savePersonalIdea(
      library,
      {
        title: `Idea ${index}`,
        body: "An original note.",
        prompt: "Why?",
        topic: "Learning",
      },
      `personal-fill-${index}`,
      4000 + index,
      null,
    );
  await seed(page, library);
  await page.goto("/personal?id=personal-zulu");
  await page
    .getByRole("button", { name: "Duplicate as new writing", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("100 personal ideas");
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(library);
});

test("S055 duplicate respects the total library limit and retains all writing", async ({
  page,
}) => {
  let library = starter();
  library = savePersonalIdea(
    library,
    { ...library.personalIdeas[0], body: "z".repeat(6000) },
    "personal-zulu",
    4000,
    library.personalIdeas[0],
  );
  for (let index = 2; index < 100; index++) {
    const next = savePersonalIdea(
      library,
      {
        title: `Idea ${index}`,
        body: "x".repeat(6000),
        prompt: "Why?",
        topic: "Learning",
      },
      `personal-fill-${index}`,
      5000 + index,
      null,
    );
    if (JSON.stringify(next).length > maxLibraryCharacters) break;
    library = next;
  }
  expect(library.personalIdeas.length).toBeLessThan(100);
  await seed(page, library);
  await page.goto("/personal?id=personal-zulu");
  await page
    .getByRole("button", { name: "Duplicate as new writing", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("too large");
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(library);
});

test("S053/S054 private views combine query/topic and sort without rewriting writing", async ({
  page,
}) => {
  const library = await seed(page);
  await page.goto("/personal");
  const names = () =>
    page
      .getByTestId("personal-ideas")
      .getByRole("link")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("aria-label")),
      );
  await page
    .getByRole("button", { name: "Sort writing by title", exact: true })
    .click();
  await expect.poll(names).toEqual(["Read Alpha note", "Read Zulu note"]);
  await page
    .getByRole("button", { name: "Sort writing by last edit", exact: true })
    .click();
  await expect.poll(names).toEqual(["Read Zulu note", "Read Alpha note"]);
  await page
    .getByRole("button", { name: "Writing topic: Attention (1)", exact: true })
    .click();
  await expect.poll(names).toEqual(["Read Alpha note"]);
  await page
    .getByRole("textbox", { name: "Search your ideas", exact: true })
    .fill("paper");
  await expect(
    page.getByRole("heading", { name: "No matching ideas", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear writing filters", exact: true })
    .click();
  await expect.poll(names).toEqual(["Read Zulu note", "Read Alpha note"]);
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(library);
});

test("S055 duplicates independently after a failed write, without copying learning", async ({
  page,
}) => {
  const library = await seed(page);
  await page.goto("/personal?id=personal-zulu");
  await page.evaluate(() => sessionStorage.setItem("failPrivateWrite", "yes"));
  await page
    .getByRole("button", { name: "Duplicate as new writing", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Could not duplicate");
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(library);
  await page.evaluate(() => sessionStorage.removeItem("failPrivateWrite"));
  await page
    .getByRole("button", { name: "Retry duplicate", exact: true })
    .click();
  await expect(page).not.toHaveURL(/id=personal-zulu$/);
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  const copied = saved.personalIdeas.find(
    (idea: { id: string }) =>
      !library.personalIdeas.some((item) => item.id === idea.id),
  );
  expect(copied).toBeTruthy();
  expect(copied.originId).toBe(copied.id);
  expect(copied.id).not.toBe(library.personalIdeas[0].id);
  expect(copied.createdAt).toBeGreaterThan(library.personalIdeas[0].createdAt);
  for (const field of ["title", "body", "prompt", "topic"] as const)
    expect(copied[field]).toBe(library.personalIdeas[0][field]);
  expect(saved.personalIdeas[0]).toEqual(library.personalIdeas[0]);
  expect(saved.readIds).toEqual(library.readIds);
  expect(saved.reviews).toEqual(library.reviews);
  expect(saved.learningEvents).toEqual(library.learningEvents);
});

test("S059 counts the whole draft and preserves over-limit fields with disabled save", async ({
  page,
}) => {
  await page.goto("/write");
  const title = page.getByRole("textbox", { name: "Idea title", exact: true });
  const body = page.getByRole("textbox", { name: "Idea body", exact: true });
  const question = page.getByRole("textbox", {
    name: "Recall question (optional)",
    exact: true,
  });
  await title.fill("Two words");
  await body.fill("one two three");
  await expect(
    page.getByText("Title: 9 / 120 UTF-16 units · 2 words", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Body: 13 / 6,000 UTF-16 units · 3 words", { exact: true }),
  ).toBeVisible();
  await title.fill("t".repeat(121));
  await body.fill("b".repeat(6001));
  await question.fill("q".repeat(501));
  await expect(title).toHaveValue("t".repeat(121));
  await expect(body).toHaveValue("b".repeat(6001));
  await expect(question).toHaveValue("q".repeat(501));
  await expect(
    page.getByText(/Title must be 120 UTF-16 units or fewer/),
  ).toBeVisible();
  await expect(
    page.getByText(/Body must be 6,000 UTF-16 units or fewer/),
  ).toBeVisible();
  await expect(
    page.getByText(/Recall question must be 500 UTF-16 units or fewer/),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save idea", exact: true }),
  ).toBeDisabled();
  await title.fill("Still here");
  await body.fill("one two three");
  await question.fill("");
  await expect(
    page.getByRole("button", { name: "Save idea", exact: true }),
  ).toBeEnabled();
});
