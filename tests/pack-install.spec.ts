import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import { emptyLibrary, parseLibrary } from "../src/domain/library";
import { parsePackFile } from "../src/domain/pack-file";
import {createEditorialContent} from "../src/domain/editorial-content";
import { storageKey } from "../src/domain/storage";

const title = "A tiny original bridge experiment";
const body =
  "Fold one sheet into a ridge before comparing how it spans two books. Keep the books and sheet the same so the fold is the change you are exploring. This is an original test-owned example, not an engineering safety guide.";
const payloadText = JSON.stringify({
  formatVersion: 1,
  cards: [
    {
      id: "one",
      title,
      body,
      prompt: "What did you keep the same?",
      topic: "Learning",
    },
  ],
  stories: [
    {
      id: "source",
      title: "Original local experiments",
      subtitle: "One small comparison",
      author: "Noodlepip test authors",
      kind: "original",
      sourceUrl: "",
      topic: "Learning",
      accent: "#245C4F",
      ideaIds: ["one"],
      summary:
        "Original test-owned material for exercising local installation.",
    },
  ],
  checks: [],
  media: [],
});
const raw = JSON.stringify({
  format: "noodlepip.content-pack",
  formatVersion: 1,
  manifest: {
    packId: "original-test",
    version: "1.0.0",
    title: "Original local experiments",
    description: "Original test-owned content, used only for local acceptance.",
    sizeBytes: Buffer.byteLength(payloadText),
    sha256: createHash("sha256").update(payloadText).digest("hex"),
    license: "CC0-1.0",
    cardCount: 1,
    minAppVersion: "0.25.0",
  },
  payloadText,
  language: "en",
  attribution: {
    label: "Original Noodlepip test authors; CC0-1.0 declaration",
    url: "https://example.org/original-test",
  },
  revisions: [
    { kind: "card", itemId: "one", revision: 1 },
    { kind: "story", itemId: "source", revision: 1 },
  ],
  tombstones: [],
});

test("an actual local file persists and supports reading, saving, learning and revision-pinned recall", async ({
  page,
}) => {
  // Verify the fixture itself before any browser action; no synthetic registry injection.
  const inspected=await parsePackFile(raw, "0.25.0", async (bytes) =>
    createHash("sha256").update(bytes).digest("hex"),
  );
  const sealed=await createEditorialContent(inspected.payload,inspected.manifest.packId,inspected.revisions,async bytes=>createHash("sha256").update(bytes).digest("hex"));
  const cardRevision=sealed.find(entry=>entry.identity.kind==="card")!;
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  const initial = JSON.stringify(library);
  parseLibrary(initial);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: initial },
  );
  await page.goto("/settings");
  await expect(
    page.getByRole("heading", { name: "Settings & profile", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Manage content packs", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Content packs", exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Choose content pack file", { exact: true })
    .setInputFiles({
      name: "original.noodlepip.json",
      mimeType: "application/json",
      buffer: Buffer.from(raw),
    });
  await expect(
    page.getByRole("heading", { name: "Pack preview", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(body, { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Install this pack", exact: true })
    .click();
  await expect(page.getByTestId("installed-pack-original-test")).toContainText(
    "1.0.0",
  );
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(initial);
  await page.reload();
  await expect(page.getByTestId("installed-pack-original-test")).toContainText(
    "Original local experiments",
  );
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Search ideas", exact: true })
    .fill("tiny original bridge");
  await page.getByRole("link", { name: `Read ${title}`, exact: true }).click();
  await expect(page).toHaveURL(/\/pack-card\?id=/);
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByTestId("pack-card-reader").getByText(body, { exact: true }),
  ).toBeVisible();
  const after = parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
  expect(after.readIds).toEqual([]);
  expect(after.reviews).toEqual([]);
  expect(after.learningEvents).toEqual([]);
  await page
    .getByTestId("pack-card-reader")
    .getByRole("button", { name: "Save idea +", exact: true })
    .click();
  await page.getByRole("button", { name: "+ My pocket", exact: true }).click();
  await expect(
    page.getByText("Saved in My pocket.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const saved = parseLibrary(
    await page.evaluate((key) => localStorage.getItem(key)!, storageKey),
  );
  expect(saved.collections[0].ideaIds).toEqual(["pack:original-test:card:one"]);
  expect(saved.externalCards).toEqual([
    {
      id: "pack:original-test:card:one",
      title,
      packTitle: "Original local experiments",
    },
  ]);
  expect(
    saved.packVersions.map(({ packId, version }) => ({ packId, version })),
  ).toEqual([{ packId: "original-test", version: "1.0.0" }]);
  expect(saved.readIds).toEqual([]);
  expect(saved.reviews).toEqual([]);
  const learn=page.getByRole("button",{name:"Mark this idea learned",exact:true});
  await expect(learn).toBeVisible();
  await learn.click();
  await expect(page.getByText("Learned. Recall is scheduled.",{exact:true})).toBeVisible();
  const learned=parseLibrary(await page.evaluate(key=>localStorage.getItem(key)!,storageKey));
  expect(learned.readIds).toEqual(["pack:original-test:card:one"]);
  expect(learned.learningEvents).toHaveLength(1);
  expect(learned.reviews).toHaveLength(1);
  expect(learned.reviews[0]).toMatchObject({ideaId:"pack:original-test:card:one",dueAt:learned.learningEvents[0].learnedAt+86_400_000,attempts:0,lastReviewedAt:null,reflection:"",reflectionRevision:null,assessmentRevision:null});
  const assessedAt=learned.reviews[0].dueAt+1000;
  await page.clock.setFixedTime(new Date(assessedAt));
  await page.goto("/review");
  await expect(page.getByRole("heading",{name:title,exact:true})).toBeVisible();
  await page.getByRole("textbox",{name:"Your recall answer",exact:true}).fill("I changed only the paper fold.");
  await page.getByRole("button",{name:"Reveal idea",exact:true}).click();
  await page.getByRole("button",{name:"Remembered it",exact:true}).click();
  await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).reviews[0]?.attempts,storageKey)).toBe(1);
  const assessed=parseLibrary(await page.evaluate(key=>localStorage.getItem(key)!,storageKey));
  const expectedRevision={revision:cardRevision.revision,digest:cardRevision.digest};
  expect(assessed.reviews[0]).toMatchObject({attempts:1,lastReviewedAt:assessedAt,dueAt:assessedAt+86_400_000,reflection:"I changed only the paper fold.",reflectionRevision:expectedRevision,assessmentRevision:expectedRevision});
  expect(assessed.learningEvents).toEqual(learned.learningEvents);
});
