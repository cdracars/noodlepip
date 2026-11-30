import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import {
  addCollection,
  emptyLibrary,
  toggleSaved,
} from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

function starter() {
  let library = addCollection(
    addCollection(emptyLibrary(), "Weekend", "weekend"),
    "Work",
    "work",
  );
  for (const idea of ideas.slice(0, 3))
    library = toggleSaved(library, idea.id, "weekend");
  return library;
}

test("readers rename and arrange a collection, reorder its ideas, then safely remove it", async ({
  page,
}) => {
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(starter()) },
  );
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 3", exact: true }).click();
  await page
    .getByRole("button", { name: "Rename collection", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Collection name", exact: true })
    .fill("My experiments");
  await page
    .getByRole("button", { name: "Save collection name", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "My experiments", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Move collection earlier", exact: true })
    .click();
  const collectionButtons = page
    .getByTestId("collection-list")
    .getByRole("button");
  await expect(collectionButtons).toHaveText([
    "My pocket · 0",
    "My experiments · 3",
    "Work · 0",
  ]);
  await page
    .getByRole("button", {
      name: `Move earlier: ${ideas[1].title}`,
      exact: true,
    })
    .click();
  const reads = page
    .getByTestId("saved-ideas")
    .getByRole("link", { name: /^Read / });
  await expect(reads.first()).toHaveAccessibleName(`Read ${ideas[1].title}`);
  await page.reload();
  await page
    .getByRole("button", { name: "My experiments · 3", exact: true })
    .click();
  await expect(reads.first()).toHaveAccessibleName(`Read ${ideas[1].title}`);
  await page
    .getByRole("button", { name: "Delete collection", exact: true })
    .click();
  await expect(
    page.getByText(/All 3 saved ideas will be kept in/),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Cancel deletion", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "My experiments", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete collection", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm delete collection", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "My pocket · 3", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "My experiments · 3", exact: true }),
  ).toHaveCount(0);
  await expect(reads).toHaveCount(3);
  await expect(
    page.getByRole("button", { name: "Delete collection", exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("failed rename and deletion keep the draft, collection, and saved ideas for retry", async ({
  page,
}) => {
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (
          name === key &&
          sessionStorage.getItem("failCollectionWrites") === "yes"
        )
          throw new Error("Disk full");
        original.call(this, name, value);
      };
    },
    { key: storageKey, raw: JSON.stringify(starter()) },
  );
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 3", exact: true }).click();
  await page
    .getByRole("button", { name: "Rename collection", exact: true })
    .click();
  const draft = page.getByRole("textbox", {
    name: "Collection name",
    exact: true,
  });
  await draft.fill("An unsaved name");
  await page.evaluate(() =>
    sessionStorage.setItem("failCollectionWrites", "yes"),
  );
  await page
    .getByRole("button", { name: "Save collection name", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Disk full");
  await expect(draft).toHaveValue("An unsaved name");
  await expect(
    page.getByRole("heading", { name: "Weekend", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem("failCollectionWrites"));
  await page
    .getByRole("button", { name: "Save collection name", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "An unsaved name", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete collection", exact: true })
    .click();
  await page.evaluate(() =>
    sessionStorage.setItem("failCollectionWrites", "yes"),
  );
  await page
    .getByRole("button", { name: "Confirm delete collection", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Disk full");
  await expect(
    page.getByRole("button", {
      name: "Confirm delete collection",
      exact: true,
    }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "An unsaved name · 3", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem("failCollectionWrites"));
  await page
    .getByRole("button", { name: "Confirm delete collection", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "My pocket · 3", exact: true }),
  ).toBeVisible();
});
