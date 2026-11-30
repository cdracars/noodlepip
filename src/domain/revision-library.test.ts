import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import {
  emptyLibrary,
  parseLibrary,
  newReview,
  maxLibraryCharacters,
} from "./library.ts";
import { mergeLibraries, exportBackup, importBackup } from "./backup.ts";
import { rememberPackCard } from "./pack-references.ts";

function v10() {
  const current = emptyLibrary();
  return {
    version: 10,
    collections: current.collections,
    readIds: [ideas[0].id],
    reviews: [
      {
        ideaId: ideas[0].id,
        dueAt: 10,
        lastReviewedAt: 1,
        step: 1,
        attempts: 1,
        reflection: "My earlier thought.",
        suspended: true,
      },
    ],
    personalIdeas: [],
    discovery: current.discovery,
    learningEvents: [{ ideaId: ideas[0].id, learnedAt: 0 }],
    preferences: current.preferences,
  };
}

test("v10 notes migrate to unknown editorial associations without changing their schedule or text", () => {
  const old = v10();
  const migrated = parseLibrary(JSON.stringify(old));
  assert.deepEqual(migrated, {
    ...old,
    version: 11,
    externalCards: [],
    packVersions: [],
    retiredCards: [],
    reviews: old.reviews.map((row) => ({
      ...row,
      reflectionRevision: null,
      assessmentRevision: null,
    })),
  });
});

test("known revision associations round trip as detached exact references", () => {
  const current = parseLibrary(JSON.stringify(v10()));
  current.reviews[0].reflectionRevision = {
    revision: 2,
    digest: "a".repeat(64),
  };
  current.reviews[0].assessmentRevision = {
    revision: 3,
    digest: "b".repeat(64),
  };
  const parsed = parseLibrary(JSON.stringify(current));
  assert.deepEqual(parsed, current);
  assert.notEqual(
    parsed.reviews[0].reflectionRevision,
    current.reviews[0].reflectionRevision,
  );
});

test("older schemas cannot smuggle revision or pack fields through migration", () => {
  for (const field of ["reflectionRevision", "assessmentRevision"]) {
    const old = v10();
    Object.assign(old.reviews[0], { [field]: null });
    assert.throws(() => parseLibrary(JSON.stringify(old)), /version 11/);
  }
  for (const field of ["externalCards", "packVersions", "retiredCards"]) {
    assert.throws(
      () => parseLibrary(JSON.stringify({ ...v10(), [field]: [] })),
      /version 11/,
    );
  }
});

test("version1 cannot silently discard supplied future revision fields while regenerating reviews", () => {
  for (const field of ["reflectionRevision", "assessmentRevision"]) {
    const old = {
      version: 1,
      collections: [{ id: "pocket", name: "My pocket", ideaIds: [] }],
      readIds: [ideas[0].id],
      reviews: [
        {
          ideaId: ideas[0].id,
          [field]: { revision: 1, digest: "a".repeat(64) },
        },
      ],
    };
    assert.throws(() => parseLibrary(JSON.stringify(old)), /version 11/);
  }
});

test("private writing cannot acquire a public editorial association", () => {
  const current = emptyLibrary();
  current.personalIdeas = [
    {
      id: "personal-only",
      originId: "personal-only",
      title: "Private",
      body: "Private body",
      prompt: "Question?",
      topic: "Learning",
      createdAt: 0,
      updatedAt: 0,
      sourceAttachment: null,
    },
  ];
  current.readIds = ["personal-only"];
  current.reviews = [
    {
      ...newReview("personal-only"),
      reflectionRevision: { revision: 1, digest: "a".repeat(64) },
    },
  ];
  assert.throws(
    () => parseLibrary(JSON.stringify(current)),
    /private.*revision/i,
  );
});

test("a full schema10 library preserves all266 reviews and has room for known bundled associations", () => {
  const old = {
    ...v10(),
    personalIdeas: Array.from({ length: 100 }, (_, i) => ({
      id: `personal-${i}`,
      originId: `personal-${i}`,
      title: `Private ${i}`,
      body: "Body",
      prompt: "Question?",
      topic: "Learning",
      createdAt: 0,
      updatedAt: 0,
      sourceAttachment: null,
    })),
    readIds: [
      ...ideas.map((idea) => idea.id),
      ...Array.from({ length: 100 }, (_, i) => `personal-${i}`),
    ],
    reviews: [
      ...ideas.map((idea) => idea.id),
      ...Array.from({ length: 100 }, (_, i) => `personal-${i}`),
    ].map((ideaId) => ({
      ideaId,
      dueAt: 10,
      lastReviewedAt: 1,
      step: 1,
      attempts: 1,
      reflection: "",
      suspended: false,
    })),
    learningEvents: [],
  };
  for (const review of old.reviews) {
    const remaining = 549_831 - JSON.stringify(old).length;
    review.reflection = "\u0001".repeat(
      Math.min(4000, Math.floor(remaining / 6)),
    );
    const rest = 549_831 - JSON.stringify(old).length;
    if (rest < 6) {
      review.reflection += "x".repeat(rest);
      break;
    }
  }
  const raw = JSON.stringify(old);
  assert.equal(raw.length, 549_831);
  const migrated = parseLibrary(raw);
  assert.equal(migrated.reviews.length, 266);
  assert.equal(JSON.stringify(migrated).length, 563_718);
  for (const review of migrated.reviews.filter((row) =>
    ideas.some((idea) => idea.id === row.ideaId),
  )) {
    review.reflectionRevision = {
      revision: Number.MAX_SAFE_INTEGER,
      digest: "a".repeat(64),
    };
    review.assessmentRevision = {
      revision: Number.MAX_SAFE_INTEGER,
      digest: "b".repeat(64),
    };
  }
  assert.equal(JSON.stringify(migrated).length, 597_250);
  assert.equal(maxLibraryCharacters, 597_250);
  assert.deepEqual(parseLibrary(JSON.stringify(migrated)), migrated);
  assert.throws(() => parseLibrary(raw + " "), /legacy.*large/);
  migrated.reviews[0].reflection += "x";
  assert.throws(() => parseLibrary(JSON.stringify(migrated)), /large|limit/);
});

test("portable missing-pack references keep collection membership, notes and exact dates", () => {
  const current = emptyLibrary();
  const id = "pack:original-example:card:one";
  current.externalCards = [
    { id, title: "A kept card", packTitle: "Original example" },
  ];
  current.packVersions = [
    { packId: "original-example", version: "1.0.0", digest: "a".repeat(64) },
  ];
  current.collections[0].ideaIds = [id];
  current.readIds = [id];
  current.learningEvents = [{ ideaId: id, learnedAt: 10 }];
  current.reviews = [
    {
      ...newReview(id),
      reflection: "My private note.",
      dueAt: 100,
      lastReviewedAt: 20,
      attempts: 1,
    },
  ];
  assert.deepEqual(parseLibrary(JSON.stringify(current)), current);
  const missingMetadata = { ...current, externalCards: [] };
  assert.throws(
    () => parseLibrary(JSON.stringify(missingMetadata)),
    /cannot find|reference/i,
  );
});

test("backup Merge and Replace preserve absent-pack metadata without installing content", () => {
  const incoming = emptyLibrary();
  const id = "pack:example:card:one";
  incoming.externalCards = [{ id, title: "Retained", packTitle: "Example" }];
  incoming.packVersions = [
    { packId: "example", version: "1.0.0", digest: "a".repeat(64) },
  ];
  incoming.retiredCards = [
    {
      ideaId: id,
      title: "Retained",
      reason: "An explicit prior retirement record.",
      retirementRevision: 2,
      replacement: null,
    },
  ];
  incoming.collections[0].ideaIds = [id];
  incoming.readIds = [id];
  incoming.reviews = [
    { ...newReview(id), reflection: "Kept note.", dueAt: 100 },
  ];
  const restored = importBackup(exportBackup(incoming, new Date(0))).library;
  assert.deepEqual(restored, incoming);
  assert.deepEqual(mergeLibraries(emptyLibrary(), restored), incoming);
});

test("Merge refuses two nonempty reflections with different revision associations even when text matches", () => {
  const first = parseLibrary(JSON.stringify(v10()));
  const second = parseLibrary(JSON.stringify(v10()));
  second.reviews[0].reflectionRevision = {
    revision: 1,
    digest: "a".repeat(64),
  };
  assert.throws(() => mergeLibraries(first, second), /reflection.*revision/i);
  assert.equal(first.reviews[0].reflectionRevision, null);
  assert.equal(first.reviews[0].reflection, "My earlier thought.");
});

test("Merge carries the winning assessment separately from the nonempty reflection", () => {
  const first = parseLibrary(JSON.stringify(v10()));
  const second = parseLibrary(JSON.stringify(v10()));
  first.reviews[0].reflectionRevision = { revision: 1, digest: "a".repeat(64) };
  first.reviews[0].assessmentRevision = { revision: 1, digest: "a".repeat(64) };
  second.reviews[0] = {
    ...second.reviews[0],
    reflection: "",
    lastReviewedAt: 30,
    dueAt: 40,
    attempts: 2,
    assessmentRevision: { revision: 2, digest: "b".repeat(64) },
  };
  const merged = mergeLibraries(first, second);
  assert.equal(merged.reviews[0].lastReviewedAt, 30);
  assert.equal(merged.reviews[0].dueAt, 40);
  assert.equal(merged.reviews[0].reflection, "My earlier thought.");
  assert.deepEqual(
    merged.reviews[0].reflectionRevision,
    first.reviews[0].reflectionRevision,
  );
  assert.deepEqual(
    merged.reviews[0].assessmentRevision,
    second.reviews[0].assessmentRevision,
  );
});

test("malformed revision references fail closed instead of silently losing their meaning", () => {
  for (const invalid of [
    undefined,
    {},
    { revision: 0, digest: "a".repeat(64) },
    { revision: 1.5, digest: "a".repeat(64) },
    { revision: 1, digest: "A".repeat(64) },
    { revision: 1, digest: "a".repeat(63) },
    { revision: 1, digest: "a".repeat(64), text: "not allowed" },
  ]) {
    const current = JSON.parse(
      JSON.stringify(parseLibrary(JSON.stringify(v10()))),
    );
    current.reviews[0].reflectionRevision = invalid;
    assert.throws(
      () => parseLibrary(JSON.stringify(current)),
      /revision reference/,
    );
  }
});

test("remembering a pack card adds only bounded portable identity metadata and repeats without a change", () => {
  const original = emptyLibrary();
  const reference = {
    id: "pack:example:card:one",
    title: "A card",
    packTitle: "Example",
  };
  const version = {
    packId: "example",
    version: "1.0.0",
    digest: "a".repeat(64),
  };
  const kept = rememberPackCard(original, reference, version);
  assert.deepEqual(kept, {
    ...original,
    externalCards: [reference],
    packVersions: [version],
  });
  assert.equal(rememberPackCard(kept, reference, version), kept);
  assert.equal(original.externalCards.length, 0);
  assert.deepEqual(parseLibrary(JSON.stringify(kept)), kept);
});

test("a deliberately remembered verified update refreshes its display label while retaining earlier version proof", () => {
  const first = rememberPackCard(
    emptyLibrary(),
    {
      id: "pack:example:card:one",
      title: "Earlier title",
      packTitle: "Earlier pack title",
    },
    { packId: "example", version: "1.0.0", digest: "a".repeat(64) },
  );
  const second = rememberPackCard(
    first,
    {
      id: "pack:example:card:one",
      title: "Current title",
      packTitle: "Current pack title",
    },
    { packId: "example", version: "2.0.0", digest: "b".repeat(64) },
  );
  assert.deepEqual(second.externalCards, [
    {
      id: "pack:example:card:one",
      title: "Current title",
      packTitle: "Current pack title",
    },
  ]);
  assert.deepEqual(
    second.packVersions.map((row) => row.version),
    ["1.0.0", "2.0.0"],
  );
  assert.equal(first.externalCards[0].title, "Earlier title");
});
