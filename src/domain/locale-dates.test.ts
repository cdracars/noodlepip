import assert from "node:assert/strict";
import test from "node:test";
import { formatLocaleDate, formatRelativeDate } from "./locale-dates.ts";
import { ideas } from "./catalog.ts";
import { learnIdea } from "./discovery.ts";
import { emptyLibrary } from "./library.ts";
import { learningDays } from "./learning-history.ts";

test("explicit date locale changes presentation while preserving local Gregorian dates", () => {
  const prior = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    const march = Date.parse("2024-03-15T12:00:00-04:00");
    assert.equal(formatLocaleDate(march, "es", "month"), "marzo de 2024");
    assert.equal(formatLocaleDate(march, "fr-FR", "month"), "mars 2024");
    assert.equal(formatLocaleDate(march, "en", "month"), "March 2024");
    assert.equal(formatLocaleDate(march, "bad_locale", "month"), "March 2024");
    assert.equal(formatLocaleDate(march, "es", "history"), "vie, 15 mar");
    assert.equal(formatLocaleDate(march, "es", "due"), "15/3/24, 12:00");
  } finally {
    if (prior === undefined) delete process.env.TZ;
    else process.env.TZ = prior;
  }
});

for (const mode of ["missing", "throwing"] as const) {
  test(`${mode} Intl retains readable English dates and relative labels`, () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, "Intl")!;
    const original = Intl;
    const prior = process.env.TZ;
    process.env.TZ = "UTC";
    try {
      Object.defineProperty(globalThis, "Intl", {
        configurable: true,
        value:
          mode === "missing"
            ? undefined
            : {
                getCanonicalLocales: original.getCanonicalLocales,
                DateTimeFormat: class {
                  constructor() {
                    throw new Error("Fixture Intl date failure");
                  }
                },
                RelativeTimeFormat: class {
                  constructor() {
                    throw new Error("Fixture Intl relative failure");
                  }
                },
              },
      });
      const march = Date.parse("2024-03-15T12:00:00Z");
      assert.equal(formatLocaleDate(march, "es", "month"), "March 2024");
      assert.equal(formatLocaleDate(march, "es", "history"), "Fri, Mar 15");
      assert.equal(
        formatLocaleDate(march, "es", "due"),
        "2024-03-15 12:00 (local time)",
      );
      assert.equal(
        formatRelativeDate(march + 86_400_000, march, "es"),
        "tomorrow",
      );
      assert.equal(
        formatRelativeDate(march - 3 * 86_400_000, march, "es"),
        "3 days ago",
      );
    } finally {
      Object.defineProperty(globalThis, "Intl", descriptor);
      if (prior === undefined) delete process.env.TZ;
      else process.env.TZ = prior;
    }
  });
}

test("invalid instants never expose invalid dates or throw", () => {
  for (const instant of [NaN, Infinity, 8_640_000_000_000_001]) {
    assert.equal(formatLocaleDate(instant, "es", "due"), "Date unavailable.");
    assert.equal(formatRelativeDate(instant, 0, "es"), "Date unavailable.");
    assert.equal(formatRelativeDate(0, instant, "es"), "Date unavailable.");
  }
});

test("relative dates use local calendar days across a 23-hour daylight-saving day", () => {
  const prior = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    const now = Date.parse("2024-03-11T00:15:00-04:00");
    assert.equal(
      formatRelativeDate(Date.parse("2024-03-10T00:30:00-05:00"), now, "es"),
      "ayer",
    );
    assert.equal(formatRelativeDate(now + 1000, now, "es"), "hoy");
    assert.equal(
      formatRelativeDate(Date.parse("2024-03-12T00:01:00-04:00"), now, "es"),
      "mañana",
    );
    assert.equal(
      formatRelativeDate(Date.parse("2024-03-12T00:01:00-04:00"), now, "en"),
      "tomorrow",
    );
  } finally {
    if (prior === undefined) delete process.env.TZ;
    else process.env.TZ = prior;
  }
});

test("history presentation locale preserves DST day keys, event membership and schedules", () => {
  const prior = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    const library = learnIdea(
      emptyLibrary(),
      ideas[0].id,
      Date.parse("2024-03-10T00:30:00-05:00"),
    );
    const before = JSON.stringify(library);
    const now = Date.parse("2024-03-11T12:00:00-04:00");
    const days = learningDays(library, now, 3, "es");
    assert.equal(days[1].label, "dom, 10 mar");
    assert.deepEqual(
      days.map(({ day, count, ideaIds }) => ({ day, count, ideaIds })),
      [
        { day: "2024-03-11", count: 0, ideaIds: [] },
        { day: "2024-03-10", count: 1, ideaIds: [ideas[0].id] },
        { day: "2024-03-09", count: 0, ideaIds: [] },
      ],
    );
    assert.equal(JSON.stringify(library), before);
  } finally {
    if (prior === undefined) delete process.env.TZ;
    else process.env.TZ = prior;
  }
});

test("relative day names follow fall-back dates and a skipped local midnight", () => {
  const prior = process.env.TZ;
  try {
    process.env.TZ = "America/New_York";
    assert.equal(
      formatRelativeDate(
        Date.parse("2024-11-03T00:30:00-04:00"),
        Date.parse("2024-11-04T00:15:00-05:00"),
        "es",
      ),
      "ayer",
    );
    process.env.TZ = "America/Santiago";
    const beforeMidnight = Date.parse("2019-09-07T23:30:00-04:00");
    const now = Date.parse("2019-09-08T12:00:00-03:00");
    assert.equal(formatRelativeDate(beforeMidnight, now, "es"), "ayer");
    const library = learnIdea(emptyLibrary(), ideas[0].id, beforeMidnight);
    assert.deepEqual(
      learningDays(library, now, 2, "es").map(({ day, count }) => ({
        day,
        count,
      })),
      [
        { day: "2019-09-08", count: 0 },
        { day: "2019-09-07", count: 1 },
      ],
    );
  } finally {
    if (prior === undefined) delete process.env.TZ;
    else process.env.TZ = prior;
  }
});
