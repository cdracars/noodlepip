import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
  new URL("../../scripts/report-check-cues.mjs", import.meta.url),
);

function runCli(args: readonly string[]) {
  const result = spawnSync(process.execPath, [script, ...args], {
    encoding: "utf8",
    // Allow for slow process startup on Windows while still bounding a hung CLI.
    timeout: 60_000,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.signal, null);
  return result;
}

function runFixture(fixture: unknown) {
  const directory = mkdtempSync(join(tmpdir(), "noodlepip-check-cues-"));
  const path = join(directory, "fixture.json");
  try {
    writeFileSync(path, JSON.stringify(fixture));
    return runCli(["--fixture", path, "--json"]);
  } finally {
    // Remove only the one fixture and its now-empty directory; never recurse.
    unlinkSync(path);
    rmdirSync(directory);
  }
}

function parseReport(stdout: string) {
  const report: unknown = JSON.parse(stdout);
  assert.ok(
    report !== null &&
      typeof report === "object" &&
      "mode" in report &&
      "totals" in report &&
      "stories" in report &&
      "byCoverage" in report &&
      "zeroCheckStoryIds" in report &&
      "orphanCheckIds" in report,
  );
  return report;
}

test("cue-report CLI counts keyed slots and separates unique, tied, equal and middle lengths", () => {
  const result = runFixture({
    stories: [{ id: "lengths", ideaIds: ["i1", "i2", "i3", "i4", "i5", "i6"] }],
    checks: [
      {
        id: "longest-unique",
        ideaId: "i1",
        correctOptionId: "b",
        options: [
          { id: "a", label: "x" },
          { id: "b", label: "four" },
          { id: "c", label: "xx" },
        ],
      },
      {
        id: "longest-tied",
        ideaId: "i2",
        correctOptionId: "c",
        options: [
          { id: "a", label: "xxxx" },
          { id: "b", label: "x" },
          { id: "c", label: "four" },
        ],
      },
      {
        id: "shortest-unique",
        ideaId: "i3",
        correctOptionId: "a",
        options: [
          { id: "a", label: "  😀😀  " },
          { id: "b", label: "xxxx" },
          { id: "c", label: "xxx" },
        ],
      },
      {
        id: "shortest-tied",
        ideaId: "i4",
        correctOptionId: "b",
        options: [
          { id: "a", label: "x" },
          { id: "b", label: "y" },
          { id: "c", label: "xxx" },
        ],
      },
      {
        id: "equal",
        ideaId: "i5",
        correctOptionId: "c",
        options: [
          { id: "a", label: "xx" },
          { id: "b", label: "yy" },
          { id: "c", label: "zz" },
        ],
      },
      {
        id: "middle",
        ideaId: "i6",
        correctOptionId: "a",
        options: [
          { id: "a", label: "xx" },
          { id: "b", label: "y" },
          { id: "c", label: "zzz" },
        ],
      },
    ],
  });
  assert.equal(result.status, 0, result.stderr);
  const report = parseReport(result.stdout);
  assert.equal(report.mode, "fixture");
  assert.deepEqual(report.stories, [
    {
      id: "lengths",
      title: "lengths",
      kind: "fixture",
      ideaCount: 6,
      checkedIdeas: 6,
      checkCount: 6,
      coverage: "full",
      coveragePercent: 100,
      slots: { a: 2, b: 2, c: 2 },
      longest: { unique: 1, tied: 1 },
      shortest: { unique: 1, tied: 1 },
      middle: 1,
      allEqual: 1,
      flaggedChecks: 1,
      flaggedPercent: 16.7,
      cues: {
        "unique-longest": 1,
        "unique-qualifier": 0,
        "unique-terminal-period": 0,
      },
      flagged: [
        {
          checkId: "longest-unique",
          ideaId: "i1",
          cues: ["unique-longest"],
          source: null,
        },
      ],
    },
  ]);
});

test("cue-report CLI distinguishes full, fragment and zero-check coverage by checked ideas", () => {
  const result = runFixture({
    stories: [
      { id: "full", ideaIds: ["f1"] },
      { id: "fragment", ideaIds: ["p1", "p2"] },
      { id: "unchecked", ideaIds: ["n1"] },
      { id: "empty", ideaIds: [] },
    ],
    checks: [
      {
        id: "full-check",
        ideaId: "f1",
        correctOptionId: "c",
        options: [
          { id: "a", label: "x" },
          { id: "b", label: "y" },
          { id: "c", label: "z" },
        ],
      },
      {
        id: "fragment-first",
        ideaId: "p1",
        correctOptionId: "a",
        options: [
          { id: "a", label: "x" },
          { id: "b", label: "y" },
          { id: "c", label: "z" },
        ],
      },
      {
        id: "fragment-second",
        ideaId: "p1",
        correctOptionId: "b",
        options: [
          { id: "a", label: "x" },
          { id: "b", label: "y" },
          { id: "c", label: "z" },
        ],
      },
      {
        id: "orphan",
        ideaId: "outside-stories",
        correctOptionId: "b",
        options: [
          { id: "a", label: "x" },
          { id: "b", label: "y" },
          { id: "c", label: "z" },
        ],
      },
    ],
  });
  assert.equal(result.status, 0, result.stderr);
  assert.partialDeepStrictEqual(parseReport(result.stdout), {
    totals: {
      stories: 4,
      ideas: 4,
      checks: 4,
      fullStories: 1,
      fragmentStories: 1,
      zeroCheckStories: 2,
      orphanChecks: 1,
    },
    zeroCheckStoryIds: ["unchecked", "empty"],
    orphanCheckIds: ["orphan"],
    stories: [
      {
        id: "full",
        ideaCount: 1,
        checkedIdeas: 1,
        checkCount: 1,
        coverage: "full",
        coveragePercent: 100,
      },
      {
        id: "fragment",
        ideaCount: 2,
        checkedIdeas: 1,
        checkCount: 2,
        coverage: "fragment",
        coveragePercent: 50,
      },
      {
        id: "unchecked",
        ideaCount: 1,
        checkedIdeas: 0,
        checkCount: 0,
        coverage: "none",
        coveragePercent: 0,
        flaggedPercent: null,
      },
      {
        id: "empty",
        ideaCount: 0,
        checkedIdeas: 0,
        checkCount: 0,
        coverage: "none",
        coveragePercent: null,
        flaggedPercent: null,
      },
    ],
    byCoverage: {
      full: { stories: 1, checks: 1, slots: { a: 0, b: 0, c: 1 } },
      fragment: { stories: 1, checks: 2, slots: { a: 1, b: 1, c: 0 } },
      none: { stories: 2, checks: 0, slots: { a: 0, b: 0, c: 0 } },
    },
  });
});

test("cue-report CLI rejects a malformed option with its check ID and no report", () => {
  const result = runFixture({
    stories: [{ id: "story", ideaIds: ["idea"] }],
    checks: [
      {
        id: "broken-label",
        ideaId: "idea",
        correctOptionId: "a",
        options: [{ id: "a", label: 42 }],
      },
    ],
  });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(
    result.stderr,
    /report-check-cues: Invalid fixture: broken-label has an option without a string id and label\./,
  );
});

test("cue-report CLI names checks whose answer key is missing or ambiguous", () => {
  for (const options of [
    [{ id: "b", label: "Other answer" }],
    [
      { id: "a", label: "First answer" },
      { id: "a", label: "Duplicate answer" },
    ],
  ]) {
    const result = runFixture({
      stories: [{ id: "story", ideaIds: ["idea"] }],
      checks: [
        {
          id: "broken-key",
          ideaId: "idea",
          correctOptionId: "a",
          options,
        },
      ],
    });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(
      result.stderr,
      /report-check-cues: Cannot audit broken-key: answer key must identify exactly one option\./,
    );
  }
});

test("cue-report CLI returns usage exit 2 for unknown flags and missing fixture paths", () => {
  for (const { args, error } of [
    { args: ["--unknown"], error: "Unknown argument: --unknown" },
    { args: ["--fixture"], error: "--fixture needs a file path." },
    {
      args: ["--fixture", "--json"],
      error: "--fixture needs a file path.",
    },
  ]) {
    const result = runCli(args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.ok(result.stderr.includes(error), result.stderr);
    assert.match(
      result.stderr,
      /Usage: node scripts\/report-check-cues\.mjs \[--json\] \[--fixture <file\.json>\]/,
    );
  }
});
