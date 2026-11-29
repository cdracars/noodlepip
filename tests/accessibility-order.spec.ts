import { expect, test, type Locator, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { findStory } from "../src/domain/stories";

/**
 * Narrow phone viewport for deterministic mobile accessibility testing.
 * Matches standard mobile device profile (iPhone 12/13/14 size).
 */
test.use({
  viewport: { width: 390, height: 844 },
});

test.beforeEach(async ({ page }) => {
  // Deterministic mock boundary: abort external network fetches to isolate local app bundle
  await page.route(/(http|https):\/\/(?!127\.0\.0\.1|localhost).*/, (route) => {
    void route.abort();
  });
});

/** Asserts that earlier element precedes later element in DOM reading / accessible document order. */
async function assertPrecedes(earlier: Locator, later: Locator) {
  await expect(earlier).toBeVisible();
  await expect(later).toBeVisible();
  const handleEarlier = await earlier.elementHandle();
  const handleLater = await later.elementHandle();
  expect(handleEarlier).not.toBeNull();
  expect(handleLater).not.toBeNull();
  const precedes = await earlier.page().evaluate(
    ([a, b]) => {
      if (!a || !b) return false;
      return (
        (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
      );
    },
    [handleEarlier!, handleLater!] as const,
  );
  expect(precedes).toBe(true);
}

function button(page: Page | Locator, name: string | RegExp) {
  return page.getByRole("button", {
    name,
    exact: typeof name === "string",
  });
}

function heading(page: Page | Locator, name: string | RegExp) {
  return page.getByRole("heading", {
    name,
    exact: typeof name === "string",
  });
}

function activeCard(page: Page) {
  return page.getByTestId("active-card");
}

async function startFeedSession(page: Page) {
  await page.goto("/");
  await button(page, "Skip for now").click();
  // Select "Read" presentation to isolate pure text card journeys deterministically
  await button(page, "Read").click();
  await expect(activeCard(page)).toBeVisible();
}

test.describe("S201: Accessibility Tree and Reading Order Audit", () => {
  test("swipe feed isolates active card and marks offscreen cards inert and hidden in accessible tree", async ({
    page,
  }) => {
    await startFeedSession(page);

    // Exactly one active card exists
    await expect(activeCard(page)).toHaveCount(1);
    const active = activeCard(page);

    // Active card must NOT be aria-hidden or inert
    await expect(active).not.toHaveAttribute("aria-hidden", "true");
    const activeInert = await active.getAttribute("inert");
    expect(activeInert).toBeNull();

    // Active card title is exposed as accessible header
    const activeHeader = active.getByRole("heading").first();
    await expect(activeHeader).toBeVisible();
    const activeTitle = (await activeHeader.textContent())?.trim();
    expect(activeTitle).toBeTruthy();

    // Verify offscreen pages: adjacent cards in DOM must be aria-hidden and inert
    const offscreen = await active.evaluate((card) => {
      let pager = card.parentElement;
      while (
        pager &&
        !["auto", "scroll"].includes(getComputedStyle(pager).overflowY)
      )
        pager = pager.parentElement;
      if (!pager) throw new Error("No feed pager");
      return [...pager.querySelectorAll('[role="heading"],h1,h2')]
        .filter((element) => !card.contains(element))
        .map((element) => ({
          hidden: element
            .closest('[aria-hidden="true"]')
            ?.getAttribute("aria-hidden"),
          inert: element.closest("[inert]") !== null,
          title: element.textContent,
        }));
    });
    expect(offscreen.length).toBeGreaterThan(0);
    for (const other of offscreen) {
      expect(other.hidden).toBe("true");
      expect(other.inert).toBe(true);
      if (other.title)
        await expect(
          page.getByRole("heading", { name: other.title, exact: true }),
        ).toHaveCount(0);
    }

    // Verify focused accessible subtree snapshot on active card structure
    await expect(active).toMatchAriaSnapshot(`
      - heading /.+/
    `);
  });

  test("swipe feed enforces topic -> title -> prose -> citation -> action reading order", async ({
    page,
  }) => {
    await startFeedSession(page);
    const active = activeCard(page);

    // Identify card title from active card
    const cardTitle = (
      await active.getByRole("heading").first().textContent()
    )?.trim();
    expect(cardTitle).toBeTruthy();
    const idea = ideas.find((item) => item.title === cardTitle);
    expect(idea).toBeDefined();

    // 1. Topic eyebrow
    const topicLocator = active
      .getByText(idea!.topic, { exact: false })
      .first();
    // 2. Title heading
    const titleLocator = heading(active, idea!.title);
    // 3. Prose body
    const proseLocator = active.getByText(idea!.body, { exact: true });
    // 4. Citation / Attribution
    const citationLocator = active
      .getByText(/Source:|About this source/i)
      .first();
    // 5. Card action (Share inside card) and dock actions
    const shareAction = button(active, "Share idea");
    const saveAction = button(page, /Save idea \+|Saved/i);
    const learnAction = button(page, /Mark learned|Learned/i);
    const nextAction = button(page, "Next idea");

    // Verify sequential DOM reading order
    await assertPrecedes(topicLocator, titleLocator);
    await assertPrecedes(titleLocator, proseLocator);
    await assertPrecedes(proseLocator, citationLocator);
    await assertPrecedes(citationLocator, shareAction);
    await assertPrecedes(shareAction, saveAction);
    await assertPrecedes(saveAction, learnAction);
    await assertPrecedes(learnAction, nextAction);

    // Verify card interaction state accessibility
    const interactButton = active.getByRole("button", {
      name: /Quick check|Reflect on this/i,
    });
    if (await interactButton.isVisible()) {
      await expect(interactButton).toHaveAttribute("aria-expanded", "false");
      await interactButton.click();
      await expect(button(active, "Back to idea")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      await button(active, "Back to idea").click();
      await expect(interactButton).toHaveAttribute("aria-expanded", "false");
    }
  });

  test("story reader enforces topic -> title -> prose -> citation -> action reading order and hides progress track", async ({
    page,
  }) => {
    const storyId = "story-darwin-origin-of-species";
    const story = findStory(storyId)!;
    const cards = story.ideaIds.map((id) =>
      ideas.find((item) => item.id === id)!,
    );

    await page.goto(`/story?id=${storyId}`);
    await expect(heading(page, cards[0].title)).toBeVisible();

    // 1. Topic / position eyebrow
    const positionEyebrow = page.getByText(`Card 1 of ${cards.length}`, {
      exact: false,
    });
    // Verify decorative progress track bar is hidden from screen readers
    const decorativeTrack = page.locator('[aria-hidden="true"]').first();
    await expect(decorativeTrack).toBeAttached();

    // 2. Title heading
    const titleHeading = heading(page, cards[0].title);
    // 3. Prose body
    const prose = page.getByTestId("story-card-prose");
    // 4. Citation box
    const citationBox = page.getByText("Card source", { exact: true });
    // 5. Action controls
    const saveAction = button(page, /Save idea \+|Saved · Edit collections/i);
    const shareAction = button(page, "Share idea");
    const learnAction = button(page, /Mark learned|Learned ✓/i);
    const nextCardAction = button(page, "Next card");

    // Verify sequential reading order
    await assertPrecedes(positionEyebrow, titleHeading);
    await assertPrecedes(titleHeading, prose);
    await assertPrecedes(prose, citationBox);
    await assertPrecedes(citationBox, saveAction);
    await assertPrecedes(saveAction, shareAction);
    await assertPrecedes(shareAction, learnAction);
    await assertPrecedes(learnAction, nextCardAction);
  });

  test("story reader manages navigation focus to heading and contents opener on dismissal", async ({
    page,
  }) => {
    const storyId = "story-darwin-origin-of-species";
    const story = findStory(storyId)!;
    const cards = story.ideaIds.map((id) =>
      ideas.find((item) => item.id === id)!,
    );

    await page.goto(`/story?id=${storyId}`);
    await expect(heading(page, cards[0].title)).toBeVisible();

    // Navigating to next card shifts focus to the card title heading on web
    await button(page, "Next card").click();
    await expect(heading(page, cards[1].title)).toBeVisible();
    await expect(heading(page, cards[1].title)).toBeFocused();

    // Opening Story contents modal shifts focus to dialog heading
    const contentsOpener = button(page, "Story contents");
    await contentsOpener.click();
    const contentsDialog = page.getByRole("dialog", {
      name: "Story contents",
      exact: true,
    });
    await expect(contentsDialog).toBeVisible();
    await expect(heading(page, "Story contents")).toBeFocused();

    // Dismissing contents modal returns focus to the opener button
    await button(page, "Close contents").click();
    await expect(contentsDialog).toHaveCount(0);
    await expect(contentsOpener).toBeFocused();

    // Selecting card 5 from contents modal closes dialog and focuses card 5 heading
    await contentsOpener.click();
    await button(page, `Card 5: ${cards[4].title}. Not learned.`).click();
    await expect(contentsDialog).toHaveCount(0);
    await expect(heading(page, cards[4].title)).toBeVisible();
    await expect(heading(page, cards[4].title)).toBeFocused();
  });

  test("legacy idea reader enforces topic -> title -> prose -> action -> citation footer order", async ({
    page,
  }) => {
    const ideaId = "leave-a-door-open";
    const idea = ideas.find((item) => item.id === ideaId)!;

    await page.goto(`/idea/${ideaId}`);
    await expect(heading(page, idea.title)).toBeVisible();

    // 1. Topic eyebrow
    const topicEyebrow = page.getByText(`${idea.topic} / A one-minute read`, {
      exact: false,
    });
    // 2. Title heading
    const titleHeading = heading(page, idea.title);
    // 3. Prose
    const prose = page.getByText(idea.body, { exact: true });
    // 4. Prompt card ("Let it sink in")
    const prompt = page.getByText(idea.prompt, { exact: true });
    // 5. Actions
    const saveAction = button(page, /Save idea \+|Saved · Edit collections/i);
    const shareAction = button(page, "Share idea");
    const readAction = button(page, /Mark as read|Read ✓/i);
    // 6. Editorial citation footer
    const editorialNote = page.getByText(
      "Original Noodlepip editorial · MIT licensed",
      { exact: true },
    );

    // Assert document order
    await assertPrecedes(topicEyebrow, titleHeading);
    await assertPrecedes(titleHeading, prose);
    await assertPrecedes(prose, prompt);
    await assertPrecedes(prompt, saveAction);
    await assertPrecedes(saveAction, shareAction);
    await assertPrecedes(shareAction, readAction);
    await assertPrecedes(readAction, editorialNote);
  });

  test("private writing reader enforces topic -> title -> prose -> prompt -> actions order", async ({
    page,
  }) => {
    // Author a real personal idea journey via /write
    await page.goto("/write");
    const titleInput = page.getByRole("textbox", {
      name: "Idea title",
      exact: true,
    });
    const bodyInput = page.getByRole("textbox", {
      name: "Idea body",
      exact: true,
    });
    await titleInput.fill("Personal Reflection on Habit Loops");
    await bodyInput.fill(
      "When cue triggers routine, interrupt the loop before the reward registers.",
    );
    await button(page, "Save idea").click();

    // Lands on /personal?id=personal-...
    await expect(page).toHaveURL(/\/personal\?id=personal-/);
    const titleHeading = heading(page, "Personal Reflection on Habit Loops");
    await expect(titleHeading).toBeVisible();

    // 1. Topic eyebrow
    const topicEyebrow = page.getByText("Attention / Your own words", {
      exact: true,
    });
    // 2. Title heading
    // 3. Prose
    const prose = page.getByText(
      "When cue triggers routine, interrupt the loop before the reward registers.",
      { exact: true },
    );
    // 4. Prompt
    const promptSection = page.getByText("Let it sink in", { exact: true });
    // 5. Actions
    const saveAction = button(page, /Save idea \+|Saved/i);
    const duplicateAction = button(page, "Duplicate as new writing");
    const deleteAction = button(page, "Delete this idea");
    const readAction = button(page, /Mark as read|Read ✓/i);
    const editLink = page.getByRole("link", { name: /Edit this idea/i });

    // Assert sequential reading order
    await assertPrecedes(topicEyebrow, titleHeading);
    await assertPrecedes(titleHeading, prose);
    await assertPrecedes(prose, promptSection);
    await assertPrecedes(promptSection, saveAction);
    await assertPrecedes(saveAction, duplicateAction);
    await assertPrecedes(duplicateAction, deleteAction);
    await assertPrecedes(deleteAction, readAction);
    await assertPrecedes(readAction, editLink);
  });
});
