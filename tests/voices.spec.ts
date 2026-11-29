import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    let speaking = false;
    class Utterance {
      text: string;
      constructor(text: string) {
        this.text = text;
      }
      voice: { voiceURI: string } | null = null;
      lang = "";
      rate = 1;
      onstart: (() => void) | null = null;
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: Utterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        get speaking() {
          return speaking;
        },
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
          speaking = true;
          document.documentElement.dataset.spokenVoice =
            utterance.voice?.voiceURI ?? "default";
          document.documentElement.dataset.spokenRate = String(utterance.rate);
          document.documentElement.dataset.spokenText = utterance.text;
          utterance.onstart?.();
        },
        cancel() {
          speaking = false;
        },
      },
    });
  });
});

test("a voice sample can be heard without selecting it and stops when the picker closes", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Use Bright (en-GB)", exact: true })
    .click();
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Preview Calm (en-US)", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("voice-calm");
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenText),
    )
    .toBe("Tiny ideas. Good for your noodle.");
  await expect(
    page.getByRole("button", { name: "Use Bright (en-GB)", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Stop voice preview", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Close voice picker", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(false);
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("voice-bright");
});

test("a voice sample stops when the app goes into the background", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Preview Calm (en-US)", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(false);
});

test("playback speed follows the reader across cards and can return to normal", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page.getByRole("button", { name: "1.25× speed", exact: true }).click();
  await page
    .getByRole("button", { name: "Close voice picker", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenRate),
    )
    .toBe("1.25");
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenRate),
    )
    .toBe("1.25");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page.getByRole("button", { name: "1× speed", exact: true }).click();
  await page
    .getByRole("button", { name: "Close voice picker", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenRate),
    )
    .toBe("1");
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
