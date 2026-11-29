import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { learnIdea } from "../src/domain/discovery";
import {
  emptyLibrary,
  markRead,
  parseLibrary,
  type Library,
} from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

// Tracer: preview, explicit save and cancel for the public learning-history report.
// Expected to stay RED until src/app/today.tsx gains the labels below.
test.use({ timezoneId: "America/New_York" });
const fixedNow = new Date("2024-03-15T12:00:00-04:00").getTime();
const privateTitle = "Private export secret title";
const privateId = "personal-export-secret";
const expectedFile = "noodlepip-learning-report-2024-03-10-to-2024-03-10.json";

function seededLibrary(): Library {
  const at = new Date("2024-03-10T10:00:00-04:00").getTime();
  let library = learnIdea(emptyLibrary(), ideas[0].id, at);
  library = markRead(library, ideas[1].id); // legacy undated read
  library = savePersonalIdea(
    library,
    {
      title: privateTitle,
      topic: "Learning",
      body: "Private body text that must stay local.",
      prompt: "Private prompt?",
    },
    privateId,
    at,
    null,
  );
  library = learnIdea(library, privateId, at);
  return {
    ...library,
    reviews: library.reviews.map((review) =>
      review.ideaId === ideas[0].id
        ? { ...review, reflection: "Private reflection text." }
        : review,
    ),
  };
}

async function openToday(page: Page, library: Library) {
  parseLibrary(JSON.stringify(library));
  await page.clock.install({ time: fixedNow });
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/today");
  await expect(
    page.getByRole("heading", { name: "A little, every day.", exact: true }),
  ).toBeVisible();
}

function stored(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), storageKey);
}

async function openExportRange(page: Page, start: string, end: string) {
  await page
    .getByRole("button", { name: "Export learning history", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Export start date", exact: true })
    .fill(start);
  await page
    .getByRole("textbox", { name: "Export end date", exact: true })
    .fill(end);
  await page
    .getByRole("button", { name: "Preview export", exact: true })
    .click();
}

test("preview shows the exact public JSON, range, timezone and exclusions before a file is saved", async ({
  page,
}) => {
  const library = seededLibrary();
  await openToday(page, library);
  const before = await stored(page);

  await openExportRange(page, "2024-03-10", "2024-03-10");

  await expect(
    page.getByRole("heading", { name: "Export preview", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("2024-03-10 through 2024-03-10, inclusive", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Timezone: America/New_York", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "This is a read-only learning report, not an importable backup. It cannot restore your library.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Private ideas, their identifiers, titles, text and reflections are excluded.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Undated legacy reads are excluded; no date is invented for them.",
      { exact: true },
    ),
  ).toBeVisible();

  const json = await page
    .getByRole("region", { name: "Export preview JSON", exact: true })
    .innerText();
  const parsed = JSON.parse(json) as Record<string, unknown>;
  expect(Object.keys(parsed)).toEqual([
    "version",
    "range",
    "timeZone",
    "ideas",
  ]);
  expect(parsed.ideas).toEqual([
    {
      ideaId: ideas[0].id,
      title: ideas[0].title,
      learnedAt: new Date("2024-03-10T10:00:00-04:00").getTime(),
    },
  ]);
  for (const secret of [
    privateId,
    privateTitle,
    "Private body text",
    "Private prompt?",
    "Private reflection text.",
  ])
    expect(json).not.toContain(secret);

  expect(await stored(page)).toBe(before);
});

test("saving the previewed report downloads exactly the previewed JSON and claims only a requested download", async ({
  page,
}) => {
  const library = seededLibrary();
  await openToday(page, library);
  await openExportRange(page, "2024-03-10", "2024-03-10");
  const preview = await page
    .getByRole("region", { name: "Export preview JSON", exact: true })
    .innerText();

  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Save report file", exact: true })
    .click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe(expectedFile);
  const path = await download.path();
  expect(path).not.toBeNull();
  expect(readFileSync(path!, "utf8")).toBe(preview);
  await expect(page.getByText(/download requested/i)).toBeVisible();
  await expect(page.getByText(/^Backup download requested/i)).toHaveCount(0);
  await page
    .getByRole("button", { name: "Cancel export", exact: true })
    .click();
  await expect(
    page.getByText("Export preview closed.", { exact: true }),
  ).toBeVisible();
});

test("cancelling the preview creates no file and makes no success claim", async ({
  page,
}) => {
  const library = seededLibrary();
  await openToday(page, library);
  const before = await stored(page);
  let downloads = 0;
  page.on("download", () => {
    downloads += 1;
  });

  await openExportRange(page, "2024-03-10", "2024-03-10");
  await page
    .getByRole("button", { name: "Cancel export", exact: true })
    .click();

  await expect(
    page.getByText("Export preview closed.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/download requested/i)).toHaveCount(0);
  expect(downloads).toBe(0);
  expect(await stored(page)).toBe(before);
});

test("reversed or impossible dates are rejected in the preview without a save option", async ({
  page,
}) => {
  await openToday(page, seededLibrary());
  await openExportRange(page, "2024-03-10", "2024-03-09");
  await expect(
    page.getByText("The start date must not be after the end date.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save report file", exact: true }),
  ).toHaveCount(0);

  await page
    .getByRole("textbox", { name: "Export start date", exact: true })
    .fill("2024-02-30");
  await page
    .getByRole("button", { name: "Preview export", exact: true })
    .click();
  await expect(
    page.getByText("Choose real calendar dates as YYYY-MM-DD.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save report file", exact: true }),
  ).toHaveCount(0);
});
