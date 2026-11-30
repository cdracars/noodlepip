import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import { exportBackup } from "./backup.ts";
import { deleteCollection } from "./collections.ts";
import { removeIdeasFromCollection } from "./bulk-collections.ts";
import {
  addCollection,
  emptyLibrary,
  markRead,
  toggleSaved,
  type Library,
} from "./library.ts";
import { removePersonalIdea, savePersonalIdea } from "./personal-ideas.ts";
import {
  captureRemovalUndo,
  restoreRemovalUndo,
  RemovalUndoUnavailable,
  type RemovalUndo,
  type RemovalUndoReason,
} from "./collection-undo.ts";
import { LibraryStore, storageKey, type StorageAdapter } from "./storage.ts";

function seededLibrary(count: number): Library {
  let library = addCollection(emptyLibrary(), "Weekend", "weekend");
  for (const idea of ideas.slice(0, count))
    library = toggleSaved(library, idea.id, "weekend");
  return library;
}

function storeWith(library: Library) {
  const values = new Map<string, string>([
    [storageKey, JSON.stringify(library)],
  ]);
  const control = { failStorageWrites: false };
  const adapter: StorageAdapter = {
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      if (control.failStorageWrites && key === storageKey)
        throw new Error("Quota reached");
      values.set(key, value);
    },
  };
  return { store: new LibraryStore(adapter), values, control };
}

function collectionIds(store: LibraryStore, collectionId: string): string[] {
  const found = store
    .getSnapshot()
    .library.collections.find((item) => item.id === collectionId);
  return [...(found?.ideaIds ?? [])];
}

// Records the token only after the removal write resolves, as Pocket must.
async function removeThroughStore(
  store: LibraryStore,
  collectionId: string,
  ids: string[],
): Promise<RemovalUndo> {
  const holder: { undo?: RemovalUndo } = {};
  await store.update((state) => {
    holder.undo = captureRemovalUndo(
      state,
      collectionId,
      ids,
      store.getSnapshot().baselineRevision,
    );
    return removeIdeasFromCollection(state, collectionId, ids);
  });
  if (!holder.undo) throw new Error("Removal produced no undo token.");
  return holder.undo;
}

async function undoThroughStore(
  store: LibraryStore,
  undo: RemovalUndo,
): Promise<string[]> {
  const holder: { restored?: string[] } = {};
  await store.update((state) => {
    const result = restoreRemovalUndo(
      state,
      undo,
      store.getSnapshot().baselineRevision,
    );
    holder.restored = result.restoredIds;
    return result.library;
  });
  return holder.restored ?? [];
}

test("undoing a single removal through LibraryStore restores the idea between its original neighbours", async () => {
  const [first, second, third, fourth] = ideas
    .slice(0, 4)
    .map((idea) => idea.id);
  const { store } = storeWith(seededLibrary(4));
  await store.load();

  const undo = await removeThroughStore(store, "weekend", [second]);
  assert.deepEqual(collectionIds(store, "weekend"), [first, third, fourth]);

  const restored = await undoThroughStore(store, undo);
  assert.deepEqual(restored, [second]);
  assert.deepEqual(collectionIds(store, "weekend"), [
    first,
    second,
    third,
    fourth,
  ]);
});

async function assertUnavailable(
  promise: Promise<unknown>,
  reason: RemovalUndoReason,
): Promise<void> {
  await assert.rejects(
    promise,
    (error: unknown) =>
      error instanceof RemovalUndoUnavailable && error.reason === reason,
  );
}

test("a failed undo write leaves the removal in place and the same token restores on retry", async () => {
  const [first, second, third] = ideas.slice(0, 3).map((idea) => idea.id);
  const { store, control } = storeWith(seededLibrary(3));
  await store.load();
  const undo = await removeThroughStore(store, "weekend", [second]);
  const removed = store.getSnapshot().library;

  control.failStorageWrites = true;
  await assert.rejects(undoThroughStore(store, undo), /Quota reached/);
  assert.deepEqual(store.getSnapshot().library, removed);
  assert.deepEqual(collectionIds(store, "weekend"), [first, third]);

  control.failStorageWrites = false;
  assert.deepEqual(await undoThroughStore(store, undo), [second]);
  assert.deepEqual(collectionIds(store, "weekend"), [first, second, third]);
});

test("an external reload that changes the saved library invalidates the undo token without writing", async () => {
  const [first, second, third] = ideas.slice(0, 3).map((idea) => idea.id);
  const { store, values } = storeWith(seededLibrary(3));
  await store.load();
  const undo = await removeThroughStore(store, "weekend", [second]);

  const external = addCollection(store.getSnapshot().library, "Work", "work");
  values.set(storageKey, JSON.stringify(external));
  await store.reload();
  const writtenBefore = values.get(storageKey);

  await assertUnavailable(undoThroughStore(store, undo), "baseline-changed");
  assert.equal(values.get(storageKey), writtenBefore);
  assert.deepEqual(collectionIds(store, "weekend"), [first, third]);
});

test("undo is unavailable after its collection is deleted, and a deleted personal idea is never resurrected", async () => {
  let personal = addCollection(emptyLibrary(), "Weekend", "weekend");
  personal = savePersonalIdea(
    personal,
    {
      title: "Field note to keep",
      body: "Private writing must not come back through undo.",
      prompt: "Where does this live?",
      topic: "Learning",
    },
    "personal-undo-note",
    1_700_000_000_000,
    null,
  );
  personal = toggleSaved(personal, "personal-undo-note", "weekend");
  const deletedWriting = storeWith(personal);
  await deletedWriting.store.load();
  const writingUndo = await removeThroughStore(
    deletedWriting.store,
    "weekend",
    ["personal-undo-note"],
  );
  await deletedWriting.store.update((state) =>
    removePersonalIdea(state, "personal-undo-note"),
  );
  await assertUnavailable(
    undoThroughStore(deletedWriting.store, writingUndo),
    "identity-deleted",
  );
  assert.equal(
    deletedWriting.store.getSnapshot().library.personalIdeas.length,
    0,
  );

  const [, second] = ideas.slice(0, 3).map((idea) => idea.id);
  const deletedCollection = storeWith(seededLibrary(3));
  await deletedCollection.store.load();
  const collectionUndo = await removeThroughStore(
    deletedCollection.store,
    "weekend",
    [second],
  );
  await deletedCollection.store.update((state) =>
    deleteCollection(state, "weekend"),
  );
  await assertUnavailable(
    undoThroughStore(deletedCollection.store, collectionUndo),
    "collection-missing",
  );
});

test("adjacent removed ideas return in their original order before later saves", async () => {
  const [a, b, c, d, e] = ideas.slice(0, 5).map((idea) => idea.id);
  const f = ideas[5].id;
  const { store } = storeWith(seededLibrary(5));
  await store.load();
  const undo = await removeThroughStore(store, "weekend", [b, c]);
  await store.update((state) => toggleSaved(state, f, "weekend"));

  assert.deepEqual(await undoThroughStore(store, undo), [b, c]);
  assert.deepEqual(collectionIds(store, "weekend"), [a, b, c, d, e, f]);
});

test("a re-saved idea is not duplicated and later saves keep their relative order", async () => {
  const [a, b, c, d, e] = ideas.slice(0, 5).map((idea) => idea.id);
  const f = ideas[5].id;
  const { store } = storeWith(seededLibrary(5));
  await store.load();
  const undo = await removeThroughStore(store, "weekend", [b, c]);
  await store.update((state) => toggleSaved(state, f, "weekend"));
  await store.update((state) => toggleSaved(state, b, "weekend"));

  assert.deepEqual(await undoThroughStore(store, undo), [c]);
  assert.deepEqual(collectionIds(store, "weekend"), [a, c, d, e, f, b]);
});

test("a removed idea falls back to its next surviving neighbour, then to the end", async () => {
  const [a, b, c, d, e] = ideas.slice(0, 5).map((idea) => idea.id);

  const nextAnchor = storeWith(seededLibrary(5));
  await nextAnchor.store.load();
  const toNext = await removeThroughStore(nextAnchor.store, "weekend", [c]);
  await nextAnchor.store.update((state) =>
    removeIdeasFromCollection(state, "weekend", [b]),
  );
  assert.deepEqual(await undoThroughStore(nextAnchor.store, toNext), [c]);
  assert.deepEqual(collectionIds(nextAnchor.store, "weekend"), [a, c, d, e]);

  const noAnchor = storeWith(seededLibrary(5));
  await noAnchor.store.load();
  const toEnd = await removeThroughStore(noAnchor.store, "weekend", [c]);
  await noAnchor.store.update((state) =>
    removeIdeasFromCollection(state, "weekend", [b, d, e]),
  );
  assert.deepEqual(await undoThroughStore(noAnchor.store, toEnd), [c]);
  assert.deepEqual(collectionIds(noAnchor.store, "weekend"), [a, c]);
});

test("same-baseline updates to other collections and reviews survive undo", async () => {
  const [a, b, c, d, e] = ideas.slice(0, 5).map((idea) => idea.id);
  const { store } = storeWith(seededLibrary(5));
  await store.load();
  const undo = await removeThroughStore(store, "weekend", [b]);
  await store.update((state) =>
    markRead(toggleSaved(addCollection(state, "Work", "work"), a, "work"), e),
  );

  assert.deepEqual(await undoThroughStore(store, undo), [b]);
  const library = store.getSnapshot().library;
  assert.deepEqual(collectionIds(store, "weekend"), [a, b, c, d, e]);
  assert.deepEqual(
    library.collections.find((item) => item.id === "work")?.ideaIds,
    [a],
  );
  assert.deepEqual(library.readIds, [e]);
});

test("a failed removal write yields no undo token, and an unchanged reload keeps a valid token", async () => {
  const [first, second, third] = ideas.slice(0, 3).map((idea) => idea.id);
  const { store, control, values } = storeWith(seededLibrary(3));
  await store.load();

  control.failStorageWrites = true;
  await assert.rejects(
    removeThroughStore(store, "weekend", [second]),
    /Quota reached/,
  );
  assert.deepEqual(collectionIds(store, "weekend"), [first, second, third]);

  control.failStorageWrites = false;
  const undo = await removeThroughStore(store, "weekend", [second]);
  await store.reload();
  assert.deepEqual(await undoThroughStore(store, undo), [second]);
  assert.deepEqual(collectionIds(store, "weekend"), [first, second, third]);
  assert.ok(values.get(storageKey));
});

test("replacing the library from a backup invalidates a pending undo", async () => {
  const [, second, third] = ideas.slice(0, 3).map((idea) => idea.id);
  const { store } = storeWith(seededLibrary(3));
  await store.load();
  const undo = await removeThroughStore(store, "weekend", [second]);
  const replacement = toggleSaved(emptyLibrary(), third, "pocket");

  await store.restore(
    exportBackup(replacement),
    "replace",
    store.getSnapshot().library,
  );
  await assertUnavailable(undoThroughStore(store, undo), "baseline-changed");
  assert.deepEqual(
    store.getSnapshot().library.collections,
    replacement.collections,
  );
});
