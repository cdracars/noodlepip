import { expect, test } from "@playwright/test";

// Same deterministic SpeechSynthesis shape as listen-controls.spec.ts, plus
// fixture events that inject the engine's existing "interrupted" error and a
// late end on the interrupted utterance. No phone or alarm event is simulated.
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
    let interrupted: Utterance | null = null;
    document.addEventListener("fixture:interrupt", () => {
      const active = current;
      if (!active) return;
      interrupted = active;
      speaking = false;
      active.onerror?.({ error: "interrupted" });
    });
    document.addEventListener("fixture:late-end", () => {
      interrupted?.onend?.();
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
          speaking = !paused;
          document.documentElement.dataset.spokenCount = String(
            Number(document.documentElement.dataset.spokenCount ?? 0) + 1,
          );
          if (!paused) utterance.onstart?.();
        },
        pause() {
          paused = true;
          current?.onpause?.();
        },
        resume() {
          paused = false;
          current?.onresume?.();
        },
        cancel() {
          speaking = false;
          current = null;
        },
      },
    });
  });
});

test("an interrupted story queue keeps its card, releases the owner, never autoplays and restarts explicitly", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page
    .getByRole("button", { name: "Listen to story", exact: true })
    .first()
    .click();
  const player = page.getByTestId("story-mini-player");
  await expect(player).toContainText(/Card 1 of \d+/);
  const cardLink = player.getByRole("link", {
    name: "Open current audio card",
  });
  const cardTitle = await cardLink.textContent();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenCount),
    )
    .toBe("1");

  await page.evaluate(() =>
    document.dispatchEvent(new Event("fixture:interrupt")),
  );
  await expect(player).toContainText(
    "Story audio stopped. Restart this card when you are ready.",
  );
  await expect(player).toContainText(/Card 1 of \d+/);
  await expect(cardLink).toHaveText(cardTitle ?? "");
  await expect(
    player.getByRole("button", { name: "Pause story audio", exact: true }),
  ).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(false);

  // A late end on the interrupted utterance must not advance or speak again.
  await page.evaluate(() =>
    document.dispatchEvent(new Event("fixture:late-end")),
  );
  await expect(player).toContainText(/Card 1 of \d+/);
  await expect(player).toContainText(
    "Story audio stopped. Restart this card when you are ready.",
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.dataset.spokenCount),
  ).toBe("1");

  // The released owner accepts explicit single-card narration.
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenCount),
    )
    .toBe("2");
  await page
    .getByRole("button", { name: "Stop listening", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();

  // Explicit restart replays the same retained card and nothing else.
  await player
    .getByRole("button", { name: "Restart audio card", exact: true })
    .click();
  await expect(
    player.getByRole("button", { name: "Pause story audio", exact: true }),
  ).toBeVisible();
  await expect(player).toContainText(/Card 1 of \d+/);
  await expect(cardLink).toHaveText(cardTitle ?? "");
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenCount),
    )
    .toBe("3");
});
