import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary } from "../src/domain/library";
import { findStory } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";

const storyId = "story-darwin-origin-of-species";
const firstCard = ideas.find(
  (idea) => idea.id === findStory(storyId)!.ideaIds[0],
)!;

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

function ruler(page: Page) {
  return page.getByTestId("reading-ruler");
}

async function storedLibrary(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), storageKey);
}

async function boxOf(page: Page) {
  const box = await ruler(page).boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

/**
 * Seeds the library only when no value exists yet, so a reload keeps whatever
 * the page has written instead of being reset by the init script.
 */
async function seedOnce(page: Page) {
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(emptyLibrary()) },
  );
}

async function openStory(page: Page) {
  await seedOnce(page);
  await page.goto(`/story?id=${storyId}`);
  await expect(
    page.getByRole("heading", { name: firstCard.title, exact: true }),
  ).toBeVisible();
}

/** Scrolls the reader so the card text begins at the top of the viewport. */
async function alignProseToViewport(page: Page) {
  await page.evaluate(() => {
    const scroll = document.querySelector<HTMLElement>(
      '[data-testid="story-reader-scroll"]',
    );
    const prose = document.querySelector<HTMLElement>(
      '[data-testid="story-card-prose"]',
    );
    if (!scroll || !prose) throw new Error("reader viewport or prose missing");
    scroll.scrollTop +=
      prose.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
  });
}

test("S025: an opt-in reading ruler can be shown, moved and hidden without changing stored progress or blocking text selection", async ({
  page,
}) => {
  await openStory(page);
  const storedBefore = await storedLibrary(page);

  // Off by default: no band is shown until the reader opts in.
  await expect(ruler(page)).toBeHidden();

  // Enable. The toggle that was pressed keeps focus; the band does not take it.
  const show = button(page, "Show reading ruler");
  await expect(show).toBeVisible();
  await show.click();
  const hide = button(page, "Hide reading ruler");
  await expect(hide).toBeVisible();
  await expect(hide).toBeFocused();
  await expect(ruler(page)).toBeVisible();

  // The band is decorative and never intercepts pointer input.
  await expect(ruler(page)).toHaveAttribute("aria-hidden", "true");
  await expect(ruler(page)).toHaveCSS("pointer-events", "none");

  // Text under the band stays hit-testable: the element at its centre is not the band.
  const band = await boxOf(page);
  const beneath = await page.evaluate(
    ({ x, y }) => {
      const element = document.elementFromPoint(x, y);
      const band = document.querySelector('[data-testid="reading-ruler"]');
      return {
        found: element !== null,
        inBand: band !== null && element !== null && band.contains(element),
      };
    },
    { x: band.x + band.width / 2, y: band.y + band.height / 2 },
  );
  expect(beneath).toEqual({ found: true, inBand: false });

  // Move down, then back up. Movement is instant and stays inside the viewport.
  const viewport = page.viewportSize()!;
  const startY = band.y;
  await button(page, "Move reading ruler down").click();
  const lowerY = (await boxOf(page)).y;
  expect(lowerY).toBeGreaterThan(startY);
  expect(lowerY).toBeLessThan(viewport.height);
  await button(page, "Move reading ruler up").click();
  expect(Math.abs((await boxOf(page)).y - startY)).toBeLessThanOrEqual(1);

  // Dismiss with the reachable control. The band goes away.
  await hide.click();
  await expect(ruler(page)).toBeHidden();
  await expect(button(page, "Show reading ruler")).toBeVisible();

  // Enabling and moving the band never writes stored reading progress or grades.
  expect(await storedLibrary(page)).toBe(storedBefore);
});

test("S025: the reading ruler works from the keyboard alone", async ({
  page,
}) => {
  await openStory(page);
  const storedBefore = await storedLibrary(page);

  const show = button(page, "Show reading ruler");
  await show.focus();
  await page.keyboard.press("Enter");
  const hide = button(page, "Hide reading ruler");
  await expect(hide).toBeFocused();
  await expect(ruler(page)).toBeVisible();

  // Tab reaches Move up, and Enter moves the band up.
  await page.keyboard.press("Tab");
  const moveUp = button(page, "Move reading ruler up");
  await expect(moveUp).toBeFocused();
  const beforeUp = (await boxOf(page)).y;
  await page.keyboard.press("Enter");
  expect((await boxOf(page)).y).toBeLessThan(beforeUp);
  await expect(moveUp).toBeFocused();

  // Tab reaches Move down, and Enter moves the band back down.
  await page.keyboard.press("Tab");
  const moveDown = button(page, "Move reading ruler down");
  await expect(moveDown).toBeFocused();
  const beforeDown = (await boxOf(page)).y;
  await page.keyboard.press("Enter");
  expect((await boxOf(page)).y).toBeGreaterThan(beforeDown);

  // Shift+Tab returns to the toggle, and Enter hides the band.
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(hide).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(ruler(page)).toBeHidden();
  await expect(button(page, "Show reading ruler")).toBeVisible();
  expect(await storedLibrary(page)).toBe(storedBefore);
});

test("S025: text under the band can be drag-selected", async ({ page }) => {
  await openStory(page);
  await button(page, "Show reading ruler").click();
  await expect(ruler(page)).toBeVisible();
  await alignProseToViewport(page);

  const band = await boxOf(page);
  const y = band.y + band.height / 2;
  const prose = await page
    .getByTestId("story-card-prose")
    .boundingBox();
  expect(prose).not.toBeNull();
  const left = prose!.x + 4;
  const right = prose!.x + prose!.width - 4;

  // The overlay itself must not be the hit target at the drag start.
  const hit = await page.evaluate(
    ({ x, y }) => {
      const element = document.elementFromPoint(x, y);
      return {
        inBand: element?.closest('[data-testid="reading-ruler"]') != null,
        inProse: element?.closest('[data-testid="story-card-prose"]') != null,
      };
    },
    { x: left, y },
  );
  expect(hit.inBand).toBe(false);
  expect(hit.inProse).toBe(true);

  await page.mouse.move(left, y);
  await page.mouse.down();
  await page.mouse.move(right, y, { steps: 8 });
  await page.mouse.up();

  const selected = await page.evaluate(() => {
    const selection = window.getSelection();
    return {
      text: selection?.toString() ?? "",
      inProse:
        selection?.anchorNode != null &&
        document
          .querySelector('[data-testid="story-card-prose"]')
          ?.contains(selection.anchorNode) === true,
    };
  });
  expect(selected.text.trim().length).toBeGreaterThan(0);
  expect(selected.inProse).toBe(true);
});

test("S025: reduced motion keeps the ruler instant and without animation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStory(page);
  await button(page, "Show reading ruler").click();
  await expect(ruler(page)).toBeVisible();
  const startY = (await boxOf(page)).y;
  await button(page, "Move reading ruler down").click();
  // No transition or animation is declared, so the new position is immediate.
  await expect(ruler(page)).toHaveCSS("transition-duration", "0s");
  await expect(ruler(page)).toHaveCSS("animation-name", "none");
  expect((await boxOf(page)).y).toBeGreaterThan(startY);
});

test("S025: a reload resets the reading ruler to off", async ({ page }) => {
  await openStory(page);
  await button(page, "Show reading ruler").click();
  await expect(ruler(page)).toBeVisible();
  await button(page, "Move reading ruler down").click();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: firstCard.title, exact: true }),
  ).toBeVisible();
  await expect(ruler(page)).toBeHidden();
  await expect(button(page, "Show reading ruler")).toBeVisible();
});
