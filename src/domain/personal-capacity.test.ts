import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyLibrary, parseLibrary, type Library } from "./library.ts";
import { exportBackup, importBackup, maxBackupBytes } from "./backup.ts";
import { LibraryStore, storageKey, recoveryKey } from "./storage.ts";
import { ideas } from "./catalog.ts";
import { newReview } from "./library.ts";

test("a previously valid near-cap v2 library migrates without losing text or writing storage", async () => {
  const legacy = {
    version: 2,
    collections: emptyLibrary().collections.map(({ id, name, ideaIds }) => ({
      id,
      name,
      ideaIds,
    })),
    readIds: ideas.map((idea) => idea.id),
    reviews: ideas.map((idea) => {
      const review = newReview(idea.id);
      Reflect.deleteProperty(review, "suspended");
      Reflect.deleteProperty(review, "reflectionRevision");
      Reflect.deleteProperty(review, "assessmentRevision");
      return review;
    }),
  };
  for (const review of legacy.reviews) {
    const remaining = 499_990 - JSON.stringify(legacy).length;
    const count = Math.min(4000, Math.floor(remaining / 6));
    review.reflection = "\u0001".repeat(count);
    const rest = 499_990 - JSON.stringify(legacy).length;
    if (count < 4000) {
      review.reflection += "x".repeat(rest);
      break;
    }
  }
  const raw = JSON.stringify(legacy);
  assert.equal(raw.length, 499_990);
  const store = new LibraryStore({
    async getItem(key) {
      return key === storageKey ? raw : null;
    },
    async setItem() {
      assert.fail("Loading must not write");
    },
  });
  await store.load();
  assert.equal(store.getSnapshot().phase, "ready");
  assert.deepEqual(
    store.getSnapshot().library.reviews,
    legacy.reviews.map((review) => ({
      ...review,
      suspended: false,
      reflectionRevision: null,
      assessmentRevision: null,
    })),
  );
  assert.deepEqual(store.getSnapshot().library.personalIdeas, []);
});

function largeLibrary(character: string, count = 76): Library {
  const personalIdeas = Array.from({ length: count }, (_, index) => ({
    id: `personal-size-${index}`,
    originId: `personal-size-${index}`,
    title: "A full thought",
    topic: "Learning" as const,
    body: character.repeat(6000 / character.length),
    prompt: "What will you remember?",
    createdAt: 1,
    updatedAt: 1,
    sourceAttachment: null,
  }));
  return parseLibrary(JSON.stringify({ ...emptyLibrary(), personalIdeas }));
}

test("large Unicode and escaped personal libraries export inside the file cap and round-trip", () => {
  for (const [character, count] of [
    ["漢", 76],
    ["😀", 76],
    ['"', 38],
    ["\nx", 38],
  ] as const) {
    const library = largeLibrary(character, count);
    const exported = exportBackup(library);
    assert.ok(Buffer.byteLength(exported, "utf8") < maxBackupBytes);
    assert.deepEqual(importBackup(exported).library, library);
  }
  assert.throws(() => largeLibrary("x", 100), /large|limit/);
});

test("an oversized recovery journal cannot change either stored copy, and a smaller restore can retry", async () => {
  const data = new Map<string, string>();
  const store = new LibraryStore({
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      assert.ok(value.length <= 900_000);
      assert.ok(Buffer.byteLength(value, "utf8") <= 1_800_000);
      data.set(key, value);
    },
  });
  await store.load();
  const original = largeLibrary("漢");
  await store.restore(
    exportBackup(original),
    "replace",
    store.getSnapshot().library,
  );
  const before = new Map(data);
  await assert.rejects(
    store.restore(
      exportBackup(largeLibrary("語")),
      "replace",
      store.getSnapshot().library,
    ),
    /recovery space/,
  );
  assert.deepEqual(data, before);
  assert.deepEqual(store.getSnapshot().library, original);
  await store.restore(
    exportBackup(emptyLibrary()),
    "replace",
    store.getSnapshot().library,
  );
  const recovered = await store.getRecovery();
  assert.ok(recovered?.raw);
  assert.deepEqual(parseLibrary(recovered.raw), original);
});

test("a semantic no-op import over v2 bytes preserves older recovery and does not write a migration", async () => {
  const current = emptyLibrary();
  const {
    personalIdeas: unused,
    discovery: omittedDiscovery,
    learningEvents: omittedEvents,
    preferences: omittedPreferences,
    externalCards: omittedExternal,
    packVersions: omittedVersions,
    retiredCards: omittedRetired,
    ...legacy
  } = current;
  assert.deepEqual(unused, []);
  assert.equal(omittedDiscovery.onboardingDone, false);
  assert.deepEqual(omittedEvents, []);
  assert.equal(omittedPreferences.dailyGoal, 5);
  assert.deepEqual(
    [omittedExternal, omittedVersions, omittedRetired],
    [[], [], []],
  );
  const raw = JSON.stringify({
    ...legacy,
    version: 2,
    collections: legacy.collections.map(({ id, name, ideaIds }) => ({
      id,
      name,
      ideaIds,
    })),
  });
  const journal = JSON.stringify({
    version: 2,
    current: { version: 1, createdAt: "2026-01-01T00:00:00Z", raw: null },
    pending: null,
  });
  const data = new Map([
    [storageKey, raw],
    [recoveryKey, journal],
  ]);
  const store = new LibraryStore({
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem() {
      assert.fail("No-op must not write");
    },
  });
  await store.load();
  assert.equal(
    (
      await store.restore(
        exportBackup(current),
        "merge",
        store.getSnapshot().library,
      )
    ).changed,
    false,
  );
  assert.equal(data.get(storageKey), raw);
  assert.equal(data.get(recoveryKey), journal);
});
