import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { exportBackup, importBackup } from "../src/domain/backup";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, markRead, toggleSaved } from "../src/domain/library";
import { recoveryKey, storageKey } from "../src/domain/storage";

const idea = ideas[0];
async function seedLegacy(page: Page) {
  // Seed from the catalog: the feed at "/" may save viewing progress of its own.
  await page.goto("/explore");
  const legacy = {
    version: 1,
    collections: [{ id: "pocket", name: "My pocket", ideaIds: [idea.id] }],
    readIds: [idea.id],
  };
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(legacy),
  });
  await page.goto("/backups");
  await expect(
    page.getByRole("button", { name: "Export backup", exact: true }),
  ).toBeEnabled();
}
async function downloadBackup(page: Page, button: string) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: button, exact: true }).click();
  const download = await pending;
  return readFile(await download.path(), "utf8");
}

test("real file export, preview/cancel, replacement and recovery preserve the expected libraries", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await seedLegacy(page);
  const backup = await downloadBackup(page, "Export backup");
  expect(importBackup(backup).library.reviews[0].ideaId).toBe(idea.id);
  await page.goto("/pocket");
  await page
    .getByRole("textbox", { name: "New collection name" })
    .fill("Saved after backup");
  await page.getByRole("button", { name: "Create collection +" }).click();
  await expect(
    page.getByRole("button", { name: "Saved after backup · 0" }),
  ).toBeVisible();
  await page.goto("/backups");
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.getByLabel("Choose backup file").setInputFiles({
    name: "my-pocket.json",
    mimeType: "application/json",
    buffer: Buffer.from(backup),
  });
  await expect(
    page.getByRole("heading", { name: "Review before restoring" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Merge", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Cancel restore", exact: true })
    .click();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.getByLabel("Choose backup file").setInputFiles({
    name: "my-pocket.json",
    mimeType: "application/json",
    buffer: Buffer.from(backup),
  });
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Replace", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(
    page.getByText(
      "Library restored. Your previous library is available in Recovery below.",
    ),
  ).toBeVisible();
  const recovery = importBackup(
    await downloadBackup(page, "Export recovery copy"),
  );
  expect(
    recovery.library.collections.some(
      (item) => item.name === "Saved after backup",
    ),
  ).toBe(true);
  await page.goto("/pocket");
  await expect(
    page.getByRole("button", { name: "Saved after backup · 0" }),
  ).toHaveCount(0);
  await page.goto("/backups");
  await page
    .getByRole("button", { name: "Recover previous library", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm recovery", exact: true })
    .click();
  await expect(
    page.getByText("Previous library recovered.", { exact: true }),
  ).toBeVisible();
  await page.goto("/pocket");
  await expect(
    page.getByRole("button", { name: "Saved after backup · 0" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("invalid files and failed recovery writes never replace the active library", async ({
  page,
}) => {
  await seedLegacy(page);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.getByLabel("Choose backup file").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("alert")).toContainText(
    "not a supported Noodlepip backup",
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  const incoming = exportBackup(emptyLibrary());
  await page.getByRole("textbox", { name: "Paste backup JSON" }).fill(incoming);
  await page
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new Error("Recovery storage unavailable");
      original.call(this, name, value);
    };
  }, recoveryKey);
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Recovery storage unavailable",
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("merge keeps current saves and imports additional ones", async ({
  page,
}) => {
  await seedLegacy(page);
  const incoming = toggleSaved(emptyLibrary(), ideas[1].id, "pocket");
  await page
    .getByRole("textbox", { name: "Paste backup JSON" })
    .fill(exportBackup(incoming));
  await page
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await expect(page.getByText(/After restore: 2 saved ideas/)).toBeVisible();
  await page
    .getByRole("button", { name: "Confirm merge", exact: true })
    .click();
  await expect(
    page.getByText(
      "Library restored. Your previous library is available in Recovery below.",
    ),
  ).toBeVisible();
  await page.goto("/pocket");
  await expect(
    page.getByRole("button", { name: "My pocket · 2" }),
  ).toBeVisible();
});

test("recall saves a private reflection, protects a failed draft and only returns at its due time", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-28T12:00:00Z") });
  await seedLegacy(page);
  await page.goto("/review");
  await expect(page.getByText("1 due · 0 reviewed this session")).toBeVisible();
  await expect(page.getByText(idea.body, { exact: true })).toHaveCount(0);
  await page
    .getByRole("textbox", { name: "Your recall answer" })
    .fill("Leave a small next action for tomorrow.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await expect(page.getByText(idea.body, { exact: true })).toBeVisible();
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failReview") === "yes")
        throw new Error("Review save unavailable");
      original.call(this, name, value);
    };
    sessionStorage.setItem("failReview", "yes");
  }, storageKey);
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Review save unavailable",
  );
  await expect(
    page.getByRole("textbox", { name: "Your recall answer" }),
  ).toHaveValue("Leave a small next action for tomorrow.");
  await page.evaluate(() => sessionStorage.removeItem("failReview"));
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(page.getByText("0 due · 1 reviewed this session")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Reveal idea", exact: true }),
  ).toHaveCount(0);
  await page.goto(`/idea/${idea.id}`);
  await expect(
    page.getByText("Leave a small next action for tomorrow.", { exact: true }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-11-29T12:01:00Z"));
  await page.goto("/review");
  await expect(
    page.getByRole("button", { name: "Reveal idea", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/recall-phone.png",
    fullPage: true,
  });
});

test("a valid restore can recover corrupt storage while retaining the corrupt original", async ({
  page,
}) => {
  await page.goto("/explore");
  await page.evaluate(
    (key) => localStorage.setItem(key, "{broken"),
    storageKey,
  );
  await page.goto("/backups");
  await expect(page.getByText(/We could not open your library/)).toBeVisible();
  await page
    .getByRole("textbox", { name: "Paste backup JSON" })
    .fill(exportBackup(markRead(emptyLibrary(), idea.id)));
  await page
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(
    page.getByText(
      "Library restored. Your previous library is available in Recovery below.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Recover previous library", exact: true }),
  ).toBeDisabled();
  expect(await downloadBackup(page, "Export recovery copy")).toBe("{broken");
  await page.screenshot({
    path: "test-results/backups-phone.png",
    fullPage: true,
  });
});

test("a failed recovery can be retried without losing the library it should recover", async ({
  page,
}) => {
  await seedLegacy(page);
  await page
    .getByRole("textbox", { name: "Paste backup JSON" })
    .fill(exportBackup(emptyLibrary()));
  await page
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Recover previous library", exact: true }),
  ).toBeEnabled();
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failRecovery") === "yes")
        throw new Error("Recovery active write unavailable");
      original.call(this, name, value);
    };
    sessionStorage.setItem("failRecovery", "yes");
  }, storageKey);
  await page
    .getByRole("button", { name: "Recover previous library", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm recovery", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Recovery active write unavailable",
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Recover previous library", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Recover previous library", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm recovery", exact: true })
    .click();
  await expect(
    page.getByText("Previous library recovered.", { exact: true }),
  ).toBeVisible();
  await page.goto("/pocket");
  await expect(
    page.getByRole("button", { name: "My pocket · 1" }),
  ).toBeVisible();
});

test("refreshing a changed recall queue preserves the active draft until saved", async ({
  page,
}) => {
  await seedLegacy(page);
  await page.goto("/review");
  await page
    .getByRole("textbox", { name: "Your recall answer" })
    .fill("Do not lose my draft.");
  const updated = markRead(
    markRead(emptyLibrary(), idea.id),
    "attention-receipt",
  );
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(updated),
  });
  await page
    .getByRole("button", { name: "Refresh schedule", exact: true })
    .click();
  await expect(page.getByText("2 due · 0 reviewed this session")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: idea.title, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your recall answer" }),
  ).toHaveValue("Do not lose my draft.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Ask for an attention receipt",
      exact: true,
    }),
  ).toBeVisible();
});

test("damaged recovery history can be exported and reset without losing the active library", async ({
  page,
}) => {
  await seedLegacy(page);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.evaluate(
    (key) => localStorage.setItem(key, "{damaged-history"),
    recoveryKey,
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Repair recovery history", exact: true }),
  ).toBeVisible();
  expect(await downloadBackup(page, "Export damaged recovery data")).toBe(
    "{damaged-history",
  );
  await page
    .getByRole("button", {
      name: "Reset damaged recovery history",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: "Confirm recovery history reset",
      exact: true,
    })
    .click();
  await expect(
    page.getByText(
      "Damaged recovery data preserved. Saving is available again.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  expect(await downloadBackup(page, "Export preserved recovery data")).toBe(
    "{damaged-history",
  );
  await page.goto("/pocket");
  await page
    .getByRole("textbox", { name: "New collection name" })
    .fill("Saving works again");
  await page.getByRole("button", { name: "Create collection +" }).click();
  await expect(
    page.getByRole("button", { name: "Saving works again · 0" }),
  ).toBeVisible();
});

test("a failed refresh never claims the library was refreshed", async ({
  page,
}) => {
  await seedLegacy(page);
  await page.evaluate((key) => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (name) {
      if (name === key) throw new Error("Library read unavailable");
      return original.call(this, name);
    };
  }, storageKey);
  await page
    .getByRole("button", { name: "Refresh library", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "The library could not be refreshed",
  );
  await expect(
    page.getByText(
      "Library refreshed. Preview any import again before restoring.",
      { exact: true },
    ),
  ).toHaveCount(0);
});
