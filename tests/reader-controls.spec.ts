import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { findStory } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";

const storyId = "story-darwin-origin-of-species";
const cards = findStory(storyId)!.ideaIds.map((id) =>
  ideas.find((idea) => idea.id === id)!,
);

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}
function heading(page: Page, name: string) {
  return page.getByRole("heading", { name, exact: true });
}
function reading(page: Page, body: string) {
  return page.getByText(body, { exact: true });
}
function contents(page: Page) {
  return page.getByRole("dialog", { name: "Story contents", exact: true });
}
function fontSize(page: Page, body: string) {
  return reading(page, body).evaluate((element) =>
    parseFloat(getComputedStyle(element).fontSize),
  );
}
async function openStory(page: Page) {
  await page.goto(`/story?id=${storyId}`);
  await expect(heading(page, cards[0].title)).toBeVisible();
  await expect(button(page, "Standard text size")).toBeEnabled();
}
async function expectSize(page: Page, size: string) {
  await expect(button(page, `${size} text size`)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
}
async function seedOnce(page: Page, raw: string) {
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    { key: storageKey, value: raw },
  );
}
/** Library writes fail only while the test has switched the fault on. */
async function installWriteFault(page: Page) {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failWrites") === "yes")
        throw new Error("Quota reached");
      original.call(this, name, value);
    };
  }, storageKey);
}
async function failWrites(page: Page, failing: boolean) {
  await page.evaluate((on) => {
    if (on) sessionStorage.setItem("failWrites", "yes");
    else sessionStorage.removeItem("failWrites");
  }, failing);
}
async function expectWholeText(page: Page, body: string) {
  const text = reading(page, body);
  await expect(text).toBeVisible();
  expect(
    await text.evaluate((element) => ({
      clipped:
        element.scrollHeight > element.clientHeight + 1 ||
        element.scrollWidth > element.clientWidth + 1,
      pastEdge:
        element.getBoundingClientRect().right >
        document.documentElement.clientWidth + 1,
      pageOverflow:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    })),
  ).toEqual({ clipped: false, pastEdge: false, pageOverflow: false });
}

test("a story reader can choose each text size and the choice survives a restart", async ({
  page,
}) => {
  await openStory(page);
  await expectSize(page, "Standard");
  const standard = await fontSize(page, cards[0].body);
  await button(page, "Large text size").click();
  await expectSize(page, "Large");
  const large = await fontSize(page, cards[0].body);
  await button(page, "Largest text size").click();
  await expectSize(page, "Largest");
  const largest = await fontSize(page, cards[0].body);
  expect(large).toBeGreaterThan(standard);
  expect(largest).toBeGreaterThan(large);
  await page.reload();
  await expectSize(page, "Largest");
  expect(await fontSize(page, cards[0].body)).toBe(largest);
  await button(page, "Standard text size").click();
  await expectSize(page, "Standard");
  expect(await fontSize(page, cards[0].body)).toBe(standard);
});

test("largest story text is whole and every reading control still works on a narrow phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openStory(page);
  await button(page, "Largest text size").click();
  await expectSize(page, "Largest");
  for (const [position, card] of cards.entries()) {
    await expect(heading(page, card.title)).toBeVisible();
    await expectWholeText(page, card.body);
    if (position < cards.length - 1) await button(page, "Next card").click();
  }
  for (const name of [
    "Standard text size",
    "Large text size",
    "Largest text size",
    "Story contents",
    "Previous card",
    "Mark learned",
  ]) {
    await button(page, name).scrollIntoViewIfNeeded();
    await expect(button(page, name)).toBeInViewport({ ratio: 0.99 });
  }
  await button(page, "Story contents").click();
  await expect(contents(page)).toBeVisible();
  await button(page, "Close contents").click();
  await button(page, "Standard text size").click();
  await expectSize(page, "Standard");
});

test("story, legacy and private readers share one text size", async ({
  page,
}) => {
  const body = `A private thought that stays whole. ${"Pneumonoultramicroscopic".repeat(6)}`;
  await seedOnce(
    page,
    JSON.stringify(
      savePersonalIdea(
        emptyLibrary(),
        { title: "Mine", body, prompt: "What was it?", topic: "Learning" },
        "personal-reader-size",
        1,
        null,
      ),
    ),
  );
  await page.goto("/personal?id=personal-reader-size");
  await expectSize(page, "Standard");
  const personalStandard = await fontSize(page, body);
  await button(page, "Largest text size").click();
  await expectSize(page, "Largest");
  expect(await fontSize(page, body)).toBeGreaterThan(personalStandard);
  await expectWholeText(page, body);
  await expect(reading(page, body)).toHaveCSS("user-select", "text");

  const legacy = ideas.find((idea) => idea.id === "leave-a-door-open")!;
  await page.goto(`/idea/${legacy.id}`);
  await expectSize(page, "Largest");
  const legacyLargest = await fontSize(page, legacy.body);
  await expectWholeText(page, legacy.body);
  await button(page, "Standard text size").click();
  await expectSize(page, "Standard");
  expect(await fontSize(page, legacy.body)).toBeLessThan(legacyLargest);

  await openStory(page);
  await expectSize(page, "Standard");
});

test("a failed text size save keeps the saved size and the intended choice for retry", async ({
  page,
}) => {
  await installWriteFault(page);
  await openStory(page);
  const standard = await fontSize(page, cards[0].body);
  await failWrites(page, true);
  await button(page, "Largest text size").click();
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save Largest text size. Reading stays at Standard until it is saved.",
  );
  await expectSize(page, "Standard");
  expect(await fontSize(page, cards[0].body)).toBe(standard);
  const retry = button(page, "Retry saving Largest text size");
  await retry.click();
  await expect(retry).toBeVisible();
  await failWrites(page, false);
  // Turning a card does not lose the choice still waiting to be saved.
  await button(page, "Next card").click();
  await expect(heading(page, cards[1].title)).toBeVisible();
  await retry.click();
  await expectSize(page, "Largest");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expectSize(page, "Largest");
});

test("a private reader keeps its idea and size choice through a change in another window", async ({
  page,
  context,
}) => {
  const body = "Keep this thought on screen.";
  await seedOnce(
    page,
    JSON.stringify(
      savePersonalIdea(
        emptyLibrary(),
        { title: "Mine", body, prompt: "What was it?", topic: "Learning" },
        "personal-reader-conflict",
        1,
        null,
      ),
    ),
  );
  await page.goto("/personal?id=personal-reader-conflict");
  await expectSize(page, "Standard");
  const other = await context.newPage();
  await openStory(other);
  await button(other, "Next card").click();
  await expect(heading(other, cards[1].title)).toBeVisible();

  await button(page, "Large text size").click();
  const retry = button(page, "Retry saving Large text size");
  await expect(retry).toBeVisible();
  await expect(reading(page, body)).toBeVisible();
  await retry.click();
  await expectSize(page, "Large");
  await other.reload();
  await expectSize(other, "Large");
  await expect(heading(other, cards[1].title)).toBeVisible();
});

test("changing text size and browsing contents never learns or schedules anything", async ({
  page,
}) => {
  await openStory(page);
  for (const size of ["Large", "Largest", "Standard"]) {
    await button(page, `${size} text size`).click();
    await expectSize(page, size);
  }
  await button(page, "Story contents").click();
  await button(page, `Card 3: ${cards[2].title}. Not learned.`).click();
  await expect(heading(page, cards[2].title)).toBeVisible();
  await page.goto(`/source?id=${storyId}`);
  await expect(
    page.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await page.goto("/review");
  await expect(
    page.getByText("Mark an idea as read to add it to your recall queue.", {
      exact: true,
    }),
  ).toBeVisible();
});

test("contents shows real learned state apart from the current position and jumps to the exact card", async ({
  page,
}) => {
  await openStory(page);
  await button(page, "Mark learned").click();
  await expect(button(page, "Learned ✓")).toBeDisabled();
  await button(page, "Next card").click();
  await expect(heading(page, cards[1].title)).toBeVisible();
  await button(page, "Story contents").click();
  await expect(
    button(page, `Card 1: ${cards[0].title}. Learned.`),
  ).toBeVisible();
  await expect(
    button(page, `Card 2: ${cards[1].title}. Not learned. You are here.`),
  ).toBeVisible();
  for (const position of [2, 3, 4])
    await expect(
      button(
        page,
        `Card ${position + 1}: ${cards[position].title}. Not learned.`,
      ),
    ).toBeVisible();
  await button(page, `Card 5: ${cards[4].title}. Not learned.`).click();
  await expect(contents(page)).toHaveCount(0);
  await expect(page.getByText("Card 5 of 5", { exact: true })).toBeVisible();
  await expect(heading(page, cards[4].title)).toBeFocused();
  await page.reload();
  await expect(heading(page, cards[4].title)).toBeVisible();
  await button(page, "Story contents").click();
  await button(page, `Card 1: ${cards[0].title}. Learned.`).click();
  await expect(heading(page, cards[0].title)).toBeFocused();
});

test("contents works by keyboard and returns focus to its opener when dismissed", async ({
  page,
}) => {
  await openStory(page);
  const opener = button(page, "Story contents");
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(heading(page, "Story contents")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(contents(page)).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(heading(page, cards[0].title)).toBeVisible();

  await page.keyboard.press("Enter");
  await expect(heading(page, "Story contents")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Close contents")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(contents(page)).toHaveCount(0);
  await expect(opener).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(heading(page, "Story contents")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Close contents")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("textbox", { name: "Search this story", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(
    button(page, `Card 2: ${cards[1].title}. Not learned.`),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(contents(page)).toHaveCount(0);
  await expect(heading(page, cards[1].title)).toBeFocused();
});

test("a failed contents jump keeps the current card and its retry reaches the chosen one", async ({
  page,
}) => {
  await installWriteFault(page);
  await openStory(page);
  await button(page, "Story contents").click();
  await failWrites(page, true);
  await button(page, `Card 4: ${cards[3].title}. Not learned.`).click();
  const failure = "Could not save your place. You are still on card 1.";
  await expect(page.getByRole("alert")).toHaveText(failure);
  await expect(contents(page)).toBeVisible();
  await expect(
    button(page, `Card 1: ${cards[0].title}. Not learned. You are here.`),
  ).toBeVisible();
  // Closing keeps the same failure and retry in the reader itself.
  await button(page, "Close contents").click();
  await expect(contents(page)).toHaveCount(0);
  await expect(heading(page, cards[0].title)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveText(failure);
  await expect(button(page, "Retry saving place")).toBeVisible();

  await button(page, "Story contents").click();
  await failWrites(page, false);
  await button(page, "Retry saving place").click();
  await expect(contents(page)).toHaveCount(0);
  await expect(heading(page, cards[3].title)).toBeFocused();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(heading(page, cards[3].title)).toBeVisible();
});

test("selectable text, quick checks and companions remain beside the controls", async ({
  page,
}) => {
  const card = cards.find(
    (item) => item.id === "discovery-darwin-natural-selection",
  )!;
  await page.goto(`/story?id=${storyId}&idea=${card.id}`);
  await button(page, "Largest text size").click();
  await expectSize(page, "Largest");
  await expect(reading(page, card.body)).toHaveCSS("user-select", "text");
  for (const name of [
    "Watch this idea",
    "Try this idea",
    "Practice with checks",
  ])
    await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  for (const name of ["Quick check", "Listen"])
    await expect(button(page, name)).toBeVisible();
});

test("going to another exact card always shows that card's front", async ({
  page,
}) => {
  await openStory(page);
  await button(page, "Quick check").click();
  await expect(reading(page, cards[0].body)).toHaveCount(0);
  await button(page, "Story contents").click();
  await button(page, `Card 3: ${cards[2].title}. Not learned.`).click();
  await expect(heading(page, cards[2].title)).toBeVisible();
  await expect(reading(page, cards[2].body)).toBeVisible();
  await expect(button(page, "Quick check")).toBeVisible();
  await expect(button(page, "Listen")).toBeVisible();
  // Coming back does not reopen the earlier card's back either.
  await button(page, "Story contents").click();
  await button(page, `Card 1: ${cards[0].title}. Not learned.`).click();
  await expect(reading(page, cards[0].body)).toBeVisible();
  await expect(button(page, "Quick check")).toBeVisible();
});
