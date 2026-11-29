import { expect, test } from "@playwright/test";
import { emptyLibrary, markRead, toggleSaved } from "../src/domain/library";
import { ideas } from "../src/domain/catalog";
import {
  learnIdea,
  recordExposure,
  setStoryPosition,
} from "../src/domain/discovery";
import { storageKey } from "../src/domain/storage";

test("Today separates dated learning from exposure, saves and undated earlier reads", async ({
  page,
}) => {
  const now = new Date("2026-11-29T12:00:00").getTime();
  await page.clock.install({ time: now });
  let library = markRead(emptyLibrary(), ideas[0].id);
  library = learnIdea(library, ideas[1].id, now);
  library = learnIdea(library, ideas[2].id, now - 24 * 60 * 60 * 1000);
  library = recordExposure(library, ideas[3].id);
  library = toggleSaved(library, ideas[4].id, "pocket");
  library = setStoryPosition(
    library,
    "story-darwin-origin-of-species",
    "discovery-darwin-natural-selection",
  );
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/today");
  await expect(
    page.getByRole("heading", { name: "A little, every day.", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1 learned today", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1 seen in discovery", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("1 saved idea", { exact: true })).toBeVisible();
  await expect(
    page.getByText(
      "1 earlier learned idea has no recorded date. It is not counted as learning today.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: `Read learned idea: ${ideas[1].title}`,
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^View learning on / }),
  ).toHaveCount(7);
  await page
    .getByRole("button", { name: /^View learning on / })
    .nth(1)
    .click();
  await expect(
    page.getByRole("link", {
      name: `Read learned idea: ${ideas[2].title}`,
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Resume On the Origin of Species", exact: true })
    .click();
  await expect(page).toHaveURL(
    /\/story\?id=story-darwin-origin-of-species&idea=discovery-darwin-natural-selection$/,
  );
});

test("Today goal changes persist and a failed write retains the choice for retry", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("fail-today-goal") === "yes")
        throw new Error("Goal storage unavailable");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto("/today");
  await page
    .getByRole("button", { name: "Daily goal: 10", exact: true })
    .click();
  await page.evaluate(() => sessionStorage.setItem("fail-today-goal", "yes"));
  await page
    .getByRole("button", { name: "Save daily goal", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Your choice is still here",
  );
  await expect(
    page.getByRole("button", { name: "Daily goal: 10", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Goal: 5 ideas", { exact: true })).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem("fail-today-goal"));
  await page
    .getByRole("button", { name: "Retry goal save", exact: true })
    .click();
  await expect(page.getByText("Goal: 10 ideas", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Goal: 10 ideas", { exact: true })).toBeVisible();
  await expect(
    page.getByText("0 learned today", { exact: true }),
  ).toBeVisible();
});

test("Today shows a calm goal completion and leaves an unreadable library untouched", async ({
  page,
  context,
}) => {
  const now = Date.now();
  let library = emptyLibrary();
  for (const idea of ideas.slice(0, 3))
    library = learnIdea(library, idea.id, now);
  library.preferences.dailyGoal = 3;
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/today");
  await expect(
    page.getByText(
      "You've reached your chosen pace. Stop here or keep exploring; your learning stays yours.",
      { exact: true },
    ),
  ).toBeVisible();
  const broken = await context.newPage();
  await broken.goto("/today");
  await broken.evaluate(
    (key) => localStorage.setItem(key, "{broken"),
    storageKey,
  );
  await broken.reload();
  await expect(
    broken.getByText(/We could not open your library/),
  ).toBeVisible();
  await expect(
    broken.getByRole("button", { name: "Save daily goal", exact: true }),
  ).toHaveCount(0);
  expect(
    await broken.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe("{broken");
  await broken.close();
});
