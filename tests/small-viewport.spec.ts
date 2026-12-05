import { expect, test, type Locator, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { learnIdea } from "../src/domain/discovery";
import {
  emptyLibrary,
  parseLibrary,
  toggleSaved,
  type Library,
} from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { findStory } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";
import { videos } from "../src/domain/videos";
import { cardId, title as packCardTitle } from "./fixtures/local-content-pack";

// S208 browser regression evidence only. S206 and physical-device acceptance
// remain separate gates. These are shared-screen representatives, not a claim
// that every catalog card, native safe area or keyboard has been exercised.
test.use({ viewport: { width: 320, height: 640 } });

const story = findStory("story-darwin-origin-of-species")!;
const card = ideas.find((idea) => idea.id === story.ideaIds[0])!;
const video = videos.find((lesson) => lesson.id === "video-selection")!;
const personalId = "personal-narrow-original";
const personalTitle = "Leave room for the next small experiment";
const reflection =
  "Tomorrow I will compare two paper folds using the same sheet.";

function fixture(): Library {
  let library = learnIdea(emptyLibrary(), card.id, Date.UTC(2020, 0, 1, 12));
  library = toggleSaved(library, card.id, "pocket");
  library = savePersonalIdea(
    library,
    {
      title: personalTitle,
      body: "Fold a sheet once, then compare how it spans two books. Keep the sheet and the gap the same. This original test writing belongs only to this disposable browser library.",
      prompt: "Which part of the comparison did you hold constant?",
      topic: "Learning",
    },
    personalId,
    Date.UTC(2020, 0, 1, 12),
    null,
  );
  library.discovery.onboardingDone = true;
  library.reviews = library.reviews.map((review) => ({
    ...review,
    reflection,
  }));
  // The existing pack fixture's retained reference is a valid backup state:
  // its pack is deliberately absent, just as in pack-library.spec.ts.
  library.externalCards = [
    {
      id: cardId,
      title: packCardTitle,
      packTitle: "Original local experiments",
    },
  ];
  library.collections[0].ideaIds.push(cardId);
  return parseLibrary(JSON.stringify(library));
}

function heading(page: Page, name: string) {
  return page
    .getByRole("heading", { name, exact: true })
    .filter({ visible: true });
}

function button(page: Page, name: string) {
  return page
    .getByRole("button", { name, exact: true })
    .filter({ visible: true });
}

async function unchangedLearning(page: Page, before: Library) {
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(raw).not.toBeNull();
  const after = parseLibrary(raw ?? "");
  // Exposure and saved Story position may change when a reader opens. Neither
  // constitutes an explicit Learn action or recall grade.
  expect(after.readIds).toEqual(before.readIds);
  expect(after.reviews).toEqual(before.reviews);
  expect(after.learningEvents).toEqual(before.learningEvents);
}

async function fits(page: Page, representative: Locator) {
  await expect(representative).toBeVisible();
  const geometry = await representative.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      width: rect.width,
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    };
  });
  expect(geometry.viewport).toBe(320);
  expect(geometry.width).toBeGreaterThan(0);
  expect(geometry.left).toBeGreaterThanOrEqual(0);
  expect(geometry.right).toBeLessThanOrEqual(geometry.viewport);
  // Both document metrics are integer CSS pixels; no rounding allowance needed.
  expect(geometry.document).toBeLessThanOrEqual(geometry.viewport);
}

const screens: {
  name: string;
  route: string;
  ready: (page: Page) => Promise<void>;
  representative: (page: Page) => Locator;
}[] = [
  {
    name: "Discover card and dock",
    route: "/",
    ready: async (page) => {
      await expect(page.getByTestId("active-card")).toBeVisible();
      await expect(button(page, "Next idea")).toBeEnabled();
    },
    representative: (page) => page.getByTestId("active-card"),
  },
  {
    name: "Explore search and results",
    route: "/explore",
    ready: async (page) => {
      await page
        .getByRole("textbox", { name: "Search ideas", exact: true })
        .fill("Darwin");
      await expect(
        page.getByRole("link", {
          name: "Source details: On the Origin of Species",
          exact: true,
        }),
      ).toBeVisible();
    },
    representative: (page) =>
      page.getByRole("textbox", { name: "Search ideas", exact: true }),
  },
  {
    name: "Library saved-card controls",
    route: "/pocket",
    ready: async (page) => {
      await expect(
        page.getByRole("link", { name: `Read ${card.title}`, exact: true }),
      ).toBeVisible();
    },
    representative: (page) =>
      page.getByRole("textbox", { name: "Search saved ideas", exact: true }),
  },
  {
    name: "Review due recall",
    route: "/review",
    ready: async (page) => {
      await expect(
        page.getByRole("textbox", { name: "Your recall answer", exact: true }),
      ).toBeEditable();
    },
    representative: (page) => heading(page, "A little recall."),
  },
  {
    name: "Today learning history",
    route: "/today",
    ready: async (page) => {
      await expect(button(page, "Daily goal: 3")).toBeEnabled();
    },
    representative: (page) => heading(page, "A little, every day."),
  },
  {
    name: "Settings navigation and preferences",
    route: "/settings",
    ready: async (page) => {
      await expect(
        page.getByRole("link", {
          name: "Card-image font license",
          exact: true,
        }),
      ).toBeVisible();
    },
    representative: (page) => heading(page, "Settings & profile"),
  },
  {
    name: "Backups restore form",
    route: "/backups",
    ready: async (page) => {
      await expect(button(page, "Export backup")).toBeEnabled();
    },
    representative: (page) =>
      page.getByRole("textbox", { name: "Paste backup JSON", exact: true }),
  },
  {
    name: "Personal idea reader",
    route: `/personal?id=${personalId}`,
    ready: async (page) => {
      await expect(heading(page, personalTitle)).toBeVisible();
    },
    representative: (page) => heading(page, personalTitle),
  },
  {
    name: "Write editor",
    route: "/write",
    ready: async (page) => {
      await expect(
        page.getByRole("textbox", { name: "Idea body", exact: true }),
      ).toBeEditable();
    },
    representative: (page) =>
      page.getByRole("textbox", { name: "Idea title", exact: true }),
  },
  {
    name: "Reflection editor with retained note",
    route: `/reflection?id=${card.id}`,
    ready: async (page) => {
      await expect(
        page.getByRole("textbox", { name: "Your reflection", exact: true }),
      ).toHaveValue(reflection);
    },
    representative: (page) => heading(page, "Edit your reflection"),
  },
  {
    name: "Source overview and contents",
    route: `/source?id=${story.id}`,
    ready: async (page) => {
      await expect(
        page.getByRole("link", {
          name: `Read card 1: ${card.title}`,
          exact: true,
        }),
      ).toBeVisible();
    },
    representative: (page) => heading(page, story.title),
  },
  {
    name: "Story reading column",
    route: `/story?id=${story.id}`,
    ready: async (page) => {
      await expect(button(page, "Next card")).toBeEnabled();
    },
    representative: (page) => heading(page, card.title),
  },
  {
    name: "Direct idea reading",
    route: `/idea/${card.id}`,
    ready: async (page) => {
      await expect(button(page, "Read ✓")).toBeVisible();
    },
    representative: (page) => heading(page, card.title),
  },
  {
    name: "Authored practice",
    route: `/practice?id=${story.id}`,
    ready: async (page) => {
      await expect(button(page, "End checks")).toBeEnabled();
    },
    representative: (page) => button(page, "End checks"),
  },
  {
    name: "Library health diagnostics",
    route: "/health",
    ready: async (page) => {
      await expect(heading(page, "Library health")).toBeVisible();
    },
    representative: (page) => button(page, "Preview diagnostic report"),
  },
  {
    name: "Packs local-file installer",
    route: "/packs",
    ready: async (page) => {
      await expect(
        page.getByLabel("Choose content pack file", { exact: true }),
      ).toBeEnabled();
    },
    representative: (page) =>
      heading(page, "Choose an install, update or reinstall file"),
  },
  {
    name: "Missing pack retained reference",
    route: `/pack-card?id=${encodeURIComponent(cardId)}`,
    ready: async (page) => {
      await expect(
        page.getByText("This pack is not installed on this device.", {
          exact: true,
        }),
      ).toBeVisible();
    },
    representative: (page) => heading(page, packCardTitle),
  },
  {
    name: "Font license full text",
    route: "/font-license",
    ready: async (page) => {
      await expect(page.getByTestId("card-font-license")).toContainText(
        "SIL OPEN FONT LICENSE",
      );
    },
    representative: (page) => page.getByTestId("card-font-license"),
  },
  {
    name: "Watch original transcript and player",
    route: `/watch?id=${video.id}`,
    ready: async (page) => {
      await expect(
        page.getByText(video.transcript[0].text, { exact: true }),
      ).toBeVisible();
    },
    representative: (page) => button(page, "Play video"),
  },
  {
    name: "Activity prediction choices",
    route: "/activity?id=selection-lab",
    ready: async (page) => {
      await expect(button(page, "Your prediction: Dark trait")).toBeEnabled();
    },
    representative: (page) => button(page, "Skip prediction and explore"),
  },
];

test.beforeEach(async ({ page }) => {
  const raw = JSON.stringify(fixture());
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
});

for (const screen of screens) {
  test(`320px: ${screen.name} fits without learning from a view`, async ({
    page,
  }) => {
    const before = fixture();
    await page.goto(screen.route);
    await screen.ready(page);
    await fits(page, screen.representative(page));
    await unchangedLearning(page, before);
  });
}

test("320px: Story multi-button navigation remains reachable without grading or learning", async ({
  page,
}) => {
  const before = fixture();
  await page.goto(`/story?id=${story.id}`);
  await expect(heading(page, card.title)).toBeVisible();
  const prose = page.getByTestId("story-card-prose");
  await fits(page, prose);
  expect((await prose.boundingBox())!.width).toBeGreaterThanOrEqual(260);

  const previous = button(page, "Previous card");
  const next = button(page, "Next card");
  await fits(page, previous);
  await fits(page, next);
  const previousBounds = (await previous.boundingBox())!;
  expect((await next.boundingBox())!.y).toBeGreaterThanOrEqual(
    previousBounds.y + previousBounds.height,
  );
  await fits(page, button(page, "Story contents"));
  await next.click();
  const second = ideas.find((idea) => idea.id === story.ideaIds[1])!;
  await expect(heading(page, second.title)).toBeVisible();
  await fits(page, heading(page, second.title));
  await fits(page, previous);
  await previous.click();
  await expect(heading(page, card.title)).toBeVisible();
  await fits(page, button(page, "Story contents"));
  await button(page, "Story contents").click();
  await fits(
    page,
    page.getByRole("dialog", { name: "Story contents", exact: true }),
  );
  await unchangedLearning(page, before);
});
