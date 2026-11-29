import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, markRead } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

test("S071 recall preserves an over-limit paste and saves only after it is shortened", async ({
  page,
}) => {
  await page.goto("/explore");
  const initial = JSON.stringify(markRead(emptyLibrary(), ideas[0].id));
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: initial,
  });
  await page.goto("/review");
  const answer = page.getByRole("textbox", {
    name: "Your recall answer",
    exact: true,
  });
  const pasted = "a".repeat(4_001);
  await answer.fill(pasted);
  await expect(answer).toHaveValue(pasted);
  await expect(page.getByRole("alert")).toContainText("4,000");
  await expect(
    page.getByRole("button", { name: "Reveal idea", exact: true }),
  ).toBeDisabled();
  const shortened = pasted.slice(0, 4_000);
  await answer.fill(shortened);
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  const remembered = page.getByRole("button", {
    name: "Remembered it",
    exact: true,
  });
  await answer.fill(pasted);
  await expect(answer).toHaveValue(pasted);
  await expect(remembered).toBeDisabled();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);
  await answer.fill(shortened);
  await expect(remembered).toBeEnabled();
  await remembered.click();
  await expect(
    page.getByRole("heading", { name: "A little wiser. Nicely done." }),
  ).toBeVisible();
  await page.goto("/backups");
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.reviews[0].reflection).toBe(shortened);
  expect(saved.reviews[0].attempts).toBe(1);
});
