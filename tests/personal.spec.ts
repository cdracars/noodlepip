import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { importBackup } from "../src/domain/backup";
import { emptyLibrary, markRead, parseLibrary } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

test("personal writing and static query readers work after an offline cold launch", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByText("Available offline on this device", { exact: true }),
  ).toBeVisible({ timeout: 15_000 });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.goto("/write");
  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("A thought without a signal");
  await page
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill("Keep a paper map in the bag when the route matters.");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(page).toHaveURL(/\/personal\?id=personal-/);
  const url = page.url();
  await page.goto("/personal");
  await page.goto(url);
  await expect(
    page.getByRole("heading", {
      name: "A thought without a signal",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Keep a paper map in the bag when the route matters.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("overlong pasted ideas remain complete and cancelling requires an explicit discard", async ({
  page,
}) => {
  await page.goto("/write");
  const body = "x".repeat(6001);
  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("Keep the entire paste");
  await page
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill(body);
  await expect(
    page.getByRole("button", { name: "Save idea", exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole("alert")).toContainText("6,000");
  await expect(
    page.getByRole("textbox", { name: "Idea body", exact: true }),
  ).toHaveValue(body);
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Idea body", exact: true }),
  ).toHaveValue(body);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page).toHaveURL(/\/personal$/);
});

test("write, find, collect, review and edit a personal idea across page refreshes", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/explore");
  await page.clock.install({ time: new Date("2026-11-28T12:00:00Z") });
  await page
    .getByRole("link", { name: "Write an idea +", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("My umbrella rule");
  await page
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill(
      "Put the umbrella beside the door when rain is forecast. Make the next useful action easy to notice.",
    );
  await page
    .getByRole("textbox", { name: "Recall question (optional)", exact: true })
    .fill("Where should the umbrella wait?");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(page).toHaveURL(/\/personal\?id=personal-/);
  const readerUrl = page.url();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "My umbrella rule", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark as read", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Read ✓", exact: true }),
  ).toBeDisabled();
  await page.goto("/explore");
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("umbrella");
  await expect(
    page.getByRole("link", { name: "Read My umbrella rule", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("1 little idea · No rush", { exact: true }),
  ).toBeVisible();
  await page.goto("/pocket");
  await expect(
    page.getByRole("link", { name: "Read My umbrella rule", exact: true }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-11-29T12:01:00Z"));
  await page.goto("/review");
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill("Leave it beside the door.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await expect(
    page.getByText("Where should the umbrella wait?", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(
    page.getByText("0 due · 1 reviewed this session", { exact: true }),
  ).toBeVisible();
  await page.goto(readerUrl);
  await page
    .getByRole("link", { name: "Edit this idea →", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill(
      "Keep a spare umbrella in the bag. A backup helps when the forecast changes.",
    );
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(page).toHaveURL(readerUrl);
  await page.reload();
  await expect(
    page.getByText(
      "Keep a spare umbrella in the bag. A backup helps when the forecast changes.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText("Leave it beside the door.", { exact: true }),
  ).toBeVisible();
  await page.goto("/backups");
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export backup", exact: true })
    .click();
  const download = await pending;
  const exported = importBackup(
    await readFile(await download.path(), "utf8"),
  ).library;
  expect(exported.personalIdeas).toHaveLength(1);
  expect(exported.personalIdeas[0].body).toContain("spare umbrella");
  expect(exported.reviews[0].dueAt).toBe(0);
  await page.goto(readerUrl);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/personal-reader-phone.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});

test("a failed personal idea save keeps the full draft for retry", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && sessionStorage.getItem("failPersonalWrite") === "yes")
        throw new Error("Personal write unavailable");
      original.call(this, name, value);
    };
  }, storageKey);
  await page.goto("/write");
  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("Do not lose this thought");
  await page
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill("A complete draft survives a failed storage write.");
  await page.evaluate(() => sessionStorage.setItem("failPersonalWrite", "yes"));
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Personal write unavailable",
  );
  await expect(
    page.getByRole("textbox", { name: "Idea body", exact: true }),
  ).toHaveValue("A complete draft survives a failed storage write.");
  await page.evaluate(() => sessionStorage.removeItem("failPersonalWrite"));
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Do not lose this thought",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("A complete draft survives a failed storage write.", {
      exact: true,
    }),
  ).toBeVisible();
});

test("a changed personal idea cannot consume a recall draft for its old text", async ({
  page,
}) => {
  const id = "personal-recall-test";
  const initial = markRead(
    savePersonalIdea(
      emptyLibrary(),
      {
        title: "The original thought",
        body: "Original text to remember.",
        prompt: "What did the original thought say?",
        topic: "Learning",
      },
      id,
      1000,
      null,
    ),
    id,
  );
  await page.goto("/explore");
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(initial),
  });
  await page.goto("/review");
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill("My answer belongs to the original text.");
  const changed = savePersonalIdea(
    initial,
    {
      ...initial.personalIdeas[0],
      body: "Replacement text that needs a fresh review.",
    },
    id,
    2000,
    initial.personalIdeas[0],
  );
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(changed),
  });
  await page
    .getByRole("button", { name: "Refresh schedule", exact: true })
    .click();
  await expect(
    page.getByText(/This idea changed or was removed/),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your recall answer", exact: true }),
  ).toHaveValue("My answer belongs to the original text.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await expect(
    page.getByText("Original text to remember.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remembered it", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Continue to the next due idea", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Discard draft and continue", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Your recall answer", exact: true }),
  ).toHaveValue("");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await expect(
    page.getByText("Replacement text that needs a fresh review.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remembered it", exact: true }),
  ).toBeEnabled();
  const stored = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(parseLibrary(stored!).reviews[0].attempts).toBe(0);
});
