import { expect, test } from "@playwright/test";
import { storageKey } from "../src/domain/storage";

test("read, collect and reopen a saved idea on a phone-sized web viewport", async ({
  page,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await page.goto("/pocket");
  await page
    .getByRole("textbox", { name: "New collection name" })
    .fill("Try this week");
  await page.getByRole("button", { name: "Create collection +" }).click();
  await expect(
    page.getByRole("button", { name: "Try this week · 0" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Discover ideas →", exact: true })
    .click();
  await expect(page).toHaveURL(/\/explore$/);
  await page.getByRole("textbox", { name: "Search ideas" }).fill("reversible");
  await expect(page.getByText("1 little idea · No rush")).toBeVisible();
  await page
    .getByRole("link", { name: "Read Check whether the door swings back" })
    .click();
  await expect(
    page.getByText("Which current decision could become a small trial?"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark learned" }).click();
  await expect(
    page.getByRole("button", { name: "Learned ✓", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Save idea +" }).click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "✓ My pocket", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "+ Try this week", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "✓ Try this week", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Saved · Edit collections" }),
  ).toBeEnabled();
  await page.goto("/pocket");
  await expect(
    page.getByRole("button", { name: "My pocket · 1", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Try this week · 1", exact: true })
    .click();
  await expect(page.getByText("1 saved · 1 read overall")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read Check whether the door swings back" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/pocket-phone.png",
    fullPage: true,
  });
  expect(failures).toEqual([]);
});

test("a corrupt library is preserved and saving stays locked", async ({
  page,
}) => {
  await page.addInitScript(
    (key) => localStorage.setItem(key, "{broken"),
    storageKey,
  );
  await page.goto("/explore");
  await expect(page.getByText(/We could not open your library/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save idea +" }).first(),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText(/We could not open your library/)).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe("{broken");
});

test("a failed browser write keeps the unsaved state and can be retried", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failWrites") === "yes")
        throw new Error("Quota reached");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto("/idea/close-the-page");
  await expect(page.getByRole("button", { name: "Save idea +" })).toBeEnabled();
  await page.evaluate(() => sessionStorage.setItem("failWrites", "yes"));
  await page.getByRole("button", { name: "Save idea +" }).click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save that change. Please try again.",
  );
  await expect(
    page.getByRole("button", { name: "+ My pocket", exact: true }),
  ).toBeEnabled();
  await page.evaluate(() => sessionStorage.removeItem("failWrites"));
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "✓ My pocket", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Saved · Edit collections" }),
  ).toBeEnabled();
});
