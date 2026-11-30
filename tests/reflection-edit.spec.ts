import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, markRead, type Library } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

test("S078 a saved reflection opens in its own editor and saves only the reflection", async ({
  page,
}) => {
  const seeded: Library = markRead(emptyLibrary(), ideas[0].id);
  seeded.reviews = seeded.reviews.map((item) => ({
    ...item,
    reflection: "First thought.",
    dueAt: 5_000,
    lastReviewedAt: 4_000,
    step: 2,
    attempts: 3,
  }));
  await page.goto("/explore");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(seeded),
  });

  await page.goto("/review");
  await page
    .getByRole("link", {
      name: `Edit reflection: ${ideas[0].title}`,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/\/reflection\?id=/);
  await expect(
    page.getByRole("heading", { name: "Edit your reflection", exact: true }),
  ).toBeVisible();

  const reflection = page.getByRole("textbox", {
    name: "Your reflection",
    exact: true,
  });
  const save = page.getByRole("button", {
    name: "Save reflection",
    exact: true,
  });
  await expect(reflection).toHaveValue("First thought.");

  const overLimit = "a".repeat(4_001);
  await reflection.fill(overLimit);
  await expect(page.getByRole("alert")).toContainText("4,000");
  await expect(save).toBeDisabled();
  await expect(reflection).toHaveValue(overLimit);

  await reflection.fill("Revised thought.");
  await expect(save).toBeEnabled();
  await save.click();

  await expect
    .poll(() =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).reviews[0],
        storageKey,
      ),
    )
    .toEqual({
      ...seeded.reviews[0],
      reflection: "Revised thought.",
    });
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.readIds).toEqual(seeded.readIds);
  expect(saved.learningEvents).toEqual(seeded.learningEvents);
});

test("reopening the latest reflection reloads external changes after a rejected save", async ({
  page,
}) => {
  const seeded = markRead(emptyLibrary(), ideas[0].id);
  seeded.reviews[0].reflection = "First thought.";
  await page.goto("/explore");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(seeded),
  });
  await page.goto(`/reflection?id=${ideas[0].id}`);
  const draft = page.getByRole("textbox", {
    name: "Your reflection",
    exact: true,
  });
  await expect(draft).toHaveValue("First thought.");
  await draft.fill("My unsaved thought.");
  await page.evaluate((key) => {
    const other = JSON.parse(localStorage.getItem(key)!);
    other.reviews[0].reflection = "Written elsewhere.";
    localStorage.setItem(key, JSON.stringify(other));
  }, storageKey);
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: /another window/ })
      .first(),
  ).toBeVisible();
  await expect(draft).toHaveValue("My unsaved thought.");
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Reopen latest reflection", exact: true })
    .click();
  await expect(draft).toHaveValue("Written elsewhere.");
  await expect(
    page.getByRole("button", { name: "Save reflection", exact: true }),
  ).toBeEnabled();
});

test("a cancelled exit and failed reflection write keep the full draft for retry", async ({
  page,
}) => {
  const seeded = markRead(emptyLibrary(), ideas[0].id);
  seeded.reviews[0].reflection = "First thought.";
  await page.goto("/explore");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(seeded),
  });
  await page.goto(`/reflection?id=${ideas[0].id}`);
  const draft = page.getByRole("textbox", {
    name: "Your reflection",
    exact: true,
  });
  await expect(draft).toHaveValue("First thought.");
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await draft.fill("My full unsaved reflection.");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page
    .getByRole("button", { name: "Back to Review", exact: true })
    .click();
  await expect(page).toHaveURL(/\/reflection\?id=/);
  await expect(draft).toHaveValue("My full unsaved reflection.");
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failReflection") === "yes")
        throw new Error("Interrupted reflection write");
      return original.call(this, name, value);
    };
    sessionStorage.setItem("failReflection", "yes");
  }, storageKey);
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Interrupted reflection write" }),
  ).toBeVisible();
  await expect(draft).toHaveValue("My full unsaved reflection.");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.evaluate(() => sessionStorage.removeItem("failReflection"));
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page.getByText(
      "Reflection saved. Your schedule and learning history are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  const expected = JSON.parse(before!);
  expected.reviews[0].reflection = "My full unsaved reflection.";
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(expected);
});

test("returning from the reflection editor keeps the recall draft that opened it", async ({
  page,
}) => {
  const seeded = markRead(emptyLibrary(), ideas[0].id);
  seeded.reviews[0].reflection = "First thought.";
  await page.goto("/explore");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(seeded),
  });
  await page.goto("/review");
  const answer = page.getByRole("textbox", {
    name: "Your recall answer",
    exact: true,
  });
  await answer.fill("My unfinished recall answer.");
  await page
    .getByRole("link", {
      name: `Edit reflection: ${ideas[0].title}`,
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Your reflection", exact: true }),
  ).toHaveValue("First thought.");
  await page
    .getByRole("button", { name: "Back to Review", exact: true })
    .click();
  await expect(page).toHaveURL(/\/review$/);
  await expect(answer).toHaveValue("My unfinished recall answer.");
});
