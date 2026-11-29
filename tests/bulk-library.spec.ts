import { expect, test } from "@playwright/test";
import { exportBackup } from "../src/domain/backup";
import { ideas } from "../src/domain/catalog";
import {
  addCollection,
  emptyLibrary,
  markRead,
  toggleSaved,
} from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

function bulkStarter() {
  let library = addCollection(
    addCollection(emptyLibrary(), "Weekend", "weekend"),
    "Work",
    "work",
  );
  for (const idea of ideas.slice(0, 4))
    library = toggleSaved(library, idea.id, "weekend");
  library = toggleSaved(library, ideas[1].id, "work");
  library = toggleSaved(library, ideas[4].id, "work");
  return library;
}

test("bulk selection filters, clears safely, adds idempotently, moves atomically, and persists order across reload", async ({
  page,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(bulkStarter()) },
  );
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 4", exact: true }).click();
  await expect(page.getByTestId("bulk-actions")).toHaveCount(0);

  // P077 + P085: deliberate bulk mode starts with empty-selection actions disabled
  await page.getByRole("button", { name: "Select ideas", exact: true }).click();
  await expect(page.getByTestId("bulk-actions")).toBeVisible();
  await expect(page.getByText("0 selected", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Clear selection", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Add to collection", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Move to collection", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Remove from collection", exact: true }),
  ).toBeDisabled();

  // P078: select individual saved idea without opening it
  const selectFirst = page.getByRole("button", {
    name: `Select ${ideas[0].title}`,
    exact: true,
  });
  await selectFirst.click();
  await expect(page).toHaveURL(/\/pocket$/);
  await expect(selectFirst).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 selected", { exact: true })).toBeVisible();

  // Preserve selection across search changes and report selected outside filter
  const search = page.getByRole("textbox", {
    name: "Search saved ideas",
    exact: true,
  });
  await search.fill(ideas[2].title);
  await expect(
    page.getByText("1 of 4 saved ideas", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1 selected (1 outside current search)", { exact: true }),
  ).toBeVisible();

  // P080: Clear selection never changes saves
  await page
    .getByRole("button", { name: "Clear selection", exact: true })
    .click();
  await expect(page.getByText("0 selected", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Weekend · 4", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Work · 2", exact: true }),
  ).toBeVisible();

  // P079: Select-all applies only to current filtered results
  await page
    .getByRole("button", { name: "Select all shown", exact: true })
    .click();
  await expect(page.getByText("1 selected", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Clear saved search", exact: true })
    .click();
  await expect(page.getByText("1 selected", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: `Select ${ideas[2].title}`,
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(selectFirst).toHaveAttribute("aria-pressed", "false");

  // P081: idempotent ordered union add to Work
  await selectFirst.click();
  await page
    .getByRole("button", { name: "Target collection: Work", exact: true })
    .click();
  await page.getByRole("button", { name: "Add to Work", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Weekend · 4", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Work · 4", exact: true }),
  ).toBeVisible();

  // Repeat add of same items is idempotent
  await selectFirst.click();
  await page
    .getByRole("button", { name: `Select ${ideas[2].title}`, exact: true })
    .click();
  await page.getByRole("button", { name: "Add to Work", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Work · 4", exact: true }),
  ).toBeVisible();

  // P083: atomic move of ideas[1] (already in Work) and ideas[3] from Weekend to Work
  await page
    .getByRole("button", { name: `Select ${ideas[1].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: `Select ${ideas[3].title}`, exact: true })
    .click();
  await page.getByRole("button", { name: "Move to Work", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Weekend · 2", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Work · 5", exact: true }),
  ).toBeVisible();

  // P087: results survive reload in predictable order
  await page.reload();
  await page.getByRole("button", { name: "Work · 5", exact: true }).click();
  const workLinks = page
    .getByTestId("saved-ideas")
    .getByRole("link", { name: /^Read / });
  await expect(workLinks).toHaveCount(5);
  const expectedOrder = [ideas[1], ideas[4], ideas[0], ideas[2], ideas[3]];
  for (let index = 0; index < expectedOrder.length; index += 1) {
    await expect(workLinks.nth(index)).toHaveAccessibleName(
      `Read ${expectedOrder[index].title}`,
    );
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(failures).toEqual([]);
});

test("duplicating a collection validates names and preserves ordered saves, and bulk remove confirms without deleting personal writing", async ({
  page,
}) => {
  const personalId = "personal-bulk-note";
  let library = addCollection(emptyLibrary(), "Weekend", "weekend");
  library = savePersonalIdea(
    library,
    {
      title: "Field note to keep",
      body: "Private writing stays intact even when unsaved from a collection.",
      prompt: "Where does this live?",
      topic: "Learning",
    },
    personalId,
    1_700_000_000_000,
    null,
  );
  library = toggleSaved(library, ideas[0].id, "weekend");
  library = toggleSaved(library, ideas[1].id, "weekend");
  library = toggleSaved(library, personalId, "weekend");
  library = markRead(library, personalId);

  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 3", exact: true }).click();

  // P086: duplicate collection validates ambiguous names and copies full ordered IDs
  await page
    .getByRole("button", { name: "Duplicate collection", exact: true })
    .click();
  const duplicateInput = page.getByRole("textbox", {
    name: "Duplicate collection name",
    exact: true,
  });
  await expect(duplicateInput).toHaveValue("Weekend copy");
  await duplicateInput.fill("  my pocket  ");
  await page
    .getByRole("button", { name: "Save duplicate collection", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(/already exists/i);
  await duplicateInput.fill("Weekend archive");
  await page
    .getByRole("button", { name: "Save duplicate collection", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Weekend archive", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Weekend archive · 3", exact: true }),
  ).toBeVisible();
  const archiveLinks = page
    .getByTestId("saved-ideas")
    .getByRole("link", { name: /^Read / });
  await expect(archiveLinks).toHaveCount(3);
  await expect(archiveLinks.nth(0)).toHaveAccessibleName(
    `Read ${ideas[0].title}`,
  );
  await expect(archiveLinks.nth(1)).toHaveAccessibleName(
    `Read ${ideas[1].title}`,
  );
  await expect(archiveLinks.nth(2)).toHaveAccessibleName(
    "Read Field note to keep",
  );

  // P082: bulk remove asks for confirmation and preserves personal writing and other collections
  await page.getByRole("button", { name: "Weekend · 3", exact: true }).click();
  await page.getByRole("button", { name: "Select ideas", exact: true }).click();
  await page
    .getByRole("button", { name: `Select ${ideas[0].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Select Field note to keep", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove from collection", exact: true })
    .click();
  await expect(
    page.getByText(/Your private writing, learned ideas, review dates/),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Cancel remove", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Weekend · 3", exact: true }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Remove from collection", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm remove selected", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Weekend · 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "My pocket · 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Weekend archive · 3", exact: true }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Your ideas →", exact: true }).click();
  await expect(page.getByText("Field note to keep")).toBeVisible();
});

test("failed bulk writes keep selection for retry, and restoring a backup invalidates stale mounted selections", async ({
  page,
}) => {
  let library = addCollection(
    addCollection(emptyLibrary(), "Weekend", "weekend"),
    "Work",
    "work",
  );
  for (const idea of ideas.slice(0, 3))
    library = toggleSaved(library, idea.id, "weekend");

  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === key && sessionStorage.getItem("failBulkWrites") === "yes")
          throw new Error("Disk full");
        original.call(this, name, value);
      };
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 3", exact: true }).click();
  await page.getByRole("button", { name: "Select ideas", exact: true }).click();
  await page
    .getByRole("button", { name: `Select ${ideas[0].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: `Select ${ideas[1].title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Target collection: Work", exact: true })
    .click();

  // P087: failed write preserves selection and target for retry
  await page.evaluate(() => sessionStorage.setItem("failBulkWrites", "yes"));
  await page.getByRole("button", { name: "Move to Work", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Disk full");
  await expect(page.getByText("2 selected", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: `Select ${ideas[0].title}`, exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Weekend · 3", exact: true }),
  ).toBeVisible();

  await page.evaluate(() => sessionStorage.removeItem("failBulkWrites"));
  await page.getByRole("button", { name: "Move to Work", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Weekend · 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Work · 2", exact: true }),
  ).toBeVisible();

  // P088: restoring another baseline invalidates stale mounted selection
  await page
    .getByRole("button", { name: `Select ${ideas[2].title}`, exact: true })
    .click();
  await expect(page.getByText("1 selected", { exact: true })).toBeVisible();
  const replacement = toggleSaved(emptyLibrary(), ideas[5].id, "pocket");
  await page
    .getByRole("link", { name: "Manage backups →", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Paste backup JSON", exact: true })
    .fill(exportBackup(replacement));
  await page
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(
    page.getByText(
      "Library restored. Your previous library is available in Recovery below.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Back to your pocket →", exact: true })
    .click();
  await expect(page.getByTestId("bulk-actions")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "My pocket · 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Weekend · 1", exact: true }),
  ).toHaveCount(0);
});
