import { expect, test, type Page } from "@playwright/test";
import { storageKey } from "../src/domain/storage";

const storyUrl = "/story?id=story-original-attention-1";

/** Hidden screens stay mounted in the navigator, so read only what is on show. */
function shown(page: Page, text: string) {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}
function cardHeading(page: Page, name: string) {
  return page.getByRole("heading", { name, exact: true });
}
function press(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true }).click();
}
/** The feed marks the one card a reader can currently see and reach. */
function activeCard(page: Page) {
  return page.getByTestId("active-card");
}
function activeTitle(page: Page) {
  return activeCard(page).getByRole("heading").first().innerText();
}
async function expectCard(page: Page, position: string, title: string) {
  await expect(shown(page, position)).toBeVisible();
  await expect(
    activeCard(page).getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
}
async function startSession(page: Page) {
  await page.goto("/");
  await press(page, "Skip for now");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
}
/** Moves the pager one screen, as a settled upward swipe would. */
async function scrollToNextPage(page: Page) {
  await activeCard(page).evaluate((card) => {
    let pager = card.parentElement;
    while (
      pager &&
      !["auto", "scroll"].includes(getComputedStyle(pager).overflowY)
    )
      pager = pager.parentElement;
    if (!pager) throw new Error("The feed has no vertical pager.");
    pager.scrollTop += card.getBoundingClientRect().height;
  });
}
async function downloadLibraryBackup(page: Page) {
  await page.goto("/backups");
  const pending = page.waitForEvent("download");
  await press(page, "Export backup");
  return (await pending).path();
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
/**
 * Scroll views clip overflow, so also check that nothing a reader is meant to
 * see pokes past the phone edge. Decorative (aria-hidden) art may bleed.
 */
async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return {
      document: document.documentElement.scrollWidth - width,
      elements: [...document.querySelectorAll<HTMLElement>("body *")]
        .filter((element) => {
          if (
            element.closest('[aria-hidden="true"]') ||
            !element.checkVisibility({ visibilityProperty: true })
          )
            return false;
          const box = element.getBoundingClientRect();
          return box.width > 0 && (box.left < -1 || box.right > width + 1);
        })
        .map((element) => element.textContent?.slice(0, 60)),
    };
  });
  expect(overflow).toEqual({ document: 0, elements: [] });
}

test("a new reader can skip setup and immediately explore a complete learning card", async ({
  page,
}) => {
  test.setTimeout(12_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page
    .getByRole("button", { name: "Skip for now", exact: true })
    .click({ timeout: 5000 });
  await expect(
    page.getByRole("button", { name: "Next idea", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Mark learned", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("a book story resumes on the saved card with its source, and reading it teaches nothing as learned", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const title = "On the Mode of Communication of Cholera";
  const third = "Two striking anomalies sealed the Broad Street water link";
  const expectSource = async () => {
    await expect(
      page.getByText(/^By John Snow · 5 cards/).filter({ visible: true }),
    ).toBeVisible();
    await expect(shown(page, "Book / History")).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: `Open source for ${title} by John Snow (external website, needs internet)`,
        exact: true,
      }),
    ).toHaveAttribute("href", "https://archive.org/details/b28985266");
  };
  await page.goto("/story?id=story-snow-cholera-1854");
  await expectSource();
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  await expect(
    cardHeading(
      page,
      "Why medical consensus blamed London's cholera on foul air",
    ),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: "test-results/story-phone.png" });
  await press(page, "Next card");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  await press(page, "Next card");
  await expect(shown(page, "Card 3 of 5")).toBeVisible();
  // The reading controls sit below the fold, so keep a second view of them.
  await page.screenshot({ path: "test-results/story-phone-controls.png" });

  await page.goto("/explore");
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("John Snow");
  await expect(shown(page, "5 cards · Your place: card 3")).toBeVisible();
  await page
    .getByRole("link", { name: `Resume story: ${title}`, exact: true })
    .click();
  await expect(shown(page, "Card 3 of 5")).toBeVisible();
  await expect(cardHeading(page, third)).toBeVisible();
  await expectSource();
  await page.reload();
  await expect(shown(page, "Card 3 of 5")).toBeVisible();
  await expect(cardHeading(page, third)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Mark learned", exact: true }),
  ).toBeEnabled();

  await page.goto("/review");
  await expect(
    shown(page, "Mark an idea as read to add it to your recall queue."),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("a failed story save keeps the current card and the retry saves the new place", async ({
  page,
}) => {
  await installWriteFault(page);
  await page.goto(storyUrl);
  await expect(shown(page, "Card 1 of 6")).toBeVisible();
  await failWrites(page, true);
  await press(page, "Next card");
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save your place. You are still on card 1.",
  );
  await expect(shown(page, "Card 1 of 6")).toBeVisible();
  await expect(cardHeading(page, "Leave tomorrow a door open")).toBeVisible();
  await failWrites(page, false);
  await press(page, "Retry saving place");
  await expect(shown(page, "Card 2 of 6")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(cardHeading(page, "Give one tab the floor")).toBeVisible();
});

test("a card marked learned becomes due for recall only after 24 hours", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-28T12:00:00Z") });
  await page.goto(storyUrl);
  await press(page, "Mark learned");
  await expect(
    page.getByRole("button", { name: "Learned ✓", exact: true }),
  ).toBeDisabled();
  await page.goto("/review");
  await expect(shown(page, "0 due · 0 reviewed this session")).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-11-29T11:59:00Z"));
  await page.reload();
  await expect(shown(page, "0 due · 0 reviewed this session")).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-11-29T12:05:00Z"));
  await page.reload();
  await expect(shown(page, "1 due · 0 reviewed this session")).toBeVisible();
  await expect(cardHeading(page, "Leave tomorrow a door open")).toBeVisible();
});

test("a downloaded backup carries interests, hidden cards and places to a fresh device", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto("/");
  await press(page, "History");
  await press(page, "Start exploring");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  const hidden = await activeTitle(page);
  await press(page, "Less like this");
  await expect(shown(page, "Card 1 of 4")).toBeVisible();
  const resume = await activeTitle(page);
  await page.goto(storyUrl);
  await press(page, "Next card");
  await expect(shown(page, "Card 2 of 6")).toBeVisible();
  const file = await downloadLibraryBackup(page);

  const device = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
  });
  const restored = await device.newPage();
  await restored.goto("/backups");
  await restored.getByLabel("Choose backup file").setInputFiles(file);
  await press(restored, "Confirm merge");
  await expect(
    shown(
      restored,
      "Library restored. Your previous library is available in Recovery below.",
    ),
  ).toBeVisible();
  await restored.goto("/");
  await expect(
    activeCard(restored).getByRole("heading", { name: resume, exact: true }),
  ).toBeVisible();
  await press(restored, "Choose interests");
  await expect(
    restored.getByRole("button", { name: "✓ History", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await restored.goto("/settings");
  await expect(
    restored.getByRole("button", {
      name: `Undo dismiss: ${hidden}`,
      exact: true,
    }),
  ).toBeVisible();
  await restored.goto(storyUrl);
  await expect(shown(restored, "Card 2 of 6")).toBeVisible();
  await expect(cardHeading(restored, "Give one tab the floor")).toBeVisible();
  await device.close();
});

test("chosen interests lead the first session and are remembered", async ({
  page,
}) => {
  await page.goto("/");
  await press(page, "History");
  await press(page, "Science");
  await press(page, "Start exploring");
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  await expect(
    activeCard(page).getByText(/^Because you chose (history|science)$/),
  ).toBeVisible();
  await page.reload();
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Skip for now", exact: true }),
  ).toHaveCount(0);
  await press(page, "Choose interests");
  for (const chosen of ["✓ History", "✓ Science"])
    await expect(
      page.getByRole("button", { name: chosen, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Philosophy", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
});

test("saving the card on show keeps it in place, through navigation and reopening", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await startSession(page);
  const first = await activeTitle(page);
  await press(page, "Next idea");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  const second = await activeTitle(page);
  expect(second).not.toBe(first);
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: "test-results/feed-phone.png" });
  await press(page, "Save idea +");
  await press(page, "+ My pocket");
  await expect(
    page.getByRole("button", { name: "✓ My pocket", exact: true }),
  ).toBeVisible();
  await press(page, "Done");
  await expectCard(page, "Card 2 of 5", second);
  await press(page, "Previous idea");
  await expectCard(page, "Card 1 of 5", first);
  await press(page, "Next idea");
  await expectCard(page, "Card 2 of 5", second);
  await page.reload();
  await expect(
    activeCard(page).getByRole("heading", { name: second, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Saved · Edit collections",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/pocket");
  await expect(
    page.getByRole("link", { name: `Read ${second}`, exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("a settled swipe moves exactly one card and saves the place", async ({
  page,
}) => {
  await startSession(page);
  const first = await activeTitle(page);
  await scrollToNextPage(page);
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  const second = await activeTitle(page);
  expect(second).not.toBe(first);
  await page.reload();
  await expect(
    activeCard(page).getByRole("heading", { name: second, exact: true }),
  ).toBeVisible();
});

test("finishing a session reports cards as seen, never as learned", async ({
  page,
}) => {
  await startSession(page);
  for (const position of [2, 3, 4, 5]) {
    await press(page, "Next idea");
    await expect(shown(page, `Card ${position} of 5`)).toBeVisible();
  }
  await press(page, "Next idea");
  for (const line of ["5 ideas seen", "0 newly saved", "0 marked learned"])
    await expect(shown(page, line)).toBeVisible();
  await press(page, "Continue exploring");
  await expect(shown(page, "Card 6 of 10")).toBeVisible();
  await page.goto("/review");
  await expect(
    shown(page, "Mark an idea as read to add it to your recall queue."),
  ).toBeVisible();
});

test("marking a feed card learned schedules its first recall 24 hours later", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-28T12:00:00Z") });
  await startSession(page);
  const title = await activeTitle(page);
  await press(page, "Mark learned");
  await expect(
    page.getByRole("button", { name: "Learned ✓", exact: true }),
  ).toBeDisabled();
  await expectCard(page, "Card 1 of 5", title);
  await page.clock.setSystemTime(new Date("2026-11-29T11:59:00Z"));
  await page.goto("/review");
  await expect(shown(page, "0 due · 0 reviewed this session")).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-11-29T12:05:00Z"));
  await page.reload();
  await expect(shown(page, "1 due · 0 reviewed this session")).toBeVisible();
  await expect(cardHeading(page, title)).toBeVisible();
});

test("Less like this hides a card until the reader undoes it", async ({
  page,
}) => {
  await startSession(page);
  const hidden = await activeTitle(page);
  await press(page, "Less like this");
  await expect(shown(page, "Card 1 of 4")).toBeVisible();
  await expect(shown(page, `Showing less like this: ${hidden}`)).toBeVisible();
  await press(page, "Undo");
  await expectCard(page, "Card 1 of 5", hidden);

  await press(page, "Less like this");
  await expect(shown(page, "Card 1 of 4")).toBeVisible();
  await page.reload();
  for (const position of [1, 2, 3, 4, 5]) {
    if (position > 1) await press(page, "Next idea");
    await expect(shown(page, `Card ${position} of 5`)).toBeVisible();
    expect(await activeTitle(page)).not.toBe(hidden);
  }

  await page.goto("/settings");
  const undo = page.getByRole("button", {
    name: `Undo dismiss: ${hidden}`,
    exact: true,
  });
  await undo.click();
  await expect(
    shown(page, `“${hidden}” is no longer dismissed.`),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Dismissed ideas", exact: true }),
  ).toBeVisible();
  await expect(undo).toHaveCount(0);
});

test("a failed feed write keeps the card, says so, and its retry saves", async ({
  page,
}) => {
  await installWriteFault(page);
  await startSession(page);
  const first = await activeTitle(page);

  await failWrites(page, true);
  await press(page, "Next idea");
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save your place. You are still on card 1.",
  );
  await expectCard(page, "Card 1 of 5", first);
  await failWrites(page, false);
  await press(page, "Retry saving place");
  await expect(shown(page, "Card 2 of 5")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  const hidden = await activeTitle(page);

  await failWrites(page, true);
  await press(page, "Less like this");
  await expect(page.getByRole("alert")).toHaveText(
    "Could not hide this idea. It is still in your feed.",
  );
  await expectCard(page, "Card 2 of 5", hidden);
  await failWrites(page, false);
  await press(page, "Retry hiding idea");
  await expect(shown(page, "Card 2 of 4")).toBeVisible();
  const current = await activeTitle(page);
  expect(current).not.toBe(hidden);

  await failWrites(page, true);
  await press(page, "Mark learned");
  await expect(page.getByRole("alert")).toHaveText(
    "Could not mark this idea learned. It is still unmarked.",
  );
  await expect(
    page.getByRole("button", { name: "Mark learned", exact: true }),
  ).toBeEnabled();
  await failWrites(page, false);
  await press(page, "Retry marking learned");
  const learned = page.getByRole("button", { name: "Learned ✓", exact: true });
  await expect(learned).toBeDisabled();

  await failWrites(page, true);
  await press(page, "Save idea +");
  await press(page, "+ My pocket");
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save that change. Please try again.",
  );
  await failWrites(page, false);
  await press(page, "+ My pocket");
  await expect(
    page.getByRole("button", { name: "✓ My pocket", exact: true }),
  ).toBeVisible();
  await press(page, "Done");
  await expectCard(page, "Card 2 of 4", current);

  await page.reload();
  await expect(
    activeCard(page).getByRole("heading", { name: current, exact: true }),
  ).toBeVisible();
  await expect(learned).toBeDisabled();
  await page.goto("/pocket");
  await expect(shown(page, "1 saved · 1 read overall")).toBeVisible();
  await page.goto("/settings");
  await expect(
    page.getByRole("button", { name: `Undo dismiss: ${hidden}`, exact: true }),
  ).toHaveCount(1);
});

test("a corrupt library stays untouched when the feed opens", async ({
  page,
}) => {
  await page.goto("/backups");
  await page.evaluate(
    (key) => localStorage.setItem(key, "{broken"),
    storageKey,
  );
  await page.goto("/");
  await expect(page.getByText(/We could not open your library/)).toBeVisible();
  await press(page, "Try again");
  await expect(page.getByText(/We could not open your library/)).toBeVisible();
  for (const name of ["Skip for now", "Next idea", "Mark learned"])
    await expect(page.getByRole("button", { name, exact: true })).toHaveCount(
      0,
    );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe("{broken");
});

test("the feed and a source story open from a cold start without a network", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(shown(page, "Available offline on this device")).toBeVisible({
    timeout: 15_000,
  });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.close();

  const cold = await context.newPage();
  const errors: string[] = [];
  cold.on("pageerror", (error) => errors.push(error.message));
  await startSession(cold);
  await press(cold, "Next idea");
  await expect(shown(cold, "Card 2 of 5")).toBeVisible();
  await activeCard(cold)
    .getByRole("link", { name: "Read story", exact: true })
    .click();
  await expect(cold).toHaveURL(/\/story\?id=story-/);
  await expect(
    cold.getByRole("button", { name: "Next card", exact: true }),
  ).toBeVisible();
  await cold.goto("/story?id=story-snow-cholera-1854");
  await press(cold, "Next card");
  await expect(shown(cold, "Card 2 of 5")).toBeVisible();
  await expect(
    cardHeading(
      cold,
      "Mapping Soho's 1854 deaths pointed straight to one pump",
    ),
  ).toBeVisible();
  await cold.goto("/explore");
  await expect(
    cold.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
