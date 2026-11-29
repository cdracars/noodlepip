import { expect, test } from "@playwright/test";

test("the active feed page and its artwork settle fully inside the pager after navigation and resize", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await page.getByRole("button", { name: "Read", exact: true }).click();
  await page.getByRole("button", { name: "Next idea", exact: true }).click();
  await expect(page.getByText("Card 2 of 5", { exact: true })).toBeVisible();
  const active = page.getByTestId("active-card");
  async function geometry() {
    return active.evaluate((card) => {
      let pager = card.parentElement;
      while (
        pager &&
        !["auto", "scroll"].includes(getComputedStyle(pager).overflowY)
      )
        pager = pager.parentElement;
      if (!pager) throw new Error("No feed pager");
      const art = card.querySelector('[aria-hidden="true"]');
      if (!art) throw new Error("No decorative card art");
      const outer = pager.getBoundingClientRect();
      const item = card.getBoundingClientRect();
      const picture = art.getBoundingClientRect();
      return {
        pageOffset: Math.abs(item.top - outer.top),
        artTop: picture.top - outer.top,
        artHeight: picture.height,
        artBottom: outer.bottom - picture.bottom,
      };
    });
  }
  await expect
    .poll(async () => (await geometry()).pageOffset)
    .toBeLessThanOrEqual(1);
  expect((await geometry()).artTop).toBeGreaterThanOrEqual(0);
  expect((await geometry()).artHeight).toBeGreaterThanOrEqual(50);
  expect((await geometry()).artBottom).toBeGreaterThanOrEqual(0);
  await page.setViewportSize({ width: 320, height: 700 });
  const unseen = await page
    .getByRole("button", { name: "Unseen only", exact: true })
    .boundingBox();
  expect(unseen).not.toBeNull();
  expect(unseen!.x + unseen!.width).toBeLessThanOrEqual(320);
  await expect
    .poll(async () => (await geometry()).pageOffset)
    .toBeLessThanOrEqual(1);
  expect((await geometry()).artTop).toBeGreaterThanOrEqual(0);
  await page.screenshot({ path: ".expo/evidence/swarm4-feed-settled.png" });
});
