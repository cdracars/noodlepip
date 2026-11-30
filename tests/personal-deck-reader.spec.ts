import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import {
  removePersonalIdea,
  savePersonalIdea,
} from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";
import { exportBackup } from "../src/domain/backup";

// Agreed seam: Personal collection entry -> real private reader -> navigation
// and existing share preview. Storage bytes expose accidental progress writes.
function collectionLibrary() {
  let library = emptyLibrary();
  for (const [id, title, body] of [
    [
      "personal-first-note",
      "First observation",
      "Notice one detail before explaining it.",
    ],
    [
      "personal-second-note",
      "Second observation",
      "Compare the detail with yesterday's notes.",
    ],
    [
      "personal-outside-note",
      "Outside this collection",
      "This note is deliberately not a deck member.",
    ],
  ]) {
    library = savePersonalIdea(
      library,
      { title, body, topic: "Learning", prompt: "What will you notice?" },
      id,
      1,
      null,
    );
  }
  library.collections.push({
    id: "field-notes",
    name: "Field notes",
    description: "Private observations in deliberate order.",
    ideaIds: ["personal-second-note", ideas[0].id, "personal-first-note"],
  });
  return library;
}

async function seed(page: Page) {
  const library = collectionLibrary();
  const raw = JSON.stringify(library);
  parseLibrary(raw); // Fail arrangement if the current-schema fixture is invalid.
  await page.addInitScript(
    ({ key, bytes }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, bytes);
    },
    { key: storageKey, bytes: raw },
  );
  return { library, raw };
}

test("a private collection reads only its personal members in manual order without recording learning", async ({
  page,
}) => {
  const { raw } = await seed(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/personal");
  await expect(
    page.getByRole("heading", { name: "Your own ideas", exact: true }),
  ).toBeVisible();
  const open = page.getByRole("link", {
    name: "Read private collection: Field notes",
    exact: true,
  });
  await expect(open).toBeVisible(); // Expected first RED: no collection entry yet.
  await open.click();
  await expect(page).toHaveURL(/\/personal\?collection=field-notes$/);
  await expect(
    page.getByRole("heading", { name: "Second observation", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Private idea 1 of 2", { exact: true }),
  ).toBeVisible();
  const previous = page.getByRole("button", {
    name: "Previous private idea",
    exact: true,
  });
  const next = page.getByRole("button", {
    name: "Next private idea",
    exact: true,
  });
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(
    page.getByRole("heading", { name: "First observation", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Private idea 2 of 2", { exact: true }),
  ).toBeVisible();
  await expect(next).toBeDisabled();
  await expect(
    page.getByRole("heading", { name: ideas[0].title, exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Outside this collection", exact: true }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  const permission = page.getByRole("checkbox", {
    name: "Allow sharing this personal idea",
    exact: true,
  });
  const send = page.getByRole("button", {
    name: "Share this idea",
    exact: true,
  });
  await expect(permission).not.toBeChecked();
  await expect(send).toBeDisabled();
  await permission.click();
  await expect(send).toBeEnabled();
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await expect(permission).not.toBeChecked();
  await expect(send).toBeDisabled();
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  await previous.click();
  await expect(
    page.getByRole("heading", { name: "Second observation", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  expect(errors).toEqual([]);
});

for (const change of ["membership", "order", "text", "deletion"] as const) {
  test(`a concurrent ${change} change blocks paging the frozen private collection until deliberate reopen`, async ({
    page,
    context,
  }) => {
    const { library } = await seed(page);
    await page.goto("/personal?collection=field-notes");
    const heading = page.getByRole("heading", {
      name: "Second observation",
      exact: true,
    });
    await expect(heading).toBeVisible();

    let changed = structuredClone(library);
    const collection = changed.collections.find(
      (item) => item.id === "field-notes",
    )!;
    if (change === "membership")
      collection.ideaIds = ["personal-second-note", "personal-outside-note"];
    if (change === "order")
      collection.ideaIds = [
        "personal-first-note",
        "personal-second-note",
        ideas[0].id,
      ];
    if (change === "text")
      changed = savePersonalIdea(
        changed,
        {
          title: "Revised observation",
          body: "The latest writing replaces the old explanation.",
          topic: "Learning",
          prompt: "What changed?",
        },
        "personal-second-note",
        2,
        changed.personalIdeas.find(
          (item) => item.id === "personal-second-note",
        )!,
      );
    if (change === "deletion")
      changed = removePersonalIdea(changed, "personal-second-note");
    const latestRaw = JSON.stringify(changed);
    parseLibrary(latestRaw);
    const writer = await context.newPage();
    await writer.goto("/personal");
    await writer.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
      key: storageKey,
      raw: latestRaw,
    });
    await writer.close();

    await page
      .getByRole("button", { name: "Next private idea", exact: true })
      .click();
    await expect(
      page.getByRole("alert").filter({
        hasText:
          "This private collection changed. Reopen it to review the latest writing.",
      }),
    ).toBeVisible();
    await expect(heading).toBeVisible();
    await expect(
      page.getByText("Private idea 1 of 2", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Next private idea", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("button", { name: "Reopen private collection", exact: true })
      .click();
    await expect(page.getByRole("alert")).toHaveCount(0);
    const expectedFirst =
      change === "membership"
        ? "Second observation"
        : change === "text"
          ? "Revised observation"
          : "First observation";
    await expect(
      page.getByRole("heading", { name: expectedFirst, exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate((key) => localStorage.getItem(key), storageKey),
    ).toBe(latestRaw);
  });
}

test("a backup replacement blocks the retained private session even when its cards match", async ({
  page,
  context,
}) => {
  const { library } = await seed(page);
  await page.goto("/personal?collection=field-notes");
  await expect(
    page.getByRole("heading", { name: "Second observation", exact: true }),
  ).toBeVisible();
  const replacement = structuredClone(library);
  replacement.preferences.dailyGoal = 3;
  const writer = await context.newPage();
  await writer.goto("/backups");
  await writer
    .getByRole("textbox", { name: "Paste backup JSON", exact: true })
    .fill(exportBackup(replacement));
  await writer
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await writer.getByRole("button", { name: "Replace", exact: true }).click();
  await writer
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(
    writer.getByText(
      "Library restored. Your previous library is available in Recovery below.",
      { exact: true },
    ),
  ).toBeVisible();
  const replacedRaw = await writer.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await writer.close();
  await page
    .getByRole("button", { name: "Next private idea", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({
      hasText:
        "This private collection changed. Reopen it to review the latest writing.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Second observation", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Reopen private collection", exact: true })
    .click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Next private idea", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "First observation", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(replacedRaw);
});

test("a stale private share keeps its frozen preview and choices while blocking outbound sharing", async ({
  page,
  context,
}) => {
  const shares: ShareData[] = [];
  await page.exposeFunction("captureDeckShare", (data: ShareData) =>
    shares.push(data),
  );
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: ShareData) => Reflect.get(window, "captureDeckShare")(data),
    });
  });
  const { library } = await seed(page);
  await page.goto("/personal?collection=field-notes");
  await expect(
    page.getByRole("heading", { name: "Second observation", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await page.getByRole("radio", { name: "Title only", exact: true }).click();
  const permission = page.getByRole("checkbox", {
    name: "Allow sharing this personal idea",
    exact: true,
  });
  await permission.click();
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  const frozen = await preview.inputValue();
  const changed = savePersonalIdea(
    library,
    {
      title: "Revised observation",
      body: "New explanation for the latest observation.",
      topic: "Learning",
      prompt: "What changed?",
    },
    "personal-second-note",
    2,
    library.personalIdeas.find((item) => item.id === "personal-second-note")!,
  );
  const latestRaw = JSON.stringify(changed);
  parseLibrary(latestRaw);
  const writer = await context.newPage();
  await writer.goto("/personal");
  await writer.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: latestRaw,
  });
  await writer.close();
  await page
    .getByRole("button", { name: "Share this idea", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({
      hasText:
        "This preview is out of date. Close it and reopen the reader before sharing.",
    }),
  ).toBeVisible();
  expect(shares).toEqual([]);
  await expect(preview).toHaveValue(frozen);
  await expect(
    page.getByRole("radio", { name: "Title only", exact: true }),
  ).toBeChecked();
  await expect(permission).toBeChecked();
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Second observation", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Reopen private collection", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Revised observation", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await expect(permission).not.toBeChecked();
  await expect(preview).toHaveValue(/Revised observation/);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(latestRaw);
});
