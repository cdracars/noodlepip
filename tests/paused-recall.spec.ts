import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, markRead, parseLibrary } from "../src/domain/library";
import { exportBackup } from "../src/domain/backup";
import { storageKey } from "../src/domain/storage";

test("pause and explicit resume preserve recall history and return an overdue idea to the queue now", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-30T11:59:59Z") });
  await page.clock.pauseAt(new Date("2026-11-30T12:00:00Z"));
  const idea = ideas[0];
  const review = {
    ideaId: idea.id,
    dueAt: 1_700_259_200_000,
    lastReviewedAt: 1_700_000_000_000,
    step: 2,
    attempts: 3,
    reflection: "A saved reflection that must survive pausing.",
  };
  // Explicit v6 data exercises the existing-library migration independently of
  // whichever library version the application currently creates.
  const library = {
    version: 6,
    personalIdeas: [],
    discovery: {
      onboardingDone: false,
      interests: [],
      dismissedIds: [],
      seenIds: [],
      resumeId: null,
      storyPositions: {},
    },
    collections: [{ id: "pocket", name: "My pocket", ideaIds: [idea.id] }],
    readIds: [idea.id],
    reviews: [review],
    learningEvents: [{ ideaId: idea.id, learnedAt: 1_699_000_000_000 }],
    preferences: {
      hiddenTopics: [],
      dailyGoal: 5,
      readerSize: "standard",
      followAlongHighlight: true,
    },
  };
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.goto("/explore");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw,
  });
  await page.goto("/review");
  await expect(
    page.getByRole("heading", { name: idea.title, exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("recall-session-counts")).toContainText(
    "1 due",
  );

  await page
    .getByRole("button", { name: "Pause recall for this idea", exact: true })
    .click();

  await expect(page.getByTestId("recall-session-counts")).toContainText(
    "0 due",
  );
  await expect(
    page.getByRole("textbox", { name: "Your recall answer", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Paused ideas", exact: true }),
  ).toBeVisible();
  const savedDueDate = await page.evaluate(
    (dueAt) =>
      `Saved due date: ${new Intl.DateTimeFormat("en-US", {
        calendar: "gregory",
        dateStyle: "short",
        timeStyle: "short",
      }).format(dueAt)}`,
    review.dueAt,
  );
  await expect(page.getByText(savedDueDate, { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: `Resume recall: ${idea.title}`,
      exact: true,
    }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.reviews).toEqual([
    {
      ...review,
      suspended: true,
      reflectionRevision: null,
      assessmentRevision: null,
    },
  ]);
  expect(saved.readIds).toEqual(library.readIds);
  expect(saved.learningEvents).toEqual(library.learningEvents);
  expect(saved.collections).toEqual([
    expect.objectContaining(library.collections[0]),
  ]);

  await page
    .getByRole("button", {
      name: `Resume recall: ${idea.title}`,
      exact: true,
    })
    .click();
  await expect(page.getByTestId("recall-session-counts")).toContainText(
    "1 due",
  );
  await expect(
    page.getByRole("textbox", { name: "Your recall answer", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Paused ideas", exact: true }),
  ).toHaveCount(0);
  const resumed = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(resumed.reviews).toEqual([
    {
      ...review,
      dueAt: Date.parse("2026-11-30T12:00:00Z"),
      suspended: false,
      reflectionRevision: null,
      assessmentRevision: null,
    },
  ]);
  expect(resumed.readIds).toEqual(library.readIds);
  expect(resumed.learningEvents).toEqual(library.learningEvents);
});

test("an old mounted recall draft cannot pause an identical review after replacing the library", async ({
  page,
}) => {
  const library = markRead(emptyLibrary(), ideas[0].id);
  parseLibrary(JSON.stringify(library));
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/review");
  const answer = page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .filter({ visible: true });
  const draft = "Keep this draft from the previous library.";
  await answer.fill(draft);
  const replacement = {
    ...library,
    preferences: { ...library.preferences, dailyGoal: 10 as const },
  };
  await page
    .getByRole("link", { name: "Learning settings", exact: true })
    .click();
  await page.getByRole("link", { name: /Backups & restore/ }).click();
  await page.getByLabel("Choose backup file").setInputFiles({
    name: "replacement.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportBackup(replacement)),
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
  await page.goBack();
  await page.goBack();
  await expect(answer).toHaveValue(draft);
  const replacementBytes = await page.evaluate(
    (key) => localStorage.getItem(key)!,
    storageKey,
  );
  expect(parseLibrary(replacementBytes)).toEqual(replacement);
  const pause = page.getByRole("button", {
    name: "Pause recall for this idea",
    exact: true,
  });
  // A mounted old-library card may disable Pause or explicitly reject the
  // action, but it must keep the restored library and the old draft intact.
  if (await pause.isEnabled()) {
    await pause.click();
    const confirm = page.getByRole("button", {
      name: "Discard draft and pause recall",
      exact: true,
    });
    if (await confirm.isVisible()) await confirm.click();
    await expect(page.getByRole("alert")).toContainText("Your library changed");
  }
  await expect(answer).toHaveValue(draft);
  await expect(
    page.getByRole("heading", { name: "Paused ideas", exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(replacementBytes);
});

test("pausing a draft needs explicit discard and a rejected write keeps it for retry", async ({
  page,
}) => {
  const idea = ideas[0];
  const review = {
    ideaId: idea.id,
    dueAt: 1,
    lastReviewedAt: null,
    step: 0,
    attempts: 0,
    reflection: "Original saved reflection",
    suspended: false,
    reflectionRevision: null,
    assessmentRevision: null,
  };
  const library = {
    ...emptyLibrary(),
    readIds: [idea.id],
    reviews: [review],
  };
  const initial = JSON.stringify(library);
  parseLibrary(initial);
  await page.goto("/explore");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: initial,
  });
  await page.goto("/review");
  const answer = page.getByRole("textbox", {
    name: "Your recall answer",
    exact: true,
  });
  await answer.fill("Keep this unsaved answer until pausing actually saves.");
  const pause = page.getByRole("button", {
    name: "Pause recall for this idea",
    exact: true,
  });
  await pause.click();
  await expect(answer).toHaveValue(
    "Keep this unsaved answer until pausing actually saves.",
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);
  await page
    .getByRole("button", {
      name: "Keep draft and continue recall",
      exact: true,
    })
    .click();
  await expect(answer).toHaveValue(
    "Keep this unsaved answer until pausing actually saves.",
  );
  await pause.click();
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failPause") === "yes")
        throw new Error("Pause write rejected");
      original.call(this, name, value);
    };
    sessionStorage.setItem("failPause", "yes");
  }, storageKey);
  const confirm = page.getByRole("button", {
    name: "Discard draft and pause recall",
    exact: true,
  });
  await confirm.click();
  await expect(page.getByRole("alert")).toContainText("Pause write rejected");
  await expect(answer).toHaveValue(
    "Keep this unsaved answer until pausing actually saves.",
  );
  await expect(page.getByTestId("recall-session-counts")).toContainText(
    "1 due · 0 reviewed this session",
  );
  await expect(
    page.getByRole("heading", { name: "Paused ideas", exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);

  await page.evaluate(() => sessionStorage.removeItem("failPause"));
  await confirm.click();
  await expect(answer).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: `Resume recall: ${idea.title}`,
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("recall-session-counts")).toContainText(
    "0 due · 0 reviewed this session",
  );
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.reviews).toEqual([{ ...review, suspended: true }]);
  expect(saved.readIds).toEqual(library.readIds);
  expect(saved.learningEvents).toEqual(library.learningEvents);
});
