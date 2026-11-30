import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { importBackup } from "../src/domain/backup";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";
import {
  raw,
  title,
  body,
  cardId,
  buildLocalPackFixture,
} from "./fixtures/local-content-pack";

async function seedEmpty(page: Page) {
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
}
async function saved(page: Page) {
  return parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
}
async function install(page: Page, text = raw, packId = "original-test") {
  await page.goto("/packs");
  const picker = page.getByLabel("Choose content pack file", { exact: true });
  await expect(picker).toBeEnabled();
  await picker.setInputFiles({
    name: `${packId}.json`,
    mimeType: "application/json",
    buffer: Buffer.from(text),
  });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Install this pack", exact: true })
    .click();
  await expect(page.getByTestId(`installed-pack-${packId}`)).toBeVisible();
}
async function saveCard(page: Page, id: string) {
  await page.goto(`/pack-card?id=${encodeURIComponent(id)}`);
  await page
    .getByTestId("pack-card-reader")
    .getByRole("button", { name: "Save idea +", exact: true })
    .click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect
    .poll(async () => (await saved(page)).collections[0].ideaIds.includes(id))
    .toBe(true);
  await expect(
    page.getByText("Saved in My pocket.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
}
async function remove(page: Page, packTitle: string, packId: string) {
  await page.goto("/packs");
  await page
    .getByRole("button", { name: `Remove pack: ${packTitle}`, exact: true })
    .click();
  await page
    .getByRole("button", {
      name: `Confirm remove pack: ${packTitle}`,
      exact: true,
    })
    .click();
  await expect(page.getByTestId(`installed-pack-${packId}`)).toHaveCount(0);
}

test("an actual downloaded backup restores absent-pack references and paused notes on another device without installing content", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.clock.setFixedTime(new Date("2026-11-30T12:00:00Z"));
  await seedEmpty(page);
  await install(page);
  await saveCard(page, cardId);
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
  const note =
    "My private fold comparison belongs in my backup, not in the content pack.";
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
  const graded = await saved(page);
  const overdueAt = graded.reviews[0].dueAt + 1000;
  await page.clock.setFixedTime(new Date(overdueAt));
  await page.goto("/review");
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Pause recall for this idea", exact: true })
    .click();
  await expect
    .poll(async () => (await saved(page)).reviews[0].suspended)
    .toBe(true);
  const paused = await saved(page);
  expect(paused.reviews[0]).toEqual({ ...graded.reviews[0], suspended: true });

  await page.goto("/settings");
  await page.getByRole("link", { name: /Backups & restore/ }).click();
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export backup", exact: true })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^noodlepip-backup-.*\.json$/);
  const path = await download.path();
  expect(path).not.toBeNull();
  const backupBytes = await readFile(path!);
  const exported = importBackup(backupBytes.toString("utf8"));
  expect(exported.library).toEqual(paused);
  expect(exported.library.externalCards).toEqual([
    { id: cardId, title, packTitle: "Original local experiments" },
  ]);
  expect(exported.library.packVersions).toHaveLength(1);
  expect(backupBytes.toString("utf8")).not.toContain(body);
  await remove(page, "Original local experiments", "original-test");
  expect(await saved(page)).toEqual(paused);

  // A separate browser context is a second empty device: no IndexedDB pack
  // files, no private Library and no shared in-memory catalog from the sender.
  const receiver = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
  });
  try {
    const target = await receiver.newPage();
    await target.clock.setFixedTime(new Date(overdueAt));
    await seedEmpty(target);
    await target.goto("/backups");
    await target
      .getByLabel("Choose backup file", { exact: true })
      .setInputFiles({
        name: download.suggestedFilename(),
        mimeType: "application/json",
        buffer: backupBytes,
      });
    await expect(
      target.getByRole("heading", {
        name: "Review before restoring",
        exact: true,
      }),
    ).toBeVisible();
    await target.getByRole("button", { name: "Replace", exact: true }).click();
    await target
      .getByRole("button", { name: "Confirm replacement", exact: true })
      .click();
    await expect(
      target.getByText(
        "Library restored. Your previous library is available in Recovery below.",
        { exact: true },
      ),
    ).toBeVisible();
    expect(await saved(target)).toEqual(paused);
    await target.goto("/packs");
    await expect(
      target.getByLabel("Choose content pack file", { exact: true }),
    ).toBeEnabled();
    await expect(
      target.getByTestId("installed-pack-original-test"),
    ).toHaveCount(0);
    await target.goto(`/pack-card?id=${encodeURIComponent(cardId)}`);
    await expect(
      target.getByText("This pack is not installed on this device.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(target.getByText(note, { exact: true })).toBeVisible();
    await expect(target.getByText(body, { exact: true })).toHaveCount(0);
    await install(target);
    expect(await saved(target)).toEqual(paused);
    await target.goto("/review");
    await expect(
      target.getByRole("heading", { name: "Paused ideas", exact: true }),
    ).toBeVisible();
    await expect(target.getByTestId("recall-session-counts")).toContainText(
      "0 due",
    );
    expect((await saved(target)).reviews).toEqual(paused.reviews);
    // Reinstallation did not resume or move the schedule. This separate explicit
    // user action resumes it; only then may the overdue card enter recall.
    await target.getByRole("button", { name: /^Resume recall:/ }).click();
    await expect(
      target.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    const resumed = await saved(target);
    expect(resumed.reviews[0]).toEqual({
      ...paused.reviews[0],
      suspended: false,
      dueAt: overdueAt,
    });
    expect(resumed.collections).toEqual(paused.collections);
    expect(resumed.packVersions).toEqual(paused.packVersions);
    expect(resumed.learningEvents).toEqual(paused.learningEvents);
  } finally {
    await receiver.close();
  }
});

test("packs with the same local item IDs stay independent in search, reading and saves, and removal purges only one pack", async ({
  page,
}) => {
  await seedEmpty(page);
  const firstTitle = "Zephyr paper bridge comparison";
  const secondTitle = "Quartz wooden beam comparison";
  const firstPack = "Zephyr local examples";
  const secondPack = "Quartz local examples";
  const firstBody =
    "An original Zephyr example compares two paper folds while holding the sheet size constant.";
  const secondBody =
    "An original Quartz example compares two wooden beam shapes while holding their length constant.";
  const firstId = "pack:zephyr-test:card:one";
  const secondId = "pack:quartz-test:card:one";
  await install(
    page,
    buildLocalPackFixture({
      packId: "zephyr-test",
      title: firstTitle,
      body: firstBody,
      packTitle: firstPack,
    }),
    "zephyr-test",
  );
  await install(
    page,
    buildLocalPackFixture({
      packId: "quartz-test",
      title: secondTitle,
      body: secondBody,
      packTitle: secondPack,
    }),
    "quartz-test",
  );
  for (const entry of [
    { id: firstId, title: firstTitle, body: firstBody, query: "Zephyr paper" },
    {
      id: secondId,
      title: secondTitle,
      body: secondBody,
      query: "Quartz wooden",
    },
  ]) {
    await page.goto("/explore");
    await page
      .getByRole("textbox", { name: "Search ideas", exact: true })
      .fill(entry.query);
    await page
      .getByRole("link", { name: `Read ${entry.title}`, exact: true })
      .click();
    await expect(page).toHaveURL(
      `/pack-card?id=${encodeURIComponent(entry.id)}`,
    );
    await expect(
      page
        .getByTestId("pack-card-reader")
        .getByText(entry.body, { exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/CC0-1.0 declaration · en/)).toBeVisible();
    await saveCard(page, entry.id);
  }
  const both = await saved(page);
  expect(both.collections[0].ideaIds).toEqual([firstId, secondId]);
  expect(
    both.externalCards.map((entry) => ({ id: entry.id, title: entry.title })),
  ).toEqual([
    { id: firstId, title: firstTitle },
    { id: secondId, title: secondTitle },
  ]);
  expect(both.packVersions.map((entry) => entry.packId).sort()).toEqual([
    "quartz-test",
    "zephyr-test",
  ]);
  await remove(page, firstPack, "zephyr-test");
  expect(await saved(page)).toEqual(both);
  await page.goto("/explore");
  const search = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await search.fill("Zephyr paper");
  await expect(
    page.getByRole("link", { name: `Read ${firstTitle}`, exact: true }),
  ).toHaveCount(0);
  await search.fill("Quartz wooden");
  await page
    .getByRole("link", { name: `Read ${secondTitle}`, exact: true })
    .click();
  await expect(
    page.getByTestId("pack-card-reader").getByText(secondBody, { exact: true }),
  ).toBeVisible();
  await page.goto(`/pack-card?id=${encodeURIComponent(firstId)}`);
  await expect(
    page.getByText("This pack is not installed on this device.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByText(firstBody, { exact: true })).toHaveCount(0);
  expect(await saved(page)).toEqual(both);
});
