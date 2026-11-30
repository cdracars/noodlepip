import assert from "node:assert/strict";
import { test } from "node:test";
import { exportBackup, importBackup, mergeLibraries } from "./backup.ts";
import { ideas } from "./catalog.ts";
import {
  addCollection,
  emptyLibrary,
  markRead,
  parseLibrary,
  toggleSaved,
} from "./library.ts";
import { dueReviews, gradeReview } from "./reviews.ts";
import {
  LibraryStore,
  recoveryKey,
  storageKey,
  type StorageAdapter,
} from "./storage.ts";

const first = ideas[0].id;
const second = ideas[1].id;
const day = 86_400_000;
const now = Date.parse("2026-11-28T15:00:00Z");

function disk(raw: string | null = null) {
  const data = new Map<string, string>();
  if (raw !== null) data.set(storageKey, raw);
  const events: string[] = [];
  let failedKey: string | null = null;
  let failReads = false;
  const adapter: StorageAdapter = {
    async getItem(key) {
      if (failReads) throw new Error("Read unavailable");
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      events.push(key);
      if (key === failedKey) throw new Error("Write unavailable");
      data.set(key, value);
    },
  };
  return {
    data,
    adapter,
    events,
    failWrites(key: string | null) {
      failedKey = key;
    },
    failReads(value: boolean) {
      failReads = value;
    },
  };
}

test("version 1 migration keeps collections and read IDs and enrolls old reads without writing", async () => {
  const legacy = JSON.stringify({
    version: 1,
    collections: [{ id: "pocket", name: "My pocket", ideaIds: [first] }],
    readIds: [first],
  });
  const state = disk(legacy);
  const store = new LibraryStore(state.adapter);
  await store.load();
  const library = store.getSnapshot().library;
  assert.equal(library.version, 10);
  assert.deepEqual(library.collections[0].ideaIds, [first]);
  assert.deepEqual(library.readIds, [first]);
  assert.equal(dueReviews(library, now)[0].ideaId, first);
  assert.equal(state.data.get(storageKey), legacy);
  assert.deepEqual(state.events, []);
});
test("backup round trip preserves saved ideas, schedules and reflections", () => {
  const library = gradeReview(
    toggleSaved(markRead(emptyLibrary(), first), first, "pocket"),
    first,
    "remembered",
    "Use this on Monday.",
    now,
  );
  const restored = importBackup(exportBackup(library));
  assert.deepEqual(restored.library, library);
});
test("invalid, future and oversized backups are rejected", () => {
  for (const raw of [
    "{broken",
    "{}",
    JSON.stringify({
      format: "noodlepip.backup",
      version: 9,
      exportedAt: new Date().toISOString(),
      library: emptyLibrary(),
    }),
    "a".repeat(500_001),
    exportBackup(emptyLibrary()).replace(
      '"reviews": []',
      '"reviews": [{"ideaId":"missing"}]',
    ),
  ])
    assert.throws(() => importBackup(raw));
});
test("merge combines matching names, preserves ID collisions and selects the most recent review", () => {
  let current = addCollection(emptyLibrary(), "Work", "notes");
  current = toggleSaved(markRead(current, first), first, "notes");
  current = gradeReview(current, first, "remembered", "Old reflection", now);
  let incoming = addCollection(emptyLibrary(), "Personal", "notes");
  incoming = addCollection(incoming, "WORK", "other-id");
  incoming = toggleSaved(incoming, second, "other-id");
  incoming = gradeReview(
    markRead(incoming, first),
    first,
    "again",
    "New reflection",
    now + day,
  );
  const merged = mergeLibraries(current, incoming);
  assert.deepEqual(
    merged.collections.find((item) => item.name === "Work")?.ideaIds,
    [first, second],
  );
  assert.ok(
    merged.collections.some(
      (item) => item.name === "Personal" && item.id !== "notes",
    ),
  );
  assert.ok(merged.reviews[0].reflection.includes("Old reflection"));
  assert.ok(merged.reviews[0].reflection.includes("New reflection"));
  assert.deepEqual(current.collections[1].ideaIds, [first]);
});
test("restoring writes recovery before the active library; undo survives reopening", async () => {
  const original = JSON.stringify(toggleSaved(emptyLibrary(), first, "pocket"));
  const state = disk(original);
  const store = new LibraryStore(state.adapter);
  await store.load();
  await store.restore(
    exportBackup(markRead(emptyLibrary(), second)),
    "replace",
    store.getSnapshot().library,
  );
  assert.deepEqual(state.events, [recoveryKey, storageKey, recoveryKey]);
  assert.equal((await store.getRecovery())?.raw, original);
  const reopened = new LibraryStore(state.adapter);
  await reopened.load();
  const recovery = await reopened.getRecovery();
  assert.ok(recovery);
  await reopened.restoreRecovery(reopened.getSnapshot().library, recovery);
  assert.deepEqual(reopened.getSnapshot().library.collections[0].ideaIds, [
    first,
  ]);
  assert.deepEqual(reopened.getSnapshot().library.readIds, []);
});
test("a failed recovery write cannot change the active library", async () => {
  const original = JSON.stringify(markRead(emptyLibrary(), first));
  const state = disk(original);
  const store = new LibraryStore(state.adapter);
  await store.load();
  const before = store.getSnapshot().library;
  state.failWrites(recoveryKey);
  await assert.rejects(
    store.restore(exportBackup(emptyLibrary()), "replace", before),
  );
  assert.equal(state.data.get(storageKey), original);
  assert.equal(store.getSnapshot().library, before);
  assert.deepEqual(state.events, [recoveryKey]);
  state.failWrites(null);
  await store.restore(exportBackup(emptyLibrary()), "replace", before);
  assert.deepEqual(store.getSnapshot().library.readIds, []);
});
test("a failed active-library write keeps both the visible state and a usable recovery copy", async () => {
  const original = JSON.stringify(markRead(emptyLibrary(), first));
  const state = disk(original);
  const store = new LibraryStore(state.adapter);
  await store.load();
  const before = store.getSnapshot().library;
  state.failWrites(storageKey);
  await assert.rejects(
    store.restore(exportBackup(emptyLibrary()), "replace", before),
  );
  assert.equal(store.getSnapshot().library, before);
  assert.equal(state.data.get(storageKey), original);
  assert.equal((await store.getRecovery())?.raw, original);
});
test("a stale preview and another-window change are rejected before recovery is overwritten", async () => {
  const state = disk();
  const store = new LibraryStore(state.adapter);
  await store.load();
  const before = store.getSnapshot().library;
  await store.update((library) => markRead(library, first));
  await assert.rejects(
    store.restore(exportBackup(emptyLibrary()), "replace", before),
    /preview/,
  );
  const latest = store.getSnapshot().library;
  state.data.set(storageKey, JSON.stringify(markRead(latest, second)));
  await assert.rejects(
    store.restore(exportBackup(emptyLibrary()), "replace", latest),
    /another window/,
  );
  assert.equal(state.data.has(recoveryKey), false);
});
test("a valid backup can replace corrupt bytes while retaining the exact corrupt recovery copy", async () => {
  const state = disk("{broken");
  const store = new LibraryStore(state.adapter);
  await store.load();
  assert.equal(store.getSnapshot().phase, "error");
  await store.restore(
    exportBackup(markRead(emptyLibrary(), first)),
    "replace",
    store.getSnapshot().library,
  );
  assert.equal(store.getSnapshot().phase, "ready");
  assert.equal((await store.getRecovery())?.raw, "{broken");
});
test("an unavailable original blocks restore rather than treating it as empty", async () => {
  const state = disk();
  state.failReads(true);
  const store = new LibraryStore(state.adapter);
  await store.load();
  await assert.rejects(
    store.restore(
      exportBackup(emptyLibrary()),
      "replace",
      store.getSnapshot().library,
    ),
    /Reconnect/,
  );
  assert.deepEqual(state.events, []);
});

test("another window cannot silently replace a newer library during an ordinary save", async () => {
  const state = disk();
  const firstStore = new LibraryStore(state.adapter);
  const secondStore = new LibraryStore(state.adapter);
  await Promise.all([firstStore.load(), secondStore.load()]);
  await firstStore.update((library) => markRead(library, first));
  await assert.rejects(
    secondStore.update((library) => markRead(library, second)),
    /another window/,
  );
  assert.equal(secondStore.getSnapshot().phase, "error");
  await secondStore.load();
  await secondStore.update((library) => markRead(library, second));
  assert.deepEqual(parseLibrary(state.data.get(storageKey) ?? "").readIds, [
    first,
    second,
  ]);
});
test("an empty device can recover its pre-restore empty library", async () => {
  const state = disk();
  const store = new LibraryStore(state.adapter);
  await store.load();
  await store.restore(
    exportBackup(markRead(emptyLibrary(), first)),
    "replace",
    store.getSnapshot().library,
  );
  const recovery = await store.getRecovery();
  assert.ok(recovery);
  await store.restoreRecovery(store.getSnapshot().library, recovery);
  assert.deepEqual(store.getSnapshot().library, emptyLibrary());
});
test("review scheduling advances only at due time and never by repeated reading", () => {
  let library = markRead(emptyLibrary(), first);
  assert.equal(dueReviews(library, now).length, 1);
  library = gradeReview(library, first, "remembered", "A reflection", now);
  assert.equal(library.reviews[0].dueAt, now + day);
  assert.throws(
    () => gradeReview(library, first, "remembered", "", now),
    /already scheduled/,
  );
  assert.throws(
    () => gradeReview(library, first, "remembered", "", now + day - 1),
    /already scheduled/,
  );
  assert.deepEqual(markRead(library, first).reviews, library.reviews);
  library = gradeReview(library, first, "remembered", "", now + day);
  assert.equal(library.reviews[0].dueAt, now + 4 * day);
  assert.equal(library.reviews[0].reflection, "A reflection");
  library = gradeReview(
    library,
    first,
    "again",
    "Try a smaller example",
    now + 4 * day,
  );
  assert.equal(library.reviews[0].dueAt, now + 5 * day);
  assert.equal(library.reviews[0].step, 0);
});
test("review intervals cap safely and malformed schedules are rejected", () => {
  let library = markRead(emptyLibrary(), first);
  let time = now;
  for (let count = 0; count < 12; count++) {
    library = gradeReview(library, first, "remembered", "", time);
    time = library.reviews[0].dueAt;
  }
  assert.equal(library.reviews[0].step, 6);
  assert.equal(
    library.reviews[0].dueAt - (library.reviews[0].lastReviewedAt ?? 0),
    120 * day,
  );
  for (const patch of [
    { dueAt: -1 },
    { step: 7 },
    { attempts: -1 },
    { reflection: "a".repeat(4001) },
    { lastReviewedAt: null },
  ]) {
    assert.throws(() =>
      parseLibrary(
        JSON.stringify({
          ...library,
          reviews: [{ ...library.reviews[0], ...patch }],
        }),
      ),
    );
  }
});
test("two simultaneous grade requests count once, and the queue remains usable", async () => {
  const state = disk(JSON.stringify(markRead(emptyLibrary(), first)));
  const store = new LibraryStore(state.adapter);
  await store.load();
  const results = await Promise.allSettled([
    store.update((library) =>
      gradeReview(library, first, "remembered", "First answer", now),
    ),
    store.update((library) =>
      gradeReview(library, first, "remembered", "Second answer", now),
    ),
  ]);
  assert.equal(results.filter((item) => item.status === "fulfilled").length, 1);
  assert.equal(store.getSnapshot().library.reviews[0].attempts, 1);
  await store.update((library) => markRead(library, second));
  assert.equal(store.getSnapshot().library.reviews.length, 2);
});
