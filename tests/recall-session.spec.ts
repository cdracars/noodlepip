import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, markRead, type Library } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { exportBackup } from "../src/domain/backup";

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
function fixture() {
  let library = markRead(markRead(emptyLibrary(), ideas[0].id), ideas[1].id);
  library = {
    ...library,
    collections: [
      ...library.collections,
      { id: "one", name: "Only one", description: "", ideaIds: [ideas[1].id] },
    ],
  };
  return library;
}

test("collection recall preserves a draft until an explicit discard and only includes due members", async ({
  page,
}) => {
  await seed(page, fixture());
  const answer = page.getByRole("textbox", {
    name: "Your recall answer",
    exact: true,
  });
  await answer.fill("Keep this thought");
  await page
    .getByRole("button", { name: "Recall collection: Only one", exact: true })
    .click();
  await expect(answer).toHaveValue("Keep this thought");
  await page
    .getByRole("button", { name: "Keep current recall draft", exact: true })
    .click();
  await expect(answer).toHaveValue("Keep this thought");
  await page
    .getByRole("button", { name: "Recall collection: Only one", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Discard draft and change collection",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: ideas[1].title, exact: true }),
  ).toBeVisible();
  await expect(answer).toHaveValue("");
  await expect(page.getByTestId("recall-session-skipped")).toContainText(
    "0 skipped",
  );
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(
    saved.reviews.every((item: { attempts: number }) => item.attempts === 0),
  ).toBe(true);
});

test("skipping is session-only and a draft needs explicit discard", async ({
  page,
}) => {
  const library = markRead(emptyLibrary(), ideas[0].id);
  await seed(page, library);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill("Unfinished");
  await page
    .getByRole("button", { name: "Skip for this session", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Your recall answer", exact: true }),
  ).toHaveValue("Unfinished");
  await page
    .getByRole("button", { name: "Discard draft and skip", exact: true })
    .click();
  await expect(page.getByTestId("recall-session-skipped")).toContainText(
    "1 skipped",
  );
  await expect(
    page.getByRole("heading", {
      name: "Skipped ideas are still due.",
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: ideas[0].title, exact: true }),
  ).toBeVisible();
});

test("schedule preview is the exact saved due date and refreshes after a clock jump", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-29T11:59:59Z") });
  await page.clock.pauseAt(new Date("2026-11-29T12:00:00Z"));
  await seed(page, markRead(emptyLibrary(), ideas[0].id));
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  const preview = page.getByTestId("recall-remembered-date");
  await expect(preview).toContainText("2026-11-30T12:00:00.000Z");
  await page.clock.fastForward(60000);
  await expect(preview).toContainText("2026-11-30T12:01:00.000Z");
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A little wiser. Nicely done." }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.reviews[0].dueAt).toBe(Date.parse("2026-11-30T12:01:00Z"));
});

test("a failed grade keeps the draft and refreshes the actual retry schedule without publishing", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-29T11:59:59Z") });
  await page.clock.pauseAt(new Date("2026-11-29T12:00:00Z"));
  await seed(page, markRead(emptyLibrary(), ideas[0].id));
  const answer = page.getByRole("textbox", {
    name: "Your recall answer",
    exact: true,
  });
  await answer.fill("My retained reflection");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failRecall") === "yes")
        throw new Error("Recall write rejected");
      original.call(this, name, value);
    };
    sessionStorage.setItem("failRecall", "yes");
  }, storageKey);
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Recall write rejected");
  await expect(answer).toHaveValue("My retained reflection");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.clock.fastForward(60000);
  await expect(page.getByTestId("recall-remembered-date")).toContainText(
    "2026-11-30T12:01:00.000Z",
  );
  await page.evaluate(() => sessionStorage.removeItem("failRecall"));
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A little wiser. Nicely done." }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.reviews[0].attempts).toBe(1);
  expect(saved.reviews[0].reflection).toBe("My retained reflection");
  expect(saved.reviews[0].dueAt).toBe(Date.parse("2026-11-30T12:01:00Z"));
});

test("a system clock jump without timer ticks refreshes once and then saves the displayed date", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-29T11:59:59Z") });
  await page.clock.pauseAt(new Date("2026-11-29T12:00:00Z"));
  await seed(page, markRead(emptyLibrary(), ideas[0].id));
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page.clock.setSystemTime(new Date("2026-11-29T12:01:00Z"));
  const remembered = page.getByRole("button", {
    name: "Remembered it",
    exact: true,
  });
  await remembered.click();
  await expect(page.getByRole("alert")).toContainText(
    "Schedule preview refreshed",
  );
  await expect(page.getByTestId("recall-remembered-date")).toContainText(
    "2026-11-30T12:01:00.000Z",
  );
  await remembered.click();
  await expect(
    page.getByRole("heading", { name: "A little wiser. Nicely done." }),
  ).toBeVisible();
});

test("restoring another library keeps the mounted recall draft but prevents grading restored data", async ({
  page,
}) => {
  await seed(page, markRead(emptyLibrary(), ideas[0].id));
  const answer = page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .filter({ visible: true });
  await answer.fill("Keep this old-library draft");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  const restored = markRead(emptyLibrary(), ideas[0].id);
  restored.reviews[0] = {
    ...restored.reviews[0],
    step: 1,
    attempts: 1,
    lastReviewedAt: 1,
    dueAt: 2,
    reflection: "Restored reflection",
  };
  await page
    .getByRole("link", { name: "Learning settings", exact: true })
    .click();
  await page.getByRole("link", { name: /Backups & restore/ }).click();
  await page.getByLabel("Choose backup file").setInputFiles({
    name: "restore.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportBackup(restored)),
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
  await expect(answer).toHaveValue("Keep this old-library draft");
  await expect(
    page.getByText(
      "This review schedule changed. Your draft and the original text are still here to copy.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remembered it", exact: true }),
  ).toBeDisabled();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.reviews).toEqual(restored.reviews);
});
