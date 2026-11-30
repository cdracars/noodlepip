import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { parsePackFile } from "../src/domain/pack-file";
import { storageKey } from "../src/domain/storage";
import {
  buildLocalPackFixture,
  cardId,
  title,
} from "./fixtures/local-content-pack";

declare global {
  interface Window {
    observeContentFeedbackCopy: (text: string) => Promise<void>;
    observeContentFeedbackShare: (data: ShareData) => Promise<void>;
  }
}

async function stored(page: Page) {
  return parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
}
async function install(page: Page, raw: string, version: string) {
  await parsePackFile(raw, "0.25.0", async (bytes) =>
    createHash("sha256").update(bytes).digest("hex"),
  );
  await page.goto("/packs");
  const picker = page.getByLabel("Choose content pack file", { exact: true });
  await expect(picker).toBeEnabled();
  await picker.setInputFiles({
    name: `original-${version}.json`,
    mimeType: "application/json",
    buffer: Buffer.from(raw),
  });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name:
        version === "1.0.0"
          ? "Install this pack"
          : "Update or verify this pack",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toContainText(
    version,
  );
}

for (const change of ["body", "context only"] as const) {
  test(`a real second-tab ${change} pack update cannot grade the first tab's open v1 recall draft`, async ({
    page,
    context,
  }, info) => {
    await page.clock.setFixedTime(new Date("2026-11-30T12:00:00.000Z"));
    const library = emptyLibrary();
    library.discovery.onboardingDone = true;
    const raw = JSON.stringify(parseLibrary(JSON.stringify(library)));
    await page.addInitScript(
      ({ key, raw }) => {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
      },
      { key: storageKey, raw },
    );
    await install(page, buildLocalPackFixture(), "1.0.0");
    await page.goto(`/pack-card?id=${encodeURIComponent(cardId)}`);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await page
      .getByTestId("pack-card-reader")
      .getByRole("button", { name: "Save idea +", exact: true })
      .click();
    await page
      .getByRole("button", { name: "+ My pocket", exact: true })
      .click();
    await expect(
      page.getByText("Saved in My pocket.", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await page
      .getByRole("button", { name: "Mark this idea learned", exact: true })
      .click();
    await expect(
      page.getByText("Learned. Recall is scheduled.", { exact: true }),
    ).toBeVisible();
    const learned = await stored(page);
    await page.clock.setFixedTime(new Date(learned.reviews[0].dueAt + 1000));
    await page.goto("/review");
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    const answer = page.getByRole("textbox", {
      name: "Your recall answer",
      exact: true,
    });
    await answer.fill(
      "Saved v1 reflection: I kept the sheet and books unchanged.",
    );
    await page
      .getByRole("button", { name: "Reveal idea", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Remembered it", exact: true })
      .click();
    await expect
      .poll(async () => (await stored(page)).reviews[0].attempts)
      .toBe(1);
    const assessed = await stored(page);
    await page.clock.setFixedTime(new Date(assessed.reviews[0].dueAt + 1000));
    await page.goto("/review");
    await expect(answer).toBeVisible();
    const draft =
      "Unsubmitted v1 draft: preserve this answer when the source changes.";
    await answer.fill(draft);
    await page
      .getByRole("button", { name: "Reveal idea", exact: true })
      .click();
    const remembered = page.getByRole("button", {
      name: "Remembered it",
      exact: true,
    });
    await expect(remembered).toBeEnabled();
    const before = await stored(page);
    const other = await context.newPage();
    const changedBody =
      "Compare a single fold with a flat sheet while keeping the sheet and books unchanged. This is revised original test-owned material, not a safety prediction.";
    await install(
      other,
      buildLocalPackFixture({
        version: "2.0.0",
        ...(change === "body"
          ? { body: changedBody }
          : { packTitle: "Revised original experiments" }),
        revision: 2,
      }),
      "2.0.0",
    );
    await page.bringToFront();
    let attempted = false;
    if (await remembered.isEnabled()) {
      try {
        await remembered.click({ timeout: 2000 });
        attempted = true;
      } catch (problem) {
        if (!(await remembered.isDisabled())) throw problem;
      }
    }
    if (attempted)
      await expect
        .poll(async () => {
          const actual = await stored(page);
          return (
            actual.reviews[0].attempts !== before.reviews[0].attempts ||
            (await page.getByRole("alert").count()) > 0
          );
        })
        .toBe(true);
    const after = await stored(page);
    const evidence = info.outputPath("actual-stale-grade-storage.json");
    await writeFile(
      evidence,
      JSON.stringify(
        { attempted, before: before.reviews[0], after: after.reviews[0] },
        null,
        2,
      ),
    );
    await info.attach("actual-stale-grade-storage", {
      contentType: "application/json",
      path: evidence,
    });
    expect(after.reviews).toEqual(before.reviews);
    expect(after.learningEvents).toEqual(before.learningEvents);
    expect(after.readIds).toEqual(before.readIds);
    await expect(answer).toHaveValue(draft);
    await expect(remembered).toBeDisabled();
    await expect(
      page.getByText(
        /This (?:idea changed or was removed|content revision changed)/,
      ),
    ).toBeVisible();
    await other.close();
    await page
      .getByRole("button", {
        name: "Continue to the next due idea",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Discard draft and continue", exact: true })
      .click();
    await expect(answer).toBeVisible();
    await answer.fill(before.reviews[0].reflection);
    await page
      .getByRole("button", { name: "Reveal idea", exact: true })
      .click();
    await expect(remembered).toBeEnabled();
    await remembered.click();
    await expect
      .poll(async () => (await stored(page)).reviews[0].attempts)
      .toBe(2);
    const revised = await stored(page);
    expect(revised.reviews[0].assessmentRevision?.revision).toBe(2);
    expect(revised.reviews[0].assessmentRevision?.digest).not.toBe(
      before.reviews[0].assessmentRevision?.digest,
    );
    expect(revised.reviews[0].reflectionRevision).toEqual(
      before.reviews[0].reflectionRevision,
    );
    expect(revised.reviews[0].reflection).toBe(before.reviews[0].reflection);
    const v2 = await parsePackFile(
      buildLocalPackFixture({
        version: "2.0.0",
        ...(change === "body"
          ? { body: changedBody }
          : { packTitle: "Revised original experiments" }),
        revision: 2,
      }),
      "0.25.0",
      async (bytes) => createHash("sha256").update(bytes).digest("hex"),
    );
    expect(revised.packVersions).toContainEqual({
      packId: "original-test",
      version: "2.0.0",
      digest: v2.releaseDigest,
    });
    expect(revised.packVersions).toEqual(
      expect.arrayContaining(before.packVersions),
    );
  });
}

test("a real second-tab update keeps the exact open correction preview and blocks outbound until explicit reopen", async ({
  page,
  context,
}) => {
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.collections[0].description = "Private collection text: never export.";
  const initial = JSON.stringify(parseLibrary(JSON.stringify(library)));
  await page.addInitScript(
    ({ key, initial }) => {
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, initial);
    },
    { key: storageKey, initial },
  );
  const copied: string[] = [];
  const shared: ShareData[] = [];
  await page.exposeFunction("observeContentFeedbackCopy", (text: string) => {
    copied.push(text);
  });
  await page.exposeFunction(
    "observeContentFeedbackShare",
    (data: ShareData) => {
      shared.push(data);
    },
  );
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (text: string) => window.observeContentFeedbackCopy(text),
      },
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: ShareData) => window.observeContentFeedbackShare(data),
    });
  });
  await install(page, buildLocalPackFixture(), "1.0.0");
  await page.goto(
    `/story?id=${encodeURIComponent("pack:original-test:story:source")}&idea=${encodeURIComponent(cardId)}`,
  );
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Report a content issue", exact: true })
    .click();
  const details = page.getByRole("textbox", {
    name: "Correction details",
    exact: true,
  });
  await details.fill("Please explain the comparison more clearly.");
  await page
    .getByRole("button", { name: "Preview correction report", exact: true })
    .click();
  const preview = page.getByRole("region", {
    name: "Correction report preview",
    exact: true,
  });
  const exactPreview = await preview.innerText();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(exactPreview).not.toContain("Private collection text");
  const other = await context.newPage();
  await install(
    other,
    buildLocalPackFixture({
      version: "2.0.0",
      body: "Compare a folded sheet with a flat sheet. Keep the books unchanged. Original revised fixture text.",
      revision: 2,
    }),
    "2.0.0",
  );
  await page.bringToFront();
  await expect(
    page.getByRole("button", { name: "Copy report", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Share report", exact: true }),
  ).toBeDisabled();
  await expect(details).toHaveValue(
    "Please explain the comparison more clearly.",
  );
  await expect(preview).toHaveText(exactPreview);
  expect(copied).toEqual([]);
  expect(shared).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await page
    .getByRole("button", { name: "Reopen current report", exact: true })
    .click();
  await expect(preview).toHaveCount(0);
  await expect(details).toHaveValue(
    "Please explain the comparison more clearly.",
  );
  await page
    .getByRole("button", { name: "Preview correction report", exact: true })
    .click();
  await expect(preview).not.toHaveText(exactPreview);
  await page.getByRole("button", { name: "Copy report", exact: true }).click();
  await expect.poll(() => copied.length).toBe(1);
  expect(copied[0]).toBe(await preview.innerText());
  expect(copied[0]).not.toContain("Private collection text");
  expect(shared).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  await other.close();
});
