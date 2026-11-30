import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import { parsePackFile } from "../src/domain/pack-file";
import { raw, title, cardId } from "./fixtures/local-content-pack";

async function install(page: Page) {
  await page.goto("/packs");
  const picker = page.getByLabel("Choose content pack file", { exact: true });
  await expect(picker).toBeEnabled();
  await picker.setInputFiles({
    name: "original.json",
    mimeType: "application/json",
    buffer: Buffer.from(raw),
  });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Install this pack", exact: true })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toBeVisible();
}
async function saved(page: Page) {
  return parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
}

function retiredRelease() {
  const file = JSON.parse(raw);
  const payload = JSON.parse(file.payloadText);
  payload.cards[0].id = "two";
  payload.cards[0].title = "A second original experiment";
  payload.stories[0].ideaIds = ["two"];
  file.payloadText = JSON.stringify(payload);
  file.manifest.version = "2.0.0";
  file.manifest.sizeBytes = Buffer.byteLength(file.payloadText);
  file.manifest.sha256 = createHash("sha256")
    .update(file.payloadText)
    .digest("hex");
  file.revisions = [
    { kind: "card", itemId: "two", revision: 1 },
    { kind: "story", itemId: "source", revision: 2 },
  ];
  file.tombstones = [
    {
      kind: "card",
      itemId: "one",
      title,
      reason: "Replaced with a different original comparison.",
      retirementRevision: 2,
      replacement: "pack:original-test:card:two",
    },
  ];
  return JSON.stringify(file);
}

test("a confirmed retirement preserves private work and remembers portable retirement metadata", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-11-30T12:00:00.000Z"));
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  const initial = JSON.stringify(library);
  parseLibrary(initial);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: initial },
  );
  await install(page);
  await page.goto(`/pack-card?id=${encodeURIComponent(cardId)}`);
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page
    .getByTestId("pack-card-reader")
    .getByRole("button", { name: "Save idea +", exact: true })
    .click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect(
    page.getByText("Saved in My pocket.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page
    .getByRole("button", { name: "Mark this idea learned", exact: true })
    .click();
  await expect(
    page.getByText("Learned. Recall is scheduled.", { exact: true }),
  ).toBeVisible();
  const learned = await saved(page);
  await page.clock.setFixedTime(new Date(learned.reviews[0].dueAt + 1000));
  await page.goto("/review");
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  const note = "My private bridge note must survive removing this pack.";
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill(note);
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect
    .poll(async () => (await saved(page)).reviews[0].attempts)
    .toBe(1);
  const assessed = await saved(page);
  await page.goto("/packs");
  await page
    .getByLabel("Choose content pack file", { exact: true })
    .setInputFiles({
      name: "retirement.json",
      mimeType: "application/json",
      buffer: Buffer.from(retiredRelease()),
    });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Update or verify this pack", exact: true })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toContainText(
    "2.0.0",
  );
  await expect
    .poll(async () => (await saved(page)).retiredCards)
    .toEqual([
      {
        ideaId: cardId,
        title,
        reason: "Replaced with a different original comparison.",
        retirementRevision: 2,
        replacement: "pack:original-test:card:two",
      },
    ]);
  const after = await saved(page);
  expect({
    ...after,
    retiredCards: assessed.retiredCards,
    packVersions: assessed.packVersions,
  }).toEqual(assessed);
  const confirmed = await parsePackFile(
    retiredRelease(),
    "0.25.0",
    async (bytes) => createHash("sha256").update(bytes).digest("hex"),
  );
  expect(
    after.packVersions.find(
      (row) => row.packId === "original-test" && row.version === "2.0.0",
    ),
  ).toEqual({
    packId: "original-test",
    version: "2.0.0",
    digest: confirmed.releaseDigest,
  });
  await page.reload();
  expect((await saved(page)).retiredCards).toEqual(after.retiredCards);
  await page
    .getByRole("button", {
      name: "Remove pack: Original local experiments",
      exact: true,
    })
    .click();
  await expect(
    page.getByText(
      /1 saved reference, 1 reflection and 1 schedule will be kept/,
    ),
  ).toBeVisible();
});

test("a confirmed install retains its preview and retries a failed private retirement write", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-11-30T12:00:00.000Z"));
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  const initial = JSON.stringify(library);
  parseLibrary(initial);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: initial },
  );
  await install(page);
  await page.goto(`/pack-card?id=${encodeURIComponent(cardId)}`);
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page
    .getByTestId("pack-card-reader")
    .getByRole("button", { name: "Save idea +", exact: true })
    .click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect(
    page.getByText("Saved in My pocket.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page
    .getByRole("button", { name: "Mark this idea learned", exact: true })
    .click();
  await expect(
    page.getByText("Learned. Recall is scheduled.", { exact: true }),
  ).toBeVisible();
  const learned = await saved(page);
  await page.clock.setFixedTime(new Date(learned.reviews[0].dueAt + 1000));
  await page.goto("/review");
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  const note = "My private bridge note must survive removing this pack.";
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill(note);
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect
    .poll(async () => (await saved(page)).reviews[0].attempts)
    .toBe(1);
  const assessed = await saved(page);
  await page.goto("/packs");
  await page
    .getByLabel("Choose content pack file", { exact: true })
    .setInputFiles({
      name: "retirement.json",
      mimeType: "application/json",
      buffer: Buffer.from(retiredRelease()),
    });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (
        name === key &&
        document.documentElement.dataset.failRetirement !== "off"
      )
        throw new Error("Private retirement write refused");
      return original.call(this, name, value);
    };
  }, storageKey);
  await page
    .getByRole("button", { name: "Update or verify this pack", exact: true })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toContainText(
    "2.0.0",
  );
  await expect(
    page.getByRole("alert").filter({
      hasText:
        "Pack install confirmed. Private retirement metadata recording failed.",
    }),
  ).toBeVisible();
  expect((await saved(page)).retiredCards).toEqual([]);
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.dataset.failRetirement = "off";
  });
  await page
    .getByRole("button", {
      name: "Retry retirement metadata: Original local experiments",
      exact: true,
    })
    .click();
  await expect
    .poll(async () => (await saved(page)).retiredCards.length)
    .toBe(1);
  const after = await saved(page);
  expect({
    ...after,
    retiredCards: assessed.retiredCards,
    packVersions: assessed.packVersions,
  }).toEqual(assessed);
  await expect(
    page.getByText(
      "Private retirement metadata recorded. Saved identities and notes were kept.",
      { exact: true },
    ),
  ).toBeVisible();
});
