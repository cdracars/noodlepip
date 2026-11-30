import { expect, test, type Page } from "@playwright/test";
import {
  emptyLibrary,
  markRead,
  parseLibrary,
  type Library,
} from "../src/domain/library";
import { findStory } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";

/**
 * Run through npm run test:rtl: the app's own root supplies RNW direction and
 * Expo's public router locale provider. The two browser locale contexts retain
 * English fallback copy; no translation or physical native result is claimed.
 * Tests never rewrite document.dir, CSS, handlers or application state.
 */
const rtlRootMessage =
  "This layout check needs the explicit RTL app build. Run npm run test:rtl; a normal LTR build cannot prove mirrored controls.";

function shown(page: Page, text: string) {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}

function press(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true }).click();
}

/** Scrolls the actual pager one viewport after its button move has settled. */
async function scrollToNextPage(page: Page) {
  await page.getByTestId("feed-pager").evaluate((pager) => {
    if (pager.scrollHeight <= pager.clientHeight)
      throw new Error("The feed pager has no next page to scroll.");
    pager.scrollTop += pager.clientHeight;
  });
}

async function readLibrary(page: Page): Promise<Library> {
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(
    raw,
    "The library should be stored once the first card is shown.",
  ).not.toBeNull();
  return parseLibrary(raw ?? "");
}

test("right-to-left launch mirrors navigation and dock while vertical Next and Previous keep their meaning", async ({
  page,
}) => {
  await page.goto("/");

  const tablist = page.getByRole("tablist");
  await expect(tablist).toBeVisible();
  const rtlRoot = page.locator('[dir="rtl"]').filter({ has: tablist });
  expect(await rtlRoot.count(), rtlRootMessage).toBeGreaterThan(0);
  await expect(tablist).toHaveCSS("direction", "rtl");

  await press(page, "Skip for now");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();

  // Main destinations: logical first item sits at the start edge (right in RTL).
  const forYou = page.getByRole("tab", { name: "For you", exact: true });
  const review = page.getByRole("tab", { name: "Review", exact: true });
  const forYouBox = await forYou.boundingBox();
  const reviewBox = await review.boundingBox();
  expect(forYouBox).not.toBeNull();
  expect(reviewBox).not.toBeNull();
  expect(forYouBox!.x).toBeGreaterThan(reviewBox!.x);

  // Dock: the horizontal row mirrors, but Next still advances the card order.
  const next = page
    .getByRole("button", { name: "Next idea", exact: true })
    .filter({ visible: true });
  const previous = page
    .getByRole("button", { name: "Previous idea", exact: true })
    .filter({ visible: true });
  const nextBox = await next.boundingBox();
  const previousBox = await previous.boundingBox();
  expect(nextBox).not.toBeNull();
  expect(previousBox).not.toBeNull();
  expect(nextBox!.x).toBeLessThan(previousBox!.x);

  // Button navigation moves one card each way and writes only the saved place.
  const before = await readLibrary(page);
  await next.click();
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  await previous.click();
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  await expect
    .poll(() =>
      page.getByTestId("feed-pager").evaluate((element) => element.scrollTop),
    )
    .toBeLessThan(1);

  // A settled vertical pager scroll still advances exactly one card.
  await scrollToNextPage(page);
  await expect(shown(page, "Card 2 of 5")).toBeVisible();

  const after = await readLibrary(page);
  expect(after.readIds).toEqual(before.readIds);
  expect(after.discovery.dismissedIds).toEqual(before.discovery.dismissedIds);
  expect(after.reviews).toEqual(before.reviews);
  expect(after.learningEvents).toEqual(before.learningEvents);

  // The Story link keeps its destination under the mirrored layout.
  await page.goto("/story?id=story-darwin-origin-of-species");
  await expect(
    page.getByRole("link", { name: /Back to feed/ }).filter({ visible: true }),
  ).toHaveAttribute("href", "/");
});

test("the real Stack header mirrors its Back icon and preserves the Explore return", async ({
  page,
}) => {
  await page.goto("/explore");
  const search = page.getByRole("textbox", {
    name: "Search ideas",
    exact: true,
  });
  await search.fill("48.25");
  await page
    .getByRole("link", {
      name: "Read matching card: Why Webb's 6.5-meter mirror uses beryllium coated in gold",
      exact: true,
    })
    .click();
  await expect(page.getByText("Card 3 of 5", { exact: true })).toBeVisible();
  const back = page.getByRole("link", { name: /(, back|Go back)$/i }).first();
  await expect(back).toBeVisible();
  const header = page.getByText("Read a story", { exact: true });
  await expect(header).toBeVisible();
  const backBox = await back.boundingBox();
  const titleBox = await header.boundingBox();
  expect(backBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  expect(backBox!.x + backBox!.width / 2).toBeGreaterThan(
    titleBox!.x + titleBox!.width / 2,
  );
  const mirrored = await back.evaluate((button) => {
    const image = button.querySelector("img");
    if (!image)
      throw new Error("The installed Stack Back control has no icon image.");
    let orientation = 1;
    for (let node: Element | null = image; node; node = node.parentElement) {
      const transform = getComputedStyle(node).transform;
      if (transform !== "none")
        orientation *= Math.sign(new DOMMatrixReadOnly(transform).a);
      if (node === button) break;
    }
    return orientation;
  });
  expect(mirrored).toBe(-1);
  await back.click();
  await expect(search).toHaveValue("48.25");
});

test("source progress begins at the right edge without changing learning", async ({
  page,
}) => {
  const story = findStory("story-darwin-origin-of-species")!;
  const library = markRead(emptyLibrary(), story.ideaIds[0]);
  library.discovery.onboardingDone = true;
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
  await page.goto(`/story?id=${story.id}`);
  const track = page.getByTestId("story-learning-track");
  const segments = page.getByTestId("story-learning-segment");
  await expect(segments).toHaveCount(5);
  const trackBox = await track.boundingBox();
  const first = await segments.first().boundingBox();
  const last = await segments.last().boundingBox();
  expect(trackBox).not.toBeNull();
  expect(first).not.toBeNull();
  expect(last).not.toBeNull();
  expect(first!.x).toBeGreaterThan(last!.x);
  expect(
    Math.abs(trackBox!.x + trackBox!.width - first!.x - first!.width),
  ).toBeLessThan(1);
  await expect(segments.first()).toHaveCSS(
    "background-color",
    "rgb(23, 63, 53)",
  );
  const after = await readLibrary(page);
  expect(after.readIds).toEqual(library.readIds);
  expect(after.reviews).toEqual(library.reviews);
  expect(after.learningEvents).toEqual(library.learningEvents);
});
