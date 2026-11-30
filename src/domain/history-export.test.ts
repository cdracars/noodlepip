import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import { learnIdea } from "./discovery.ts";
import {
  buildLearningHistoryReport,
  describeLearningHistoryReport,
  learningHistoryFileName,
  serializeLearningHistoryReport,
} from "./history-export.ts";
import { emptyLibrary, markRead, newReview, type Library } from "./library.ts";
import { savePersonalIdea } from "./personal-ideas.ts";

const newYork = "America/New_York";
const at = (iso: string) => new Date(iso).getTime();
const titleOf = (id: string) => ideas.find((idea) => idea.id === id)!.title;

function withEvents(
  events: readonly { ideaId: string; learnedAt: number }[],
): Library {
  const base = emptyLibrary();
  return {
    ...base,
    readIds: events.map((event) => event.ideaId),
    learningEvents: [...events],
  };
}

test("report includes only learning events inside the inclusive local date range, sorted by time then id", () => {
  const [first, second, third] = ideas;
  const library = withEvents([
    { ideaId: third.id, learnedAt: at("2024-03-10T12:00:00-04:00") },
    { ideaId: first.id, learnedAt: at("2024-03-10T08:00:00-04:00") },
    { ideaId: second.id, learnedAt: at("2024-03-10T08:00:00-04:00") },
  ]);
  const report = buildLearningHistoryReport(library, {
    start: "2024-03-10",
    end: "2024-03-10",
    timeZone: newYork,
  });
  // Equal timestamps tie-break by ideaId, matching learningDays ordering.
  const [lowerId, higherId] = [first.id, second.id].sort();
  assert.deepEqual(report, {
    version: 1,
    range: { start: "2024-03-10", end: "2024-03-10" },
    timeZone: newYork,
    ideas: [
      {
        ideaId: lowerId,
        title: titleOf(lowerId),
        learnedAt: at("2024-03-10T08:00:00-04:00"),
      },
      {
        ideaId: higherId,
        title: titleOf(higherId),
        learnedAt: at("2024-03-10T08:00:00-04:00"),
      },
      {
        ideaId: third.id,
        title: titleOf(third.id),
        learnedAt: at("2024-03-10T12:00:00-04:00"),
      },
    ],
  });
});

test("range edges follow the selected timezone across the spring-forward day", () => {
  const [a, b, c, d] = ideas;
  const library = withEvents([
    // 2024-03-09 23:30 EST, one local day before the range start.
    { ideaId: a.id, learnedAt: at("2024-03-09T23:30:00-05:00") },
    // 2024-03-10 00:00 EST, the first instant of the range.
    { ideaId: b.id, learnedAt: at("2024-03-10T00:00:00-05:00") },
    // 2024-03-10 23:59:59.999 EDT, the last instant of the range.
    { ideaId: c.id, learnedAt: at("2024-03-10T23:59:59.999-04:00") },
    // 2024-03-11 00:00 EDT, one millisecond after the range.
    { ideaId: d.id, learnedAt: at("2024-03-11T00:00:00-04:00") },
  ]);
  const report = buildLearningHistoryReport(library, {
    start: "2024-03-10",
    end: "2024-03-10",
    timeZone: newYork,
  });
  assert.deepEqual(
    report.ideas.map((row) => row.ideaId),
    [b.id, c.id],
  );
});

test("reversed, malformed, impossible dates and unknown timezones are rejected", () => {
  const library = emptyLibrary();
  const base = { timeZone: newYork };
  assert.throws(
    () =>
      buildLearningHistoryReport(library, {
        ...base,
        start: "2024-03-10",
        end: "2024-03-09",
      }),
    /start date must not be after the end date/,
  );
  assert.throws(
    () =>
      buildLearningHistoryReport(library, {
        ...base,
        start: "2024-02-30",
        end: "2024-03-01",
      }),
    /Choose real calendar dates as YYYY-MM-DD/,
  );
  assert.throws(
    () =>
      buildLearningHistoryReport(library, {
        ...base,
        start: "2024-3-1",
        end: "2024-03-01",
      }),
    /Choose real calendar dates as YYYY-MM-DD/,
  );
  assert.throws(
    () =>
      buildLearningHistoryReport(library, {
        ...base,
        start: "2024-03-01",
        end: "tomorrow",
      }),
    /Choose real calendar dates as YYYY-MM-DD/,
  );
  assert.throws(
    () =>
      buildLearningHistoryReport(library, {
        start: "2024-03-01",
        end: "2024-03-01",
        timeZone: "Mars/Olympus_Mons",
      }),
    /Choose a valid timezone/,
  );
});

test("private ideas, their identifiers, titles, text and reflections never appear in the report", () => {
  const privateId = "personal-secret-idea";
  const withPrivate = learnIdea(
    savePersonalIdea(
      emptyLibrary(),
      {
        title: "Private secret title",
        topic: "Learning",
        body: "Private body text that must stay local.",
        prompt: "Private prompt?",
      },
      privateId,
      at("2024-03-10T09:00:00-04:00"),
      null,
    ),
    privateId,
    at("2024-03-10T09:00:00-04:00"),
  );
  const publicId = ideas[0].id;
  const library: Library = {
    ...withPrivate,
    reviews: [
      { ...newReview(publicId), reflection: "Private reflection text." },
    ],
    learningEvents: [
      ...withPrivate.learningEvents,
      { ideaId: publicId, learnedAt: at("2024-03-10T10:00:00-04:00") },
    ],
    readIds: [...withPrivate.readIds, publicId],
  };
  const report = buildLearningHistoryReport(library, {
    start: "2024-03-10",
    end: "2024-03-10",
    timeZone: newYork,
  });
  const raw = serializeLearningHistoryReport(report);
  assert.deepEqual(
    report.ideas.map((row) => row.ideaId),
    [publicId],
  );
  for (const secret of [
    privateId,
    "Private secret title",
    "Private body text",
    "Private prompt?",
    "Private reflection text.",
  ])
    assert.equal(raw.includes(secret), false, `leaked: ${secret}`);
});

test("legacy undated reads are never given an invented learning date", () => {
  const undated = ideas[2].id;
  const dated = ideas[3].id;
  const library: Library = {
    ...markRead(emptyLibrary(), undated),
    learningEvents: [
      { ideaId: dated, learnedAt: at("2024-03-10T10:00:00-04:00") },
    ],
    readIds: [undated, dated],
  };
  const report = buildLearningHistoryReport(library, {
    start: "2000-01-01",
    end: "2099-12-31",
    timeZone: newYork,
  });
  assert.deepEqual(
    report.ideas.map((row) => row.ideaId),
    [dated],
  );
});

test("serialized preview is exact JSON, names fields and exclusions, and is labelled as a non-backup report", () => {
  const id = ideas[0].id;
  const report = buildLearningHistoryReport(
    withEvents([{ ideaId: id, learnedAt: at("2024-03-10T10:00:00-04:00") }]),
    { start: "2024-03-10", end: "2024-03-10", timeZone: newYork },
  );
  assert.equal(
    serializeLearningHistoryReport(report),
    `${JSON.stringify(
      {
        version: 1,
        range: { start: "2024-03-10", end: "2024-03-10" },
        timeZone: newYork,
        ideas: [
          {
            ideaId: id,
            title: titleOf(id),
            learnedAt: at("2024-03-10T10:00:00-04:00"),
          },
        ],
      },
      null,
      2,
    )}\n`,
  );
  const description = describeLearningHistoryReport(report);
  assert.equal(
    description.rangeLabel,
    "2024-03-10 through 2024-03-10, inclusive",
  );
  assert.equal(description.timeZone, newYork);
  assert.deepEqual(description.fields, [
    "version",
    "range",
    "timeZone",
    "ideas[].ideaId",
    "ideas[].title",
    "ideas[].learnedAt",
  ]);
  assert.ok(
    description.exclusions.some((line) => /private/i.test(line)),
    "exclusions must mention private ideas",
  );
  assert.ok(
    description.exclusions.some((line) => /undated/i.test(line)),
    "exclusions must mention undated legacy reads",
  );
  assert.match(description.notBackup, /not an importable backup/i);
});

test("file name names the inclusive range and is stable", () => {
  const report = buildLearningHistoryReport(emptyLibrary(), {
    start: "2024-03-01",
    end: "2024-03-07",
    timeZone: newYork,
  });
  assert.equal(
    learningHistoryFileName(report),
    "noodlepip-learning-report-2024-03-01-to-2024-03-07.json",
  );
});

test("a date whose local midnight is skipped excludes the previous local evening", () => {
  const library = withEvents([
    { ideaId: ideas[0].id, learnedAt: at("2019-09-08T03:30:00Z") },
    { ideaId: ideas[1].id, learnedAt: at("2019-09-08T04:30:00Z") },
  ]);
  const report = buildLearningHistoryReport(library, {
    start: "2019-09-08",
    end: "2019-09-08",
    timeZone: "America/Santiago",
  });
  assert.deepEqual(
    report.ideas.map((row) => row.ideaId),
    [ideas[1].id],
  );
});

test("a verified installed public card is exported, while absent labels and private writing stay excluded", async () => {
  const { createHash } = await import("node:crypto");
  const { parsePackFile } = await import("./pack-file.ts");
  const { openDynamicCatalog } = await import("./dynamic-catalog.ts");
  const { parseLibrary } = await import("./library.ts");
  const { raw, cardId, title } =
    await import("../../tests/fixtures/local-content-pack.ts");
  const sha256 = async (bytes: Uint8Array) =>
    createHash("sha256").update(bytes).digest("hex");
  const file = await parsePackFile(raw, "0.25.0", sha256);
  const catalog = await openDynamicCatalog(
    { packs: [file], history: [], retainedIndex: [] },
    sha256,
  );
  const missingId = "pack:absent-pack:card:one";
  const learnedAt = at("2026-11-30T12:00:00Z");
  const library = emptyLibrary();
  library.externalCards = [
    { id: cardId, title, packTitle: file.manifest.title },
    { id: missingId, title: "UNVERIFIED PRIVATE LABEL", packTitle: "Unknown" },
  ];
  library.readIds = [cardId, missingId];
  library.reviews = [
    { ...newReview(cardId), reflection: "PRIVATE REFLECTION" },
  ];
  library.learningEvents = [
    { ideaId: cardId, learnedAt },
    { ideaId: missingId, learnedAt },
  ];
  const valid = parseLibrary(JSON.stringify(library));
  const input = { start: "2026-11-30", end: "2026-11-30", timeZone: "UTC" };
  assert.deepEqual(buildLearningHistoryReport(valid, input, catalog).ideas, [
    { ideaId: cardId, title, learnedAt },
  ]);
  assert.deepEqual(buildLearningHistoryReport(valid, input).ideas, []);
  const text = serializeLearningHistoryReport(
    buildLearningHistoryReport(valid, input, catalog),
  );
  assert.equal(text.includes("PRIVATE"), false);
  assert.deepEqual(valid, parseLibrary(JSON.stringify(library)));
});
