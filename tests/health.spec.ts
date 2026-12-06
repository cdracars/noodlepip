import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { activities } from "../src/domain/activities";
import { ideas } from "../src/domain/catalog";
import { checks } from "../src/domain/checks";
import { addCollection, emptyLibrary, markRead } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { stories } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";

const ownCacheCount = (page: Page) =>
  page.evaluate(
    async () =>
      (await caches.keys()).filter((key) =>
        /^noodlepip-static-[0-9a-f]{20}$/.test(key),
      ).length,
  );
async function openInstalled(page: Page) {
  await page.goto("/");
  await expect(
    page.getByText("Available offline on this device", { exact: true }),
  ).toBeVisible({ timeout: 15_000 });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
}
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("health cold-opens offline, reports real content and contacts no other site", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  const foreign: string[] = [];
  context.on("weberror", (error) => errors.push(error.error().message));
  context.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.hostname !== "127.0.0.1")
      foreign.push(request.url());
  });
  await openInstalled(page);
  await page.close();
  await context.setOffline(true);
  const cold = await context.newPage();
  await cold.goto("/health");
  await expect(
    cold.getByRole("heading", { name: "Library health", exact: true }),
  ).toBeVisible();
  await expect(cold.getByTestId("storage-state")).toContainText("ready");
  for (const line of [
    `${ideas.length} cards`,
    `${stories.length} stories`,
    `${checks.length} checks`,
    "4 original clips",
    `${activities.length} labs`,
  ])
    await expect(cold.getByTestId("content-inventory")).toContainText(line);
  await expect(cold.getByTestId("source-videos")).toContainText(
    "4 publisher videos are not downloaded",
  );
  await expect(cold.getByTestId("offline-state")).toContainText(
    "Active worker: activated",
  );
  await expect(
    cold.getByText("This page: 1 of 1 files stored", { exact: true }),
  ).toBeVisible();
  await expect(cold.getByText(/: 3 of 3 files stored$/)).toHaveCount(4);
  await expect(cold.locator("iframe")).toHaveCount(0);
  await cold
    .getByRole("link", { name: "Open backups & recovery →", exact: true })
    .click();
  await expect(cold).toHaveURL(/\/backups$/);
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test("the exported report equals its preview and leaves private text out", async ({
  page,
}) => {
  let library = addCollection(emptyLibrary(), "SECRET-COLLECTION", "SECRET-ID");
  library = markRead(library, ideas[0].id);
  library = savePersonalIdea(
    library,
    {
      title: "SECRET-TITLE",
      body: "SECRET-BODY",
      prompt: "SECRET-PROMPT",
      topic: "Learning",
    },
    "personal-SECRET",
    1764420000123,
    null,
  );
  const raw = JSON.stringify(library);
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    storageKey,
    raw,
  ] as const);
  await page.goto("/health");
  await expect(page.getByTestId("library-size")).toHaveText(
    `${raw.length.toLocaleString("en-US")} characters · ${Buffer.byteLength(raw).toLocaleString("en-US")} bytes as UTF-8`,
  );
  await button(page, "Preview diagnostic report").click();
  const shown = await page.getByTestId("diagnostic-preview").textContent();
  const pending = page.waitForEvent("download");
  await button(page, "Export this report").click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("noodlepip-diagnostics.json");
  const file = await readFile(await download.path(), "utf8");
  expect(file).toBe(shown);
  expect(file).not.toContain("SECRET");
  expect(file).not.toContain(ideas[0].id);
  expect(file).not.toMatch(/https?:|\d{13}/);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});

test("an unreadable library is reported and left byte-for-byte alone", async ({
  page,
}) => {
  const damaged = '{"version":5,"collections":"damaged"';
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    storageKey,
    damaged,
  ] as const);
  await page.goto("/health");
  await expect(page.getByTestId("storage-state")).toContainText(
    "needs attention",
  );
  await expect(page.getByTestId("library-size")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Recover from a backup →", exact: true }),
  ).toBeVisible();
  await button(page, "Preview diagnostic report").click();
  await expect(page.getByTestId("diagnostic-preview")).toContainText(
    '"library": null',
  );
  await button(page, "Try again").click();
  await expect(page.getByTestId("storage-state")).toContainText(
    "needs attention",
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(damaged);
});

test("confirmed removal spares the library and foreign caches, and reload repairs it", async ({
  page,
}) => {
  const raw = JSON.stringify(markRead(emptyLibrary(), ideas[0].id));
  await openInstalled(page);
  await page.evaluate(
    async ([key, value]) => {
      localStorage.setItem(key, value);
      for (const name of ["another-app", "noodlepip-static-someone-else"])
        await (await caches.open(name)).put("/kept", new Response("kept"));
    },
    [storageKey, raw] as const,
  );
  // Neither explicit removal nor a later activation owns a lookalike cache.
  const kept = (name: string) =>
    page.evaluate(
      async (cache) =>
        (await (await caches.open(cache)).match("/kept"))?.text(),
      name,
    );
  const stored = () =>
    page.evaluate((key) => localStorage.getItem(key), storageKey);
  await page.goto("/health");
  await button(page, "Remove offline copy").click();
  await button(page, "Cancel removal").click();
  expect(await ownCacheCount(page)).toBe(1);
  await button(page, "Remove offline copy").click();
  await button(page, "Confirm remove offline copy").click();
  await expect(
    page.getByText("Offline copy removed. Your library was not touched.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("offline-state")).toHaveText(
    "No offline worker is registered.",
  );
  expect(await kept("another-app")).toBe("kept");
  expect(await kept("noodlepip-static-someone-else")).toBe("kept");
  expect(await stored()).toBe(raw);
  await expect(
    page.getByText("Available offline on this device", { exact: true }),
  ).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByText("Available offline on this device", { exact: true }),
  ).toBeVisible({ timeout: 15_000 });
  expect(await kept("noodlepip-static-someone-else")).toBe("kept");
  await button(page, "Refresh status").click();
  await expect(page.getByText(/: 3 of 3 files stored$/)).toHaveCount(4);
  expect(await kept("another-app")).toBe("kept");
  expect(await stored()).toBe(raw);
});

test("retry reports a current copy honestly and rebuilds an emptied one", async ({
  page,
}) => {
  await openInstalled(page);
  await page.goto("/health");
  await button(page, "Retry offline setup").click();
  await expect(
    page.getByText("No newer version was found.", { exact: false }),
  ).toBeVisible();
  await page.evaluate(async () => {
    for (const key of await caches.keys())
      if (key.startsWith("noodlepip-static-")) await caches.delete(key);
  });
  await button(page, "Retry offline setup").click();
  await expect(
    page.getByText("Offline copy installed and active.", { exact: false }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/: 3 of 3 files stored$/)).toHaveCount(4);
});

test("a missing lesson file is reported rather than hidden by an active worker", async ({
  page,
}) => {
  await openInstalled(page);
  await page.evaluate(async () => {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys())
        if (/selection\.[0-9a-f]+\.mp4$/.test(new URL(request.url).pathname))
          await cache.delete(request);
    }
  });
  await page.goto("/health");
  await expect(page.getByText(/: 2 of 3 files stored$/)).toHaveCount(1);
  await button(page, "Retry offline setup").click();
  await expect(page.getByRole("alert")).toContainText(
    "some checked files are missing",
  );
});

test("failed and unfinished retries never report success", async ({ page }) => {
  await openInstalled(page);
  await page.goto("/health");
  await expect(page.getByTestId("offline-state")).toContainText("activated");
  await page.evaluate(() => {
    ServiceWorkerRegistration.prototype.update = () =>
      Promise.reject(new TypeError("offline"));
  });
  await button(page, "Retry offline setup").click();
  await expect(page.getByRole("alert")).toContainText("could not be set up");
  await page.clock.install();
  await page.evaluate(() => {
    ServiceWorkerRegistration.prototype.update = () =>
      new Promise(() => undefined);
  });
  await button(page, "Retry offline setup").click();
  await expect(page.getByText("Working…", { exact: true })).toBeVisible();
  await page.clock.runFor(46_000);
  await expect(
    page.getByText("this is not confirmed", { exact: false }),
  ).toBeVisible();
  expect(await ownCacheCount(page)).toBe(1);
});

test("a waiting version is described as not active", async ({ page }) => {
  await openInstalled(page);
  await page.addInitScript(() => {
    Object.defineProperty(ServiceWorkerRegistration.prototype, "waiting", {
      get(this: ServiceWorkerRegistration) {
        if (!this.active) return null;
        return Object.assign(new EventTarget(), {
          state: "installed",
          scriptURL: this.active.scriptURL,
        });
      },
    });
  });
  await page.goto("/health");
  await expect(page.getByTestId("offline-state")).toContainText(
    "Waiting worker: installed",
  );
  await button(page, "Retry offline setup").click();
  await expect(
    page.getByText("A new version is downloaded but not active.", {
      exact: false,
    }),
  ).toBeVisible();
});

test("failed inspection is unknown, and another app's worker stays registered", async ({
  page,
}) => {
  await openInstalled(page);
  await page.goto("/health");
  await expect(page.getByTestId("offline-state")).toContainText("activated");
  const keys = await page.evaluateHandle(() => {
    const original = CacheStorage.prototype.keys;
    CacheStorage.prototype.keys = () => Promise.reject(new Error("denied"));
    return original;
  });
  await button(page, "Refresh status").click();
  await expect(page.getByTestId("offline-state")).toContainText(
    "state is unknown",
  );
  await page.evaluate((original) => {
    CacheStorage.prototype.keys = original;
    Object.defineProperty(ServiceWorker.prototype, "scriptURL", {
      get: () => `${location.origin}/another-worker.js`,
    });
  }, keys);
  await button(page, "Refresh status").click();
  await expect(page.getByTestId("offline-state")).toContainText(
    "Another app’s service worker",
  );
  await button(page, "Retry offline setup").click();
  await expect(page.getByRole("alert")).toContainText("left it alone");
  await button(page, "Remove offline copy").click();
  await button(page, "Confirm remove offline copy").click();
  await expect(
    page.getByText("Offline copy removed. Your library was not touched.", {
      exact: false,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      async () => (await navigator.serviceWorker.getRegistrations()).length,
    ),
  ).toBe(1);
});
