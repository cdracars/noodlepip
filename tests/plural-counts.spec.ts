import { expect, test } from "@playwright/test";
import { emptyLibrary, toggleSaved } from "../src/domain/library";
import { ideas } from "../src/domain/catalog";
import { learnIdea } from "../src/domain/discovery";
import { storageKey } from "../src/domain/storage";

test("Today and Review use the shared singular and plural count phrases", async ({
  page,
}) => {
  const now = new Date("2026-11-29T12:00:00").getTime();
  await page.clock.install({ time: now });
  let library = learnIdea(emptyLibrary(), ideas[1].id, now);
  library = toggleSaved(library, ideas[4].id, "pocket");
  library = toggleSaved(library, ideas[5].id, "pocket");
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/today");
  await expect(page.getByText("2 saved ideas", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Seven-calendar-day total: 1 idea learned", { exact: true }),
  ).toBeVisible();
  await page.goto("/review");
  await expect(
    page.getByText(
      "Remembered ideas return after 1, 3, 7, 14, 30, 60 and then 120 days.",
      { exact: false },
    ),
  ).toBeVisible();
});
