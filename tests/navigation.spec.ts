import { expect, test } from "@playwright/test";
import { emptyLibrary, markRead } from "../src/domain/library";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";

test("switching main destinations preserves the recall draft and Explore query", async ({
  page,
}) => {
  await page.addInitScript(
    ({ key, library }) => localStorage.setItem(key, JSON.stringify(library)),
    {
      key: storageKey,
      library: markRead(emptyLibrary(), ideas[0].id),
    },
  );
  await page.goto("/review");
  await page
    .getByRole("textbox", { name: "Your recall answer", exact: true })
    .fill("Keep this unfinished thought");
  await page.getByRole("tab", { name: "Explore", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("Darwin");
  for (let visit = 0; visit < 2; visit += 1) {
    await page.getByRole("tab", { name: "Library", exact: true }).click();
    await page.getByRole("tab", { name: "Review", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "Your recall answer", exact: true }),
    ).toHaveValue("Keep this unfinished thought");
    await page.getByRole("tab", { name: "Explore", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "Search ideas", exact: true }),
    ).toHaveValue("Darwin");
  }
});

test("main destinations stay within thumb reach and support browser back", async ({
  page,
}) => {
  await page.goto("/explore");
  const explore = page.getByRole("tab", { name: "Explore", exact: true });
  await expect(explore).toHaveAttribute("aria-selected", "true");
  const pocket = page.getByRole("tab", { name: "Library", exact: true });
  const bounds = await pocket.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.height).toBeGreaterThanOrEqual(48);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(844);
  await pocket.click();
  await expect(page).toHaveURL(/\/pocket$/);
  await expect(
    page.getByRole("heading", { name: "Your pocket.", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "Library", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Review", exact: true }).click();
  await expect(page).toHaveURL(/\/review$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/pocket$/);
  await page.getByRole("tab", { name: "For you", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", {
      name: "Something worth knowing, one card at a time.",
      exact: true,
    }),
  ).toBeVisible();
});

test("phone navigation works by keyboard at 320 pixels and leaves focused reading clear", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/explore");
  const library = page.getByRole("tab", { name: "Library", exact: true });
  await library.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/pocket$/);
  for (const name of ["For you", "Explore", "Library", "Review"]) {
    const link = page.getByRole("tab", { name, exact: true });
    const bounds = await link.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(740);
  }
  await page.goto("/story?id=story-darwin-origin-of-species");
  await expect(
    page.getByRole("tab", { name: "Library", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("link", {
      name: "Source details: On the Origin of Species",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/\/source\?id=story-darwin-origin-of-species$/);
});
