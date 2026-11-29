import { expect, test } from "@playwright/test";
import { checkForIdea } from "../src/domain/checks";
import { storageKey } from "../src/domain/storage";

const pilot = checkForIdea("discovery-darwin-domestic-pigeons")!;
const rationales = {
  b: "Separate wild ancestors miss this example's point: different domestic forms share descent, with inherited variation amplified through selection.",
  c: "Wanting a trait does not supply the variation. Selection preserves and amplifies inherited differences that occur; it does not invent any desired trait.",
};
for (const id of ["b", "c"] as const) {
  test(`pilot explains selected distractor ${id} only after submission and clears it on retry`, async ({
    page,
  }) => {
    await page.goto(
      "/story?id=story-darwin-origin-of-species&idea=discovery-darwin-domestic-pigeons",
    );
    await page
      .getByRole("button", { name: "Quick check", exact: true })
      .click();
    const before = await page.evaluate(
      (key) => localStorage.getItem(key),
      storageKey,
    );
    await expect(page.getByText(rationales[id], { exact: true })).toHaveCount(
      0,
    );
    await page
      .getByRole("button", {
        name: pilot.options.find((option) => option.id === id)!.label,
        exact: true,
      })
      .click();
    await expect(page.getByText(rationales[id], { exact: true })).toHaveCount(
      0,
    );
    await page
      .getByRole("button", { name: "Submit choice", exact: true })
      .click();
    await expect(page.getByText(rationales[id], { exact: true })).toBeVisible();
    await expect(
      page.getByText(pilot.explanation, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(rationales[id === "b" ? "c" : "b"], { exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Try check again", exact: true })
      .click();
    await expect(page.getByText(rationales[id], { exact: true })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: "Submit choice", exact: true }),
    ).toBeDisabled();
    expect(
      await page.evaluate((key) => localStorage.getItem(key), storageKey),
    ).toBe(before);
  });
}

test("a check without pilot metadata keeps the common explanation and no choice rationale", async ({
  page,
}) => {
  const check = checkForIdea("discovery-darwin-struggle-existence")!;
  await page.goto(
    "/story?id=story-darwin-origin-of-species&idea=discovery-darwin-struggle-existence",
  );
  await page.getByRole("button", { name: "Quick check", exact: true }).click();
  await page
    .getByRole("button", { name: check.options[0].label, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Submit choice", exact: true })
    .click();
  await expect(
    page.getByText(check.explanation, { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Why this choice misses", { exact: true }),
  ).toHaveCount(0);
});
