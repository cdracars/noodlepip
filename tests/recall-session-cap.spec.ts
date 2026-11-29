import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, markRead, type Library } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

async function seed(page: Page, library: Library) {
  await page.goto("/explore");
  await page.evaluate(
    ([key, raw]) => localStorage.setItem(key, raw),
    [storageKey, JSON.stringify(library)],
  );
  await page.goto("/review");
  await expect(
    page.getByRole("textbox", { name: "Your recall answer", exact: true }),
  ).toBeVisible();
}

function sevenDue() {
  let library = emptyLibrary();
  for (const idea of ideas.slice(0, 7)) library = markRead(library, idea.id);
  // Distinct historical due times make the offered order explicit.
  return {
    ...library,
    reviews: library.reviews.map((review, index) => ({
      ...review,
      dueAt: index + 1,
    })),
  };
}

async function savedReviews(page: Page) {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).reviews,
    storageKey,
  ) as Promise<{ ideaId: string; attempts: number; dueAt: number }[]>;
}

async function rememberOne(page: Page, reviewedCount: number) {
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(page.getByTestId("recall-session-counts")).toContainText(
    `${reviewedCount} reviewed this session`,
  );
}

test("a five-idea cap stops after five saved assessments, offers the rest and leaves other schedules unchanged", async ({
  page,
}) => {
  const library = sevenDue();
  await seed(page, library);
  const before = await savedReviews(page);
  await page
    .getByRole("button", { name: "Session limit: 5 ideas", exact: true })
    .click();
  await expect(page.getByText("Current session limit: 5 ideas")).toBeVisible();

  for (let reviewed = 1; reviewed <= 5; reviewed++)
    await rememberOne(page, reviewed);

  await expect(
    page.getByRole("heading", { name: "Session limit reached.", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("recall-session-cap")).toContainText(
    "2 more ideas are still due.",
  );
  await expect(
    page.getByRole("button", { name: "Reveal idea", exact: true }),
  ).toHaveCount(0);

  const after = await savedReviews(page);
  const untouched = before.slice(5);
  for (const review of untouched) {
    expect(after.find((item) => item.ideaId === review.ideaId)).toEqual(review);
  }
  expect(after.filter((item) => item.attempts === 1)).toHaveLength(5);

  await page
    .getByRole("button", {
      name: "Continue with the remaining due ideas",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", { name: "Reveal idea", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("2 due · 5 reviewed this session")).toBeVisible();

  await page.reload();
  await expect(
    page.getByText("Current session limit: All due ideas"),
  ).toBeVisible();
});

test("a skipped idea does not consume the cap and stays due", async ({
  page,
}) => {
  await seed(page, sevenDue());
  await page
    .getByRole("button", { name: "Skip for this session", exact: true })
    .click();
  await expect(page.getByTestId("recall-session-skipped")).toContainText(
    "1 skipped this session",
  );
  await page
    .getByRole("button", { name: "Session limit: 5 ideas", exact: true })
    .click();

  for (let reviewed = 1; reviewed <= 5; reviewed++)
    await rememberOne(page, reviewed);

  await expect(page.getByTestId("recall-session-cap")).toContainText(
    "2 more ideas are still due.",
  );
  const saved = await savedReviews(page);
  expect(saved.filter((item) => item.attempts === 0)).toHaveLength(2);
});

test("a failed assessment does not consume the cap", async ({ page }) => {
  await seed(page, sevenDue());
  await page
    .getByRole("button", { name: "Session limit: 5 ideas", exact: true })
    .click();
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failCap") === "yes")
        throw new Error("Recall write rejected");
      original.call(this, name, value);
    };
    sessionStorage.setItem("failCap", "yes");
  }, storageKey);
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Recall write rejected");
  await expect(page.getByTestId("recall-session-counts")).toContainText(
    "0 reviewed this session",
  );
  await expect(page.getByTestId("recall-session-cap")).toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem("failCap"));
});

test("all due is the default and shows every due idea without a cap", async ({
  page,
}) => {
  await seed(page, sevenDue());
  await expect(
    page.getByText("Current session limit: All due ideas"),
  ).toBeVisible();
  await expect(page.getByText("7 due · 0 reviewed this session")).toBeVisible();
  await expect(page.getByTestId("recall-session-cap")).toHaveCount(0);
});
