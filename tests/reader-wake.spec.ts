import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Fake only the browser's external power API; route and reader are real.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        async request() {
          const root = document.documentElement;
          root.dataset.wakeRequests = String(
            Number(root.dataset.wakeRequests ?? 0) + 1,
          );
          if (root.dataset.wakeMode === "deny") throw new Error("Power denied");
          if (root.dataset.wakeMode === "delay") {
            await new Promise<void>((resolve) =>
              document.addEventListener("fixture:grant-wake", () => resolve(), {
                once: true,
              }),
            );
          }
          const sentinel = new EventTarget();
          return Object.assign(sentinel, {
            released: false,
            type: "screen",
            async release() {
              if (root.dataset.wakeMode === "release-failure")
                throw new Error("Release denied");
              this.released = true;
              root.dataset.wakeReleases = String(
                Number(root.dataset.wakeReleases ?? 0) + 1,
              );
              sentinel.dispatchEvent(new Event("release"));
            },
          });
        },
      },
    });
  });
});

test("S026: the reader requests wake only on activation and releases it when closed", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await expect(page.getByTestId("story-card-prose")).toBeVisible();
  const activate = page.getByRole("button", {
    name: "Keep screen awake",
    exact: true,
  });
  await expect(activate).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.dataset.wakeRequests),
  ).toBeUndefined();
  await activate.click();
  await expect(
    page.getByText("Screen awake requested for this reader session.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.wakeRequests),
    )
    .toBe("1");
  await page.getByRole("button", { name: "Return", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.wakeReleases),
    )
    .toBe("1");
});

test("S026: blur releases a pending acquisition and returning requires a fresh activation", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  const activate = page.getByRole("button", {
    name: "Keep screen awake",
    exact: true,
  });
  await expect(activate).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.dataset.wakeMode = "delay";
  });
  await activate.click();
  await expect(
    page.getByText("Requesting screen awake…", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
    document.dispatchEvent(new Event("fixture:grant-wake"));
    window.dispatchEvent(new Event("focus"));
  });
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.wakeReleases),
    )
    .toBe("1");
  await expect(activate).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.dataset.wakeRequests),
  ).toBe("1");
  await page.evaluate(() => {
    delete document.documentElement.dataset.wakeMode;
  });
  await activate.click();
  await expect(
    page.getByText("Screen awake requested for this reader session.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.wakeReleases),
    )
    .toBe("2");
});

test("S026: power denial and cleanup failure explain limits without blocking reading", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  const activate = page.getByRole("button", {
    name: "Keep screen awake",
    exact: true,
  });
  await expect(activate).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.dataset.wakeMode = "deny";
  });
  await activate.click();
  await expect(
    page.getByText(
      "Screen awake was not granted. You can keep reading and try again.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByTestId("story-card-prose")).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.dataset.wakeMode = "release-failure";
  });
  await activate.click();
  await page
    .getByRole("button", { name: "Stop keeping screen awake", exact: true })
    .click();
  await expect(
    page.getByText(
      "Screen awake release could not be confirmed. Check your device's screen settings. You can keep reading.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByTestId("story-card-prose")).toBeVisible();
});

test("S026: unsupported browsers explain the limit and reader wake stays session-only", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto("/story?id=story-darwin-origin-of-species");
  const activate = page.getByRole("button", {
    name: "Keep screen awake",
    exact: true,
  });
  await expect(activate).toBeVisible();
  await activate.click();
  await expect(
    page.getByText(
      "Screen awake is unavailable here. You can keep reading; use your device's screen settings if needed.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByTestId("story-card-prose")).toBeVisible();
  await page.reload();
  await expect(activate).toBeVisible();
  await expect(
    page.getByText(
      "Screen awake is off. This choice lasts only while this reader stays in the foreground.",
      { exact: true },
    ),
  ).toBeVisible();
});
