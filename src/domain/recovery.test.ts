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
  preservedRecoveryKey,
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

test("damaged recovery formats can be preserved and explicitly reset without changing the active library", async () => {
  for (const raw of [
    "{truncated",
    '{"version":3}',
    '{"version":1,"createdAt":"bad","raw":null}',
  ]) {
    const disk = fixture();
    disk.data.set(recoveryKey, raw);
    const store = new LibraryStore(disk.adapter);
    await store.load();
    const before = disk.data.get(storageKey);
    await assert.rejects(
      store.update((library) => markRead(library, second)),
      /recovery data is unreadable/,
    );
    await store.resetDamagedRecovery(raw);
    assert.equal(disk.data.get(storageKey), before);
    assert.equal(await store.getPreservedRecovery(), raw);
    await store.update((library) => markRead(library, second));
    assert.deepEqual(store.getSnapshot().library.readIds, [second]);
  }
});
test("recovery read failure cannot be mistaken for a damaged format or reset", async () => {
  const disk = fixture();
  const store = new LibraryStore({
    ...disk.adapter,
    async getItem(key) {
      if (key === recoveryKey) throw new Error("Recovery storage unavailable");
      return disk.adapter.getItem(key);
    },
  });
  await store.load();
  await assert.rejects(
    store.resetDamagedRecovery("{bad"),
    /storage unavailable/,
  );
  assert.equal(disk.data.has(preservedRecoveryKey), false);
});
test("failed preservation leaves the damaged recovery slot untouched", async () => {
  const disk = fixture();
  disk.data.set(recoveryKey, "{bad");
  const store = new LibraryStore({
    ...disk.adapter,
    async setItem(key, value) {
      if (key === preservedRecoveryKey) throw new Error("Preservation failed");
      await disk.adapter.setItem(key, value);
    },
  });
  await store.load();
  await assert.rejects(
    store.resetDamagedRecovery("{bad"),
    /Preservation failed/,
  );
  assert.equal(disk.data.get(recoveryKey), "{bad");
});
test("failure of the optional journal promotion leaves a resolvable committed recovery", async () => {
  const disk = fixture();
  let writes = 0;
  const store = new LibraryStore({
    ...disk.adapter,
    async setItem(key, value) {
      if (key === recoveryKey && ++writes === 2)
        throw new Error("Promotion failed");
      await disk.adapter.setItem(key, value);
    },
  });
  await store.load();
  const result = await store.restore(
    exportBackup(markRead(emptyLibrary(), second)),
    "replace",
    store.getSnapshot().library,
  );
  assert.equal(result.changed, true);
  assert.deepEqual(
    JSON.parse((await store.getRecovery())?.raw ?? "{}"),
    disk.original,
  );
  const reopened = new LibraryStore(disk.adapter);
  await reopened.load();
  await reopened.update((library) =>
    addCollection(library, "After interruption", "after"),
  );
  assert.deepEqual(
    JSON.parse((await reopened.getRecovery())?.raw ?? "{}"),
    disk.original,
  );
});
test("after two committed restores, outside active-key damage still leaves the latest recovery", async () => {
  const disk = fixture();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  const middle = markRead(emptyLibrary(), second);
  await store.restore(
    exportBackup(middle),
    "replace",
    store.getSnapshot().library,
  );
  await store.restore(
    exportBackup(emptyLibrary()),
    "replace",
    store.getSnapshot().library,
  );
  disk.data.set(storageKey, "{damaged");
  const reopened = new LibraryStore(disk.adapter);
  await reopened.load();
  assert.deepEqual(
    JSON.parse((await reopened.getRecovery())?.raw ?? "{}"),
    middle,
  );
});
test("merge retains both distinct reflections and refuses an oversized combined note", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  const older = gradeReview(
    markRead(emptyLibrary(), first),
    first,
    "remembered",
    "Earlier thought",
    now,
  );
  const newer = gradeReview(
    markRead(emptyLibrary(), first),
    first,
    "remembered",
    "Later thought",
    now + 1000,
  );
  const merged = mergeLibraries(older, newer);
  assert.ok(merged.reviews[0].reflection.includes("Earlier thought"));
  assert.ok(merged.reviews[0].reflection.includes("Later thought"));
  assert.deepEqual(mergeLibraries(merged, newer), merged);
  const longFirst = gradeReview(
    markRead(emptyLibrary(), first),
    first,
    "remembered",
    "a".repeat(3000),
    now,
  );
  const longSecond = gradeReview(
    markRead(emptyLibrary(), first),
    first,
    "remembered",
    "b".repeat(3000),
    now + 1000,
  );
  assert.throws(
    () => mergeLibraries(longFirst, longSecond),
    /4,000 characters/,
  );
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
