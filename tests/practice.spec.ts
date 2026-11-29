import { expect, test } from "@playwright/test";

test("optional practice hides the reading answer and protects a typed draft when ending", async ({
  page,
}) => {
  await page.goto("/story?id=story-darwin-origin-of-species");
  for (let index = 0; index < 4; index++)
    await page.getByRole("button", { name: "Next card", exact: true }).click();
  await page
    .getByRole("button", { name: "Practice this story", exact: true })
    .click();
  const answer = page.getByRole("textbox", {
    name: "Practice answer",
    exact: true,
  });
  await expect(answer).toBeVisible();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remembered", exact: true }),
  ).toHaveCount(0);
  await answer.fill("Variation exists before selection can preserve it.");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Confirm end practice", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Keep practicing", exact: true })
    .click();
  await expect(answer).toHaveValue(
    "Variation exists before selection can preserve it.",
  );
  await page.getByRole("button", { name: "End practice", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Confirm end practice", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Keep practicing", exact: true })
    .click();
  await expect(answer).toHaveValue(
    "Variation exists before selection can preserve it.",
  );
  await page
    .getByRole("button", { name: "Reveal explanation", exact: true })
    .click();
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Reveal explanation", exact: true }),
  ).toBeVisible();
  await expect(answer).toHaveValue("");
});

test("foreground listening stops when the story moves to another card", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speak(utterance: SpeechSynthesisUtterance) {
          utterance.onstart?.(new SpeechSynthesisEvent("start", { utterance }));
        },
        cancel() {},
        getVoices() {
          return [];
        },
      },
    });
  });
  await page.goto("/story?id=story-darwin-origin-of-species");
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next card", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Stop listening", exact: true }),
  ).toHaveCount(0);
});
