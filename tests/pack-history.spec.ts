import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, newReview, parseLibrary } from "../src/domain/library";
import { parsePackFile } from "../src/domain/pack-file";
import { createEditorialContent } from "../src/domain/editorial-content";
import { storageKey } from "../src/domain/storage";
import {
  body,
  raw,
  title,
  cardId,
  buildLocalPackFixture,
} from "./fixtures/local-content-pack";

async function choose(page: Page, text: string) {
  await page.goto("/packs");
  const picker = page.getByLabel("Choose content pack file", { exact: true });
  await expect(picker).toBeEnabled();
  await picker.setInputFiles({
    name: "history.json",
    mimeType: "application/json",
    buffer: Buffer.from(text),
  });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
}

test("a real update keeps the earlier note context and rejects rollback and same-version replacement", async ({
  page,
}) => {
  const sha = async (bytes: Uint8Array) =>
    createHash("sha256").update(bytes).digest("hex");
  const file = await parsePackFile(raw, "0.25.0", sha);
  const entries = await createEditorialContent(
    file.payload,
    file.manifest.packId,
    file.revisions,
    sha,
  );
  const card = entries.find((entry) => entry.identity.kind === "card")!;
  const association = { revision: card.revision, digest: card.digest };
  const fixture = emptyLibrary();
  fixture.discovery.onboardingDone = true;
  fixture.externalCards = [
    { id: cardId, title, packTitle: file.manifest.title },
  ];
  fixture.packVersions = [
    {
      packId: file.manifest.packId,
      version: file.manifest.version,
      digest: file.releaseDigest,
    },
  ];
  fixture.collections[0].ideaIds = [cardId];
  fixture.readIds = [cardId];
  fixture.learningEvents = [
    { ideaId: cardId, learnedAt: Date.UTC(2020, 0, 1) },
  ];
  fixture.reviews = [
    {
      ...newReview(cardId),
      reflection: "My original comparison used one folded sheet.",
      reflectionRevision: association,
      assessmentRevision: association,
      attempts: 1,
      lastReviewedAt: Date.UTC(2020, 0, 2),
      dueAt: Date.UTC(2020, 0, 3),
      step: 1,
    },
  ];
  const initial = JSON.stringify(parseLibrary(JSON.stringify(fixture)));
  await page.addInitScript(
    ({ key, value }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    { key: storageKey, value: initial },
  );
  await choose(page, raw);
  await page
    .getByRole("button", { name: "Install this pack", exact: true })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toContainText(
    "1.0.0",
  );
  const nextBody =
    "Compare a flat sheet with a folded sheet, keeping both supports fixed. This revised original example names the comparison more clearly.";
  const updated = buildLocalPackFixture({
    version: "2.0.0",
    revision: 2,
    body: nextBody,
  });
  await choose(page, updated);
  await page
    .getByRole("button", { name: "Update or verify this pack", exact: true })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toContainText(
    "2.0.0",
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);
  await page.goto(`/reflection?id=${encodeURIComponent(cardId)}`);
  const original = page.getByRole("region", {
    name: "Source context for this reflection",
    exact: true,
  });
  const current = page.getByRole("region", {
    name: "Current card",
    exact: true,
  });
  await expect(
    original.getByText("Recorded card revision 1", { exact: true }),
  ).toBeVisible();
  await expect(original.getByText(body, { exact: true })).toBeVisible();
  await expect(original.getByText(nextBody, { exact: true })).toHaveCount(0);
  await expect(current.getByText(nextBody, { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Keep this reflection", exact: true })
    .click();
  await expect(
    page.getByText("Reflection kept.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);
  await choose(page, raw);
  await page
    .getByRole("button", { name: "Update or verify this pack", exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByTestId("installed-pack-original-test")).toContainText(
    "2.0.0",
  );
  await choose(
    page,
    buildLocalPackFixture({
      version: "2.0.0",
      revision: 3,
      body: "Different bytes claiming the same release.",
    }),
  );
  await page
    .getByRole("button", { name: "Update or verify this pack", exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.goto(`/pack-card?id=${encodeURIComponent(cardId)}`);
  await expect(
    page.getByTestId("pack-card-reader").getByText(nextBody, { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);
});
