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

test("a missing selected voice falls back to device default with a warning, safe log and session reset", async ({
  page,
}) => {
  const warnings: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning") warnings.push(message.text());
  });
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Use Bright (en-GB)", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Current voice: Bright, en-GB/ }),
  ).toBeVisible();
  await page.evaluate(() => {
    speechSynthesis.getVoices = () => [
      {
        voiceURI: "voice-calm",
        name: "Calm",
        lang: "en-US",
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
    ];
  });
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("default");
  await expect(
    page.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByText(
      "Your selected voice is no longer available. Playing with device default.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Current voice: device default/ }),
  ).toBeVisible();
  const spokenText = await page.evaluate(
    () => document.documentElement.dataset.spokenText ?? "",
  );
  expect(spokenText.length).toBeGreaterThan(0);
  expect(
    warnings.some((entry) => /falling back to device default/i.test(entry)),
  ).toBe(true);
  expect(warnings.some((entry) => entry.includes(spokenText))).toBe(false);

  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("default");
  await expect(
    page.getByText(
      "Your selected voice is no longer available. Playing with device default.",
      { exact: true },
    ),
  ).toHaveCount(0);
});

test("story queue listening warns and falls back to device default when a saved voice disappears", async ({
  page,
}) => {
  const warnings: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning") warnings.push(message.text());
  });
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Use Bright (en-GB)", exact: true })
    .click();
  await page.evaluate(() => {
    speechSynthesis.getVoices = () => [
      {
        voiceURI: "voice-calm",
        name: "Calm",
        lang: "en-US",
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
    ];
  });
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .click();
  const player = page.getByTestId("story-mini-player");
  await expect(player).toContainText("Card 1 of 5");
  await expect(player).toContainText(
    "Your selected voice is no longer available. Playing with device default.",
  );
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("default");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Current voice: device default/ }),
  ).toBeVisible();
  const spokenText = await page.evaluate(
    () => document.documentElement.dataset.spokenText ?? "",
  );
  expect(
    warnings.some((entry) => /falling back to device default/i.test(entry)),
  ).toBe(true);
  expect(warnings.some((entry) => entry.includes(spokenText))).toBe(false);
});

test("opening the voice picker reconciles a disappeared saved voice against a nonempty list", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Use Bright (en-GB)", exact: true })
    .click();
  await page.evaluate(() => {
    speechSynthesis.getVoices = () => [
      {
        voiceURI: "voice-calm",
        name: "Calm",
        lang: "en-US",
        localService: true,
        default: true,
      } as SpeechSynthesisVoice,
    ];
  });
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await expect(
    page.getByText(
      "Your previously selected voice is no longer available. Voice was reset to device default.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Close voice picker", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Current voice: device default/ }),
  ).toBeVisible();
});

test("a delayed voice list waits for voiceschanged before deciding whether a saved voice is missing", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: /^Choose voice/ }).click();
  await page
    .getByRole("button", { name: "Use Bright (en-GB)", exact: true })
    .click();
  await page.evaluate(() => {
    const listeners = new Set<() => void>();
    let available: SpeechSynthesisVoice[] = [];
    const target = speechSynthesis as unknown as {
      getVoices: () => SpeechSynthesisVoice[];
      addEventListener: (type: string, listener: () => void) => void;
      removeEventListener: (type: string, listener: () => void) => void;
    };
    target.getVoices = () => available;
    target.addEventListener = (type, listener) => {
      if (type === "voiceschanged") listeners.add(listener);
    };
    target.removeEventListener = (type, listener) => {
      if (type === "voiceschanged") listeners.delete(listener);
    };
    document.addEventListener("fixture:voices-ready", () => {
      available = [
        {
          voiceURI: "voice-calm",
          name: "Calm",
          lang: "en-US",
          localService: true,
          default: true,
        } as SpeechSynthesisVoice,
        {
          voiceURI: "voice-bright",
          name: "Bright",
          lang: "en-GB",
          localService: false,
          default: false,
        } as SpeechSynthesisVoice,
      ];
      for (const listener of [...listeners]) listener();
    });
  });
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.dataset.spokenVoice),
  ).toBeUndefined();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("fixture:voices-ready")),
  );
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenVoice),
    )
    .toBe("voice-bright");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByText(
      "Your selected voice is no longer available. Playing with device default.",
      { exact: true },
    ),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Current voice: Bright, en-GB/ }),
  ).toBeVisible();
});

test("zero available voices remains an actionable error without silently overwriting the saved voice", async ({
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
    "No device voice was found. Check your device voice settings, then try again.",
  );
  expect(
    await page.evaluate(() => document.documentElement.dataset.spokenVoice),
  ).toBeUndefined();
  await expect(
    page.getByRole("button", { name: /Current voice: Bright, en-GB/ }),
  ).toBeVisible();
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

test("disabled speech synthesis keeps Listen disabled with an actionable explanation", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto("/story?id=story-darwin-origin-of-species");
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText("Narration is not available in this browser or device.", {
      exact: true,
    }),
  ).toBeVisible();
});
