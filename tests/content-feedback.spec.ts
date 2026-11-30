import { expect, test, type Page } from "@playwright/test";
import bundledIndex from "../src/domain/bundled-editorial-index.json" with { type: "json" };
import { ideas } from "../src/domain/catalog";
import { learnIdea } from "../src/domain/discovery";
import {
  addCollection,
  emptyLibrary,
  parseLibrary,
} from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

declare global {
  interface Window {
    observeContentFeedbackCopy: (text: string) => Promise<void>;
    observeContentFeedbackShare: (data: ShareData) => Promise<void>;
  }
}

// S150's first tracer crosses the real Story, report preview and LibraryStore.
// Root observed the missing-entry RED before implementation. The isolated 4176
// run then passed preview/cancel; later limit/outbound/retry cases characterize
// that implementation. Only external clipboard/share endpoints are observed;
// no application module or catalog is replaced.
test("a public correction preview pins the displayed revision, excludes private data and cancels without sending or writing", async ({
  page,
  baseURL,
}) => {
  const storyId = "story-darwin-origin-of-species";
  const idea = ideas.find(
    (item) => item.id === "discovery-darwin-domestic-pigeons",
  )!;
  const proof = bundledIndex.entries.find(
    (entry) =>
      entry.identity.packId === "noodlepip-starter" &&
      entry.identity.kind === "card" &&
      entry.identity.itemId === idea.id,
  )!;
  expect(proof.revision).toBe(1);
  expect(proof.digest).toMatch(/^[a-f0-9]{64}$/);
  const sourceUrl =
    "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1";
  const learnedAt = Date.parse("2004-02-29T13:17:19.000Z");
  const reflection = "Private reflection: ask my sister about her new job.";
  const collectionName = "Private research shelf";
  const collectionDescription = "Private description: never include this note.";
  const library = addCollection(
    learnIdea(emptyLibrary(), idea.id, learnedAt),
    collectionName,
    "private-report-fixture",
  );
  library.discovery.onboardingDone = true;
  library.discovery.storyPositions[storyId] = idea.id;
  library.discovery.storyPositionUpdatedAt[storyId] = learnedAt;
  library.reviews[0].reflection = reflection;
  library.collections[1].description = collectionDescription;
  library.collections[1].ideaIds = [idea.id];
  expect(library.version).toBe(11);
  const raw = JSON.stringify(parseLibrary(JSON.stringify(library)));
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );

  const copied: string[] = [];
  const shared: ShareData[] = [];
  const externalRequests: string[] = [];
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
  expect(baseURL).toBeTruthy();
  const appOrigin = new URL(baseURL!).origin;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.origin !== appOrigin
    ) {
      externalRequests.push(url.href);
      await route.abort();
    } else await route.continue();
  });

  await page.goto(`/story?id=${storyId}`);
  await expect(
    page.getByRole("heading", { name: idea.title, exact: true }),
  ).toBeVisible();
  // The fixture already retains this exact reading position. Establish it
  // before measuring the report's no-write contract.
  await expect
    .poll(() =>
      page.evaluate(
        ({ key, storyId }) => {
          const current = JSON.parse(localStorage.getItem(key)!);
          return current.discovery.storyPositions[storyId];
        },
        { key: storageKey, storyId },
      ),
    )
    .toBe(idea.id);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  const open = page.getByRole("button", {
    name: "Report a content issue",
    exact: true,
  });
  await expect(open).toBeVisible(); // Root's original missing-control RED.
  await open.click();
  await expect(
    page.getByRole("heading", {
      name: "Content correction report",
      exact: true,
    }),
  ).toBeVisible();
  const details = page.getByRole("textbox", {
    name: "Correction details",
    exact: true,
  });
  const correction =
    "Please clarify that selection amplifies inherited variation rather than inventing a desired trait.";
  await details.fill(correction);
  await page
    .getByRole("button", { name: "Preview correction report", exact: true })
    .click();
  const preview = page.getByRole("region", {
    name: "Correction report preview",
    exact: true,
  });
  await expect(preview).toBeVisible();
  await expect(preview).toContainText(idea.id);
  await expect(preview).toContainText(/revision["\s:]+1\b/i);
  await expect(preview).toContainText(proof.digest);
  await expect(preview).toContainText(sourceUrl);
  await expect(preview).toContainText(correction);
  const privateValues = [
    reflection,
    collectionName,
    collectionDescription,
    String(learnedAt),
    new Date(learnedAt).toISOString(),
    String(library.reviews[0].dueAt),
  ];
  for (const value of privateValues)
    await expect(preview).not.toContainText(value);
  expect(copied).toEqual([]);
  expect(shared).toEqual([]);
  expect(externalRequests).toEqual([]);

  const revisedCorrection =
    "Please keep the inherited-variation limit explicit in the pigeon example.";
  await details.fill(revisedCorrection);
  await expect(preview).toHaveCount(0);
  await page
    .getByRole("button", { name: "Preview correction report", exact: true })
    .click();
  await expect(preview).toContainText(revisedCorrection);
  await expect(preview).not.toContainText(correction);
  await expect(preview).toContainText(proof.digest);
  for (const value of privateValues)
    await expect(preview).not.toContainText(value);
  await page
    .getByRole("button", { name: "Cancel report", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Content correction report",
      exact: true,
    }),
  ).not.toBeVisible();
  await expect(open).toBeFocused();
  expect(copied).toEqual([]);
  expect(shared).toEqual([]);
  expect(externalRequests).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

async function openReport(
  page: Page,
  baseURL: string | undefined,
  refusals: { copy?: number; share?: number } = {},
) {
  const storyId = "story-darwin-origin-of-species";
  const idea = ideas.find(
    (item) => item.id === "discovery-darwin-domestic-pigeons",
  )!;
  const learnedAt = Date.parse("2004-02-29T13:17:19.000Z");
  const reflection = "Private reflection: ask my sister about her new job.";
  const collectionName = "Private research shelf";
  const description = "Private description: never include this note.";
  const library = addCollection(
    learnIdea(emptyLibrary(), idea.id, learnedAt),
    collectionName,
    "private-report-fixture",
  );
  library.discovery.onboardingDone = true;
  library.discovery.storyPositions[storyId] = idea.id;
  library.discovery.storyPositionUpdatedAt[storyId] = learnedAt;
  library.reviews[0].reflection = reflection;
  library.collections[1].description = description;
  library.collections[1].ideaIds = [idea.id];
  expect(library.version).toBe(11);
  const raw = JSON.stringify(parseLibrary(JSON.stringify(library)));
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
  const copyRequests: string[] = [];
  const shareRequests: ShareData[] = [];
  const externalRequests: string[] = [];
  let copyRefusals = refusals.copy ?? 0;
  let shareRefusals = refusals.share ?? 0;
  await page.exposeFunction("observeContentFeedbackCopy", (text: string) => {
    copyRequests.push(text);
    if (copyRefusals > 0) {
      copyRefusals--;
      throw new Error("External clipboard refused this request.");
    }
  });
  await page.exposeFunction(
    "observeContentFeedbackShare",
    (data: ShareData) => {
      shareRequests.push(data);
      if (shareRefusals > 0) {
        shareRefusals--;
        throw new Error("External share endpoint refused this request.");
      }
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
  expect(baseURL).toBeTruthy();
  const appOrigin = new URL(baseURL!).origin;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.origin !== appOrigin
    ) {
      externalRequests.push(url.href);
      await route.abort();
    } else await route.continue();
  });
  await page.goto(`/story?id=${storyId}`);
  await expect(
    page.getByRole("heading", { name: idea.title, exact: true }),
  ).toBeVisible();
  const open = page.getByRole("button", {
    name: "Report a content issue",
    exact: true,
  });
  await expect(open).toBeVisible();
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  expect(before).toBe(raw);
  await open.click();
  await expect(
    page.getByRole("heading", {
      name: "Content correction report",
      exact: true,
    }),
  ).toBeVisible();
  return {
    copyRequests,
    shareRequests,
    externalRequests,
    before,
    details: page.getByRole("textbox", {
      name: "Correction details",
      exact: true,
    }),
    previewButton: page.getByRole("button", {
      name: "Preview correction report",
      exact: true,
    }),
    preview: page.getByRole("region", {
      name: "Correction report preview",
      exact: true,
    }),
    privateValues: [
      reflection,
      collectionName,
      description,
      String(learnedAt),
      new Date(learnedAt).toISOString(),
      String(library.reviews[0].dueAt),
    ],
  };
}

test("a 4001-character correction remains complete and blocked until the reader deliberately shortens it", async ({
  page,
  baseURL,
}) => {
  const report = await openReport(page, baseURL);
  const oversized = "x".repeat(4001);
  await report.details.fill(oversized);
  await expect(report.details).toHaveValue(oversized);
  await expect(report.previewButton).toBeDisabled();
  await expect(page.getByRole("alert")).toContainText("4,000");
  await expect(report.preview).toHaveCount(0);
  expect(report.copyRequests).toEqual([]);
  expect(report.shareRequests).toEqual([]);
  const shortened = "Please make the inherited-variation limit clear.";
  await report.details.fill(shortened);
  await expect(report.previewButton).toBeEnabled();
  await report.previewButton.click();
  await expect(report.preview).toContainText(shortened);
  for (const value of report.privateValues)
    await expect(report.preview).not.toContainText(value);
  await page
    .getByRole("button", { name: "Cancel report", exact: true })
    .click();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(report.before);
  expect(report.copyRequests).toEqual([]);
  expect(report.shareRequests).toEqual([]);
  expect(report.externalRequests).toEqual([]);
});

test("explicit Copy and Share request only the exact allowlisted public report shown in the preview", async ({
  page,
  baseURL,
}) => {
  const report = await openReport(page, baseURL);
  const correction =
    "Please distinguish inherited variation from a breeder's desired result.";
  await report.details.fill(correction);
  await report.previewButton.click();
  const shown = await report.preview.innerText();
  const payload = JSON.parse(shown);
  expect(Object.keys(payload).sort()).toEqual(
    [
      "format",
      "version",
      "card",
      "reference",
      "citationUrl",
      "correction",
    ].sort(),
  );
  expect(Object.keys(payload.card).sort()).toEqual(["id", "title"]);
  expect(Object.keys(payload.reference).sort()).toEqual([
    "digest",
    "identity",
    "revision",
  ]);
  expect(Object.keys(payload.reference.identity).sort()).toEqual([
    "itemId",
    "kind",
    "packId",
  ]);
  expect(payload.card.id).toBe("discovery-darwin-domestic-pigeons");
  expect(payload.reference.revision).toBe(1);
  expect(payload.correction).toBe(correction);
  expect(report.copyRequests).toEqual([]);
  expect(report.shareRequests).toEqual([]);
  await page.getByRole("button", { name: "Copy report", exact: true }).click();
  await expect(
    page.getByText(
      "Copied the report preview text. Nothing was submitted to Noodlepip.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(report.copyRequests).toEqual([shown]);
  await expect(report.preview).toHaveText(shown);
  await page.getByRole("button", { name: "Share report", exact: true }).click();
  await expect(
    page.getByText(
      "Share request completed. Noodlepip cannot confirm delivery.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(report.shareRequests).toEqual([
    { title: "Content correction report", text: shown },
  ]);
  for (const value of report.privateValues) {
    expect(report.copyRequests[0]).not.toContain(value);
    expect(report.shareRequests[0].text).not.toContain(value);
  }
  await expect(report.preview).toHaveText(shown);
  expect(report.externalRequests).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(report.before);
  await page
    .getByRole("button", { name: "Cancel report", exact: true })
    .click();
});

test("a refused clipboard request retains the exact report and draft for an explicit retry", async ({
  page,
  baseURL,
}) => {
  const report = await openReport(page, baseURL, { copy: 1 });
  const correction =
    "Please keep the limits of the pigeon comparison explicit.";
  await report.details.fill(correction);
  await report.previewButton.click();
  const shown = await report.preview.innerText();
  await page.getByRole("button", { name: "Copy report", exact: true }).click();
  await expect(
    page.getByText(
      "Could not copy the report. Its exact preview is still here for retry.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(report.preview).toHaveText(shown);
  await expect(report.details).toHaveValue(correction);
  await expect(
    page.getByText(
      "Copied the report preview text. Nothing was submitted to Noodlepip.",
      { exact: true },
    ),
  ).toHaveCount(0);
  expect(report.copyRequests).toEqual([shown]);
  expect(report.shareRequests).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(report.before);
  await page.getByRole("button", { name: "Copy report", exact: true }).click();
  await expect(
    page.getByText(
      "Copied the report preview text. Nothing was submitted to Noodlepip.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(report.copyRequests).toEqual([shown, shown]);
  for (const value of report.privateValues) expect(shown).not.toContain(value);
  expect(report.externalRequests).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(report.before);
});

test("a rejected share request preserves the exact report and makes no delivery claim before retry", async ({
  page,
  baseURL,
}) => {
  const report = await openReport(page, baseURL, { share: 1 });
  const correction =
    "Please clarify the difference between an example and its limits.";
  await report.details.fill(correction);
  await report.previewButton.click();
  const shown = await report.preview.innerText();
  await page.getByRole("button", { name: "Share report", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Could not copy or share this report",
  );
  await expect(report.preview).toHaveText(shown);
  await expect(report.details).toHaveValue(correction);
  await expect(
    page.getByText(
      "Share request completed. Noodlepip cannot confirm delivery.",
      { exact: true },
    ),
  ).toHaveCount(0);
  expect(report.shareRequests).toEqual([
    { title: "Content correction report", text: shown },
  ]);
  expect(report.copyRequests).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(report.before);
  await page.getByRole("button", { name: "Share report", exact: true }).click();
  await expect(
    page.getByText(
      "Share request completed. Noodlepip cannot confirm delivery.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(report.shareRequests).toEqual([
    { title: "Content correction report", text: shown },
    { title: "Content correction report", text: shown },
  ]);
  for (const value of report.privateValues) expect(shown).not.toContain(value);
  expect(report.externalRequests).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(report.before);
});
