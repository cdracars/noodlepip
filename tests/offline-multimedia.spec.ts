import { expect, test } from "@playwright/test";

test("downloaded originals play and seek offline with byte ranges, and labs cold-open", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByText("Available offline on this device", { exact: true }),
  ).toBeVisible({ timeout: 15_000 });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.goto("/watch?id=video-selection");
  const video = page.getByTestId("lesson-video");
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => element.currentTime),
    )
    .toBeGreaterThan(0.2);
  const range = await video.evaluate(async (element: HTMLVideoElement) => {
    const response = await fetch(element.currentSrc, {
      headers: { Range: "bytes=0-31" },
    });
    const invalid = await fetch(element.currentSrc, {
      headers: { Range: "bytes=999999999-" },
    });
    return {
      status: response.status,
      bytes: (await response.arrayBuffer()).byteLength,
      contentRange: response.headers.get("Content-Range"),
      invalid: invalid.status,
    };
  });
  expect(range.status).toBe(206);
  expect(range.bytes).toBe(32);
  expect(range.contentRange).toMatch(/^bytes 0-31\/\d+$/);
  expect(range.invalid).toBe(416);
  await video.evaluate((element: HTMLVideoElement) => {
    element.currentTime = 12;
  });
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => element.currentTime),
    )
    .toBeGreaterThan(12.1);
  await page.goto("/activity?id=contrast-lab");
  await page
    .getByRole("button", { name: "Skip prediction and explore", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Text color: Black", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Contrast ratio: 21.00:1", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
