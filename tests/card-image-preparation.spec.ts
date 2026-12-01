import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

declare global {
  interface Window {
    releaseFirstCardImage: () => void;
    releaseLatestCardImage: () => void;
    cardImageBlobCalls: number;
    cardImageBlobResults: {
      attempt: number;
      size: number | null;
      elapsedMs: number;
    }[];
  }
}

test("changing image choices during preparation exports the latest selection without retry", async ({
  page,
}) => {
  // Two real browser encodes may each exceed Playwright's 5s UI default.
  // Keep the post-callback UI deadline unchanged; do not test PNG speed here.
  test.setTimeout(45_000);
  const encodingTimeout = 15_000;
  await page.addInitScript(
    ({ key, raw }) => {
      localStorage.setItem(key, raw);
      window.cardImageBlobCalls = 0;
      window.cardImageBlobResults = [];
      const original = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
        if (this.width === 1080 && this.height === 1350) {
          const attempt = ++window.cardImageBlobCalls;
          const requestedAt = performance.now();
          original.call(
            this,
            (blob) => {
              window.cardImageBlobResults.push({
                attempt,
                size: blob?.size ?? null,
                elapsedMs: performance.now() - requestedAt,
              });
              if (attempt === 1) {
                window.releaseFirstCardImage = () => callback(blob);
              } else if (attempt === 2) {
                window.releaseLatestCardImage = () => callback(blob);
              } else callback(blob);
            },
            type,
            quality,
          );
          return;
        }
        original.call(this, callback, type, quality);
      };
    },
    { key: storageKey, raw: JSON.stringify(emptyLibrary()) },
  );
  const card = ideas.find(
    (idea) => idea.id === "discovery-darwin-natural-selection",
  )!;
  await page.goto(
    "/story?id=story-darwin-origin-of-species&idea=discovery-darwin-natural-selection",
  );
  await expect
    .poll(() =>
      page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key)!).discovery.storyPositions[
            "story-darwin-origin-of-species"
          ],
        storageKey,
      ),
    )
    .toBe(card.id);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page
    .getByRole("button", { name: "Export card image", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => typeof window.releaseFirstCardImage), {
      timeout: encodingTimeout,
    })
    .toBe("function");
  await page
    .getByRole("button", { name: "Image text: Title only", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Image text: Full card", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Image text: Title only", exact: true })
    .click();
  await page.evaluate(() => window.releaseFirstCardImage());
  const download = page.getByRole("button", {
    name: "Download card image",
    exact: true,
  });
  // Wait for the external encoder, then prove the retired first preview is
  // still unavailable before delivering the latest real Blob to the app.
  await expect
    .poll(() => page.evaluate(() => typeof window.releaseLatestCardImage), {
      timeout: encodingTimeout,
    })
    .toBe("function");
  await expect(download).toBeDisabled();
  await expect(page.getByText(/Preparing card image/)).toBeVisible();
  await page.evaluate(() => window.releaseLatestCardImage());
  try {
    await expect(download).toBeEnabled();
  } catch (cause) {
    const readiness = {
      canvas: await page.evaluate(() => ({
        calls: window.cardImageBlobCalls,
        results: window.cardImageBlobResults,
      })),
      alerts: await page.getByRole("alert").allTextContents(),
      preparing: await page.getByText(/Preparing card image/).count(),
      titleOnlyPressed: await page
        .getByRole("button", { name: "Image text: Title only", exact: true })
        .getAttribute("aria-pressed"),
    };
    throw new Error(
      `${cause instanceof Error ? cause.message : "Image did not become ready"}\nPreview readiness: ${JSON.stringify(readiness)}`,
    );
  }
  expect(await page.evaluate(() => window.cardImageBlobCalls)).toBe(2);
  const equivalent = await page
    .getByRole("textbox", {
      name: "Card image text equivalent",
      exact: true,
    })
    .inputValue();
  expect(equivalent).toContain(card.title);
  expect(equivalent).not.toContain(card.body);
  const pending = page.waitForEvent("download");
  await download.click();
  expect(await (await pending).failure()).toBeNull();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});
