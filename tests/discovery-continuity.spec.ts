import { expect, test } from "@playwright/test";
import { exportBackup } from "../src/domain/backup";
import { emptyLibrary } from "../src/domain/library";
import { setInterests } from "../src/domain/discovery";
import { ideas } from "../src/domain/catalog";

test("resetting recommendations reopens setup in the mounted feed without reloading", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await expect(page.getByTestId("active-card")).toBeVisible();
  await page.getByRole("button", { name: "Next idea", exact: true }).click();
  await expect(
    page.getByText("Card 2 of 5", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page
    .getByRole("button", { name: "Reset recommendations", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm reset recommendations", exact: true })
    .click();
  await expect(
    page.getByText(
      "Recommendations reset. Your collections, private writing and review schedules were kept.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.getByRole("link", { name: "← Back to feed", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Skip for now", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("active-card")).toHaveCount(0);
});

test("a restored completed setup rebuilds the mounted feed instead of replaying its old queue", async ({
  page,
}) => {
  const target = ideas.find(
    (idea) => idea.id === "discovery-snow-grand-experiment",
  )!;
  const incoming = setInterests(emptyLibrary(), ["History"]);
  incoming.discovery.dismissedIds = ideas
    .filter((idea) => idea.id !== target.id)
    .map((idea) => idea.id);
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await expect(page.getByTestId("active-card")).toBeVisible();
  await page.getByRole("tab", { name: "Library", exact: true }).click();
  await page
    .getByRole("link", { name: "Manage backups →", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Paste backup JSON", exact: true })
    .fill(exportBackup(incoming));
  await page
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(
    page.getByText(
      "Library restored. Your previous library is available in Recovery below.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Back to your pocket →", exact: true })
    .click();
  await page.getByRole("tab", { name: "For you", exact: true }).click();
  await expect(
    page
      .getByTestId("active-card")
      .getByRole("heading", { name: target.title, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Card 1 of 1", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
});

test("replacing the library restarts a mounted feed from the restored baseline", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await expect(page.getByTestId("active-card")).toBeVisible();
  await page.getByRole("tab", { name: "Library", exact: true }).click();
  await page
    .getByRole("link", { name: "Manage backups →", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Paste backup JSON", exact: true })
    .fill(exportBackup(emptyLibrary()));
  await page
    .getByRole("button", { name: "Preview backup", exact: true })
    .click();
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm replacement", exact: true })
    .click();
  await expect(
    page.getByText(
      "Library restored. Your previous library is available in Recovery below.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Back to your pocket →", exact: true })
    .click();
  await page.getByRole("tab", { name: "For you", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Skip for now", exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("active-card")).toHaveCount(0);
});
