import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, markRead, parseLibrary } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

function incomingDeck() {
  return {
    format: "noodlepip.personal-deck",
    version: 1,
    rights: "no-new-license-grant",
    cards: [
      {
        id: "personal-file-second",
        originId: "personal-file-second",
        title: "Imported second",
        body: "Second in the source, deliberately first in this file.",
        prompt: "What should stay first?",
        topic: "Learning",
        createdAt: 20,
        updatedAt: 20,
        sourceAttachment: {
          url: "https://example.org/second",
          label: "Second source",
        },
      },
      {
        id: "personal-file-first",
        originId: "personal-file-first",
        title: "Imported first",
        body: "First in the source, deliberately second in this file.",
        prompt: "What should stay second?",
        topic: "History",
        createdAt: 10,
        updatedAt: 10,
        sourceAttachment: null,
      },
    ],
  };
}

async function seedFiles(page: Page) {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "Library keepsake",
      body: "Keep this original writing.",
      prompt: "What must survive?",
      topic: "Learning",
    },
    "personal-file-keepsake",
    50,
    null,
  );
  library = markRead(library, "personal-file-keepsake");
  library.reviews[0].reflection = "Private reflection stays with the original.";
  library.collections.push({
    id: "travel-notes",
    name: "Travel notes",
    description: "My private destination description",
    ideaIds: [ideas[0].id, "personal-file-keepsake"],
  });
  const raw = JSON.stringify(parseLibrary(JSON.stringify(library)));
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
  await page.goto("/personal");
  return { library, raw };
}

async function openImport(page: Page) {
  const open = page.getByRole("button", {
    name: "Import personal deck",
    exact: true,
  });
  await expect(open).toBeVisible();
  await open.click();
}

async function previewPastedImport(page: Page) {
  const text = JSON.stringify(incomingDeck(), null, 2);
  await page
    .getByRole("textbox", { name: "Personal deck JSON", exact: true })
    .fill(text);
  await page
    .getByRole("button", { name: "Preview personal deck import", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", {
      name: "Personal deck import JSON",
      exact: true,
    }),
  ).toHaveValue(text);
  return text;
}

test("selected personal export previews exact ordered fields and rights, excludes private practice, and cancellation makes no write or file", async ({
  page,
}) => {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "Morning deck note",
      body: "My morning explanation.",
      prompt: "Where could this help?",
      topic: "Learning",
      sourceAttachment: {
        url: "https://example.org/morning",
        label: "Morning source",
      },
    },
    "personal-deck-morning",
    100,
    null,
  );
  library = savePersonalIdea(
    library,
    {
      title: "Evening deck note",
      body: "My evening explanation.",
      prompt: "What would I try?",
      topic: "History",
    },
    "personal-deck-evening",
    200,
    null,
  );
  library = markRead(library, "personal-deck-morning");
  library.reviews[0].reflection = "Private practice answer must stay local.";
  library.collections[0].description =
    "Private collection description must stay local.";
  parseLibrary(JSON.stringify(library));
  const raw = JSON.stringify(library);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await page.goto("/personal");
  const open = page.getByRole("button", {
    name: "Export personal deck",
    exact: true,
  });
  await expect(open).toBeVisible();
  await open.click();
  await page
    .getByRole("checkbox", {
      name: "Select for deck: Evening deck note",
      exact: true,
    })
    .click();
  await page
    .getByRole("checkbox", {
      name: "Select for deck: Morning deck note",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Preview personal deck", exact: true })
    .click();
  const preview = page.getByRole("textbox", {
    name: "Personal deck export JSON",
    exact: true,
  });
  const expected = {
    format: "noodlepip.personal-deck",
    version: 1,
    rights: "no-new-license-grant",
    cards: [library.personalIdeas[1], library.personalIdeas[0]],
  };
  await expect(preview).toHaveValue(JSON.stringify(expected, null, 2));
  await expect(
    page.getByText(
      "No new license grant. The app's MIT license does not license this writing.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "A personal deck is not a backup. It excludes reflections, practice schedules, learning history, collection descriptions and device settings.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(await preview.inputValue()).not.toContain("Private practice answer");
  expect(await preview.inputValue()).not.toContain(
    "Private collection description",
  );
  await page
    .getByRole("button", { name: "Cancel personal deck export", exact: true })
    .click();
  await expect(
    page.getByText("Personal deck export cancelled. No file was requested.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(downloads).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});

test("saving a personal deck downloads the captured preview even if another window edits the writing", async ({
  page,
}) => {
  await seedFiles(page);
  await page
    .getByRole("button", { name: "Export personal deck", exact: true })
    .click();
  await page
    .getByRole("checkbox", {
      name: "Select for deck: Library keepsake",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Preview personal deck", exact: true })
    .click();
  const preview = page.getByRole("textbox", {
    name: "Personal deck export JSON",
    exact: true,
  });
  const frozen = await preview.inputValue();
  const other = await page.context().newPage();
  await other.goto("/personal");
  await other.evaluate((key) => {
    const current = JSON.parse(localStorage.getItem(key)!);
    current.personalIdeas[0].body = "Written elsewhere after preview.";
    current.personalIdeas[0].updatedAt += 1;
    localStorage.setItem(key, JSON.stringify(current));
  }, storageKey);
  await other.close();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  const downloading = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Save personal deck file", exact: true })
    .click();
  const download = await downloading;
  expect(readFileSync((await download.path())!, "utf8")).toBe(frozen);
  await expect(preview).toHaveValue(frozen);
  await expect(
    page.getByText(
      "Personal deck download requested. The browser cannot confirm that the file was saved.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("a chosen deck file previews exact fields and explicit destination order, imports without learning, and repeats idempotently", async ({
  page,
}) => {
  const { library, raw } = await seedFiles(page);
  await openImport(page);
  const text = JSON.stringify(incomingDeck(), null, 2);
  await page
    .getByLabel("Choose personal deck file", { exact: true })
    .setInputFiles({
      name: "selected-personal-deck.json",
      mimeType: "application/json",
      buffer: Buffer.from(text),
    });
  await expect(
    page.getByRole("textbox", { name: "Personal deck JSON", exact: true }),
  ).toHaveValue(text);
  await page
    .getByRole("button", { name: "Preview personal deck import", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", {
      name: "Personal deck import JSON",
      exact: true,
    }),
  ).toHaveValue(text);
  const confirm = page.getByRole("button", {
    name: "Confirm personal deck import",
    exact: true,
  });
  await expect(confirm).toBeDisabled();
  await page
    .getByRole("button", { name: "Import into: Travel notes", exact: true })
    .click();
  await expect(
    page.getByText("Destination order will change.", { exact: true }),
  ).toBeVisible();
  const order = await page
    .getByRole("region", { name: "Import order", exact: true })
    .innerText();
  expect(order.indexOf("Imported second")).toBeLessThan(
    order.indexOf("Imported first"),
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  await confirm.click();
  await expect(
    page.getByText(
      "Personal deck import confirmed. No learning was recorded.",
      { exact: true },
    ),
  ).toBeVisible();
  const savedRaw = await page.evaluate(
    (key) => localStorage.getItem(key)!,
    storageKey,
  );
  const saved = parseLibrary(savedRaw);
  expect(
    saved.collections.find((entry) => entry.id === "travel-notes")!.ideaIds,
  ).toEqual([
    ideas[0].id,
    "personal-file-keepsake",
    "personal-file-second",
    "personal-file-first",
  ]);
  expect(saved.personalIdeas.slice(1)).toEqual(incomingDeck().cards);
  expect(saved.readIds).toEqual(library.readIds);
  expect(saved.reviews).toEqual(library.reviews);
  expect(saved.learningEvents).toEqual(library.learningEvents);
  await previewPastedImport(page);
  await page
    .getByRole("button", { name: "Import into: Travel notes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm personal deck import", exact: true })
    .click();
  await expect(
    page.getByText(
      "Personal deck import confirmed. No learning was recorded.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(savedRaw);
});

test("cancelling a valid pasted import leaves the full library untouched", async ({
  page,
}) => {
  const { raw } = await seedFiles(page);
  await openImport(page);
  await previewPastedImport(page);
  await page
    .getByRole("button", { name: "Import into: Travel notes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cancel personal deck import", exact: true })
    .click();
  await expect(
    page.getByText(
      "Personal deck import cancelled. Your library was not changed by this import.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});

test("malformed and oversized pasted decks retain all input and an oversized file does not replace the draft", async ({
  page,
}) => {
  const { raw } = await seedFiles(page);
  await openImport(page);
  const input = page.getByRole("textbox", {
    name: "Personal deck JSON",
    exact: true,
  });
  await input.fill('{"format":"wrong","private":"keep my draft"}');
  await page
    .getByRole("button", { name: "Preview personal deck import", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "not a supported personal deck",
  );
  await expect(input).toHaveValue(
    '{"format":"wrong","private":"keep my draft"}',
  );
  const large = " ".repeat(2_000_001);
  await input.fill(large);
  await page
    .getByRole("button", { name: "Preview personal deck import", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("2,000,000-character");
  expect((await input.inputValue()).length).toBe(2_000_001);
  await page
    .getByLabel("Choose personal deck file", { exact: true })
    .setInputFiles({
      name: "too-large.json",
      mimeType: "application/json",
      buffer: Buffer.alloc(2_000_001, 32),
    });
  await expect(page.getByRole("alert")).toContainText("smaller than 2 MB");
  expect((await input.inputValue()).length).toBe(2_000_001);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});

test("a refused import write keeps its exact preview and destination for explicit retry", async ({
  page,
}) => {
  const { raw } = await seedFiles(page);
  await page.evaluate((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (
        name === key &&
        sessionStorage.getItem("fail-personal-deck") === "yes"
      )
        throw new Error("Fixture import write refused");
      write.call(this, name, value);
    };
  }, storageKey);
  await openImport(page);
  const text = await previewPastedImport(page);
  const destination = page.getByRole("button", {
    name: "Import into: Travel notes",
    exact: true,
  });
  await destination.click();
  await page.evaluate(() =>
    sessionStorage.setItem("fail-personal-deck", "yes"),
  );
  await page
    .getByRole("button", { name: "Confirm personal deck import", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Your text and preview are still here",
  );
  await expect(
    page.getByRole("textbox", {
      name: "Personal deck import JSON",
      exact: true,
    }),
  ).toHaveValue(text);
  await expect(destination).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  await page.evaluate(() => sessionStorage.removeItem("fail-personal-deck"));
  await page
    .getByRole("button", { name: "Retry personal deck import", exact: true })
    .click();
  await expect(
    page.getByText(
      "Personal deck import confirmed. No learning was recorded.",
      { exact: true },
    ),
  ).toBeVisible();
  const saved = parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
  expect(saved.personalIdeas.map((idea) => idea.id)).toEqual([
    "personal-file-keepsake",
    "personal-file-second",
    "personal-file-first",
  ]);
});

test("reloading a changed destination retains the frozen preview but requires a fresh preview before confirmation", async ({
  page,
}) => {
  await seedFiles(page);
  await openImport(page);
  const text = await previewPastedImport(page);
  await page
    .getByRole("button", { name: "Import into: Travel notes", exact: true })
    .click();
  const other = await page.context().newPage();
  await other.goto("/personal");
  await other.evaluate((key) => {
    const current = JSON.parse(localStorage.getItem(key)!);
    current.collections.find(
      (collection: { id: string }) => collection.id === "travel-notes",
    ).name = "Renamed travel notes";
    localStorage.setItem(key, JSON.stringify(current));
  }, storageKey);
  await other.close();
  await page
    .getByRole("button", {
      name: "Reload library for deck import",
      exact: true,
    })
    .click();
  await expect(
    page.getByText(
      "Your import preview is out of date. Preview the personal deck again before confirming.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", {
      name: "Personal deck import JSON",
      exact: true,
    }),
  ).toHaveValue(text);
  await expect(
    page.getByRole("button", {
      name: "Confirm personal deck import",
      exact: true,
    }),
  ).toBeDisabled();
  const saved = parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
  expect(saved.personalIdeas).toHaveLength(1);
});
