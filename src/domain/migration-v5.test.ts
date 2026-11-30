import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import { emptyLibrary, maxLibraryCharacters, parseLibrary } from "./library.ts";
import { LibraryStore, storageKey } from "./storage.ts";

test("supported libraries migrate in memory without inventing learned dates or rewriting bytes", async () => {
  for (const version of [1, 2, 3, 4]) {
    const legacy: Record<string, unknown> = {
      version,
      collections: [{ id: "pocket", name: "My pocket", ideaIds: [] }],
      readIds: [ideas[0].id],
      reviews: [],
      personalIdeas: [],
    };
    legacy.collections = emptyLibrary().collections.map(
      ({ id, name, ideaIds }) => ({ id, name, ideaIds }),
    );
    delete legacy.learningEvents;
    delete legacy.preferences;
    legacy.discovery = {
      onboardingDone: false,
      interests: [],
      dismissedIds: [],
      seenIds: [],
      resumeId: null,
      storyPositions: {},
    };
    if (version < 4) delete legacy.discovery;
    if (version < 3) delete legacy.personalIdeas;
    if (version === 1) delete legacy.reviews;
    else
      legacy.reviews = [
        {
          ideaId: ideas[0].id,
          dueAt: 0,
          lastReviewedAt: null,
          step: 0,
          attempts: 0,
          reflection: "Kept",
        },
      ];
    const raw = JSON.stringify(legacy);
    const values = new Map([[storageKey, raw]]);
    const store = new LibraryStore({
      async getItem(key) {
        return values.get(key) ?? null;
      },
      async setItem() {
        throw new Error("Loading must not write");
      },
    });
    await store.load();
    const current = store.getSnapshot().library;
    assert.equal(store.getSnapshot().phase, "ready");
    assert.equal(current.version, 11);
    assert.deepEqual(current.learningEvents, []);
    assert.deepEqual(current.preferences, {
      hiddenTopics: [],
      dailyGoal: 5,
      readerSize: "standard",
      followAlongHighlight: true,
      pinnedCollectionIds: [],
      language: "system",
      searchPresets: [],
      planMode: "ideas",
      readingMinutes: 5,
      readerSurface: "paper",
    });
    assert.deepEqual(current.readIds, [ideas[0].id]);
    assert.equal(values.get(storageKey), raw);
  }
});

test("a near-cap version4 library has migration headroom without losing reflections", () => {
  const legacy = {
    version: 4,
    collections: emptyLibrary().collections.map(({ id, name, ideaIds }) => ({
      id,
      name,
      ideaIds,
    })),
    readIds: ideas.map((idea) => idea.id),
    reviews: ideas.map((idea) => ({
      ideaId: idea.id,
      dueAt: 0,
      lastReviewedAt: null,
      step: 0,
      attempts: 0,
      reflection: "",
    })),
    personalIdeas: [],
    discovery: {
      onboardingDone: false,
      interests: [],
      dismissedIds: [],
      seenIds: [],
      resumeId: null,
      storyPositions: {},
    },
  };
  for (const review of legacy.reviews) {
    const remaining = 524_280 - JSON.stringify(legacy).length;
    const count = Math.min(4000, Math.floor(remaining / 6));
    review.reflection = "\u0001".repeat(count);
    const rest = 524_280 - JSON.stringify(legacy).length;
    if (count < 4000) {
      review.reflection += "x".repeat(rest);
      break;
    }
  }
  const raw = JSON.stringify(legacy);
  assert.equal(raw.length, 524_280);
  const migrated = parseLibrary(raw);
  assert.deepEqual(
    migrated.reviews.map(
      ({ reflectionRevision, assessmentRevision, ...review }) => review,
    ),
    legacy.reviews.map((review) => ({ ...review, suspended: false })),
  );
  assert.equal(migrated.version, 11);
  assert.deepEqual(migrated.learningEvents, []);
  assert.ok(JSON.stringify(migrated).length > 524_288);
});

test("invalid schema5 fields and oversized libraries preserve original stored bytes", async () => {
  // Freeze schema 5 so each malformed fixture exercises its intended legacy field.
  const valid = {
    version: 5,
    collections: emptyLibrary().collections.map(({ id, name, ideaIds }) => ({
      id,
      name,
      ideaIds,
    })),
    readIds: [],
    reviews: [],
    personalIdeas: [],
    learningEvents: [],
    discovery: {
      onboardingDone: false,
      interests: [],
      dismissedIds: [],
      seenIds: [],
      resumeId: null,
      storyPositions: {},
    },
    preferences: { hiddenTopics: [], dailyGoal: 5, readerSize: "standard" },
  };
  const invalid = [
    { ...valid, preferences: { ...valid.preferences, dailyGoal: 7 } },
    { ...valid, preferences: { ...valid.preferences, readerSize: "tiny" } },
    {
      ...valid,
      preferences: { ...valid.preferences, hiddenTopics: ["Missing"] },
    },
    { ...valid, learningEvents: [{ ideaId: ideas[0].id, learnedAt: 10 }] },
    {
      ...valid,
      readIds: [ideas[0].id],
      learningEvents: [{ ideaId: ideas[0].id, learnedAt: -1 }],
    },
    {
      ...valid,
      readIds: [ideas[0].id],
      learningEvents: [
        { ideaId: ideas[0].id, learnedAt: 1 },
        { ideaId: ideas[0].id, learnedAt: 2 },
      ],
    },
    { ...valid, version: 4 },
  ];
  for (const entry of invalid) {
    const raw = JSON.stringify(entry);
    let writes = 0;
    const store = new LibraryStore({
      async getItem(key) {
        return key === storageKey ? raw : null;
      },
      async setItem() {
        writes++;
      },
    });
    await store.load();
    assert.equal(store.getSnapshot().phase, "error");
    await assert.rejects(store.update((state) => state));
    assert.equal(writes, 0);
  }
  assert.throws(
    () => parseLibrary(" ".repeat(maxLibraryCharacters + 1)),
    /large/,
  );
});
