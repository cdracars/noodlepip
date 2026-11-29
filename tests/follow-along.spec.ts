import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";

const storyUrl = "/story?id=story-darwin-origin-of-species";
const body = ideas.find(
  (idea) => idea.id === "discovery-darwin-domestic-pigeons",
)!.body;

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
      onboundary:
        | ((event: {
            charIndex: number;
            charLength: number;
            name: string;
          }) => void)
        | null = null;
    }
    let current: Utterance | null = null;
    let paused = false;
    const utterances: Utterance[] = [];
    document.addEventListener("follow:boundary", (event) => {
      const { word, old } = (
        event as CustomEvent<{ word: string; old?: boolean }>
      ).detail;
      const utterance = old ? utterances[0] : current;
      utterance?.onboundary?.({
        charIndex: utterance.text.indexOf(word),
        charLength: word.length,
        name: "word",
      });
    });
    document.addEventListener("follow:finish", () => {
      const utterance = current;
      current = null;
      utterance?.onend?.();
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
        speak(utterance: Utterance) {
          current = utterance;
          utterances.push(utterance);
          utterance.onstart?.();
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

async function boundary(page: Page, word: string, old = false) {
  await page.evaluate(
    (detail) =>
      document.dispatchEvent(new CustomEvent("follow:boundary", { detail })),
    { word, old },
  );
}

test("spoken words highlight unchanged selectable prose without changing layout or learning", async ({
  page,
}) => {
  await page.goto(storyUrl);
  const prose = page.getByTestId("follow-along-text");
  const highlight = page.getByTestId("follow-along-active");
  await expect(prose).toHaveText(body);
  await expect(highlight).toHaveCount(0);
  const size = await prose.boundingBox();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(highlight).toHaveCount(0); // No boundary events means ordinary prose.
  await boundary(page, "Darwin");
  await expect(highlight).toHaveText("Darwin");
  expect(await prose.textContent()).toBe(body);
  const after = await prose.boundingBox();
  expect(after?.width).toBe(size?.width);
  expect(after?.height).toBe(size?.height);
  expect(await prose.getAttribute("aria-live")).toBeNull();
  expect(
    await prose.evaluate((element) => {
      const selection = window.getSelection();
      selection?.selectAllChildren(element);
      return selection?.toString();
    }),
  ).toBe(body);
  await page
    .getByRole("button", { name: "Stop listening", exact: true })
    .click();
  await expect(highlight).toHaveCount(0);
  await boundary(page, "opened", true);
  await expect(highlight).toHaveCount(0);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("paused and retired utterances cannot move the highlight, and completion clears it", async ({
  page,
}) => {
  await page.goto(storyUrl);
  const highlight = page.getByTestId("follow-along-active");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await boundary(page, "Darwin");
  await expect(highlight).toHaveText("Darwin");
  await page
    .getByRole("button", { name: "Pause narration", exact: true })
    .click();
  await expect(highlight).toHaveCount(0);
  await boundary(page, "opened");
  await expect(highlight).toHaveCount(0);
  await page
    .getByRole("button", { name: "Resume narration", exact: true })
    .click();
  await boundary(page, "opened");
  await expect(highlight).toHaveText("opened");
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await expect(highlight).toHaveCount(0);
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await boundary(page, "Darwin", true);
  await expect(highlight).toHaveCount(0);
  await boundary(page, "Extending");
  await expect(highlight).toHaveText("Extending");
  await page.evaluate(() => document.dispatchEvent(new Event("follow:finish")));
  await expect(highlight).toHaveCount(0);
});

test("opening the video companion clears reader narration and late boundaries stay inactive during playback", async ({
  page,
}) => {
  await page.goto(`${storyUrl}&idea=discovery-darwin-natural-selection`);
  const highlight = page.getByTestId("follow-along-active");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await boundary(page, "When");
  await expect(highlight).toHaveText("When");
  await page
    .getByRole("link", { name: "Watch this idea", exact: true })
    .click();
  await expect(highlight).toHaveCount(0);
  expect(await page.evaluate(() => speechSynthesis.speaking)).toBe(false);
  // Leaving the reader stops its speech before the separate player starts.
  // This journey does not isolate playback-lease replacement from route blur.
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await expect(highlight).toHaveCount(0);
  await boundary(page, "individuals", true);
  await expect(highlight).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
});

test("backgrounding and leaving the reader clear the highlight and require new speech", async ({
  page,
}) => {
  await page.goto(storyUrl);
  const highlight = page.getByTestId("follow-along-active");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await boundary(page, "Darwin");
  await expect(highlight).toHaveText("Darwin");
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(highlight).toHaveCount(0);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await boundary(page, "Darwin");
  await expect(highlight).toHaveText("Darwin");
  await page.getByRole("link", { name: /^Source details:/ }).click();
  await expect(page).toHaveURL(/\/source\?id=story-darwin-origin-of-species/);
  expect(await page.evaluate(() => speechSynthesis.speaking)).toBe(false);
  await page.goBack();
  await expect(page).toHaveURL(/\/story\?id=story-darwin-origin-of-species/);
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await expect(highlight).toHaveCount(0);
  await boundary(page, "opened", true);
  await expect(highlight).toHaveCount(0);
});
