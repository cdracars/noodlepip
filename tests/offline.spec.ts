import { expect, test } from "@playwright/test";
import { storageKey } from "../src/domain/storage";

test("exported app cold-opens, reads, reviews and exports a backup without a network", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
    console.error("Offline page error:", error.message);
  });
  page.on("requestfailed", (request) =>
    console.error(
      "Offline failed request:",
      request.url(),
      request.failure()?.errorText,
    ),
  );
  await page.goto("/");
  await expect(
    page.getByText("Available offline on this device", { exact: true }),
  ).toBeVisible({ timeout: 15_000 });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
  const manifestHref = await page
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  expect(manifestHref).toBe("/manifest.webmanifest");
  await context.setOffline(true);
  await page.clock.install({ time: new Date("2026-11-28T12:00:00Z") });
  await page.goto("/idea/leave-a-door-open");
  await expect(
    page.getByRole("button", { name: "Mark as read", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Mark as read", exact: true }).click();
  await page.getByRole("button", { name: "Save idea +", exact: true }).click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "✓ My pocket", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.clock.setSystemTime(new Date("2026-11-29T12:01:00Z"));
  await page
    .getByRole("link", {
      name: "Practice recalling this and other read ideas →",
    })
    .click();
  await page
    .getByRole("textbox", { name: "Your recall answer" })
    .fill("Leave a useful next step.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(page.getByText("0 due · 1 reviewed this session")).toBeVisible();
  await page.goto("/pocket");
  await expect(
    page.getByRole("button", { name: "My pocket · 1", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Manage backups →", exact: true })
    .click();
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export backup", exact: true })
    .click();
  expect((await pending).suggestedFilename()).toMatch(
    /^noodlepip-backup-.*\.json$/,
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Export backup", exact: true }),
  ).toBeEnabled();
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(raw).toContain("Leave a useful next step.");
  expect(errors).toEqual([]);
});
