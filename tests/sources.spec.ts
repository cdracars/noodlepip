import { expect, test } from "@playwright/test";
import { storageKey } from "../src/domain/storage";

const source = "/source?id=story-darwin-origin-of-species";

test("Explore opens an attributed source page and its contents open the exact card", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/explore");
  await page
    .getByRole("link", {
      name: "Source details: On the Origin of Species",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "On the Origin of Species",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page
      .getByText("By Charles Darwin", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Read the source ↗ (external website, needs internet)",
      exact: true,
    }),
  ).toHaveAttribute(
    "href",
    "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1",
  );
  await expect(
    page.getByRole("link", {
      name: "Watch: Watch a population's proportions change →",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Try: Selection lab: change the habitat →",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("link", {
      name: "Read card 3: Natural selection edits populations without a plan",
      exact: true,
    })
    .click();
  await expect(page.getByText("Card 3 of 5", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Natural selection edits populations without a plan",
      exact: true,
    }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("source resume and learned progress stay separate across reloads", async ({
  page,
}) => {
  await page.goto(
    "/story?id=story-darwin-origin-of-species&idea=discovery-darwin-natural-selection",
  );
  await expect(page.getByText("Card 3 of 5", { exact: true })).toBeVisible();
  await page
    .getByRole("link", {
      name: "Source details: On the Origin of Species",
      exact: true,
    })
    .click();
  await expect(
    page.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("link", {
      name: "Resume reading On the Origin of Species",
      exact: true,
    })
    .click();
  await expect(page.getByText("Card 3 of 5", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark learned", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Learned ✓", exact: true }),
  ).toBeVisible();
  await page.goto(source);
  await expect(
    page.getByText("1 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
});

test("a failed source save keeps progress unchanged and retries all cards together", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("fail-source-save") === "yes")
        throw new Error("Storage full");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto(source);
  await expect(
    page.getByRole("button", { name: "Save story to My pocket", exact: true }),
  ).toBeEnabled();
  await page.evaluate(() => sessionStorage.setItem("fail-source-save", "yes"));
  await page
    .getByRole("button", { name: "Save story to My pocket", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "last save did not finish",
  );
  await expect(
    page.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem("fail-source-save"));
  await page
    .getByRole("button", { name: "Retry saving story", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Story saved in My pocket", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText("0 of 5 cards learned · 5 saved", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("0 of 5 cards learned · 5 saved", { exact: true }),
  ).toBeVisible();
});

test("a bundled source remains readable with a corrupt library and cold-opens offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByText("Available offline on this device", { exact: true }),
  ).toBeVisible({ timeout: 15_000 });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
  await page.evaluate(
    (key) => localStorage.setItem(key, "{damaged"),
    storageKey,
  );
  await context.setOffline(true);
  await page.goto(source);
  await expect(
    page.getByRole("heading", {
      name: "On the Origin of Species",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save story to My pocket", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("link", {
      name: "Read card 3: Natural selection edits populations without a plan",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "The bundled cards are readable. Open your library to see progress and save this story.",
      { exact: true },
    ),
  ).toBeVisible();
});
