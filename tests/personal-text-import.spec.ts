import { expect, test } from "@playwright/test";
import { parseLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

// Markup in the paste is literal text: nothing may render as a heading, emphasis,
// link or element, and every line must survive the preview unchanged.
const pasted = [
  "# Not a heading",
  "- **not bold** and <em>not emphasis</em>",
  "[not a link](example-note)",
  "",
  "Second paragraph keeps its blank line.",
].join("\n");

test("pasted plain text previews literally and persists only after explicit Save", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/personal");
  const pasteButton = page.getByRole("button", {
    name: "Paste plain text",
    exact: true,
  });
  await expect(pasteButton).toBeVisible();
  const storedBeforePaste = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  await pasteButton.click();
  await page
    .getByRole("textbox", { name: "Pasted text", exact: true })
    .fill(pasted);
  // There is one body source until Preview; an editor must not be overwritten.
  await expect(
    page.getByRole("textbox", { name: "Idea body", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Preview as draft", exact: true })
    .click();

  const preview = page.getByRole("region", {
    name: "Preview of pasted text",
    exact: true,
  });
  for (const line of pasted.split("\n").filter(Boolean)) {
    await expect(preview).toContainText(line);
  }
  await expect(preview.locator("h1, strong, em, a")).toHaveCount(0);
  expect(await preview.getByText(pasted, { exact: true }).textContent()).toBe(
    pasted,
  );

  // A preview is a draft: nothing may reach stored library data yet.
  const beforeSave = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    storageKey,
  );
  expect(beforeSave).toBe(storedBeforePaste);
  expect(beforeSave ?? "").not.toContain("Not a heading");

  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("Pasted field notes");
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Recall question (optional)", exact: true })
    .fill("Where would this paste help?");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();

  await expect(page).toHaveURL(/\/personal\?id=personal-/);
  const afterSave = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    storageKey,
  );
  const saved = parseLibrary(afterSave ?? "");
  const idea = saved.personalIdeas.find(
    (item) => item.title === "Pasted field notes",
  );
  expect(idea?.body).toBe(pasted);
  expect(idea?.topic).toBe("History");
  expect(idea?.prompt).toBe("Where would this paste help?");
  expect(errors).toEqual([]);
});

test("an over-limit paste stays complete in the draft and cannot be saved", async ({
  page,
}) => {
  const long = "x".repeat(6001);
  await page.goto("/personal");
  const pasteButton = page.getByRole("button", {
    name: "Paste plain text",
    exact: true,
  });
  await expect(pasteButton).toBeVisible();
  await pasteButton.click();
  await page
    .getByRole("textbox", { name: "Pasted text", exact: true })
    .fill(long);
  await page
    .getByRole("button", { name: "Preview as draft", exact: true })
    .click();

  await expect(
    page.getByRole("button", { name: "Save idea", exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole("alert")).toContainText("6,000");
  await expect(
    page.getByRole("textbox", { name: "Idea body", exact: true }),
  ).toHaveValue(long);
  await expect(page).toHaveURL(/\/write\?import=text$/);
  const stored = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    storageKey,
  );
  expect(stored ?? "").not.toContain("x".repeat(100));
});

test("unsaved pasted text is guarded by the existing discard prompt before preview", async ({
  page,
}) => {
  await page.goto("/personal");
  const pasteButton = page.getByRole("button", {
    name: "Paste plain text",
    exact: true,
  });
  await expect(pasteButton).toBeVisible();
  await pasteButton.click();
  await page
    .getByRole("textbox", { name: "Pasted text", exact: true })
    .fill(pasted);

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Pasted text", exact: true }),
  ).toHaveValue(pasted);
  await expect(page).toHaveURL(/\/write\?import=text$/);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page).toHaveURL(/\/personal$/);
});

test("a failed imported draft save keeps the full body and retry saves once", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failImportedDraft") === "yes")
        throw new Error("Imported draft write unavailable");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto("/write?import=text");
  await page
    .getByRole("textbox", { name: "Pasted text", exact: true })
    .fill(pasted);
  await page
    .getByRole("button", { name: "Preview as draft", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("Retry imported notes");
  await page.evaluate(() => sessionStorage.setItem("failImportedDraft", "yes"));
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Imported draft write unavailable",
  );
  await expect(
    page.getByRole("textbox", { name: "Idea body", exact: true }),
  ).toHaveValue(pasted);
  await page.evaluate(() => sessionStorage.removeItem("failImportedDraft"));
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Retry imported notes", exact: true }),
  ).toBeVisible();
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  const library = parseLibrary(raw ?? "");
  const matches = library.personalIdeas.filter(
    (idea) => idea.title === "Retry imported notes",
  );
  expect(matches).toHaveLength(1);
  expect(matches[0].body).toBe(pasted);
  expect(library.readIds).toEqual([]);
});
