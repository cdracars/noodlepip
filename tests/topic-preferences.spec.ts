import { expect, test } from "@playwright/test";

test("topic visibility is explicit, persisted, and can be restored without changing learning", async ({
  page,
}) => {
  await page.goto("/settings");
  const topic = page.getByRole("button", { name: "Hide Science", exact: true });
  await topic.click();
  await page
    .getByRole("button", { name: "Save hidden topics", exact: true })
    .click();
  await expect(
    page.getByText("Topic visibility saved. Refresh the feed to apply it.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(topic).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Show all topics", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save hidden topics", exact: true })
    .click();
  await page.reload();
  await expect(topic).toHaveAttribute("aria-pressed", "false");
  await page
    .getByRole("link", { name: "Today and learning history", exact: true })
    .click();
  await expect(page).toHaveURL(/\/today$/);
});

test("a failed topic-preference write keeps its draft for an explicit retry", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (
        key === "microlearning.library.v1" &&
        sessionStorage.getItem("fail-topic-save") === "yes"
      )
        throw new Error("Topic write failed");
      write.call(this, key, value);
    };
  });
  await page.goto("/settings");
  await page.getByRole("button", { name: "Hide Science", exact: true }).click();
  await page.evaluate(() => sessionStorage.setItem("fail-topic-save", "yes"));
  await page
    .getByRole("button", { name: "Save hidden topics", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Your selection is still here",
  );
  await expect(
    page.getByRole("button", { name: "Hide Science", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => sessionStorage.removeItem("fail-topic-save"));
  await page
    .getByRole("button", { name: "Retry topic preferences", exact: true })
    .click();
  await expect(
    page.getByText("Topic visibility saved. Refresh the feed to apply it.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Hide Science", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
