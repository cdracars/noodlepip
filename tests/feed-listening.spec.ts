import { expect, test } from "@playwright/test";

test("feed listening reads the current idea and stops on navigation", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let speaking = false;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        get speaking() {
          return speaking;
        },
        speak(utterance: SpeechSynthesisUtterance) {
          speaking = true;
          document.documentElement.dataset.spokenText = utterance.text;
          utterance.onstart?.(new SpeechSynthesisEvent("start", { utterance }));
        },
        cancel() {
          speaking = false;
        },
        getVoices() {
          return [];
        },
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  const listen = page.getByRole("button", { name: "Listen", exact: true });
  await listen.click();
  await expect(
    page.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(true);
  const firstTitle = await page
    .getByTestId("active-card")
    .getByRole("heading")
    .first()
    .innerText();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenText),
    )
    .toContain(firstTitle);
  await page.getByRole("button", { name: "Next idea", exact: true }).click();
  await expect(listen).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(false);
  await listen.click();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(true);
  const nextTitle = await page
    .getByTestId("active-card")
    .getByRole("heading")
    .first()
    .innerText();
  expect(nextTitle).not.toBe(firstTitle);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.spokenText),
    )
    .toContain(nextTitle);
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Search ideas", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(false);
});
