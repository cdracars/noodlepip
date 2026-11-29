import { expect, test, type Page } from "@playwright/test";
import { checksForStory, type ComprehensionCheck } from "../src/domain/checks";
import { storageKey } from "../src/domain/storage";

const storyId = "story-darwin-origin-of-species";
const questions = checksForStory(storyId);

async function answer(page: Page, check: ComprehensionCheck, correct = true) {
  await expect(
    page.getByRole("heading", { name: check.prompt, exact: true }),
  ).toBeVisible();
  const choice = check.options.find((option) =>
    correct
      ? option.id === check.correctOptionId
      : option.id !== check.correctOptionId,
  )!;
  await page.getByRole("button", { name: choice.label, exact: true }).click();
  await page
    .getByRole("button", { name: "Submit choice", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: correct ? "Correct." : "Not quite.",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(check.explanation, { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Continue practice", exact: true })
    .click();
}

test("story checks requeue a miss, never auto-learn, and preserve results after a failed explicit save", async ({
  page,
  context,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (
        name === key &&
        sessionStorage.getItem("fail-practice-save") === "yes"
      )
        throw new Error("Practice storage full");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto(`/practice?id=${storyId}`);
  await expect(
    page.getByRole("button", { name: "Submit choice", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText(questions[0].explanation, { exact: true }),
  ).toHaveCount(0);
  await answer(page, questions[0], false);
  for (const question of questions.slice(1)) await answer(page, question);
  await answer(page, questions[0]);
  await expect(
    page.getByRole("heading", { name: "Story checks complete.", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "4 of 5 correct on the first try. 1 revisited after a miss.",
      { exact: true },
    ),
  ).toBeVisible();
  const source = await context.newPage();
  await source.goto(`/source?id=${storyId}`);
  await expect(
    source.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await source.close();
  await page.evaluate(() =>
    sessionStorage.setItem("fail-practice-save", "yes"),
  );
  await page
    .getByRole("button", { name: "Mark practiced cards learned", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "practice results are still here",
  );
  await expect(
    page.getByRole("button", {
      name: "Practiced cards learned ✓",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "End checks", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Confirm end checks", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Retry saving practiced learning",
      exact: true,
    }),
  ).toBeHidden();
  await page
    .getByRole("button", { name: "Keep checking", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Retry saving practiced learning",
      exact: true,
    }),
  ).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem("fail-practice-save"));
  await page
    .getByRole("button", {
      name: "Retry saving practiced learning",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Practiced cards learned ✓",
      exact: true,
    }),
  ).toBeDisabled();
  await page
    .getByRole("link", { name: "View source progress →", exact: true })
    .click();
  await expect(
    page.getByText("5 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("5 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
  await page.goto("/review");
  await expect(
    page.getByText("0 due · 0 reviewed this session", { exact: true }),
  ).toBeVisible();
});

test("ending checks confirms an unsubmitted choice and keeping checks preserves the selection", async ({
  page,
}) => {
  await page.goto(`/practice?id=${storyId}`);
  const choice = page.getByRole("button", {
    name: questions[0].options[0].label,
    exact: true,
  });
  await choice.click();
  await page.getByRole("button", { name: "End checks", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Confirm end checks", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Keep checking", exact: true })
    .click();
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "End checks", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm end checks", exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`/source\\?id=${storyId}$`));
  await expect(
    page.getByText("0 of 5 cards learned · 0 saved", { exact: true }),
  ).toBeVisible();
});

test("authored checks cold-open offline after installation without marking learning", async ({
  page,
  context,
}) => {
  await page.goto(`/practice?id=${storyId}`);
  await expect(
    page.getByRole("button", { name: "Submit choice", exact: true }),
  ).toBeDisabled();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => resolve(),
          { once: true },
        ),
      );
  });
  await context.setOffline(true);
  await page.reload();
  const correct = questions[0].options.find(
    (option) => option.id === questions[0].correctOptionId,
  )!;
  await page.getByRole("button", { name: correct.label, exact: true }).click();
  await page
    .getByRole("button", { name: "Submit choice", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Correct.", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Mark practiced cards learned",
      exact: true,
    }),
  ).toHaveCount(0);
});
