import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    let speaking = false;
    let paused = false;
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
      onpause: (() => void) | null = null;
      onresume: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
    }
    let current: Utterance | null = null;
    const utterances: Utterance[] = [];
    document.addEventListener("fixture:late-speech", () => {
      const old = utterances[0];
      old?.onstart?.();
      old?.onend?.();
      old?.onerror?.({ error: "network" });
    });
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
          speaking = !paused;
          document.documentElement.dataset.spokenCount = String(
            Number(document.documentElement.dataset.spokenCount ?? 0) + 1,
          );
          if (!paused) utterance.onstart?.();
        },
        pause:
          new URL(location.href).searchParams.get("pauseFixture") === "off"
            ? undefined
            : () => {
                if (document.documentElement.dataset.failPause === "yes")
                  throw new Error("fixture pause failure");
                paused = true;
                current?.onpause?.();
              },
        resume() {
          if (document.documentElement.dataset.failResume === "yes")
            throw new Error("fixture resume failure");
          paused = false;
          current?.onresume?.();
        },
        // Deliberately matches the specification: cancel does not reset paused.
        cancel() {
          speaking = false;
          current = null;
        },
      },
    });
  });
});

test("paused narration is replaced by video and ignores late speech callbacks", async ({
  page,
}) => {
  await page.goto("/watch?id=video-selection");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await page
    .getByRole("button", { name: "Pause narration", exact: true })
    .click();
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Resume narration", exact: true }),
  ).toHaveCount(0);
  await page.evaluate(() =>
    document.dispatchEvent(new Event("fixture:late-speech")),
  );
  await expect(page.getByTestId("lesson-video")).toHaveJSProperty(
    "paused",
    false,
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => speechSynthesis.speaking || speechSynthesis.paused,
    ),
  ).toBe(false);
});

test("changing a paused card stops it and stale callbacks do not end new narration", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await page
    .getByRole("button", { name: "Pause narration", exact: true })
    .click();
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("fixture:late-speech")),
  );
  await expect(
    page.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pause narration", exact: true }),
  ).toBeEnabled();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.dataset.spokenCount),
  ).toBe("2");
});

test("unsupported pause keeps an honest stop and restart flow", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species&pauseFixture=off");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pause narration", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText(/Pause is not available for this device voice/),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Stop listening", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  expect(
    await page.evaluate(() => document.documentElement.dataset.spokenCount),
  ).toBe("2");
});

test("a failed pause or resume ends its session and permits an explicit restart", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await page.evaluate(() => {
    document.documentElement.dataset.failPause = "yes";
  });
  await page
    .getByRole("button", { name: "Pause narration", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Tap Listen to restart");
  await page.evaluate(() => {
    delete document.documentElement.dataset.failPause;
  });
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await page
    .getByRole("button", { name: "Pause narration", exact: true })
    .click();
  await page.evaluate(() => {
    document.documentElement.dataset.failResume = "yes";
  });
  await page
    .getByRole("button", { name: "Resume narration", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Tap Listen to restart");
  await page.evaluate(() => {
    delete document.documentElement.dataset.failResume;
  });
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pause narration", exact: true }),
  ).toBeEnabled();
  await expect
    .poll(() =>
      page.evaluate(() => speechSynthesis.speaking && !speechSynthesis.paused),
    )
    .toBe(true);
});

test("S162–S164 narration pauses, resumes and restarts after a paused stop", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await page
    .getByRole("button", { name: "Pause narration", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Resume narration", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.paused))
    .toBe(true);
  await page
    .getByRole("button", { name: "Resume narration", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Pause narration", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.paused))
    .toBe(false);
  expect(
    await page.evaluate(() => document.documentElement.dataset.spokenCount),
  ).toBe("1");
  await page
    .getByRole("button", { name: "Pause narration", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Stop listening", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pause narration", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => speechSynthesis.speaking && !speechSynthesis.paused),
    )
    .toBe(true);
});
