import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { importBackup } from "../src/domain/backup";

// Agreed seam: real browser Write -> real Store -> Personal -> reopened Write.
test("a private idea keeps its optional source when saved and reopened", async ({
  page,
}) => {
  await page.goto("/write");
  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("Keep a field notebook");
  await page
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill("Write one observation before trying to explain it.");
  await page
    .getByRole("textbox", { name: "Recall question (optional)", exact: true })
    .fill("What comes before an explanation?");
  await page
    .getByRole("textbox", { name: "Source URL (optional)", exact: true })
    .fill("https://example.org/notebook?chapter=2#observations");
  await page
    .getByRole("textbox", { name: "Source label (optional)", exact: true })
    .fill("Field notebook guide");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();

  await expect(page).toHaveURL(/\/personal\?id=personal-/);
  const readerUrl = page.url();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Keep a field notebook", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Field notebook guide", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("https://example.org/notebook?chapter=2#observations", {
      exact: true,
    }),
  ).toBeVisible();

  await page
    .getByRole("link", { name: "Edit this idea →", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Source URL (optional)", exact: true }),
  ).toHaveValue("https://example.org/notebook?chapter=2#observations");
  await expect(
    page.getByRole("textbox", { name: "Source label (optional)", exact: true }),
  ).toHaveValue("Field notebook guide");
  await expect(
    page.getByRole("textbox", {
      name: "Recall question (optional)",
      exact: true,
    }),
  ).toHaveValue("What comes before an explanation?");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page).toHaveURL(readerUrl);
});

test("editing only a source preserves the writing version and its practiced recall", async ({
  page,
}) => {
  const firstReadAt = Date.parse("2026-11-30T12:00:00Z");
  await page.clock.setFixedTime(firstReadAt);
  await page.goto("/write");
  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("Keep observing");
  await page
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill("Notice a concrete detail before making a rule.");
  await page
    .getByRole("textbox", { name: "Source URL (optional)", exact: true })
    .fill("https://example.org/first");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(page).toHaveURL(/\/personal\?id=personal-/);
  const readerUrl = page.url();
  await page.getByRole("button", { name: "Mark as read", exact: true }).click();
  await expect(page.getByRole("button", { name: "Mark as read", exact: true })).toHaveCount(0);
  await page.clock.setFixedTime(firstReadAt + 86_400_001);
  await page.goto("/review");
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill("Start with one detail from today's walk.");
  await page.getByRole("button", { name: "Reveal idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Remembered it", exact: true })
    .click();
  await expect(
    page.getByText("0 due · 1 reviewed this session", { exact: true }),
  ).toBeVisible();
  await page.goto("/backups");
  const beforeDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export backup", exact: true })
    .click();
  const before = importBackup(
    await readFile(await (await beforeDownload).path(), "utf8"),
  ).library;
  expect(before.reviews[0].attempts).toBeGreaterThan(0);
  expect(before.reviews[0].reflection).toBe(
    "Start with one detail from today's walk.",
  );

  await page.goto(readerUrl);
  await page
    .getByRole("link", { name: "Edit this idea →", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Source URL (optional)", exact: true })
    .fill("https://example.org/revised");
  await page
    .getByRole("textbox", { name: "Source label (optional)", exact: true })
    .fill("Revised observation guide");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(page).toHaveURL(readerUrl);
  await page.reload();
  await expect(
    page.getByText("Revised observation guide", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Start with one detail from today's walk.", { exact: true }),
  ).toBeVisible();
  await page.goto("/backups");
  const afterDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export backup", exact: true })
    .click();
  const after = importBackup(
    await readFile(await (await afterDownload).path(), "utf8"),
  ).library;
  expect(after.personalIdeas[0]).toEqual({
    ...before.personalIdeas[0],
    sourceAttachment: {
      url: "https://example.org/revised",
      label: "Revised observation guide",
    },
  });
  expect(after.reviews).toEqual(before.reviews);
  expect(after.readIds).toEqual(before.readIds);
  expect(after.learningEvents).toEqual(before.learningEvents);
});

test("sharing a personal source needs a separate fresh choice each opening", async ({
  page,
}) => {
  const shares: ShareData[] = [];
  await page.exposeFunction("capturePersonalSourceShare", (data: ShareData) =>
    shares.push(data),
  );
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: ShareData) =>
        Reflect.get(window, "capturePersonalSourceShare")(data),
    });
  });
  await page.goto("/write");
  await page
    .getByRole("textbox", { name: "Idea title", exact: true })
    .fill("An observation");
  await page
    .getByRole("textbox", { name: "Idea body", exact: true })
    .fill("Look closely before explaining.");
  await page
    .getByRole("textbox", { name: "Source URL (optional)", exact: true })
    .fill("https://example.org/observations");
  await page
    .getByRole("textbox", { name: "Source label (optional)", exact: true })
    .fill("Observation guide");
  await page.getByRole("button", { name: "Save idea", exact: true }).click();
  await expect(page).toHaveURL(/\/personal\?id=personal-/);
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  const include = page.getByRole("checkbox", {
    name: "Include source",
    exact: true,
  });
  const permission = page.getByRole("checkbox", {
    name: "Allow sharing this personal idea",
    exact: true,
  });
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  const send = page.getByRole("button", {
    name: "Share this idea",
    exact: true,
  });
  await expect(include).not.toBeChecked();
  expect(await preview.inputValue()).not.toContain(
    "https://example.org/observations",
  );
  expect(await preview.inputValue()).not.toContain("Observation guide");
  await include.click();
  await expect(send).toBeDisabled();
  await expect(preview).toHaveValue(/https:\/\/example\.org\/observations/);
  const outgoing = await preview.inputValue();
  expect(outgoing).toContain("Observation guide");
  await permission.click();
  await send.click();
  await expect.poll(() => shares.length).toBe(1);
  expect(shares[0].text).toBe(outgoing);
  expect(shares[0].url).toBeUndefined();
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await expect(include).not.toBeChecked();
  await expect(permission).not.toBeChecked();
  await expect(send).toBeDisabled();
  expect(await preview.inputValue()).not.toContain(
    "https://example.org/observations",
  );
});
