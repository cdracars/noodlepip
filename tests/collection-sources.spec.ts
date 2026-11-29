import { expect, test, type Page } from "@playwright/test";
import {
  addCollection,
  emptyLibrary,
  toggleSaved,
} from "../src/domain/library";
import { ideas } from "../src/domain/catalog";
import { findStory } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";

const first = findStory("story-snow-cholera-1854")!;
const second = findStory("story-darwin-origin-of-species")!;
const title = (id: string) => ideas.find((idea) => idea.id === id)!.title;
async function seed(page: Page) {
  let library = addCollection(emptyLibrary(), "Weekend", "weekend");
  library = addCollection(library, "Elsewhere", "elsewhere");
  for (const id of [first.ideaIds[1], second.ideaIds[0], first.ideaIds[0]])
    library = toggleSaved(library, id, "pocket");
  library = toggleSaved(library, first.ideaIds[0], "weekend");
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (
          name === key &&
          sessionStorage.getItem("failSelectionCreate") === "yes"
        )
          throw new Error("Disk full");
        original.call(this, name, value);
      };
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/pocket");
  await expect(page.getByTestId("saved-ideas").getByRole("link")).toHaveCount(
    3,
  );
  return library;
}

test("source filters compose with search and bulk selection while preserving saved order", async ({
  page,
}) => {
  const library = await seed(page);
  await expect(
    page.getByRole("button", {
      name: `Saved source: ${first.title}`,
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Saved source:.*Frankenstein/ }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Select ideas", exact: true }).click();
  await page
    .getByRole("button", {
      name: `Select ${title(second.ideaIds[0])}`,
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: `Saved source: ${first.title}`, exact: true })
    .click();
  await expect(page.getByTestId("saved-ideas").getByRole("link")).toHaveCount(
    2,
  );
  await expect(
    page.getByText("1 selected (1 outside current filters)", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Select all shown", exact: true })
    .click();
  await expect(
    page.getByText("3 selected (1 outside current filters)", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search saved ideas", exact: true })
    .fill(title(first.ideaIds[0]));
  await expect(page.getByTestId("saved-ideas").getByRole("link")).toHaveCount(
    1,
  );
  await expect(
    page.getByRole("button", {
      name: `Move earlier: ${title(first.ideaIds[0])}`,
      exact: true,
    }),
  ).toBeDisabled();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(library);
});

test("membership details show only actual other local collections without saving", async ({
  page,
}) => {
  const before = await seed(page);
  await page
    .getByRole("button", {
      name: `Other collections: ${title(first.ideaIds[0])}`,
      exact: true,
    })
    .click();
  const details = page.getByTestId(`memberships-${first.ideaIds[0]}`);
  await expect(details).toHaveText("Also saved in: Weekend");
  await expect(details).not.toContainText("Elsewhere");
  await page
    .getByRole("button", {
      name: `Other collections: ${title(first.ideaIds[1])}`,
      exact: true,
    })
    .click();
  await expect(page.getByTestId(`memberships-${first.ideaIds[1]}`)).toHaveText(
    "Not saved in another collection.",
  );
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(before);
});

test("create from selection keeps the name and selection after failed save, then inserts source order once", async ({
  page,
}) => {
  const before = await seed(page);
  await page.getByRole("button", { name: "Select ideas", exact: true }).click();
  await page
    .getByRole("button", {
      name: `Select ${title(first.ideaIds[0])}`,
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: `Select ${title(first.ideaIds[1])}`,
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Create collection from selection",
      exact: true,
    })
    .click();
  await page
    .getByRole("textbox", { name: "Selection collection name", exact: true })
    .fill("My source notes");
  await page.evaluate(() =>
    sessionStorage.setItem("failSelectionCreate", "yes"),
  );
  await page
    .getByRole("button", { name: "Save selected collection", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Disk full" }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", {
      name: "Selection collection name",
      exact: true,
    }),
  ).toHaveValue("My source notes");
  await expect(page.getByText("2 selected", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    ),
  ).toEqual(before);
  await page.evaluate(() => sessionStorage.removeItem("failSelectionCreate"));
  await page
    .getByRole("button", { name: "Save selected collection", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "My source notes", exact: true }),
  ).toBeVisible();
  await page.reload();
  const after = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(
    after.collections.find(
      (item: { name: string }) => item.name === "My source notes",
    ).ideaIds,
  ).toEqual([first.ideaIds[1], first.ideaIds[0]]);
  expect(after.collections[0]).toEqual(before.collections[0]);
  expect(after.reviews).toEqual(before.reviews);
});
