import { expect, test } from "@playwright/test";

test("catalog-backed navigation keeps English visible names, tab semantics and routes at phone width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/explore");
  const tablist = page.getByRole("tablist");
  await expect(tablist).toHaveCount(1);
  await expect(tablist.getByRole("tab")).toHaveCount(4);
  for (const [name, route] of [
    ["For you", "/"],
    ["Explore", "/explore"],
    ["Library", "/pocket"],
    ["Review", "/review"],
  ]) {
    const tab = tablist.getByRole("tab", { name, exact: true });
    await expect(tab).toHaveText(name);
    await tab.click();
    await expect(page).toHaveURL(new RegExp(`${route === "/" ? "/" : route}$`));
    await expect(tab).toHaveAttribute("aria-selected", "true");
    const bounds = await tab.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
  }
});
