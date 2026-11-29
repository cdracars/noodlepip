import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { learnIdea } from "./discovery.ts";
import { emptyLibrary } from "./library.ts";
import { learnPracticedIdeas } from "./practice.ts";
import { LibraryStore, storageKey } from "./storage.ts";

test("explicitly learning practiced cards starts new recall after 24 hours and preserves existing schedules", () => {
  const now = 1_000_000;
  const before = learnIdea(emptyLibrary(), ideas[0].id, 500);
  const after = learnPracticedIdeas(before, [ideas[0].id, ideas[1].id], now);
  assert.deepEqual(after.readIds, [ideas[0].id, ideas[1].id]);
  assert.equal(
    after.reviews.find((review) => review.ideaId === ideas[1].id)?.dueAt,
    87_400_000,
  );
  assert.deepEqual(
    after.reviews.find((review) => review.ideaId === ideas[0].id),
    before.reviews[0],
  );
  assert.deepEqual(before.readIds, [ideas[0].id]);
});

test("a failed explicit practice save publishes no learning and retry keeps the entire batch", async () => {
  const saved = new Map<string, string>();
  let fail = true;
  const store = new LibraryStore({
    async getItem(key) {
      return saved.get(key) ?? null;
    },
    async setItem(key, value) {
      if (key === storageKey && fail) throw new Error("Full storage");
      saved.set(key, value);
    },
  });
  await store.load();
  await assert.rejects(
    store.update((library) =>
      learnPracticedIdeas(library, [ideas[0].id, ideas[1].id], 1_000),
    ),
    /Full storage/,
  );
  assert.deepEqual(store.getSnapshot().library.readIds, []);
  assert.equal(saved.has(storageKey), false);
  fail = false;
  await store.update((library) =>
    learnPracticedIdeas(library, [ideas[0].id, ideas[1].id], 1_000),
  );
  assert.deepEqual(store.getSnapshot().library.readIds, [
    ideas[0].id,
    ideas[1].id,
  ]);
  const reopened = new LibraryStore({
    async getItem(key) {
      return saved.get(key) ?? null;
    },
    async setItem(key, value) {
      saved.set(key, value);
    },
  });
  await reopened.load();
  assert.deepEqual(
    reopened.getSnapshot().library.reviews.map((review) => review.dueAt),
    [86_401_000, 86_401_000],
  );
});

test("an invalid practice card rejects the batch before any learning is published", () => {
  const before = emptyLibrary();
  assert.throws(
    () => learnPracticedIdeas(before, [ideas[0].id, "missing-idea"], 1_000),
    /find|idea/,
  );
  assert.deepEqual(before.readIds, []);
});
