import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import {
  addCollection,
  emptyLibrary,
  parseLibrary,
} from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

test("S041 a private collection description survives reload without changing learning", async ({
  page,
}) => {
  const ideaId = ideas[0].id;
  // Keep this an existing v6 library even after the current schema changes.
  const seed = {
    version: 6,
    collections: [
      { id: "pocket", name: "My pocket", ideaIds: [] },
      { id: "weekend", name: "Weekend", ideaIds: [ideaId] },
    ],
    readIds: [ideaId],
    reviews: [
      {
        ideaId,
        dueAt: 1_800_000_000_000,
        lastReviewedAt: 1_790_000_000_000,
        step: 2,
        attempts: 3,
        reflection: "A private reflection to preserve.",
      },
    ],
    personalIdeas: [],
    discovery: emptyLibrary().discovery,
    learningEvents: [{ ideaId, learnedAt: 1_790_000_000_000 }],
    preferences: {
      hiddenTopics: [],
      dailyGoal: 5,
      readerSize: "standard",
      followAlongHighlight: true,
    },
  };
  const raw = JSON.stringify(seed);
  const before = parseLibrary(raw);
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
  await page.goto("/pocket");
  await page.getByRole("button", { name: "Weekend · 1", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit collection description", exact: true })
    .click();
  const description = "Private experiments for a quiet weekend.";
  await page
    .getByRole("textbox", { name: "Collection description", exact: true })
    .fill(description);
  await page
    .getByRole("button", { name: "Save collection description", exact: true })
    .click();
  await expect(page.getByText(description, { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Weekend · 1", exact: true }).click();
  await expect(page.getByText(description, { exact: true })).toBeVisible();
  const after = parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
  expect(after.collections.find((item) => item.id === "weekend")).toMatchObject(
    {
      description,
      ideaIds: [ideaId],
    },
  );
  expect(after.readIds).toEqual(before.readIds);
  expect(after.reviews).toEqual(before.reviews);
  expect(after.learningEvents).toEqual(before.learningEvents);
});

test("S041 oversized drafts stay intact and a failed 500-character save can be retried", async ({
  page,
}) => {
  const library = emptyLibrary();
  const raw = JSON.stringify({
    ...library,
    collections: library.collections.map((item) => ({
      ...item,
      description: "Saved private note.",
    })),
  });
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === key && sessionStorage.getItem("failDescription") === "yes")
          throw new Error("Description write rejected");
        original.call(this, name, value);
      };
    },
    { key: storageKey, raw },
  );
  await page.goto("/pocket");
  await page
    .getByRole("button", { name: "Edit collection description", exact: true })
    .click();
  const draft = page.getByRole("textbox", {
    name: "Collection description",
    exact: true,
  });
  const save = page.getByRole("button", {
    name: "Save collection description",
    exact: true,
  });
  const oversized = "x".repeat(501);
  await draft.fill(oversized);
  await expect(draft).toHaveValue(oversized);
  await expect(page.getByText(/501 \/ 500 characters/)).toBeVisible();
  await expect(save).toBeDisabled();
  const valid = "y".repeat(500);
  await draft.fill(valid);
  await expect(save).toBeEnabled();
  await page.evaluate(() => sessionStorage.setItem("failDescription", "yes"));
  await save.click();
  await expect(page.getByRole("alert")).toContainText(
    "Description write rejected",
  );
  await expect(draft).toHaveValue(valid);
  await expect(
    page.getByText("Saved private note.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  await page.evaluate(() => sessionStorage.removeItem("failDescription"));
  await save.click();
  await expect(draft).toHaveCount(0);
  await expect(page.getByText(valid, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(valid, { exact: true })).toBeVisible();
});

test("S042 pins change the visible order persistently without rewriting custom order", async ({
  page,
}) => {
  let library = emptyLibrary();
  for (const name of ["Alpha", "Bravo", "Charlie", "Delta"])
    library = addCollection(library, name, name.toLowerCase());
  const seed = {
    version: 6,
    collections: library.collections.map(({ id, name, ideaIds }) => ({
      id,
      name,
      ideaIds,
    })),
    readIds: [],
    reviews: [],
    personalIdeas: [],
    discovery: library.discovery,
    learningEvents: [],
    preferences: {
      hiddenTopics: [],
      dailyGoal: 5,
      readerSize: "standard",
      followAlongHighlight: true,
    },
  };
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(seed) },
  );
  await page.goto("/pocket");
  await expect(
    page.getByRole("button", { name: "Pin collection", exact: true }),
  ).toHaveCount(0);
  for (const name of ["Delta", "Charlie", "Bravo"]) {
    await page
      .getByRole("button", { name: `${name} · 0`, exact: true })
      .click();
    await page
      .getByRole("button", { name: "Pin collection", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Unpin collection", exact: true }),
    ).toBeVisible();
  }
  const chips = page.getByTestId("collection-list").getByRole("button");
  await expect(chips).toHaveText([
    "My pocket · 0",
    "Bravo · 0",
    "Charlie · 0",
    "Delta · 0",
    "Alpha · 0",
  ]);
  await page.getByRole("button", { name: "Alpha · 0", exact: true }).click();
  await page
    .getByRole("button", { name: "Pin collection", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(/three|3/);
  await page.reload();
  await expect(chips).toHaveText([
    "My pocket · 0",
    "Bravo · 0",
    "Charlie · 0",
    "Delta · 0",
    "Alpha · 0",
  ]);
  await page.getByRole("button", { name: "Charlie · 0", exact: true }).click();
  await page
    .getByRole("button", { name: "Unpin collection", exact: true })
    .click();
  await expect(chips).toHaveText([
    "My pocket · 0",
    "Bravo · 0",
    "Delta · 0",
    "Alpha · 0",
    "Charlie · 0",
  ]);
  await page.reload();
  await expect(chips).toHaveText([
    "My pocket · 0",
    "Bravo · 0",
    "Delta · 0",
    "Alpha · 0",
    "Charlie · 0",
  ]);
  const saved = parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
  expect(saved.collections).toEqual(library.collections);
  expect(saved.preferences).toMatchObject({
    pinnedCollectionIds: ["delta", "bravo"],
  });
  expect(saved.readIds).toEqual(library.readIds);
  expect(saved.reviews).toEqual(library.reviews);
  expect(saved.learningEvents).toEqual(library.learningEvents);
});

test("S041 mounted description drafts cannot overwrite a replacement and remain available when their collection disappears", async ({
  page,
}) => {
  const library = addCollection(emptyLibrary(), "Weekend", "weekend");
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/pocket");
  await page
    .getByRole("button", { name: "Weekend \u00b7 0", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Edit collection description", exact: true })
    .click();
  const draftText = "Keep this private draft from the previous library.";
  const draft = page
    .getByRole("textbox", { name: "Collection description", exact: true })
    .filter({ visible: true });
  await draft.fill(draftText);

  async function replaceThroughBackups(replacement: typeof library) {
    // Switching tabs preserves Pocket's mounted editor throughout the restore.
    await page.getByRole("tab", { name: "Review", exact: true }).click();
    await page
      .getByRole("link", { name: "Learning settings", exact: true })
      .click();
    await expect(page.getByRole("heading", { name: "Settings & profile", exact: true })).toBeVisible();
    const backupLink = page.getByRole("link", { name: /Backups & restore/ }).filter({ visible: true });
    console.log("SETTINGS GEOMETRY", await backupLink.evaluate((node) => ({url: location.href, own: node.getBoundingClientRect().toJSON(), parents: Array.from((function*(){let p = node.parentElement; while(p){yield p; p=p.parentElement}})()).map(p=>({tag:p.tagName,rect:p.getBoundingClientRect().toJSON(),overflow:getComputedStyle(p).overflow,display:getComputedStyle(p).display,visibility:getComputedStyle(p).visibility}))})));
    await backupLink.click();
    await page.getByLabel("Choose backup file").setInputFiles({
      name: "replacement.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          format: "noodlepip.backup",
          version: 1,
          exportedAt: "2026-11-30T12:00:00.000Z",
          library: replacement,
        }),
      ),
    });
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
    await page.getByRole("link", { name: /, back$/ }).click();
    await expect(
      page.getByRole("heading", { name: "Settings & profile", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "(tabs), back", exact: true }).click();
    await page.getByRole("tab", { name: "Library", exact: true }).click();
  }

  const replacement = {
    ...library,
    preferences: { ...library.preferences, dailyGoal: 10 as const },
  };
  await replaceThroughBackups(replacement);
  await expect(draft).toHaveValue(draftText);
  const replacementBytes = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(parseLibrary(replacementBytes!)).toEqual(replacement);
  const save = page.getByRole("button", {
    name: "Save collection description",
    exact: true,
  });
  // A stale editor may disable Save or reject the attempted save, but it must
  // preserve both the restored bytes and the full draft for deliberate recovery.
  if (await save.isEnabled()) await save.click();
  await expect(draft).toHaveValue(draftText);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(replacementBytes);

  const withoutWeekend = emptyLibrary();
  withoutWeekend.preferences.dailyGoal = 3;
  await replaceThroughBackups(withoutWeekend);
  await expect(draft).toHaveValue(draftText);
  expect(
    parseLibrary(
      await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
    ),
  ).toEqual(withoutWeekend);
});
