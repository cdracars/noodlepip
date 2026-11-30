import { expect, test, type Page } from "@playwright/test";
import { parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

// Owner-approved Spanish AI-draft preview. Root observed the missing-control RED
// before the locale/UI implementation. This journey checks the real app, Store
// persistence and unchanged library data; it does not establish language review.
test.use({ locale: "en-US" });

// Literal v7 bytes stay v7 when the current emptyLibrary default advances.
const legacy = {
  version: 7,
  collections: [
    {
      id: "pocket",
      name: "My pocket",
      description: "An existing collection description.",
      ideaIds: ["personal-language-keepsake"],
    },
    {
      id: "keepsakes",
      name: "Keepsakes",
      description: "Preserve this pinned collection too.",
      ideaIds: ["personal-language-keepsake"],
    },
  ],
  readIds: ["personal-language-keepsake"],
  reviews: [
    {
      ideaId: "personal-language-keepsake",
      dueAt: 2000,
      lastReviewedAt: 1000,
      step: 2,
      attempts: 3,
      reflection: "Keep my original reflection.",
      suspended: true,
    },
  ],
  personalIdeas: [
    {
      id: "personal-language-keepsake",
      originId: "personal-language-keepsake",
      title: "Language keepsake",
      topic: "Learning",
      body: "My private writing stays exactly as I wrote it.",
      prompt: "What should remain after changing language?",
      createdAt: 500,
      updatedAt: 750,
    },
  ],
  discovery: {
    onboardingDone: true,
    interests: ["Learning"],
    dismissedIds: [],
    seenIds: ["personal-language-keepsake"],
    resumeId: "personal-language-keepsake",
    storyPositions: {},
  },
  learningEvents: [{ ideaId: "personal-language-keepsake", learnedAt: 1000 }],
  preferences: {
    hiddenTopics: ["Science"],
    dailyGoal: 3,
    readerSize: "large",
    followAlongHighlight: false,
    pinnedCollectionIds: ["keepsakes"],
  },
};

async function seedLegacy(page: Page) {
  const raw = JSON.stringify(legacy);
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, bytes }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, bytes);
    },
    { key: storageKey, bytes: raw },
  );
  return raw;
}

async function expectKeptLibrary(page: Page, language: "system" | "en" | "es") {
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(raw).not.toBeNull();
  const library = parseLibrary(raw!);
  expect(library.preferences).toEqual({
    ...legacy.preferences,
    language,
    searchPresets: [],
    planMode: "ideas",
    readingMinutes: 5,
    readerSurface: "paper",
  });
  for (const field of ["collections", "readIds", "learningEvents"] as const) {
    expect(library[field], `${field} survives language selection`).toEqual(
      legacy[field],
    );
  }
  expect(library.reviews, "reviews survive language selection").toEqual(
    legacy.reviews.map((review) => ({
      ...review,
      reflectionRevision: null,
      assessmentRevision: null,
    })),
  );
  expect(library.personalIdeas).toEqual(
    legacy.personalIdeas.map((idea) => ({ ...idea, sourceAttachment: null })),
  );
  expect(library.discovery).toEqual({
    ...legacy.discovery,
    explorationPreset: "focused",
    hiddenSourceKeys: [],
    storyPositionUpdatedAt: {},
  });
}

test("language choice updates live main navigation and survives reload while keeping an existing library", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const raw = JSON.stringify(legacy);
  // Fail during arrangement if the old-library fixture is invalid.
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, bytes }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, bytes);
    },
    { key: storageKey, bytes: raw },
  );
  await page.goto("/settings");
  await expect(
    page.getByRole("heading", { name: "Settings & profile", exact: true }),
  ).toBeVisible();
  const system = page.getByRole("button", {
    name: "Use system language",
    exact: true,
  });
  await expect(
    system,
    "S223 prerequisite: a loaded legacy library must expose the system-language choice",
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Save language", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "English", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Español (AI draft)", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save language", exact: true })
    .click();
  await expect(
    page.getByText("Language saved.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "AI draft navigation only. Other text uses English fallback.",
      {
        exact: true,
      },
    ),
  ).toBeVisible();

  // Existing Settings Link performs client navigation; no goto/reload intervenes.
  await page.getByRole("link", { name: "Explore →", exact: true }).click();
  await expect(page).toHaveURL(/\/explore$/);
  const tabs = page.getByRole("tablist");
  for (const label of ["Para ti", "Explorar", "Biblioteca", "Repasar"]) {
    await expect(
      tabs.getByRole("tab", { name: label, exact: true }),
    ).toHaveText(label);
  }
  await tabs.getByRole("tab", { name: "Biblioteca", exact: true }).click();
  await expect(page).toHaveURL(/\/pocket$/);
  await expect(
    page.getByRole("link", { name: "Read Language keepsake", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("tab", { name: "Biblioteca", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("link", { name: "Read Language keepsake", exact: true }),
  ).toBeVisible();

  const savedRaw = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(savedRaw).not.toBeNull();
  const saved = parseLibrary(savedRaw!);
  expect(saved).toMatchObject({
    version: 11,
    preferences: { ...legacy.preferences, language: "es" },
  });
  await expectKeptLibrary(page, "es");
  await page.goto("/settings");
  await expect(
    page.getByRole("button", { name: "Español (AI draft)", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Save language", exact: true }),
  ).toBeDisabled();
  expect(errors).toEqual([]);
});

test("a failed language save keeps the accepted navigation and draft for explicit retry", async ({
  page,
}) => {
  const raw = await seedLegacy(page);
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (
        name === key &&
        sessionStorage.getItem("language-save-fails") === "yes"
      )
        throw new Error("Fixture language write failed before persistence");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto("/settings");
  const spanish = page.getByRole("button", {
    name: "Español (AI draft)",
    exact: true,
  });
  await expect(
    page.getByRole("button", { name: "Use system language", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await spanish.click();
  await page.evaluate(() =>
    sessionStorage.setItem("language-save-fails", "yes"),
  );
  await page
    .getByRole("button", { name: "Save language", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Could not save language" }),
  ).toBeVisible();
  await expect(spanish).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Active navigation: English.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  await expectKeptLibrary(page, "system");

  await page.evaluate(() => sessionStorage.removeItem("language-save-fails"));
  await page
    .getByRole("button", { name: "Save language", exact: true })
    .click();
  await expect(
    page.getByText("Language saved.", { exact: true }),
  ).toBeVisible();
  await expectKeptLibrary(page, "es");
  await page.reload();
  await expect(spanish).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Explore →", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "Explorar", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expectKeptLibrary(page, "es");
});

for (const [device, label, active] of [
  ["es-MX", "Explorar", "Español (AI draft)"],
  ["fr-FR", "Explore", "English"],
] as const) {
  test.describe(`system language ${device}`, () => {
    test.use({ locale: device });
    test("selects the supported base catalog or English fallback without changing learning", async ({
      page,
    }) => {
      await seedLegacy(page);
      await page.goto("/settings");
      await expect(
        page.getByRole("button", { name: "Use system language", exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(
        page.getByText(`Active navigation: ${active}.`, { exact: true }),
      ).toBeVisible();
      await page.getByRole("link", { name: "Explore →", exact: true }).click();
      await expect(
        page.getByRole("tab", { name: label, exact: true }),
      ).toHaveAttribute("aria-selected", "true");
      await page.reload();
      await expect(
        page.getByRole("tab", { name: label, exact: true }),
      ).toHaveAttribute("aria-selected", "true");
      await expectKeptLibrary(page, "system");
    });
  });
}
