import { expect, test } from "@playwright/test";
import { ideas, starterIdeas } from "../src/domain/catalog";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

// Agreed seam: real Settings -> persisted reload -> Today -> real reader.
// Production queue: unlearned eligible buildFeed({ format: "read", seed: 0 })
// order, without a second ranking policy. This tracer does not import it.
// Over-budget prose is exercised at the public pure budgeting seam because
// current bundled card bodies all fit the smallest approved reading budget.
test("a saved estimated-minute plan offers a deliberate Read queue while the independent learning goal stays intact", async ({
  page,
}) => {
  // Six original essays each have fewer than 200 body words. The approved
  // one-minute minimum means five fit; this is independent of ranking order.
  const candidates = starterIdeas.slice(0, 6);
  const candidateIds = new Set(candidates.map((idea) => idea.id));
  const library = emptyLibrary();
  library.preferences.dailyGoal = 3;
  library.discovery.onboardingDone = true;
  library.discovery.dismissedIds = ideas
    .filter((idea) => !candidateIds.has(idea.id))
    .map((idea) => idea.id);
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, bytes }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, bytes);
    },
    { key: storageKey, bytes: raw },
  );

  await page.goto("/settings");
  await expect(
    page.getByRole("heading", { name: "Settings & profile", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Plan by ideas", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Plan by estimated minutes", exact: true })
    .click();
  for (const minutes of [5, 10, 15]) {
    await expect(
      page.getByRole("button", {
        name: `Reading budget: ${minutes} minutes`,
        exact: true,
      }),
    ).toBeVisible();
  }
  await page
    .getByRole("button", { name: "Reading budget: 5 minutes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save reading plan", exact: true })
    .click();
  await expect(
    page.getByText("Reading plan saved.", { exact: true }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Plan by estimated minutes",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", {
      name: "Reading budget: 5 minutes",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("link", { name: "Today and learning history", exact: true })
    .click();

  await expect(
    page.getByRole("heading", { name: "Read queue", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Estimated reading plan: about 5 minutes", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/200 body words per minute/)).toBeVisible();
  await expect(
    page.getByText(/excludes video and lab duration/i),
  ).toBeVisible();
  await expect(page.getByText("Goal: 3 ideas", { exact: true })).toBeVisible();
  await expect(
    page.getByText("0 learned today", { exact: true }),
  ).toBeVisible();

  const queueLinks = page.getByRole("link", { name: /^Read planned idea: / });
  await expect(queueLinks).toHaveCount(5);
  const names = await queueLinks.evaluateAll((links) =>
    links.map((link) => link.getAttribute("aria-label")),
  );
  expect(new Set(names).size).toBe(5);
  for (const name of names) {
    expect(
      candidates.some((idea) => name === `Read planned idea: ${idea.title}`),
    ).toBe(true);
  }
  // Preparing the plan does not navigate. Only a deliberate Read opens a card.
  await expect(page).toHaveURL(/\/today$/);
  const firstName = await queueLinks.first().getAttribute("aria-label");
  const selected = candidates.find(
    (idea) => firstName === `Read planned idea: ${idea.title}`,
  );
  expect(selected).toBeDefined();
  await queueLinks.first().click();
  await expect
    .poll(() => {
      const target = new URL(page.url());
      return target.pathname.startsWith("/idea/")
        ? target.pathname.split("/").at(-1)
        : target.searchParams.get("idea");
    })
    .toBe(selected!.id);
  await expect(
    page.getByRole("heading", { name: selected!.title, exact: true }),
  ).toBeVisible();
  await expect(page.getByText(selected!.body, { exact: true })).toBeVisible();

  await page.goto("/today");
  await expect(
    page.getByText("0 learned today", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Goal: 3 ideas", { exact: true })).toBeVisible();
});

test("a failed reading-plan save retains the choice and the saved Today plan changes only after retry", async ({
  page,
  context,
}) => {
  const library = emptyLibrary();
  library.preferences.dailyGoal = 3;
  library.discovery.onboardingDone = true;
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, bytes }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, bytes);
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (
          name === key &&
          sessionStorage.getItem("fail-reading-plan") === "yes"
        )
          throw new Error("Reading-plan storage unavailable");
        original.call(this, name, value);
      };
    },
    { key: storageKey, bytes: raw },
  );
  await page.goto("/settings");
  await page
    .getByRole("button", { name: "Plan by estimated minutes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Reading budget: 10 minutes", exact: true })
    .click();
  await page.evaluate(() => sessionStorage.setItem("fail-reading-plan", "yes"));
  await page
    .getByRole("button", { name: "Save reading plan", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Your choices are still here",
  );
  await expect(
    page.getByText("Reading plan saved.", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Reading budget: 10 minutes",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");

  // Observe the saved state through a second real app instance, preserving the
  // original editor and its draft. No storage readback substitutes for Today.
  const observer = await context.newPage();
  await observer.goto("/today");
  await expect(
    observer.getByRole("heading", { name: "0 learned today", exact: true }),
  ).toBeVisible();
  await expect(
    observer.getByRole("heading", { name: "Read queue", exact: true }),
  ).toHaveCount(0);
  await expect(
    observer.getByText("Goal: 3 ideas", { exact: true }),
  ).toBeVisible();

  await page.evaluate(() => sessionStorage.removeItem("fail-reading-plan"));
  await page
    .getByRole("button", { name: "Retry reading plan save", exact: true })
    .click();
  await expect(
    page.getByText("Reading plan saved.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Plan by estimated minutes",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", {
      name: "Reading budget: 10 minutes",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await observer.reload();
  await expect(
    observer.getByText("Estimated reading plan: about 10 minutes", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    observer.getByText("0 learned today", { exact: true }),
  ).toBeVisible();
  await expect(
    observer.getByText("Goal: 3 ideas", { exact: true }),
  ).toBeVisible();
  await observer.close();
});
