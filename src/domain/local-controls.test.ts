import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyLibrary,
  markRead,
  parseLibrary,
  addCollection,
  maxLibraryCharacters,
} from "./library.ts";
import { ideas } from "./catalog.ts";
import { releaseCBaseline } from "./fixtures/release-c-baseline.ts";
import { dueReviews, gradeReview, setReviewSuspended } from "./reviews.ts";
import { mergeLibraries, exportBackup, importBackup } from "./backup.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import {
  setCollectionDescription,
  toggleCollectionPin,
  orderedCollections,
  deleteCollection,
} from "./collections.ts";

test("v5 compact numbers cannot borrow new migration allowance", () => {
  const old = {
    version: 5,
    collections: [{ id: "pocket", name: "Pocket", ideaIds: [] }],
    readIds: ideas.map((idea) => idea.id),
    reviews: ideas.map((idea) => ({
      ideaId: idea.id,
      dueAt: 10_000_000,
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
    learningEvents: [],
    preferences: { hiddenTopics: [], dailyGoal: 5, readerSize: "standard" },
  };
  const compact = () =>
    JSON.stringify(old).replaceAll('"dueAt":10000000', '"dueAt":1e7');
  for (const row of old.reviews) {
    row.reflection = "\u0001".repeat(
      Math.min(4000, Math.floor((540_672 - compact().length) / 6)),
    );
    const remaining = 540_672 - compact().length;
    if (remaining < 6) {
      row.reflection += "x".repeat(remaining);
      break;
    }
  }
  assert.equal(compact().length, 540_672);
  assert.throws(() => parseLibrary(compact()), /large|limit/);
});

test("v6 at its canonical cap migrates all 100 collections and 216 reviews without writing", async () => {
  // Freeze schema 6 rather than borrowing future fields from emptyLibrary().
  const old = JSON.parse(
    JSON.stringify({
      version: 6,
      collections: [],
      readIds: [],
      reviews: [],
      personalIdeas: [],
      discovery: {
        onboardingDone: false,
        interests: [],
        dismissedIds: [],
        seenIds: [],
        resumeId: null,
        storyPositions: {},
      },
      learningEvents: [],
      preferences: {
        hiddenTopics: [],
        dailyGoal: 5,
        readerSize: "standard",
        followAlongHighlight: true,
      },
    }),
  );

  old.personalIdeas = Array.from({ length: 100 }, (_, i) => ({
    id: `personal-${i}`,
    originId: `personal-${i}`,
    title: `Private ${i}`,
    body: "Body",
    prompt: "Question?",
    topic: "Learning",
    createdAt: 0,
    updatedAt: 0,
  }));
  old.collections = Array.from({ length: 100 }, (_, i) => ({
    id: i === 0 ? "pocket" : `c-${i}`,
    name: `Collection ${i}`,
    ideaIds: [],
  }));
  old.readIds = [
    ...releaseCBaseline.cardIds,
    ...old.personalIdeas.map((idea: { id: string }) => idea.id),
  ];
  old.reviews = old.readIds.map((ideaId: string) => ({
    ideaId,
    dueAt: 0,
    lastReviewedAt: null,
    step: 0,
    attempts: 0,
    reflection: "",
  }));
  delete old.preferences.pinnedCollectionIds;
  delete old.preferences.language;
  delete old.preferences.searchPresets;
  // Escaped Unicode makes serialization large while each reflection stays below 4000.
  for (const row of old.reviews) {
    const remaining = 540_736 - JSON.stringify(old).length;
    row.reflection = "\u0001".repeat(Math.min(4000, Math.floor(remaining / 6)));
    const rest = 540_736 - JSON.stringify(old).length;
    if (rest < 6) {
      row.reflection += "x".repeat(rest);
      break;
    }
  }
  const raw = JSON.stringify(old);
  assert.equal(raw.length, 540_736);
  parseLibrary(raw);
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
  assert.equal(store.getSnapshot().phase, "ready");
  const migrated = store.getSnapshot().library;
  // Schema 11 adds 52 units for each of 216 Reviews plus 55 empty-array units.
  assert.equal(JSON.stringify(migrated).length, 560_218);
  assert.equal(maxLibraryCharacters, 597_250);
  assert.deepEqual(
    migrated.reviews.map(
      ({ suspended, reflectionRevision, assessmentRevision, ...row }) => row,
    ),
    old.reviews,
  );
  assert.equal(writes, 0);
  assert.throws(() => parseLibrary(raw + " "), /large/);
  const compact = raw.replace('"dueAt":0', '"dueAt":1e0');
  assert.throws(() => parseLibrary(compact), /large/);
  // One fewer collection leaves unused migration allowance. Compact numbers
  // must still satisfy v6's canonical bound, not borrow that unused allowance.
  old.collections.pop();
  const spare = old.reviews.find(
    (row: { reflection: string }) => row.reflection.length < 3900,
  );
  spare.reflection += "x".repeat(540_734 - JSON.stringify(old).length);
  const compactLegacy = JSON.stringify(old).replace('"dueAt":0', '"dueAt":1e7');
  assert.equal(compactLegacy.length, 540_736);
  assert.throws(() => parseLibrary(compactLegacy), /large|limit/);
  const full = structuredClone(migrated);
  for (const collection of full.collections) {
    const remaining = maxLibraryCharacters - JSON.stringify(full).length;
    collection.description = "x".repeat(Math.min(500, remaining));
    if (remaining <= 500) break;
  }
  assert.equal(JSON.stringify(full).length, maxLibraryCharacters);
  parseLibrary(JSON.stringify(full));
  full.collections[2].description += "x";
  assert.throws(() => parseLibrary(JSON.stringify(full)), /large|limit/);
});

test("Store failure preserves published controls, retry persists and Replace/recovery round trip", async () => {
  const original = addCollection(
    markRead(emptyLibrary(), ideas[0].id),
    "Weekend",
    "weekend",
  );
  const values = new Map([[storageKey, JSON.stringify(original)]]);
  let fail = true;
  const store = new LibraryStore({
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail) throw new Error("Full");
      values.set(key, value);
    },
  });
  await store.load();
  const before = store.getSnapshot().library;
  const change = (library: typeof before) =>
    setReviewSuspended(
      toggleCollectionPin(
        setCollectionDescription(library, "weekend", "Keep me"),
        "weekend",
      ),
      ideas[0].id,
      true,
      1000,
    );
  await assert.rejects(store.update(change), /Full/);
  assert.equal(store.getSnapshot().library, before);
  assert.equal(values.get(storageKey), JSON.stringify(original));
  fail = false;
  await store.update(change);
  const saved = store.getSnapshot().library;
  const reopened = new LibraryStore({
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      values.set(key, value);
    },
  });
  await reopened.load();
  assert.deepEqual(reopened.getSnapshot().library, saved);
  const writesBeforeConflict = new Map(values);
  const conflict = setCollectionDescription(saved, "weekend", "Other");
  await assert.rejects(
    reopened.restore(
      exportBackup(conflict),
      "merge",
      reopened.getSnapshot().library,
    ),
    /conflicting descriptions/,
  );
  assert.deepEqual(values, writesBeforeConflict);
  await reopened.restore(
    exportBackup(original),
    "replace",
    reopened.getSnapshot().library,
  );
  assert.deepEqual(reopened.getSnapshot().library, original);
  const recovery = await reopened.getRecovery();
  assert.equal(recovery?.raw, JSON.stringify(saved));
  assert.ok(recovery);
  await reopened.restoreRecovery(reopened.getSnapshot().library, recovery);
  assert.deepEqual(reopened.getSnapshot().library, saved);
});

test("merge rejects conflicting descriptions, adopts one nonblank, keeps current pins and combines pause independently of schedule", () => {
  const base = addCollection(
    markRead(emptyLibrary(), ideas[0].id),
    "Weekend",
    "weekend",
  );
  const current = toggleCollectionPin(
    setCollectionDescription(base, "weekend", "My plan"),
    "weekend",
  );
  let incoming = addCollection(
    markRead(emptyLibrary(), ideas[0].id),
    "WEEKEND",
    "incoming",
  );
  incoming = setCollectionDescription(incoming, "incoming", "Other plan");
  assert.throws(
    () => mergeLibraries(current, incoming),
    /description.*Weekend|Weekend.*description/i,
  );
  incoming = setCollectionDescription(incoming, "incoming", "");
  incoming = gradeReview(incoming, ideas[0].id, "remembered", "", 1000);
  const paused = setReviewSuspended(current, ideas[0].id, true, 2000);
  const merged = mergeLibraries(paused, incoming);
  assert.equal(merged.collections[1].description, "My plan");
  assert.deepEqual(merged.preferences.pinnedCollectionIds, ["weekend"]);
  assert.deepEqual(merged.reviews[0], {
    ...incoming.reviews[0],
    suspended: true,
  });
  const reversed = mergeLibraries(incoming, paused);
  assert.equal(reversed.collections[1].description, "My plan");
  assert.deepEqual(reversed.preferences.pinnedCollectionIds, []);
  assert.deepEqual(reversed.reviews, merged.reviews);
  assert.deepEqual(importBackup(exportBackup(merged)).library, merged);
});

test("pause excludes recall without grading and explicit resume retains future dates", () => {
  const library = markRead(emptyLibrary(), ideas[0].id);
  const paused = setReviewSuspended(library, ideas[0].id, true, 1000);
  assert.deepEqual(paused.reviews[0], {
    ...library.reviews[0],
    suspended: true,
  });
  assert.deepEqual(dueReviews(paused, 1000), []);
  assert.throws(
    () => gradeReview(paused, ideas[0].id, "remembered", "draft", 1000),
    /paused/,
  );
  const resumed = setReviewSuspended(paused, ideas[0].id, false, 1000);
  assert.deepEqual(resumed.reviews[0], { ...library.reviews[0], dueAt: 1000 });
  assert.equal(dueReviews(resumed, 1000).length, 1);
  assert.equal(setReviewSuspended(resumed, ideas[0].id, false, 2000), resumed);
  const graded = gradeReview(
    resumed,
    ideas[0].id,
    "remembered",
    "reflection",
    1000,
  );
  const futurePaused = setReviewSuspended(graded, ideas[0].id, true, 2000);
  assert.deepEqual(
    setReviewSuspended(futurePaused, ideas[0].id, false, 3000).reviews,
    graded.reviews,
  );
  assert.throws(() => setReviewSuspended(paused, ideas[0].id, false, NaN));
  assert.throws(() => setReviewSuspended(paused, "missing", true, 1000));
});

test("three pins change display order only and deletion removes a pin", () => {
  let library = emptyLibrary();
  for (const id of ["a", "b", "c", "d"])
    library = addCollection(library, id, id);
  const order = library.collections.map((item) => item.id);
  for (const id of ["c", "b", "d"]) library = toggleCollectionPin(library, id);
  assert.deepEqual(
    library.collections.map((item) => item.id),
    order,
  );
  assert.deepEqual(
    orderedCollections(library).map((item) => item.id),
    ["pocket", "b", "c", "d", "a"],
  );
  assert.throws(() => toggleCollectionPin(library, "a"), /3|three/);
  assert.throws(() => toggleCollectionPin(library, "pocket"), /Pocket|pocket/);
  library = toggleCollectionPin(library, "c");
  assert.deepEqual(
    orderedCollections(library).map((item) => item.id),
    ["pocket", "b", "d", "a", "c"],
  );
  library = deleteCollection(library, "b");
  assert.deepEqual(library.preferences.pinnedCollectionIds, ["d"]);
  assert.equal(
    parseLibrary(JSON.stringify(library)).preferences.pinnedCollectionIds[0],
    "d",
  );
});

test("private descriptions keep exact text, allow clearing, reject oversize without mutation", () => {
  const library = addCollection(emptyLibrary(), "Weekend", "weekend");
  const description = "  Quiet 🌱 experiments\nfor later.  ";
  const edited = setCollectionDescription(library, "weekend", description);
  assert.equal(edited.collections[1].description, description);
  assert.equal(library.collections[1].description, "");
  assert.equal(
    setCollectionDescription(edited, "weekend", description),
    edited,
  );
  assert.equal(
    setCollectionDescription(edited, "weekend", "").collections[1].description,
    "",
  );
  assert.throws(
    () => setCollectionDescription(edited, "weekend", "x".repeat(501)),
    /500/,
  );
  assert.equal(
    setCollectionDescription(edited, "weekend", "🌱".repeat(250)).collections[1]
      .description.length,
    500,
  );
  assert.throws(() => setCollectionDescription(edited, "missing", "x"));
});

test("v6 migration defaults preserve existing private text, schedule and learning", () => {
  const old = {
    version: 6,
    collections: [{ id: "pocket", name: "My pocket", ideaIds: [] }],
    readIds: [ideas[0].id],
    reviews: [
      {
        ideaId: ideas[0].id,
        dueAt: 0,
        lastReviewedAt: null,
        step: 0,
        attempts: 0,
        reflection: "Private 🌱 reflection",
      },
    ],
    personalIdeas: [],
    discovery: {
      onboardingDone: false,
      interests: [],
      dismissedIds: [],
      seenIds: [],
      resumeId: null,
      storyPositions: {},
    },
    learningEvents: [],
    preferences: {
      hiddenTopics: [],
      dailyGoal: 5,
      readerSize: "standard",
      followAlongHighlight: true,
    },
  };
  const migrated = parseLibrary(JSON.stringify(old));
  assert.equal(migrated.version, 11);
  assert.equal(migrated.collections[0].description, "");
  assert.equal(migrated.reviews[0].suspended, false);
  assert.deepEqual(migrated.preferences.pinnedCollectionIds, []);
  assert.deepEqual(
    migrated.reviews.map(
      ({ suspended, reflectionRevision, assessmentRevision, ...row }) => row,
    ),
    old.reviews,
  );
  assert.deepEqual(migrated.readIds, old.readIds);
  assert.deepEqual(migrated.learningEvents, old.learningEvents);
});

test("v7 rejects invalid controls and old schemas cannot smuggle new fields", () => {
  const library = markRead(emptyLibrary(), ideas[0].id);
  for (const mutate of [
    (value: typeof library) => {
      value.collections[0].description = "x".repeat(501);
    },
    (value: typeof library) => {
      Reflect.deleteProperty(value.collections[0], "description");
    },
    (value: typeof library) => {
      Reflect.set(value.reviews[0], "suspended", "yes");
    },
    (value: typeof library) => {
      value.preferences.pinnedCollectionIds = ["missing"];
    },
    (value: typeof library) => {
      value.preferences.pinnedCollectionIds = ["pocket"];
    },
    (value: typeof library) => {
      Reflect.set(value, "version", 6);
    },
  ]) {
    const candidate = structuredClone(library);
    mutate(candidate);
    assert.throws(() => parseLibrary(JSON.stringify(candidate)));
  }
});
