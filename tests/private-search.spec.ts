import { expect, test } from "@playwright/test";
import { emptyLibrary } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

test("S052 private search normalizes title, body and topic and preserves the library", async ({
  page,
}) => {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "Café sketch",
      body: "Give a rough outline room to change.",
      topic: "Creativity",
      prompt: "hidden-search-token",
    },
    "personal-cafe",
    1,
    null,
  );
  library = savePersonalIdea(
    library,
    {
      title: "Route check",
      body: "Pack a paper map before leaving home.",
      topic: "Decisions",
      prompt: "What will you pack?",
    },
    "personal-route",
    2,
    null,
  );
  await page.goto("/explore");
  const initial = JSON.stringify(library);
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: initial,
  });
  await page.goto("/personal");
  const search = page.getByRole("textbox", {
    name: "Search your ideas",
    exact: true,
  });
  const cafe = page.getByRole("link", {
    name: "Read Café sketch",
    exact: true,
  });
  const route = page.getByRole("link", {
    name: "Read Route check",
    exact: true,
  });
  await search.fill("  CAFE  ");
  await expect(cafe).toBeVisible();
  await expect(route).toHaveCount(0);
  await search.fill("PAPER MAP");
  await expect(route).toBeVisible();
  await expect(cafe).toHaveCount(0);
  await search.fill("decISions");
  await expect(route).toBeVisible();
  await expect(cafe).toHaveCount(0);
  await search.fill("hidden-search-token");
  await expect(
    page.getByRole("heading", { name: "No matching ideas", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  await expect(search).toHaveValue("");
  await expect(cafe).toBeVisible();
  await expect(route).toBeVisible();
  const links = page.getByRole("link", {
    name: /^Read (Café sketch|Route check)$/,
  });
  await expect(links).toHaveText([/Café sketch/, /Route check/]);
  await route.click();
  await expect(page).toHaveURL(/\/personal\?id=personal-route$/);
  await expect(
    page.getByRole("heading", { name: "Route check", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);
});
