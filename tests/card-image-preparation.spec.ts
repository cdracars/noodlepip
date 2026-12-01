import { expect, test } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

declare global {
  interface Window {
    releaseFirstCardImage: () => void;
    cardImageBlobCalls: number;
  }
}

test("changing image choices during preparation exports the latest selection without retry", async ({
  page,
}) => {
  await page.addInitScript(
    ({ key, raw }) => {
      localStorage.setItem(key, raw);
      window.cardImageBlobCalls = 0;
      const original = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
        if (this.width === 1080 && this.height === 1350) {
          window.cardImageBlobCalls += 1;
          if (window.cardImageBlobCalls === 1) {
            original.call(
              this,
              (blob) => {
                window.releaseFirstCardImage = () => callback(blob);
              },
              type,
              quality,
            );
            return;
          }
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
          !!JSON.parse(localStorage.getItem(key)!).discovery.storyPositions[
            "story-darwin-origin-of-species"
          ],
        storageKey,
      ),
    )
    .toBe(true);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page
    .getByRole("button", { name: "Export card image", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => typeof window.releaseFirstCardImage))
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
  await expect(download).toBeEnabled();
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
