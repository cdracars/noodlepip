import { expect, test } from "@playwright/test";

test("public share URL cleaning is explicit, preserves resource parameters and resets", async ({
  page,
}) => {
  const copied: string[] = [];
  await page.exposeFunction("captureCleanedCopy", (text: string) =>
    copied.push(text),
  );
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (text: string) =>
          Reflect.get(window, "captureCleanedCopy")(text),
      },
    });
  });
  await page.goto("/source?id=story-darwin-origin-of-species");
  const before = await page.evaluate(() =>
    localStorage.getItem("microlearning.library.v1"),
  );
  const opener = page.getByRole("button", {
    name: "Share source summary",
    exact: true,
  });
  await opener.click();
  const choice = page.getByRole("checkbox", {
    name: "Omit known UTM tracking fields",
    exact: true,
  });
  await expect(choice).not.toBeChecked();
  await choice.click();
  await expect(choice).toBeChecked();
  const shown = await page
    .getByRole("textbox", { name: "Share preview text", exact: true })
    .inputValue();
  expect(shown).toContain("?itemID=F373&viewtype=text&pageseq=1");
  await page
    .getByRole("button", { name: "Copy preview text", exact: true })
    .click();
  await expect.poll(() => copied).toEqual([shown]);
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  await opener.click();
  await expect(choice).not.toBeChecked();
  expect(
    await page.evaluate(() => localStorage.getItem("microlearning.library.v1")),
  ).toBe(before);
});
