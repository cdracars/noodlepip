import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    class Utterance {
      text: string;
      constructor(text: string) {
        this.text = text;
      }
      voice: { voiceURI: string } | null = null;
      lang = "";
      onstart: (() => void) | null = null;
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: Utterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [
          {
            voiceURI: "voice-calm",
            name: "Calm",
            lang: "en-US",
            localService: true,
            default: true,
          },
          {
            voiceURI: "voice-bright",
            name: "Bright",
            lang: "en-GB",
            localService: false,
            default: false,
          },
        ],
        speak(utterance: Utterance) {
          document.documentElement.dataset.spokenVoice =
            utterance.voice?.voiceURI ?? "default";
          utterance.onstart?.();
        },
        cancel() {},
      },
    });
  });
});

test("a reader can choose a voice and use it on subsequent cards", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Use Bright (en-GB)", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("voice-bright");
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("voice-bright");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Use device default", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("default");
});

test("a missing selected voice is reported instead of silently playing a different voice", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Use Bright (en-GB)", exact: true })
    .click();
  await page.evaluate(() => {
    speechSynthesis.getVoices = () => [];
  });
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "That voice is no longer available. Choose another voice or device default.",
  );
  expect(
    await page.evaluate(() => document.documentElement.dataset.spokenVoice),
  ).toBeUndefined();
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await expect(
    page.getByText("No selectable voices were reported.", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Use device default", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("default");
});
