import assert from "node:assert/strict";
import { test } from "node:test";
import { exportBackup, mergeLibraries } from "./backup.ts";
import { ideas } from "./catalog.ts";
import {
  addCollection,
  emptyLibrary,
  markRead,
  toggleSaved,
} from "./library.ts";
import { gradeReview } from "./reviews.ts";
import {
  LibraryStore,
  storageKey,
  recoveryKey,
  type StorageAdapter,
} from "./storage.ts";

const first = ideas[0].id;
const second = ideas[1].id;
function fixture() {
  const original = toggleSaved(emptyLibrary(), first, "pocket");
  const data = new Map([[storageKey, JSON.stringify(original)]]);
  let fail = false;
  const adapter: StorageAdapter = {
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail && key === storageKey)
        throw new Error("Interrupted active write");
      data.set(key, value);
    },
  };
  return {
    original,
    data,
    adapter,
    fail(value: boolean) {
      fail = value;
    },
  };
}
test("an interrupted recovery keeps its target across restart, and retry restores the correct library", async () => {
  const disk = fixture();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  await store.restore(
    exportBackup(markRead(emptyLibrary(), second)),
    "replace",
    store.getSnapshot().library,
  );
  const copy = await store.getRecovery();
  assert.ok(copy);
  disk.fail(true);
  await assert.rejects(
    store.restoreRecovery(store.getSnapshot().library, copy),
    /Interrupted/,
  );
  const reopened = new LibraryStore(disk.adapter);
  await reopened.load();
  const retained = await reopened.getRecovery();
  assert.deepEqual(retained, copy);
  assert.ok(retained);
  assert.deepEqual(reopened.getSnapshot().library.readIds, [second]);
  disk.fail(false);
  await reopened.restoreRecovery(reopened.getSnapshot().library, retained);
  assert.deepEqual(reopened.getSnapshot().library, disk.original);
});
test("ordinary writes reconcile a committed pending journal before changing active bytes", async () => {
  const disk = fixture();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  await store.restore(
    exportBackup(markRead(emptyLibrary(), second)),
    "replace",
    store.getSnapshot().library,
  );
  await store.update((library) =>
    addCollection(library, "After restore", "after"),
  );
  const reopened = new LibraryStore(disk.adapter);
  await reopened.load();
  const copy = await reopened.getRecovery();
  assert.ok(copy);
  assert.deepEqual(JSON.parse(copy.raw ?? "{}"), disk.original);
  await reopened.restoreRecovery(reopened.getSnapshot().library, copy);
  assert.deepEqual(reopened.getSnapshot().library, disk.original);
});
test("unchanged restore is a no-op that preserves the previous recovery", async () => {
  const disk = fixture();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  await store.restore(
    exportBackup(markRead(emptyLibrary(), second)),
    "replace",
    store.getSnapshot().library,
  );
  const journal = disk.data.get(recoveryKey);
  const result = await store.restore(
    exportBackup(store.getSnapshot().library),
    "replace",
    store.getSnapshot().library,
  );
  assert.equal(result.changed, false);
  assert.equal(disk.data.get(recoveryKey), journal);
});
test("confirmation is bound to the recovery copy that was actually previewed", async () => {
  const disk = fixture();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  await store.restore(
    exportBackup(markRead(emptyLibrary(), second)),
    "replace",
    store.getSnapshot().library,
  );
  const oldCopy = await store.getRecovery();
  assert.ok(oldCopy);
  await store.restore(
    exportBackup(emptyLibrary()),
    "replace",
    store.getSnapshot().library,
  );
  await assert.rejects(
    store.restoreRecovery(store.getSnapshot().library, oldCopy),
    /copy changed/,
  );
});
test("merging newer blank reflections cannot erase existing written thoughts, in either direction", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  const older = gradeReview(
    markRead(emptyLibrary(), first),
    first,
    "remembered",
    "Keep my thought.",
    now,
  );
  const newer = gradeReview(
    markRead(emptyLibrary(), first),
    first,
    "remembered",
    "",
    now + 1000,
  );
  assert.equal(
    mergeLibraries(older, newer).reviews[0].reflection,
    "Keep my thought.",
  );
  assert.equal(
    mergeLibraries(newer, older).reviews[0].reflection,
    "Keep my thought.",
  );
  assert.equal(
    mergeLibraries(older, newer).reviews[0].lastReviewedAt,
    now + 1000,
  );
});
