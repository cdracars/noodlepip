import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, newReview, parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import index from "../src/domain/bundled-editorial-index.json" with { type: "json" };

const card = ideas.find(
  (idea) => idea.id === "discovery-darwin-domestic-pigeons",
)!;
const note =
  "At dinner I will put my phone out of reach before I open my book.";

function reflectionFixture() {
  const fixture = emptyLibrary();
  fixture.discovery.onboardingDone = true;
  fixture.collections[0].ideaIds = [card.id];
  fixture.readIds = [card.id];
  fixture.learningEvents = [
    { ideaId: card.id, learnedAt: Date.UTC(2019, 11, 31, 12) },
  ];
  fixture.reviews = [
    {
      ...newReview(card.id),
      reflection: note,
      reflectionRevision: null,
      assessmentRevision: null,
      lastReviewedAt: Date.UTC(2020, 0, 1, 12),
      dueAt: Date.UTC(2020, 0, 8, 12),
      attempts: 3,
      step: 2,
    },
  ];
  return parseLibrary(JSON.stringify(fixture));
}
async function openReflection(
  page: Page,
  fixture = reflectionFixture(),
  title = card.title,
) {
  const raw = JSON.stringify(parseLibrary(JSON.stringify(fixture)));
  await page.addInitScript(
    ({ key, value }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    { key: storageKey, value: raw },
  );
  await page.goto("/review");
  await expect(
    page.getByRole("heading", { name: "A little recall.", exact: true }),
  ).toBeVisible();
  const link = page.getByRole("link", {
    name: `Edit reflection: ${title}`,
    exact: true,
  });
  await expect(link).toBeVisible();
  await page
    .getByRole("link", { name: `Edit reflection: ${title}`, exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Edit your reflection", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your reflection", exact: true }),
  ).toHaveValue(note);
  return raw;
}

test("S090 a legacy reflection keeps its unknown source revision and unchanged practice after Keep and reload", async ({
  page,
}) => {
  const fixture = emptyLibrary();
  fixture.discovery.onboardingDone = true;
  fixture.collections[0].ideaIds = [card.id];
  fixture.readIds = [card.id];
  fixture.learningEvents = [
    { ideaId: card.id, learnedAt: Date.UTC(2019, 11, 31, 12) },
  ];
  fixture.reviews = [
    {
      ...newReview(card.id),
      reflection: note,
      reflectionRevision: null,
      assessmentRevision: null,
      lastReviewedAt: Date.UTC(2020, 0, 1, 12),
      dueAt: Date.UTC(2020, 0, 8, 12),
      attempts: 3,
      step: 2,
    },
  ];
  // Validate the actual current schema before the browser can inherit this
  // fixture. Seed only once: reload must retain the app's real stored result.
  const seeded = parseLibrary(JSON.stringify(fixture));
  expect(seeded.version).toBe(11);
  const raw = JSON.stringify(seeded);
  await page.addInitScript(
    ({ key, value }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    { key: storageKey, value: raw },
  );

  await page.goto("/review");
  await page
    .getByRole("link", {
      name: `Edit reflection: ${card.title}`,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/\/reflection\?id=/);
  await expect(
    page.getByRole("heading", { name: "Edit your reflection", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your reflection", exact: true }),
  ).toHaveValue(note);

  // Expected initial RED: this source-context heading does not exist yet.
  await expect(
    page.getByRole("heading", {
      name: "Source context for this reflection",
      exact: true,
    }),
  ).toBeVisible();
  const context = page.getByRole("region", {
    name: "Source context for this reflection",
    exact: true,
  });
  await expect(
    context.getByText("Revision not recorded.", { exact: true }),
  ).toBeVisible();
  // The current bundled card is known, but it cannot stand in for the unknown
  // original context. A separate Current card region may show it honestly.
  await expect(context.getByText(card.body, { exact: true })).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);

  await page
    .getByRole("button", { name: "Keep this reflection", exact: true })
    .click();
  await expect(
    page.getByText("Reflection kept.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Edit your reflection", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your reflection", exact: true }),
  ).toHaveValue(note);
  await expect(
    context.getByText("Revision not recorded.", { exact: true }),
  ).toBeVisible();
  await expect(context.getByText(card.body, { exact: true })).toHaveCount(0);
  const retained = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(retained).toBe(raw);
  expect(parseLibrary(retained!).reviews[0]).toEqual(seeded.reviews[0]);
});

function unavailableFixture() {
  const fixture = reflectionFixture();
  const id = "pack:reflection-notes:card:walking-note";
  fixture.externalCards = [
    { id, title: "Walking note", packTitle: "Walking pack" },
  ];
  fixture.packVersions = [
    { packId: "reflection-notes", version: "1.0.0", digest: "a".repeat(64) },
  ];
  fixture.collections[0].ideaIds = [id];
  fixture.readIds = [id];
  fixture.learningEvents[0].ideaId = id;
  fixture.reviews[0] = {
    ...fixture.reviews[0],
    ideaId: id,
    reflectionRevision: { revision: 1, digest: "b".repeat(64) },
    assessmentRevision: { revision: 2, digest: "c".repeat(64) },
  };
  return parseLibrary(JSON.stringify(fixture));
}

test("an unavailable external note stays reachable with unverified labels and editable without rescheduling", async ({
  page,
}) => {
  const fixture = unavailableFixture();
  const raw = await openReflection(page, fixture, "UNVERIFIED: Walking note");
  await expect(
    page.getByRole("heading", {
      name: "UNVERIFIED: Walking note",
      exact: true,
    }),
  ).toBeVisible();
  const context = page.getByRole("region", {
    name: "Source context for this reflection",
    exact: true,
  });
  await expect(
    context.getByText(
      "The recorded revision is not available on this device. Your reflection is still here.",
      { exact: true },
    ),
  ).toBeVisible();
  const current = page.getByRole("region", {
    name: "Current card",
    exact: true,
  });
  await expect(
    current.getByText("This card is not available in the current catalog.", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Keep this reflection", exact: true })
    .click();
  await expect(
    page.getByText("Reflection kept.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  const revised =
    "My annotation remains useful even without the original card text.";
  const draft = page.getByRole("textbox", {
    name: "Your reflection",
    exact: true,
  });
  await draft.fill(revised);
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page.getByText(
      "Reflection saved. Your schedule and learning history are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  const expected = parseLibrary(raw);
  expected.reviews[0].reflection = revised;
  expect(
    parseLibrary(
      (await page.evaluate((key) => localStorage.getItem(key), storageKey))!,
    ),
  ).toEqual(expected);
  await page.reload();
  await expect(draft).toHaveValue(revised);
  await expect(
    context.getByText(
      "The recorded revision is not available on this device. Your reflection is still here.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("an unavailable original does not prevent explicit note-only Copy or confirmed Discard", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const copies: string[] = [];
    Object.defineProperty(window, "__reflectionContextCopies", {
      configurable: true,
      value: copies,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copies.push(text);
        },
      },
    });
  });
  const raw = await openReflection(
    page,
    unavailableFixture(),
    "UNVERIFIED: Walking note",
  );
  await page
    .getByRole("button", { name: "Copy reflection", exact: true })
    .click();
  await expect(
    page.getByText("Reflection copied.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => Reflect.get(window, "__reflectionContextCopies")),
  ).toEqual([note]);
  const discard = page.getByRole("button", {
    name: "Discard reflection",
    exact: true,
  });
  page.once("dialog", (dialog) => dialog.dismiss());
  await discard.click();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  page.once("dialog", (dialog) => dialog.accept());
  await discard.click();
  await expect(
    page.getByText(
      "Reflection discarded. Your schedule and learning history are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  const expected = parseLibrary(raw);
  expected.reviews[0].reflection = "";
  expected.reviews[0].reflectionRevision = null;
  expect(
    parseLibrary(
      (await page.evaluate((key) => localStorage.getItem(key), storageKey))!,
    ),
  ).toEqual(expected);
});

test("Copy reflection sends only the saved annotation after an explicit tap", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const copies: string[] = [];
    Object.defineProperty(window, "__reflectionContextCopies", {
      configurable: true,
      value: copies,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copies.push(text);
        },
      },
    });
  });
  const raw = await openReflection(page);
  expect(
    await page.evaluate(() => Reflect.get(window, "__reflectionContextCopies")),
  ).toEqual([]);
  await page
    .getByRole("button", { name: "Copy reflection", exact: true })
    .click();
  await expect(
    page.getByText("Reflection copied.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => Reflect.get(window, "__reflectionContextCopies")),
  ).toEqual([note]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});

test("Discard reflection requires confirmation and changes only the annotation and its source association", async ({
  page,
}) => {
  const fixture = reflectionFixture();
  const recorded = index.current.find(
    ({ identity }) => identity.kind === "card" && identity.itemId === card.id,
  )!;
  fixture.reviews[0].reflectionRevision = {
    revision: recorded.revision,
    digest: recorded.digest,
  };
  fixture.reviews[0].assessmentRevision = {
    revision: recorded.revision,
    digest: recorded.digest,
  };
  const raw = await openReflection(page, fixture);
  const context = page.getByRole("region", {
    name: "Source context for this reflection",
    exact: true,
  });
  await expect(context.getByText(card.body, { exact: true })).toBeVisible();
  const discard = page.getByRole("button", {
    name: "Discard reflection",
    exact: true,
  });
  await expect(discard).toBeVisible();
  page.once("dialog", (dialog) => dialog.dismiss());
  await discard.click();
  await expect(
    page.getByRole("textbox", { name: "Your reflection", exact: true }),
  ).toHaveValue(note);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  page.once("dialog", (dialog) => dialog.accept());
  await discard.click();
  await expect(
    page.getByText(
      "Reflection discarded. Your schedule and learning history are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  const expected = parseLibrary(raw);
  expected.reviews[0].reflection = "";
  expected.reviews[0].reflectionRevision = null;
  const saved = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(parseLibrary(saved!)).toEqual(expected);
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "There is no saved reflection for this idea.",
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(saved);
});

test("a recorded bundled source stays separate from current context and keeps its association when the note is edited", async ({
  page,
}) => {
  const fixture = reflectionFixture();
  const recorded = index.current.find(
    ({ identity }) => identity.kind === "card" && identity.itemId === card.id,
  )!;
  fixture.reviews[0].reflectionRevision = {
    revision: recorded.revision,
    digest: recorded.digest,
  };
  fixture.reviews[0].assessmentRevision = {
    revision: recorded.revision,
    digest: recorded.digest,
  };
  const raw = await openReflection(page, fixture);
  const context = page.getByRole("region", {
    name: "Source context for this reflection",
    exact: true,
  });
  const current = page.getByRole("region", {
    name: "Current card",
    exact: true,
  });
  await expect(
    context.getByText(`Recorded card revision ${recorded.revision}`, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(context.getByText(card.body, { exact: true })).toBeVisible();
  await expect(current.getByText(card.body, { exact: true })).toBeVisible();
  const draft = page.getByRole("textbox", {
    name: "Your reflection",
    exact: true,
  });
  const revised = "My revised note is still attached to the recorded source.";
  await draft.fill(revised);
  await expect(
    page.getByRole("button", { name: "Keep this reflection", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText(
      "Save your changes or discard draft changes before keeping the saved reflection. Copy reflection uses the saved note; Copy draft uses your unsaved text.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page.getByText(
      "Reflection saved. Your schedule and learning history are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  const expected = parseLibrary(raw);
  expected.reviews[0].reflection = revised;
  expect(
    parseLibrary(
      (await page.evaluate((key) => localStorage.getItem(key), storageKey))!,
    ),
  ).toEqual(expected);
  await page.reload();
  await expect(draft).toHaveValue(revised);
  await expect(context.getByText(card.body, { exact: true })).toBeVisible();
});

test("saving a blank recorded reflection leaves the mounted editor able to save a new unknown-origin note", async ({
  page,
}) => {
  const fixture = reflectionFixture();
  const recorded = index.current.find(
    ({ identity }) => identity.kind === "card" && identity.itemId === card.id,
  )!;
  fixture.reviews[0].reflectionRevision = {
    revision: recorded.revision,
    digest: recorded.digest,
  };
  fixture.reviews[0].assessmentRevision = {
    revision: recorded.revision,
    digest: recorded.digest,
  };
  const raw = await openReflection(page, fixture);
  const draft = page.getByRole("textbox", {
    name: "Your reflection",
    exact: true,
  });
  await draft.fill("");
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page.getByText(
      "Reflection saved. Your schedule and learning history are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  const cleared = parseLibrary(
    (await page.evaluate((key) => localStorage.getItem(key), storageKey))!,
  );
  expect(cleared.reviews[0].reflectionRevision).toBeNull();
  await draft.fill("A new annotation without an inferred source association.");
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page.getByText(
      "Reflection saved. Your schedule and learning history are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  const expected = parseLibrary(raw);
  expected.reviews[0].reflection =
    "A new annotation without an inferred source association.";
  expected.reviews[0].reflectionRevision = null;
  expect(
    parseLibrary(
      (await page.evaluate((key) => localStorage.getItem(key), storageKey))!,
    ),
  ).toEqual(expected);
});

test("an unavailable note retains its full draft after a stale label and reopens only the latest saved context", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const copies: string[] = [];
    Object.defineProperty(window, "__reflectionContextCopies", {
      configurable: true,
      value: copies,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copies.push(text);
        },
      },
    });
  });
  const raw = await openReflection(
    page,
    unavailableFixture(),
    "UNVERIFIED: Walking note",
  );
  const draft = page.getByRole("textbox", {
    name: "Your reflection",
    exact: true,
  });
  const unsaved =
    "My complete draft is still available after a source-label conflict.";
  await draft.fill(unsaved);
  await page.evaluate((key) => {
    const other = JSON.parse(localStorage.getItem(key)!);
    other.externalCards[0].title = "Walking note corrected label";
    localStorage.setItem(key, JSON.stringify(other));
  }, storageKey);
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: /another window/ })
      .first(),
  ).toBeVisible();
  await expect(draft).toHaveValue(unsaved);
  await page.getByRole("button", { name: "Copy draft", exact: true }).click();
  await expect(
    page.getByText("Reflection draft copied.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => Reflect.get(window, "__reflectionContextCopies")),
  ).toEqual([unsaved]);
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Reopen latest reflection", exact: true })
    .click();
  await expect(draft).toHaveValue(note);
  await expect(
    page.getByRole("heading", {
      name: "UNVERIFIED: Walking note corrected label",
      exact: true,
    }),
  ).toBeVisible();
  const recovered = "My deliberately recovered annotation after reopening.";
  await draft.fill(recovered);
  await page
    .getByRole("button", { name: "Save reflection", exact: true })
    .click();
  await expect(
    page.getByText(
      "Reflection saved. Your schedule and learning history are unchanged.",
      { exact: true },
    ),
  ).toBeVisible();
  const expected = parseLibrary(raw);
  expected.externalCards[0] = {
    ...expected.externalCards[0],
    title: "Walking note corrected label",
  };
  expected.reviews[0].reflection = recovered;
  expect(
    parseLibrary(
      (await page.evaluate((key) => localStorage.getItem(key), storageKey))!,
    ),
  ).toEqual(expected);
});
