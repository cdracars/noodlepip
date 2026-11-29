import { expect, test } from "@playwright/test";
import { emptyLibrary, markRead } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

for (const mode of ["changed", "removed"] as const) {
  test(`a ${mode} idea keeps its full stale recall draft available for explicit copy and retry`, async ({
    page,
  }) => {
    const id = "personal-stale-copy";
    const initial = markRead(
      savePersonalIdea(
        emptyLibrary(),
        {
          title: "Original private thought",
          topic: "Learning",
          body: "The original text belongs to this recall answer.",
          prompt: "What was the original idea?",
        },
        id,
        1000,
        null,
      ),
      id,
    );
    const writes: string[] = [];
    await page.exposeFunction("observeStaleDraftCopy", (text: string) => {
      writes.push(text);
    });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: (text: string) => {
            if (sessionStorage.getItem("rejectDraftCopy") === "yes")
              return Promise.reject(new Error("Clipboard refused"));
            return (
              window as unknown as {
                observeStaleDraftCopy: (value: string) => Promise<void>;
              }
            ).observeStaleDraftCopy(text);
          },
        },
      });
    });
    await page.goto("/explore");
    await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
      key: storageKey,
      raw: JSON.stringify(initial),
    });
    await page.goto("/review");
    const draft =
      "  My full original answer.\nSecond line with a final space. " +
      (mode === "removed" ? "x".repeat(4100) : "");
    const answer = page.getByRole("textbox", {
      name: "Your recall answer",
      exact: true,
    });
    await answer.fill(draft);
    const changed =
      mode === "removed"
        ? emptyLibrary()
        : savePersonalIdea(
            initial,
            {
              ...initial.personalIdeas[0],
              body: "A replacement idea with different meaning.",
            },
            id,
            2000,
            initial.personalIdeas[0],
          );
    const expectedBytes = JSON.stringify(changed);
    await page.evaluate(
      ({ key, raw }) => {
        localStorage.setItem(key, raw);
        sessionStorage.setItem("rejectDraftCopy", "yes");
      },
      { key: storageKey, raw: expectedBytes },
    );
    await page
      .getByRole("button", { name: "Refresh schedule", exact: true })
      .click();
    await expect(
      page.getByText(
        "This idea changed or was removed. Your draft and the original text are still here to copy.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(answer).toHaveValue(draft);
    await page
      .getByRole("button", { name: "Copy recall draft", exact: true })
      .click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Could not copy." }),
    ).toContainText(
      "Could not copy. Select your answer above to copy it manually.",
    );
    await expect(answer).toHaveValue(draft);
    expect(writes).toEqual([]);
    expect(
      await page.evaluate((key) => localStorage.getItem(key), storageKey),
    ).toBe(expectedBytes);
    await page.evaluate(() => sessionStorage.removeItem("rejectDraftCopy"));
    await page
      .getByRole("button", { name: "Copy recall draft", exact: true })
      .click();
    await expect(
      page.getByText("Recall draft copied.", { exact: true }),
    ).toBeVisible();
    expect(writes).toEqual([draft]);
    await expect(answer).toHaveValue(draft);
    expect(
      await page.evaluate((key) => localStorage.getItem(key), storageKey),
    ).toBe(expectedBytes);
  });
}
