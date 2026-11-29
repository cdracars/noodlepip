import { expect, test } from "@playwright/test";
import { findStory } from "../src/domain/stories";
import { storageKey } from "../src/domain/storage";

const story = findStory("story-darwin-origin-of-species")!;
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    class Utterance {
      text: string;
      constructor(text: string) {
        this.text = text;
      }
      voice = null;
      lang = "";
      rate = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
    }
    let current: Utterance | null = null;
    let paused = false;
    const old: Utterance[] = [];
    document.addEventListener("queue:finish", () => {
      const finished = current;
      current = null;
      finished?.onend?.();
    });
    document.addEventListener("queue:late", () => {
      old[0]?.onstart?.();
      old[0]?.onend?.();
      old[0]?.onerror?.({ error: "network" });
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: Utterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        get speaking() {
          return current !== null;
        },
        get paused() {
          return paused;
        },
        getVoices: () => [
          {
            voiceURI: "fixture",
            name: "Fixture",
            lang: "en-US",
            localService: true,
            default: true,
          },
        ],
        speak(item: Utterance) {
          current = item;
          old.push(item);
          document.documentElement.dataset.queueSpoken = String(old.length);
          if (!paused) item.onstart?.();
        },
        pause() {
          paused = true;
        },
        resume() {
          paused = false;
        },
        cancel() {
          current = null;
        },
      },
    });
  });
});

test("story listening advances naturally, follows the card, and survives foreground tab navigation without learning", async ({
  page,
}) => {
  await page.goto(`/story?id=${story.id}`);
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  const player = page.getByTestId("story-mini-player");
  await expect(player).toContainText("Card 1 of 5");
  await page.evaluate(() => document.dispatchEvent(new Event("queue:finish")));
  await expect(player).toContainText("Card 2 of 5");
  await expect(
    page.getByText("Card 2 of 5", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("link", { name: /Back to feed/ }).click();
  await expect(player).toContainText("Card 2 of 5");
  await page
    .getByRole("button", { name: "Stop story audio", exact: true })
    .click();
  await expect(player).toHaveCount(0);
  await page.evaluate(() => document.dispatchEvent(new Event("queue:late")));
  await expect(player).toHaveCount(0);
  const data = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(data.readIds).toEqual([]);
  expect(data.learningEvents).toEqual([]);
});

test("a video can revoke a queue that is still preparing its next position", async ({
  page,
}) => {
  await page.goto(
    `/story?id=${story.id}&idea=discovery-darwin-natural-selection`,
  );
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  await expect(page.getByTestId("story-mini-player")).toBeVisible();
  await page.locator('a[href="/watch?id=video-selection"]').click();
  await expect(
    page.getByRole("button", { name: "Play video", exact: true }),
  ).toBeVisible();
  const before = await page.evaluate(
    () => document.documentElement.dataset.queueSpoken,
  );
  await page.evaluate(() => {
    const buttons = Array.from(
      document.querySelectorAll<HTMLElement>('[role="button"]'),
    );
    buttons
      .find((item) => item.textContent?.trim() === "Next audio card")
      ?.click();
    buttons.find((item) => item.textContent?.trim() === "Play video")?.click();
  });
  await expect(page.getByTestId("lesson-video")).toHaveJSProperty(
    "paused",
    false,
  );
  await expect(
    page.getByRole("button", {
      name: "Play requested audio card",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("story-mini-player")).toContainText(
    "Requested card",
  );
  expect(
    await page.evaluate(() => document.documentElement.dataset.queueSpoken),
  ).toBe(before);
});

test("queued audio pauses, resumes, changes tracks and ends without looping", async ({
  page,
}) => {
  await page.goto(`/story?id=${story.id}`);
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  const player = page.getByTestId("story-mini-player");
  await expect(player).toContainText("Card 1 of 5");
  await page
    .getByRole("button", { name: "Pause story audio", exact: true })
    .click();
  await expect(player).toContainText("Story audio paused");
  await page
    .getByRole("button", { name: "Resume story audio", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Pause story audio", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.dataset.queueSpoken),
  ).toBe("1");
  await page
    .getByRole("button", { name: "Next audio card", exact: true })
    .click();
  await expect(player).toContainText("Card 2 of 5");
  await page
    .getByRole("button", { name: "Previous audio card", exact: true })
    .click();
  await expect(player).toContainText("Card 1 of 5");
  for (let position = 2; position <= 5; position++) {
    await page.evaluate(() =>
      document.dispatchEvent(new Event("queue:finish")),
    );
    await expect(player).toContainText(`Card ${position} of 5`);
  }
  const before = await page.evaluate(
    () => document.documentElement.dataset.queueSpoken,
  );
  await page.evaluate(() => document.dispatchEvent(new Event("queue:finish")));
  await expect(player).toContainText("Story listening complete");
  expect(
    await page.evaluate(() => document.documentElement.dataset.queueSpoken),
  ).toBe(before);
});

test("a failed queue position save retains its target for retry without speaking", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failQueueWrite") === "yes")
        throw new Error("Queue write failed");
      set.call(this, name, value);
    };
  }, storageKey);
  await page.goto(`/story?id=${story.id}`);
  const before = await page.evaluate((key) => {
    sessionStorage.setItem("failQueueWrite", "yes");
    return localStorage.getItem(key);
  }, storageKey);
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Queue write failed");
  expect(
    await page.evaluate(() => document.documentElement.dataset.queueSpoken),
  ).toBeUndefined();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.evaluate(() => sessionStorage.removeItem("failQueueWrite"));
  await page
    .getByRole("button", { name: "Retry story audio", exact: true })
    .click();
  await expect(page.getByTestId("story-mini-player")).toContainText(
    "Card 1 of 5",
  );
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.queueSpoken),
    )
    .toBe("1");
});

test("closing during a queued position save cancels pending and late speech", async ({
  page,
}) => {
  await page.goto(`/story?id=${story.id}`);
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  await expect(page.getByTestId("story-mini-player")).toBeVisible();
  const before = await page.evaluate(
    () => document.documentElement.dataset.queueSpoken,
  );
  await page.evaluate(() => {
    const buttons = Array.from(
      document.querySelectorAll<HTMLElement>('[role="button"]'),
    );
    buttons
      .find((item) => item.textContent?.trim() === "Next audio card")
      ?.click();
    buttons
      .find((item) => item.textContent?.trim() === "Stop story audio")
      ?.click();
  });
  await expect(page.getByTestId("story-mini-player")).toHaveCount(0);
  await page.getByRole("link", { name: /Back to feed/ }).click();
  await page.evaluate(() => document.dispatchEvent(new Event("queue:late")));
  await expect(page.getByTestId("story-mini-player")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.dataset.queueSpoken),
  ).toBe(before);
});

test("opening the player during advance follows the live card instead of a stale link", async ({
  page,
}) => {
  await page.goto(`/story?id=${story.id}`);
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  await expect(page.getByTestId("story-mini-player")).toContainText(
    "Card 1 of 5",
  );
  await page.getByRole("link", { name: /Back to feed/ }).click();
  await page.evaluate(() => {
    document.dispatchEvent(new Event("queue:finish"));
    document
      .querySelector<HTMLElement>('a[aria-label="Open current audio card"]')
      ?.click();
  });
  await expect(page.getByTestId("story-mini-player")).toContainText(
    "Card 2 of 5",
  );
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  const position = await page.evaluate(
    ({ key, id }) =>
      JSON.parse(localStorage.getItem(key)!).discovery.storyPositions[id],
    { key: storageKey, id: story.id },
  );
  expect(position).toBe(story.ideaIds[1]);
});

test("backgrounding closes the queue and foregrounding never resumes it automatically", async ({
  page,
}) => {
  await page.goto(`/story?id=${story.id}`);
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  await expect(page.getByTestId("story-mini-player")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByTestId("story-mini-player")).toHaveCount(0);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    document.dispatchEvent(new Event("queue:late"));
  });
  await expect(page.getByTestId("story-mini-player")).toHaveCount(0);
  expect(await page.evaluate(() => speechSynthesis.speaking)).toBe(false);
});

test("a deliberate reader card jump stops audio and keeps its requested reading place", async ({
  page,
}) => {
  await page.goto(`/story?id=${story.id}`);
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  await expect(page.getByTestId("story-mini-player")).toBeVisible();
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  await expect(page.getByTestId("story-mini-player")).toHaveCount(0);
  await page.evaluate(() => document.dispatchEvent(new Event("queue:late")));
  const state = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(state.discovery.storyPositions[story.id]).toBe(story.ideaIds[1]);
  expect(state.readIds).toEqual([]);
});
