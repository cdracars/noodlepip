import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";

const storyUrl = "/story?id=story-darwin-origin-of-species";
const body = ideas.find(
  (idea) => idea.id === "discovery-darwin-domestic-pigeons",
)!.body;
const toggle = (page: Page) =>
  page.getByRole("button", { name: "Spoken-word highlighting", exact: true });

async function installSpeech(page: Page) {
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
    let speaks = 0;
    let cancels = 0;
    document.addEventListener("highlight:boundary", () => {
      const word = "Darwin";
      current?.onboundary?.({
        charIndex: current.text.indexOf(word),
        charLength: word.length,
        name: "word",
      });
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
            voiceURI: "highlight-fixture",
            name: "Fixture",
            lang: "en-US",
            localService: true,
            default: true,
          },
        ],
        speak(utterance: Utterance) {
          current = utterance;
          document.documentElement.dataset.highlightSpeaks = String(++speaks);
          utterance.onstart?.();
        },
        cancel() {
          current = null;
          document.documentElement.dataset.highlightCancels = String(++cancels);
        },
        pause() {
          paused = true;
        },
        resume() {
          paused = false;
        },
      },
    });
  });
}

test("a failed highlighting change keeps the old choice and bytes, then retry persists across reload", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("highlightFail") === "yes")
        throw new Error("Fixture storage full");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto("/settings");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await page.evaluate(() => sessionStorage.setItem("highlightFail", "yes"));
  await toggle(page).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Could not save spoken-word highlighting" }),
  ).toBeVisible();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page.evaluate(() => sessionStorage.removeItem("highlightFail"));
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.version).toBe(11);
  expect(saved.preferences.followAlongHighlight).toBe(false);
  expect(saved.readIds).toEqual([]);
  expect(saved.reviews).toEqual([]);
  expect(saved.learningEvents).toEqual([]);
});

test("disabled highlighting keeps the full selectable prose and speech, and enabling restores future reported words", async ({
  page,
}) => {
  await installSpeech(page);
  await page.goto("/settings");
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  await page.goto(storyUrl);
  const prose = page.getByTestId("follow-along-text");
  await expect(prose).toHaveText(body);
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("highlight:boundary")),
  );
  await expect(page.getByTestId("follow-along-active")).toHaveCount(0);
  expect(await page.evaluate(() => window.speechSynthesis.speaking)).toBe(true);
  expect(
    await prose.evaluate((element) => {
      const selection = window.getSelection();
      selection?.selectAllChildren(element);
      return selection?.toString();
    }),
  ).toBe(body);
  await page.goto("/settings");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  await page.goto(storyUrl);
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("highlight:boundary")),
  );
  await expect(page.getByTestId("follow-along-active")).toHaveText("Darwin");
  await expect(page.getByTestId("follow-along-text")).toHaveText(body);
});

test("changing highlighting while a story queue plays neither stops nor restarts speech or creates learning", async ({
  page,
}) => {
  await installSpeech(page);
  await page.goto(storyUrl);
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  await expect(page.getByTestId("story-mini-player")).toBeVisible();
  await page.getByRole("link", { name: /Back to feed/ }).click();
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(toggle(page)).toBeEnabled();
  const engineBefore = await page.evaluate(() => ({
    speaks: document.documentElement.dataset.highlightSpeaks,
    cancels: document.documentElement.dataset.highlightCancels,
  }));
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => window.speechSynthesis.speaking)).toBe(true);
  expect(
    await page.evaluate(() => ({
      speaks: document.documentElement.dataset.highlightSpeaks,
      cancels: document.documentElement.dataset.highlightCancels,
    })),
  ).toEqual(engineBefore);
  await page
    .getByRole("link", { name: "Open current audio card", exact: true })
    .click();
  await expect(page.getByTestId("follow-along-text")).toHaveText(body);
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.preferences.followAlongHighlight).toBe(false);
  expect(saved.readIds).toEqual([]);
  expect(saved.reviews).toEqual([]);
  expect(saved.learningEvents).toEqual([]);
});
