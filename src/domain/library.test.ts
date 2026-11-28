import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import {
  addCollection,
  emptyLibrary,
  markRead,
  parseLibrary,
  toggleSaved,
} from "./library.ts";
import { LibraryStore, type StorageAdapter } from "./storage.ts";

function memory() {
  let raw: string | null = null;
  let failRead = false;
  let failWrite = false;
  let writes = 0;
  const adapter: StorageAdapter = {
    async getItem(key) {
      if (failRead) throw new Error("Disk unavailable");
      return key === "microlearning.library.v1" ? raw : null;
    },
    async setItem(_key, value) {
      if (failWrite) throw new Error("Quota reached");
      raw = value;
      writes++;
    },
  };
  return {
    adapter,
    setRaw(value: string) {
      raw = value;
    },
    failReads(value: boolean) {
      failRead = value;
    },
    failWrites(value: boolean) {
      failWrite = value;
    },
    get writes() {
      return writes;
    },
    get raw() {
      return raw;
    },
  };
}
const firstId = ideas[0].id;
const secondId = ideas[1].id;

test("overlapping startup reads are coalesced and reopening does not reset progress", async () => {
  const pending = Promise.withResolvers<string | null>();
  let reads = 0;
  const store = new LibraryStore({
    async getItem() {
      reads++;
      return pending.promise;
    },
    async setItem() {},
  });
  const first = store.load();
  const second = store.load();
  assert.equal(reads, 1);
  pending.resolve(null);
  await Promise.all([first, second]);
  await store.update((state) => markRead(state, firstId));
  const readsAfterSave = reads;
  await store.load();
  assert.equal(reads, readsAfterSave);
  assert.deepEqual(store.getSnapshot().library.readIds, [firstId]);
});

test("a collection, saved idea and reading progress survive reopening", async () => {
  const disk = memory();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  await store.update((state) => addCollection(state, "For later", "later"));
  await store.update((state) => toggleSaved(state, firstId, "later"));
  await store.update((state) => markRead(state, firstId));
  const reopened = new LibraryStore(disk.adapter);
  await reopened.load();
  assert.equal(reopened.getSnapshot().phase, "ready");
  assert.deepEqual(reopened.getSnapshot().library.collections[1].ideaIds, [
    firstId,
  ]);
  assert.deepEqual(reopened.getSnapshot().library.readIds, [firstId]);
});
test("an unreadable library blocks writes and remains available for recovery", async () => {
  const disk = memory();
  const raw = JSON.stringify(toggleSaved(emptyLibrary(), firstId, "pocket"));
  disk.setRaw(raw);
  disk.failReads(true);
  const store = new LibraryStore(disk.adapter);
  await store.load();
  await assert.rejects(store.update((state) => markRead(state, secondId)));
  assert.equal(store.getSnapshot().phase, "error");
  assert.equal(disk.raw, raw);
  assert.equal(disk.writes, 0);
  disk.failReads(false);
  await store.load();
  assert.deepEqual(store.getSnapshot().library.collections[0].ideaIds, [
    firstId,
  ]);
});
test("malformed and future-version libraries never become an empty writable library", async () => {
  for (const raw of [
    "{broken",
    "{}",
    '{"version":99}',
    JSON.stringify({ ...emptyLibrary(), readIds: ["missing"] }),
    JSON.stringify({ ...emptyLibrary(), collections: [] }),
  ]) {
    const disk = memory();
    disk.setRaw(raw);
    const store = new LibraryStore(disk.adapter);
    await store.load();
    assert.equal(store.getSnapshot().phase, "error");
    await assert.rejects(store.update(() => emptyLibrary()));
    assert.equal(disk.raw, raw);
    assert.equal(disk.writes, 0);
  }
});
test("a failed save leaves the visible and stored library unchanged; retry works", async () => {
  const disk = memory();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  disk.failWrites(true);
  await assert.rejects(
    store.update((state) => toggleSaved(state, firstId, "pocket")),
  );
  assert.deepEqual(store.getSnapshot().library.collections[0].ideaIds, []);
  assert.equal(disk.raw, null);
  disk.failWrites(false);
  await store.update((state) => toggleSaved(state, firstId, "pocket"));
  assert.deepEqual(store.getSnapshot().library.collections[0].ideaIds, [
    firstId,
  ]);
});
test("concurrent saves are serialized without losing either change", async () => {
  const disk = memory();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  await Promise.all([
    store.update((state) => toggleSaved(state, firstId, "pocket")),
    store.update((state) => toggleSaved(state, secondId, "pocket")),
  ]);
  assert.deepEqual(store.getSnapshot().library.collections[0].ideaIds, [
    firstId,
    secondId,
  ]);
  assert.deepEqual(parseLibrary(disk.raw ?? "").collections[0].ideaIds, [
    firstId,
    secondId,
  ]);
});
test("invalid collection requests do not poison subsequent saves", async () => {
  const disk = memory();
  const store = new LibraryStore(disk.adapter);
  await store.load();
  await assert.rejects(
    store.update((state) => addCollection(state, "  ", "empty")),
  );
  await assert.rejects(
    store.update((state) => addCollection(state, "my POCKET", "duplicate")),
  );
  await store.update((state) => markRead(state, firstId));
  assert.deepEqual(store.getSnapshot().library.readIds, [firstId]);
});
test("one idea can belong to two collections and removal only changes its target", () => {
  let state = addCollection(emptyLibrary(), "Practice", "practice");
  state = toggleSaved(
    toggleSaved(state, firstId, "pocket"),
    firstId,
    "practice",
  );
  state = toggleSaved(state, firstId, "pocket");
  assert.deepEqual(
    state.collections.map((item) => item.ideaIds),
    [[], [firstId]],
  );
});
