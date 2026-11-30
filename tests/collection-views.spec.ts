import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, markRead } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";
import { findStory } from "../src/domain/stories";

async function seed(page: Page) {
  let library = emptyLibrary();
  for (const [id, title] of [
    ["personal-zulu", "Zulu"],
    ["personal-alpha", "Alpha"],
    ["personal-bravo", "Bravo"],
  ]) {
    library = savePersonalIdea(
      library,
      {
        title,
        topic: "Learning",
        body: "A private example for arranging saved ideas.",
        prompt: "What would you try?",
      },
      id,
      1000,
      null,
    );
  }
  library = markRead(library, "personal-alpha");
  library.collections.push({
    id: "empty",
    name: "Empty",
    description: "",
    ideaIds: [],
  });
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/pocket");
  await expect(page.getByTestId("saved-ideas").getByRole("link")).toHaveCount(
    3,
  );
  return JSON.stringify(library);
}

test("S043 title view preserves the manually saved order and library bytes", async ({
  page,
}) => {
  const before = await seed(page);
  const links = page.getByTestId("saved-ideas").getByRole("link");
  await expect
    .poll(() =>
      links.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("aria-label")),
      ),
    )
    .toEqual(["Read Zulu", "Read Alpha", "Read Bravo"]);
  await page
    .getByRole("button", { name: "Sort by title", exact: true })
    .click();
  await expect
    .poll(() =>
      links.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("aria-label")),
      ),
    )
    .toEqual(["Read Alpha", "Read Bravo", "Read Zulu"]);
  await expect(
    page.getByRole("button", { name: "Move earlier: Bravo", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Manual order", exact: true }).click();
  await expect
    .poll(() =>
      links.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("aria-label")),
      ),
    )
    .toEqual(["Read Zulu", "Read Alpha", "Read Bravo"]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("S045 collection progress counts explicit learning and handles empty collections", async ({
  page,
}) => {
  const before = await seed(page);
  await expect(
    page.getByText("1 of 3 saved ideas learned", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Empty · 0", exact: true }).click();
  await expect(
    page.getByText("0 of 0 saved ideas learned", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("S047 learned filters keep bulk selection honest and never change saves", async ({
  page,
}) => {
  const before = await seed(page);
  await page.getByRole("button", { name: "Select ideas", exact: true }).click();
  await page.getByRole("button", { name: "Select Alpha", exact: true }).click();
  await page
    .getByRole("button", { name: "Not learned saved ideas", exact: true })
    .click();
  const links = page.getByTestId("saved-ideas").getByRole("link");
  await expect
    .poll(() =>
      links.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("aria-label")),
      ),
    )
    .toEqual(["Read Zulu", "Read Bravo"]);
  await expect(
    page.getByText("1 selected (1 outside current filters)", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Move earlier: Bravo", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Learned saved ideas", exact: true })
    .click();
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute("aria-label", "Read Alpha");
  await page
    .getByRole("button", { name: "All saved ideas", exact: true })
    .click();
  await expect
    .poll(() =>
      links.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("aria-label")),
      ),
    )
    .toEqual(["Read Zulu", "Read Alpha", "Read Bravo"]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("S046 next saved idea follows manual order despite a sorted view", async ({
  page,
}) => {
  const before = await seed(page);
  await page
    .getByRole("button", { name: "Sort by title", exact: true })
    .click();
  await page
    .getByRole("link", {
      name: "Read next unlearned saved idea: Zulu",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/\/personal\?id=personal-zulu$/);
  await expect(
    page.getByRole("heading", { name: "Zulu", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("S046 a fully learned collection labels its exact public revisit honestly", async ({
  page,
}) => {
  const story = findStory("story-darwin-origin-of-species")!;
  let library = emptyLibrary();
  library.collections[0].ideaIds = [story.ideaIds[2], story.ideaIds[0]];
  for (const id of library.collections[0].ideaIds)
    library = markRead(library, id);
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/pocket");
  const revisit = page.getByRole("link", {
    name: /^Revisit first saved idea:/,
  });
  await expect(revisit).toHaveAttribute(
    "href",
    new RegExp(`idea=${story.ideaIds[2]}`),
  );
  await expect(
    page.getByRole("link", { name: /^Read next unlearned saved idea:/ }),
  ).toHaveCount(0);
  await revisit.click();
  await expect(page).toHaveURL(new RegExp(`idea=${story.ideaIds[2]}`));
  await expect(page.getByText("Card 3 of 5", { exact: true })).toBeVisible();
});
