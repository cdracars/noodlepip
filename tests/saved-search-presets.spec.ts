import { expect, test, type Page } from "@playwright/test";
import { storageKey } from "../src/domain/storage";
import { emptyLibrary } from "../src/domain/library";
import { saveSearchPreset } from "../src/domain/search-presets";

test("an unchanged preset update still detects an external library change before claiming success", async ({
  page,
}) => {
  const library = emptyLibrary();
  library.preferences.searchPresets = saveSearchPreset([], {
    id: "one",
    name: "Stored",
    options: {},
  });
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/explore");
  const update = page.getByRole("button", {
    name: "Update saved search: Stored",
    exact: true,
  });
  await expect(update).toBeVisible();
  const external = structuredClone(library);
  external.preferences.searchPresets[0].query = "Darwin";
  const raw = JSON.stringify(external);
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw,
  });
  await update.click();
  await expect(page.getByRole("alert")).toContainText("another window");
  await expect(page.getByText("Updated Stored.", { exact: true })).toHaveCount(
    0,
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});

test("saved searches can be renamed and updated at capacity, and an unchanged update makes no write", async ({
  page,
}) => {
  const library = emptyLibrary();
  for (let i = 1; i <= 10; i++)
    library.preferences.searchPresets = saveSearchPreset(
      library.preferences.searchPresets,
      { id: `search-${i}`, name: `Search ${i}`, options: {} },
    );
  await page.addInitScript(
    ({ key, raw }) => {
      localStorage.setItem(key, raw);
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === key)
          sessionStorage.setItem(
            "presetWrites",
            String(Number(sessionStorage.getItem("presetWrites") ?? 0) + 1),
          );
        original.call(this, name, value);
      };
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/explore");
  const name = page.getByRole("textbox", {
    name: "Saved search name",
    exact: true,
  });
  await expect(
    page.getByRole("button", { name: "Save current search", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText(
      "You have 10 saved searches. Delete one before saving another.",
      { exact: true },
    ),
  ).toBeVisible();
  await name.fill("Favorites");
  await page
    .getByRole("button", { name: "Rename saved search: Search 1", exact: true })
    .click();
  const apply = page.getByRole("button", {
    name: "Apply saved search: Favorites",
    exact: true,
  });
  await expect(apply).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("Darwin");
  const update = page.getByRole("button", {
    name: "Update saved search: Favorites",
    exact: true,
  });
  await update.click();
  await expect(
    page.getByText("Updated Favorites.", { exact: true }),
  ).toBeVisible();
  const writes = await page.evaluate(() =>
    sessionStorage.getItem("presetWrites"),
  );
  await update.click();
  await expect(
    page.getByText("Updated Favorites.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("presetWrites")),
  ).toBe(writes);
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await apply.click();
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toHaveValue("Darwin");
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.preferences.searchPresets).toHaveLength(10);
  expect(saved.preferences.searchPresets[0]).toMatchObject({
    id: "search-1",
    name: "Favorites",
    query: "Darwin",
  });
});

const chosenFilters = [
  "Books",
  "Saved ideas only",
  "Unlearned only",
  "With video",
  /^Short · /,
  "Newest source first",
  "Include hidden topics",
  "Science",
];

async function expectSnapshot(page: Page) {
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toHaveValue('  author:Darwin -"natural selection"  ');
  for (const name of chosenFilters)
    await expect(
      page.getByRole("button", { name, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
}

test("S038: private saved searches restore all filters after reload and keep a failed save draft for retry", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failPresetWrites") === "yes")
        throw new Error("Disk full");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto("/explore");
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill('  author:Darwin -"natural selection"  ');
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  for (const name of chosenFilters)
    await page.getByRole("button", { name, exact: true }).click();
  const nameInput = page.getByRole("textbox", {
    name: "Saved search name",
    exact: true,
  });
  await nameInput.fill("  Darwin shelf  ");
  await page
    .getByRole("button", { name: "Save current search", exact: true })
    .click();
  const apply = page.getByRole("button", {
    name: "Apply saved search: Darwin shelf",
    exact: true,
  });
  await expect(apply).toBeVisible();
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("different");
  await apply.click();
  await expectSnapshot(page);

  await page.reload();
  await expect(apply).toBeVisible();
  await page
    .getByRole("button", { name: "Filter and sort", exact: true })
    .click();
  // Restoring a preset is a session action and works even when writes fail.
  await page.evaluate(() => sessionStorage.setItem("failPresetWrites", "yes"));
  await apply.click();
  await expectSnapshot(page);
  await expect(page.getByRole("alert")).toHaveCount(0);

  await nameInput.fill("Retry shelf");
  await page
    .getByRole("button", { name: "Save current search", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Disk full");
  await expect(nameInput).toHaveValue("Retry shelf");
  const retryPreset = page.getByRole("button", {
    name: "Apply saved search: Retry shelf",
    exact: true,
  });
  await expect(retryPreset).toHaveCount(0);
  await page.evaluate(() => sessionStorage.removeItem("failPresetWrites"));
  await page
    .getByRole("button", { name: "Save current search", exact: true })
    .click();
  await expect(retryPreset).toBeVisible();
  await page
    .getByRole("button", {
      name: "Delete saved search: Retry shelf",
      exact: true,
    })
    .click();
  await expect(retryPreset).toHaveCount(0);
  await page.reload();
  await expect(retryPreset).toHaveCount(0);
  await expect(apply).toBeVisible();
});
