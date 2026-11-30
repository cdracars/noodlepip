import assert from "node:assert/strict";
import { test } from "node:test";
import { diagnosticReport, librarySize } from "./library-health.ts";
import { emptyLibrary, type Library } from "./library.ts";

const secrets = [
  "SECRET-COLLECTION",
  "SECRET-TITLE",
  "SECRET-BODY",
  "SECRET-REFLECTION",
  "SECRET-SOURCE",
  "SECRET-ID",
  "SECRET-LABEL",
  "1764420000123",
];
function privateLibrary(): Library {
  const base = emptyLibrary();
  return {
    ...base,
    collections: [
      ...base.collections,
      {
        id: "SECRET-ID",
        name: "SECRET-COLLECTION",
        description: "",
        ideaIds: ["SECRET-ID-a", "SECRET-ID-b"],
      },
    ],
    readIds: ["SECRET-ID-a"],
    reviews: [
      {
        ideaId: "SECRET-ID-a",
        dueAt: 1764420000123,
        lastReviewedAt: 1764420000123,
        step: 1,
        attempts: 1,
        suspended: false,
        reflectionRevision: null,
        assessmentRevision: null,
        reflection: "SECRET-REFLECTION",
      },
    ],
    personalIdeas: [
      {
        id: "SECRET-ID-a",
        topic: "Learning",
        title: "SECRET-TITLE",
        body: "SECRET-BODY",
        prompt: "SECRET-SOURCE",
        originId: "SECRET-ID-origin",
        createdAt: 1764420000123,
        updatedAt: 1764420000123,
      sourceAttachment: null,
      },
    ],
  };
}

test("a diagnostic report contains exactly the allowlisted counts and states", () => {
  const raw = diagnosticReport({
    appVersion: "0.7.0",
    platform: "web",
    phase: "ready",
    library: privateLibrary(),
    offline: {
      kind: "web",
      controlled: true,
      owner: "own",
      workers: { active: "activated", waiting: "installed", installing: null },
      copies: [
        {
          entries: 120,
          items: [{ label: "SECRET-LABEL", found: 2, total: 3 }],
        },
      ],
    },
  });
  for (const secret of secrets)
    assert.equal(raw.includes(secret), false, secret);
  const report = JSON.parse(raw) as Record<string, unknown>;
  assert.deepEqual(Object.keys(report), [
    "format",
    "version",
    "appVersion",
    "platform",
    "storagePhase",
    "bundled",
    "library",
    "offline",
  ]);
  const library = report.library as Record<string, unknown>;
  assert.deepEqual(Object.keys(library), [
    "collections",
    "savedIdeas",
    "readIdeas",
    "reviews",
    "personalIdeas",
    "characters",
    "utf8Bytes",
  ]);
  assert.equal(library.collections, 2);
  assert.equal(library.savedIdeas, 2);
  assert.equal(library.personalIdeas, 1);
  assert.deepEqual(report.offline, {
    kind: "web",
    controlled: true,
    owner: "own",
    active: "activated",
    waiting: "installed",
    installing: null,
    copies: [{ entries: 120, checkedFilesFound: 2, checkedFilesTotal: 3 }],
  });
});

test("an unopened or unreadable library reports no counts rather than zeros", () => {
  for (const phase of ["loading", "error"] as const) {
    const report = JSON.parse(
      diagnosticReport({
        appVersion: "0.7.0",
        platform: "ios",
        phase,
        library: privateLibrary(),
        offline: { kind: "native" },
      }),
    ) as Record<string, unknown>;
    assert.equal(report.library, null);
    assert.equal(report.storagePhase, phase);
    assert.deepEqual(report.offline, { kind: "native" });
  }
});

test("unexpected runtime text cannot pass through version, platform or worker fields", () => {
  const raw = diagnosticReport({
    appVersion: "0.7.0 SECRET-LABEL",
    platform: "SECRET-SOURCE",
    phase: "ready",
    library: emptyLibrary(),
    offline: {
      kind: "web",
      controlled: false,
      owner: "none",
      workers: { active: "SECRET-ID", waiting: null, installing: null },
      copies: [],
    },
  });
  for (const secret of secrets)
    assert.equal(raw.includes(secret), false, secret);
  assert.match(raw, /"appVersion": "unknown"/);
});

test("library size separates characters from UTF-8 bytes", () => {
  const plain = librarySize(emptyLibrary());
  assert.equal(plain.bytes, plain.characters);
  const base = emptyLibrary();
  base.collections[0].name = "é—🍜";
  const wide = librarySize(base);
  const ascii = emptyLibrary();
  ascii.collections[0].name = "";
  // é is 2 bytes, an em dash 3, the noodle bowl 4 in UTF-8 (2 UTF-16 units).
  assert.equal(wide.characters - librarySize(ascii).characters, 4);
  assert.equal(wide.bytes - librarySize(ascii).bytes, 9);
});
