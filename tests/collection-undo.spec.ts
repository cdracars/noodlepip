import { expect, test } from "@playwright/test";
import { exportBackup } from "../src/domain/backup";
import { ideas } from "../src/domain/catalog";
import {
  addCollection,
  emptyLibrary,
  toggleSaved,
} from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

// Undo copy contract for Pocket (owner: src/app/(tabs)/pocket.tsx):
// - Button "Undo removal" appears only after a successful bulk removal from a collection.
// - Successful undo status: "Restored N idea(s) to <Collection>." using singular/plural forms.
// - Failed removal or failed undo shows the existing role="alert" message and creates or keeps the button.
// - Undo is one level and session-only: a second successful removal replaces it, and reload clears it.

function undoStarter() {
  let library = addCollection(emptyLibrary(), "Weekend", "weekend");
  for (const idea of ideas.slice(0, 4))
    library = toggleSaved(library, idea.id, "weekend");
  return library;
}

async function seedPocket(
  page: import("@playwright/test").Page,
  library: ReturnType<typeof undoStarter>,
) {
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
    { key: storageKey, raw: JSON.stringify(library) },
  );
}

function savedLinks(page: import("@playwright/test").Page) {
  return page.getByTestId("saved-ideas").getByRole("link", { name: /^Read / });
}

async function expectOrder(
  page: import("@playwright/test").Page,
  titles: string[],
) {
  const links = savedLinks(page);
  await expect(links).toHaveCount(titles.length);
  for (let index = 0; index < titles.length; index += 1)
    await expect(links.nth(index)).toHaveAccessibleName(
      `Read ${titles[index]}`,
    );
}

async function openWeekendBulk(page: import("@playwright/test").Page) {
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 4", exact: true }).click();
  await page.getByRole("button", { name: "Select ideas", exact: true }).click();
}

test("removing one selected idea from Pocket can be undone once and returns to its original place", async ({
  page,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await seedPocket(page, undoStarter());
  await openWeekendBulk(page);

  await page
    .getByRole("button", { name: `Select ${ideas[1].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove from collection", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm remove selected", exact: true })
    .click();
  await expect(
    page.getByText("Removed 1 selected idea from Weekend.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Weekend · 3", exact: true }),
  ).toBeVisible();

  const undo = page.getByRole("button", { name: "Undo removal", exact: true });
  await expect(undo).toBeVisible();
  await undo.click();
  await expect(
    page.getByText("Restored 1 idea to Weekend.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Weekend · 4", exact: true }),
  ).toBeVisible();
  await expectOrder(
    page,
    ideas.slice(0, 4).map((idea) => idea.title),
  );
  await expect(undo).toHaveCount(0);
  expect(failures).toEqual([]);
});

test("bulk removing two adjacent ideas restores both in their original order", async ({
  page,
}) => {
  await seedPocket(page, undoStarter());
  await openWeekendBulk(page);

  await page
    .getByRole("button", { name: `Select ${ideas[1].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: `Select ${ideas[2].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove from collection", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm remove selected", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Weekend · 2", exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Undo removal", exact: true }).click();
  await expect(
    page.getByText("Restored 2 ideas to Weekend.", { exact: true }),
  ).toBeVisible();
  await expectOrder(
    page,
    ideas.slice(0, 4).map((idea) => idea.title),
  );
});

test("a failed removal shows the error and offers no undo", async ({
  page,
}) => {
  await seedPocket(page, undoStarter());
  await openWeekendBulk(page);
  await page
    .getByRole("button", { name: `Select ${ideas[0].title}`, exact: true })
    .click();
  await page.evaluate(() =>
    sessionStorage.setItem("failCollectionWrites", "yes"),
  );

  await page
    .getByRole("button", { name: "Remove from collection", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm remove selected", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Disk full");
  await expect(
    page.getByRole("button", { name: "Weekend · 4", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Undo removal", exact: true }),
  ).toHaveCount(0);
});

test("a failed undo keeps the removal and the undo offer so the same restore can be retried", async ({
  page,
}) => {
  await seedPocket(page, undoStarter());
  await openWeekendBulk(page);
  await page
    .getByRole("button", { name: `Select ${ideas[0].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove from collection", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm remove selected", exact: true })
    .click();
  const undo = page.getByRole("button", { name: "Undo removal", exact: true });
  await expect(undo).toBeVisible();

  await page.evaluate(() =>
    sessionStorage.setItem("failCollectionWrites", "yes"),
  );
  await undo.click();
  await expect(page.getByRole("alert")).toContainText("Disk full");
  await expect(
    page.getByRole("button", { name: "Weekend · 3", exact: true }),
  ).toBeVisible();
  await expect(undo).toBeVisible();

  await page.evaluate(() => sessionStorage.removeItem("failCollectionWrites"));
  await undo.click();
  await expect(
    page.getByText("Restored 1 idea to Weekend.", { exact: true }),
  ).toBeVisible();
  await expectOrder(
    page,
    ideas.slice(0, 4).map((idea) => idea.title),
  );
});

test("a second removal replaces the undo, so only the latest removal can be restored", async ({
  page,
}) => {
  await seedPocket(page, undoStarter());
  await openWeekendBulk(page);
  for (const index of [0, 2]) {
    await page
      .getByRole("button", {
        name: `Select ${ideas[index].title}`,
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Remove from collection", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Confirm remove selected", exact: true })
      .click();
  }
  await expect(
    page.getByRole("button", { name: "Weekend · 2", exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Undo removal", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Weekend · 3", exact: true }),
  ).toBeVisible();
  await expectOrder(
    page,
    [ideas[1], ideas[2], ideas[3]].map((idea) => idea.title),
  );
  await expect(
    page.getByRole("button", { name: "Undo removal", exact: true }),
  ).toHaveCount(0);
});

test("the undo offer does not survive a reload or a replaced backup", async ({
  page,
}) => {
  await seedPocket(page, undoStarter());
  await openWeekendBulk(page);
  await page
    .getByRole("button", { name: `Select ${ideas[0].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove from collection", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm remove selected", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Undo removal", exact: true }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("button", { name: "Undo removal", exact: true }),
  ).toHaveCount(0);

  await page
    .getByRole("link", { name: "Manage backups →", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Paste backup JSON", exact: true })
    .fill(exportBackup(toggleSaved(emptyLibrary(), ideas[5].id, "pocket")));
  await page
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Back to your pocket →", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Undo removal", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Weekend · 3", exact: true }),
  ).toHaveCount(0);
});

test("removing a saved idea through its card's Edit collections dialog is offered for undo on Pocket", async ({
  page,
}) => {
  await seedPocket(page, undoStarter());
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 4", exact: true }).click();

  await page
    .getByTestId("saved-ideas")
    .getByRole("button", { name: "Saved · Edit collections", exact: true })
    .nth(1)
    .click();
  await page.getByRole("button", { name: "✓ Weekend", exact: true }).click();
  // Removing from the visible collection unmounts that card and its modal.
  // The confirmed collection count is the stable post-write precondition.
  await expect(
    page.getByRole("button", { name: "Weekend · 3", exact: true }),
  ).toBeVisible();

  const undo = page.getByRole("button", { name: "Undo removal", exact: true });
  await expect(undo).toBeVisible();
  await undo.click();
  await expect(
    page.getByText("Restored 1 idea to Weekend.", { exact: true }),
  ).toBeVisible();
  await expectOrder(
    page,
    ideas.slice(0, 4).map((idea) => idea.title),
  );
});

test("removing a card's idea from another collection via its dialog offers undo for that collection while the visible list stays put", async ({
  page,
}) => {
  const library = addCollection(undoStarter(), "Work", "work");
  await seedPocket(page, toggleSaved(library, ideas[0].id, "work"));
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 4", exact: true }).click();

  await page
    .getByTestId("saved-ideas")
    .getByRole("button", { name: "Saved · Edit collections", exact: true })
    .nth(0)
    .click();
  await page.getByRole("button", { name: "✓ Work", exact: true }).click();
  await expect(
    page.getByText("Removed from Work.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Work · 0", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Weekend · 4", exact: true }),
  ).toBeVisible();
  await expectOrder(
    page,
    ideas.slice(0, 4).map((idea) => idea.title),
  );
  await expect(
    page.getByText(
      "Last Library removal: 1 idea from Work. Undo puts it back there.",
      { exact: true },
    ),
  ).toBeVisible();

  await page.getByRole("button", { name: "Undo removal", exact: true }).click();
  await expect(
    page.getByText("Restored 1 idea to Work.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Work · 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Weekend · 4", exact: true }),
  ).toBeVisible();
  await expectOrder(
    page,
    ideas.slice(0, 4).map((idea) => idea.title),
  );
});
