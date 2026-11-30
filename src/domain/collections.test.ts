import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import {
  addCollection,
  emptyLibrary,
  markRead,
  toggleSaved,
} from "./library.ts";
import {
  createCollectionFromSelection,
  deleteCollection,
  moveCollection,
  moveSavedIdea,
  renameCollection,
} from "./collections.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import { mergeLibraries } from "./backup.ts";

test("a renamed pocket never absorbs an incoming custom collection with the same name", () => {
  const current = renameCollection(emptyLibrary(), "pocket", "Work");
  const incoming = toggleSaved(
    addCollection(emptyLibrary(), "Work", "work"),
    ideas[0].id,
    "work",
  );
  const merged = mergeLibraries(current, incoming);
  assert.deepEqual(
    merged.collections.find((item) => item.id === "pocket")?.ideaIds,
    [],
  );
  assert.deepEqual(
    merged.collections.find((item) => item.id === "work")?.ideaIds,
    [ideas[0].id],
  );
});

test("renaming a collection trims its name and keeps saved learning intact", () => {
  const before = markRead(
    toggleSaved(emptyLibrary(), ideas[0].id, "pocket"),
    ideas[0].id,
  );
  const after = renameCollection(before, "pocket", "  My thinking shelf  ");
  assert.equal(after.collections[0].name, "My thinking shelf");
  assert.deepEqual(after.collections[0].ideaIds, [ideas[0].id]);
  assert.deepEqual(after.readIds, before.readIds);
  assert.deepEqual(after.reviews, before.reviews);
  assert.equal(before.collections[0].name, "My pocket");
  assert.equal(renameCollection(after, "pocket", "My thinking shelf"), after);
  for (const name of ["  ", "x".repeat(41)])
    assert.throws(() => renameCollection(before, "pocket", name), /1 to 40/);
  assert.throws(() => renameCollection(before, "missing", "Name"), /find/);
});

test("a rename cannot make two collections indistinguishable by name", () => {
  const before = addCollection(emptyLibrary(), "Weekend", "weekend");
  assert.throws(
    () => renameCollection(before, "weekend", "  MY POCKET  "),
    /already exists/,
  );
  assert.equal(before.collections[1].name, "Weekend");
});

test("collection edits publish only after saving and survive a failed delete then retry", async () => {
  let initial = addCollection(emptyLibrary(), "Weekend", "weekend");
  initial = toggleSaved(initial, ideas[0].id, "weekend");
  const values = new Map<string, string>([
    [storageKey, JSON.stringify(initial)],
  ]);
  let fail = false;
  const adapter = {
    async getItem(key: string) {
      return values.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      if (fail) throw new Error("Disk full");
      values.set(key, value);
    },
  };
  const store = new LibraryStore(adapter);
  await store.load();
  fail = true;
  await assert.rejects(
    store.update((state) => renameCollection(state, "weekend", "Reading")),
    /Disk full/,
  );
  assert.deepEqual(store.getSnapshot().library, initial);
  await assert.rejects(
    store.update((state) => deleteCollection(state, "weekend")),
    /Disk full/,
  );
  assert.deepEqual(store.getSnapshot().library, initial);
  fail = false;
  await store.update((state) => renameCollection(state, "weekend", "Reading"));
  await store.update((state) => deleteCollection(state, "weekend"));
  const reopened = new LibraryStore(adapter);
  await reopened.load();
  assert.deepEqual(reopened.getSnapshot().library.collections, [
    {
      id: "pocket",
      name: "My pocket",
      description: "",
      ideaIds: [ideas[0].id],
    },
  ]);
});

test("saved ideas reorder inside one collection without changing other copies", () => {
  let before = addCollection(emptyLibrary(), "Weekend", "weekend");
  for (const collection of ["pocket", "weekend"])
    for (const idea of ideas.slice(0, 3))
      before = toggleSaved(before, idea.id, collection);
  const after = moveSavedIdea(before, "weekend", ideas[2].id, "up");
  assert.deepEqual(after.collections[1].ideaIds, [
    ideas[0].id,
    ideas[2].id,
    ideas[1].id,
  ]);
  assert.deepEqual(
    after.collections[0].ideaIds,
    ideas.slice(0, 3).map((item) => item.id),
  );
  assert.deepEqual(
    moveSavedIdea(after, "weekend", ideas[2].id, "down"),
    before,
  );
  assert.equal(moveSavedIdea(before, "weekend", ideas[0].id, "up"), before);
  assert.equal(moveSavedIdea(before, "weekend", ideas[2].id, "down"), before);
  assert.throws(
    () => moveSavedIdea(before, "missing", ideas[0].id, "up"),
    /find/,
  );
  assert.throws(
    () => moveSavedIdea(before, "weekend", "missing", "up"),
    /saved/,
  );
});

test("collections move one place with stable IDs and no-op boundaries", () => {
  const before = addCollection(
    addCollection(emptyLibrary(), "Weekend", "weekend"),
    "Work",
    "work",
  );
  const after = moveCollection(before, "work", "up");
  assert.deepEqual(
    after.collections.map((item) => item.id),
    ["pocket", "work", "weekend"],
  );
  assert.deepEqual(moveCollection(after, "work", "down"), before);
  assert.equal(moveCollection(before, "pocket", "up"), before);
  assert.equal(moveCollection(before, "work", "down"), before);
  assert.deepEqual(
    before.collections.map((item) => item.id),
    ["pocket", "weekend", "work"],
  );
  assert.throws(() => moveCollection(before, "missing", "up"), /find/);
});

test("deleting a collection keeps every saved idea in pocket without changing learning", () => {
  let before = addCollection(emptyLibrary(), "Weekend", "weekend");
  before = toggleSaved(before, ideas[0].id, "pocket");
  before = toggleSaved(before, ideas[0].id, "weekend");
  before = toggleSaved(before, ideas[1].id, "weekend");
  before = markRead(before, ideas[1].id);
  const after = deleteCollection(before, "weekend");
  assert.deepEqual(after.collections, [
    {
      id: "pocket",
      name: "My pocket",
      description: "",
      ideaIds: [ideas[0].id, ideas[1].id],
    },
  ]);
  assert.deepEqual(after.readIds, before.readIds);
  assert.deepEqual(after.reviews, before.reviews);
  assert.deepEqual(after.personalIdeas, before.personalIdeas);
  assert.deepEqual(after.discovery, before.discovery);
  assert.equal(before.collections.length, 2);
  assert.throws(() => deleteCollection(before, "pocket"), /cannot delete/);
  assert.throws(() => deleteCollection(before, "missing"), /find/);
});

test("selected saves become one new collection in source order without changing learning", () => {
  let before = toggleSaved(emptyLibrary(), ideas[0].id, "pocket");
  before = toggleSaved(before, ideas[1].id, "pocket");
  before = markRead(before, ideas[0].id);
  const after = createCollectionFromSelection(
    before,
    "pocket",
    [ideas[1].id, ideas[0].id, ideas[1].id],
    "  Weekend  ",
    "weekend",
  );
  assert.deepEqual(after.collections[1], {
    id: "weekend",
    name: "Weekend",
    description: "",
    ideaIds: [ideas[0].id, ideas[1].id],
  });
  assert.deepEqual(after.collections[0], before.collections[0]);
  assert.deepEqual(after.reviews, before.reviews);
  assert.deepEqual(after.learningEvents, before.learningEvents);
  assert.equal(before.collections.length, 1);
});

test("new selection collections validate names, identity and stale selections before changing state", () => {
  const before = toggleSaved(emptyLibrary(), ideas[0].id, "pocket");
  const create = (ids: readonly string[], name = "Weekend", id = "weekend") =>
    createCollectionFromSelection(before, "pocket", ids, name, id);
  assert.throws(() => create([]), /Select at least/);
  assert.throws(() => create([ideas[1].id]), /no longer/);
  assert.throws(() => create([ideas[0].id], " "), /1 and 40/);
  assert.throws(() => create([ideas[0].id], "x".repeat(41)), /1 and 40/);
  assert.throws(() => create([ideas[0].id], "my pocket"), /already exists/);
  for (const id of ["pocket", "bad/id", "", "x".repeat(81)])
    assert.throws(() => create([ideas[0].id], "Weekend", id), /valid new/);
  const full = {
    ...before,
    collections: [
      ...before.collections,
      ...Array.from({ length: 99 }, (_, i) => ({
        id: `shelf-${i}`,
        name: `Shelf ${i}`,
        description: "",
        ideaIds: [],
      })),
    ],
  };
  assert.throws(
    () =>
      createCollectionFromSelection(
        full,
        "pocket",
        [ideas[0].id],
        "Weekend",
        "weekend",
      ),
    /100 collections/,
  );
  assert.equal(before.collections.length, 1);
});

test("creating a selected collection is one persisted action and failed writes publish nothing", async () => {
  let before = toggleSaved(emptyLibrary(), ideas[0].id, "pocket");
  before = toggleSaved(before, ideas[1].id, "pocket");
  const values = new Map([[storageKey, JSON.stringify(before)]]);
  let fail = true;
  let commits = 0;
  const adapter = {
    async getItem(key: string) {
      return values.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      if (key === storageKey && fail) throw new Error("Disk full");
      if (key === storageKey) commits++;
      values.set(key, value);
    },
  };
  const store = new LibraryStore(adapter);
  await store.load();
  const change = (state: typeof before) =>
    createCollectionFromSelection(
      state,
      "pocket",
      [ideas[1].id, ideas[0].id],
      "Weekend",
      "weekend",
    );
  await assert.rejects(store.update(change), /Disk full/);
  assert.deepEqual(store.getSnapshot().library, before);
  assert.equal(values.get(storageKey), JSON.stringify(before));
  assert.equal(commits, 0);
  fail = false;
  await store.update(change);
  assert.equal(commits, 1);
  const reopened = new LibraryStore(adapter);
  await reopened.load();
  assert.deepEqual(reopened.getSnapshot().library.collections[1], {
    id: "weekend",
    name: "Weekend",
    description: "",
    ideaIds: [ideas[0].id, ideas[1].id],
  });
  assert.deepEqual(reopened.getSnapshot().library.reviews, before.reviews);
});
