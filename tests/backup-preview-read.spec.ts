import { expect, test } from "@playwright/test";
import { exportBackup } from "../src/domain/backup";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, parseLibrary, toggleSaved } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

declare global {
  interface Window {
    releaseDelayedBackupRead?: () => void;
    delayedBackupReadPending?: boolean;
  }
}

test("a backup file preview uses the library current when its delayed read completes", async ({
  page,
}) => {
  const initial = emptyLibrary();
  initial.discovery.onboardingDone = true;
  const incoming = toggleSaved(initial, ideas[0].id, "pocket");
  const initialRaw = JSON.stringify(initial);
  parseLibrary(initialRaw);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
      const original = File.prototype.text;
      File.prototype.text = function () {
        const actualRead = original.call(this);
        if (this.name !== "delayed-backup.json") return actualRead;
        window.delayedBackupReadPending = true;
        return new Promise<string>((resolve, reject) => {
          window.releaseDelayedBackupRead = () => {
            window.delayedBackupReadPending = false;
            void actualRead.then(resolve, reject);
          };
        });
      };
    },
    { key: storageKey, raw: initialRaw },
  );
  await page.goto("/backups");
  const refresh = page.getByRole("button", {
    name: "Refresh library",
    exact: true,
  });
  await expect(refresh).toBeEnabled();
  await page.getByLabel("Choose backup file", { exact: true }).setInputFiles({
    name: "delayed-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportBackup(incoming)),
  });
  await expect
    .poll(() => page.evaluate(() => window.delayedBackupReadPending))
    .toBe(true);
  await expect(
    page.getByRole("heading", { name: "Review before restoring", exact: true }),
  ).toHaveCount(0);
  await refresh.click();
  await expect(
    page.getByText(
      "Library refreshed. Preview any import again before restoring.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initialRaw);
  await page.evaluate(() => window.releaseDelayedBackupRead?.());
  await expect(
    page.getByRole("heading", { name: "Review before restoring", exact: true }),
  ).toBeVisible();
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
  expect(
    parseLibrary(
      await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
    ),
  ).toEqual(incoming);
});

test("a library changed after a completed backup preview still blocks confirmation", async ({
  page,
}) => {
  const initial = emptyLibrary();
  initial.discovery.onboardingDone = true;
  const incoming = toggleSaved(initial, ideas[0].id, "pocket");
  const other = toggleSaved(initial, ideas[1].id, "pocket");
  const initialRaw = JSON.stringify(initial);
  parseLibrary(initialRaw);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: initialRaw },
  );
  await page.goto("/backups");
  await expect(
    page.getByRole("button", { name: "Refresh library", exact: true }),
  ).toBeEnabled();
  await page.getByLabel("Choose backup file", { exact: true }).setInputFiles({
    name: "first-preview.json",
    mimeType: "application/json",
    buffer: Buffer.from(exportBackup(incoming)),
  });
  await expect(
    page.getByRole("heading", { name: "Review before restoring", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  const second = await page.context().newPage();
  try {
    await second.goto("/backups");
    await expect(
      second.getByRole("button", { name: "Refresh library", exact: true }),
    ).toBeEnabled();
    await second
      .getByLabel("Choose backup file", { exact: true })
      .setInputFiles({
        name: "second-library.json",
        mimeType: "application/json",
        buffer: Buffer.from(exportBackup(other)),
      });
    await expect(
      second.getByRole("heading", {
        name: "Review before restoring",
        exact: true,
      }),
    ).toBeVisible();
    await second.getByRole("button", { name: "Replace", exact: true }).click();
    await second
      .getByRole("button", { name: "Confirm replacement", exact: true })
      .click();
    await expect(
      second.getByText(
        "Library restored. Your previous library is available in Recovery below.",
        { exact: true },
      ),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Confirm replacement", exact: true })
      .click();
    await expect(
      page.getByRole("alert").filter({ hasText: /Your library changed/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Review before restoring",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      parseLibrary(
        await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
      ),
    ).toEqual(other);
  } finally {
    await second.close();
  }
});
