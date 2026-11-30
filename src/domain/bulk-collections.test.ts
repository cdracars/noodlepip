import assert from "node:assert/strict";
import { test } from "node:test";
import { exportBackup } from "./backup.ts";
import { ideas } from "./catalog.ts";
import {
  addCollection,
  emptyLibrary,
  markRead,
  parseLibrary,
  toggleSaved,
  type Library,
} from "./library.ts";
import { savePersonalIdea } from "./personal-ideas.ts";
import { LibraryStore, storageKey, type StorageAdapter } from "./storage.ts";
import {
  addIdeasToCollection,
  duplicateCollection,
  makeCollectionId,
  moveIdeasBetweenCollections,
  reconcileSelection,
  removeIdeasFromCollection,
  selectFilteredIdeas,
  selectionSummary,
  suggestDuplicateName,
  toggleIdeaSelection,
} from "./bulk-collections.ts";

function libraryWithCollections(): Library {
  let library = addCollection(
    addCollection(emptyLibrary(), "Weekend", "weekend"),
    "Work",
    "work",
  );
  for (const idea of ideas.slice(0, 4))
    library = toggleSaved(library, idea.id, "weekend");
  library = toggleSaved(library, ideas[1].id, "work");
  library = toggleSaved(library, ideas[4].id, "work");
  library = markRead(library, ideas[0].id);
  library = {
    ...library,
    learningEvents: [{ ideaId: ideas[0].id, learnedAt: 1_700_000_000_000 }],
    preferences: {
      hiddenTopics: ["History"],
      dailyGoal: 5,
      readerSize: "large",
      followAlongHighlight: false,
      pinnedCollectionIds: [],
      language: "system",
      searchPresets: [],
      planMode: "ideas", readingMinutes: 5, readerSurface: "paper",
    },
  };
  return library;
}

test("selection helpers toggle individuals, select only filtered results, track outside-filter count, and prune deleted IDs", () => {
  const valid = ideas.slice(0, 4).map((idea) => idea.id);
  const filtered = [valid[1], valid[3]];

  // P078: individual toggle without mutating input
  const one = toggleIdeaSelection([], valid[2], valid);
  assert.deepEqual(one, [valid[2]]);
  assert.deepEqual(toggleIdeaSelection(one, valid[2], valid), []);

  // P079: select-all applies only to current filtered results
  const onlyFiltered = selectFilteredIdeas([], filtered, valid);
  assert.deepEqual(onlyFiltered, [valid[1], valid[3]]);
  assert.equal(onlyFiltered.includes(valid[0]), false);
  assert.equal(onlyFiltered.includes(valid[2]), false);

  // Preserves ordinary selection on search change and counts selected outside filter
  const keptOnSearch = selectionSummary([valid[0]], filtered, valid);
  assert.deepEqual(keptOnSearch, {
    selectedIds: [valid[0]],
    totalSelected: 1,
    visibleSelected: 0,
    outsideFilterCount: 1,
    allVisibleSelected: false,
  });

  // Select-all filtered unions filtered items while preserving prior outside-filter selection
  const combined = selectFilteredIdeas([valid[0]], filtered, valid);
  assert.deepEqual(combined, [valid[0], valid[1], valid[3]]);
  assert.deepEqual(selectionSummary(combined, filtered, valid), {
    selectedIds: [valid[0], valid[1], valid[3]],
    totalSelected: 3,
    visibleSelected: 2,
    outsideFilterCount: 1,
    allVisibleSelected: true,
  });

  // Guard stale UI against deleted/removed IDs
  assert.deepEqual(
    reconcileSelection([valid[3], "deleted-id", valid[1], valid[1]], valid),
    [valid[1], valid[3]],
  );
  assert.deepEqual(toggleIdeaSelection([valid[0]], "deleted-id", valid), [
    valid[0],
  ]);
  assert.equal(selectionSummary([], [], valid).allVisibleSelected, false);
});

test("adding selected ideas to another collection is an idempotent ordered union that preserves v5 fields", () => {
  const before = libraryWithCollections();
  const selectedOutOfOrder = [ideas[3].id, ideas[0].id, ideas[1].id];

  const after = addIdeasToCollection(
    before,
    "weekend",
    "work",
    selectedOutOfOrder,
  );
  // Target already had [ideas[1], ideas[4]]; appends ideas[0], ideas[3] in source order
  assert.deepEqual(
    after.collections.find((item) => item.id === "work")?.ideaIds,
    [ideas[1].id, ideas[4].id, ideas[0].id, ideas[3].id],
  );
  // Source stays unchanged
  assert.deepEqual(
    after.collections.find((item) => item.id === "weekend")?.ideaIds,
    ideas.slice(0, 4).map((idea) => idea.id),
  );
  // Preserves learning state and v5 fields immutably
  assert.deepEqual(after.readIds, before.readIds);
  assert.deepEqual(after.reviews, before.reviews);
  assert.deepEqual(after.learningEvents, before.learningEvents);
  assert.deepEqual(after.preferences, before.preferences);
  assert.deepEqual(
    before.collections.find((item) => item.id === "work")?.ideaIds,
    [ideas[1].id, ideas[4].id],
  );

  // Idempotent on repeat and same-collection no-op
  assert.equal(
    addIdeasToCollection(after, "weekend", "work", selectedOutOfOrder),
    after,
  );
  assert.equal(
    addIdeasToCollection(before, "weekend", "weekend", [ideas[0].id]),
    before,
  );

  // Rejects empty selection and stale/missing references
  assert.throws(
    () => addIdeasToCollection(before, "weekend", "work", []),
    /Select at least one/,
  );
  assert.throws(
    () => addIdeasToCollection(before, "weekend", "work", [ideas[4].id]),
    /no longer saved/,
  );
  assert.throws(
    () => addIdeasToCollection(before, "missing", "work", [ideas[0].id]),
    /find/,
  );
  assert.throws(
    () => addIdeasToCollection(before, "weekend", "missing", [ideas[0].id]),
    /find/,
  );
});

test("removing selected saves removes only from the current collection and keeps personal writing, reads, reviews and other copies", () => {
  let before = libraryWithCollections();
  const personalId = "personal-note-1";
  before = savePersonalIdea(
    before,
    {
      title: "My own note",
      body: "Authored writing stays safe when unsaved from a collection.",
      prompt: "What stays intact?",
      topic: "Learning",
    },
    personalId,
    1_700_000_000_000,
    null,
  );
  before = toggleSaved(before, personalId, "weekend");
  before = markRead(before, personalId);

  const after = removeIdeasFromCollection(before, "weekend", [
    ideas[1].id,
    personalId,
  ]);
  assert.deepEqual(
    after.collections.find((item) => item.id === "weekend")?.ideaIds,
    [ideas[0].id, ideas[2].id, ideas[3].id],
  );
  // Other collections still keep their saves
  assert.deepEqual(
    after.collections.find((item) => item.id === "pocket")?.ideaIds,
    [personalId],
  );
  assert.deepEqual(
    after.collections.find((item) => item.id === "work")?.ideaIds,
    [ideas[1].id, ideas[4].id],
  );
  // Personal writing, reads, reviews, v5 fields remain intact
  assert.deepEqual(after.personalIdeas, before.personalIdeas);
  assert.deepEqual(after.readIds, before.readIds);
  assert.deepEqual(after.reviews, before.reviews);
  assert.deepEqual(after.learningEvents, before.learningEvents);
  assert.deepEqual(after.preferences, before.preferences);

  // Rejects empty and stale IDs
  assert.throws(
    () => removeIdeasFromCollection(before, "weekend", []),
    /Select at least one/,
  );
  assert.throws(
    () => removeIdeasFromCollection(before, "weekend", ["deleted-id"]),
    /no longer saved/,
  );
  assert.throws(
    () => removeIdeasFromCollection(before, "missing", [ideas[0].id]),
    /find/,
  );
});

test("moving selected saves between collections updates source and target in one immutable transform and rejects same collection", () => {
  const before = libraryWithCollections();
  const after = moveIdeasBetweenCollections(before, "weekend", "work", [
    ideas[2].id,
    ideas[1].id,
    ideas[0].id,
  ]);
  assert.deepEqual(
    after.collections.find((item) => item.id === "weekend")?.ideaIds,
    [ideas[3].id],
  );
  // Target had [ideas[1], ideas[4]]; ideas[1] is not duplicated, ideas[0] and ideas[2] append in source order
  assert.deepEqual(
    after.collections.find((item) => item.id === "work")?.ideaIds,
    [ideas[1].id, ideas[4].id, ideas[0].id, ideas[2].id],
  );
  assert.deepEqual(after.readIds, before.readIds);
  assert.deepEqual(after.reviews, before.reviews);
  assert.deepEqual(after.learningEvents, before.learningEvents);
  assert.deepEqual(after.preferences, before.preferences);

  // P084: moving to the same collection is safely rejected
  assert.throws(
    () =>
      moveIdeasBetweenCollections(before, "weekend", "weekend", [ideas[0].id]),
    /different collection/,
  );
  // Empty and stale selections rejected
  assert.throws(
    () => moveIdeasBetweenCollections(before, "weekend", "work", []),
    /Select at least one/,
  );
  assert.throws(
    () => moveIdeasBetweenCollections(before, "weekend", "work", [ideas[4].id]),
    /no longer saved/,
  );
});

test("duplicating a collection validates name and stable identity, copies full ordered IDs, and enforces limits", () => {
  const before = libraryWithCollections();
  const newId = makeCollectionId(before.collections.map((item) => item.id));
  assert.match(newId, /^[a-zA-Z0-9-]{1,80}$/);
  assert.notEqual(newId, "pocket");

  const suggested = suggestDuplicateName(before, "Weekend");
  assert.equal(suggested, "Weekend copy");

  const after = duplicateCollection(
    before,
    "weekend",
    "  Weekend archive  ",
    newId,
  );
  const copy = after.collections.find((item) => item.id === newId);
  assert.ok(copy);
  assert.equal(copy.name, "Weekend archive");
  assert.deepEqual(
    copy.ideaIds,
    ideas.slice(0, 4).map((idea) => idea.id),
  );
  assert.notEqual(
    copy.ideaIds,
    after.collections.find((item) => item.id === "weekend")?.ideaIds,
  );
  assert.deepEqual(after.learningEvents, before.learningEvents);
  assert.deepEqual(after.preferences, before.preferences);
  assert.deepEqual(parseLibrary(JSON.stringify(after)), after);

  // Suggests non-colliding numbered copy name when first copy already exists
  const withFirstCopy = duplicateCollection(
    before,
    "weekend",
    "Weekend copy",
    "weekend-copy-1",
  );
  assert.equal(
    suggestDuplicateName(withFirstCopy, "Weekend"),
    "Weekend copy 2",
  );
  assert.ok(suggestDuplicateName(before, "x".repeat(40)).length <= 40);

  // Rejects blank, overly long, ambiguous duplicate names, invalid/duplicate IDs, missing source, and 100-collection cap
  for (const badName of ["   ", "x".repeat(41)]) {
    assert.throws(
      () => duplicateCollection(before, "weekend", badName, "copy-bad"),
      /1 and 40/,
    );
  }
  assert.throws(
    () => duplicateCollection(before, "weekend", "  WEEKEND  ", "copy-dup"),
    /already exists/,
  );
  assert.throws(
    () => duplicateCollection(before, "weekend", "Fresh name", "weekend"),
    /already exists/,
  );
  assert.throws(
    () => duplicateCollection(before, "weekend", "Fresh name", "bad id!"),
    /valid collection identity/,
  );
  assert.throws(
    () => duplicateCollection(before, "missing", "Fresh name", "copy-missing"),
    /find/,
  );

  let full = emptyLibrary();
  for (let index = 1; index < 100; index += 1)
    full = addCollection(full, `Shelf ${index}`, `shelf-${index}`);
  assert.throws(
    () => duplicateCollection(full, "pocket", "One too many", "shelf-100"),
    /100 collections/,
  );
});

test("bulk move persists atomically in one LibraryStore write, survives failed writes for retry, and advances baselineRevision on restore", async () => {
  const initial = libraryWithCollections();
  const values = new Map<string, string>([
    [storageKey, JSON.stringify(initial)],
  ]);
  let fail = false;
  let storageWrites = 0;
  const adapter: StorageAdapter = {
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail && key === storageKey) throw new Error("Disk full");
      if (key === storageKey) storageWrites += 1;
      values.set(key, value);
    },
  };

  const store = new LibraryStore(adapter);
  await store.load();
  const selection = [ideas[0].id, ideas[2].id];
  const baselineBefore = store.getSnapshot().baselineRevision;

  // Failed write leaves library unchanged and baselineRevision unchanged so selection survives for retry
  fail = true;
  await assert.rejects(
    store.update((state) =>
      moveIdeasBetweenCollections(state, "weekend", "work", selection),
    ),
    /Disk full/,
  );
  assert.deepEqual(store.getSnapshot().library, initial);
  assert.equal(store.getSnapshot().baselineRevision, baselineBefore);
  assert.equal(storageWrites, 0);

  // Retry succeeds in exactly one atomic storage write
  fail = false;
  await store.update((state) =>
    moveIdeasBetweenCollections(state, "weekend", "work", selection),
  );
  assert.equal(storageWrites, 1);
  assert.equal(store.getSnapshot().baselineRevision, baselineBefore);

  // Reopen confirms predictable persisted order
  const reopened = new LibraryStore(adapter);
  await reopened.load();
  assert.deepEqual(
    reopened.getSnapshot().library.collections.find((c) => c.id === "weekend")
      ?.ideaIds,
    [ideas[1].id, ideas[3].id],
  );
  assert.deepEqual(
    reopened.getSnapshot().library.collections.find((c) => c.id === "work")
      ?.ideaIds,
    [ideas[1].id, ideas[4].id, ideas[0].id, ideas[2].id],
  );

  // Restoring a different baseline advances baselineRevision to invalidate mounted stale selections
  const replacement = toggleSaved(emptyLibrary(), ideas[5].id, "pocket");
  await store.restore(
    exportBackup(replacement),
    "replace",
    store.getSnapshot().library,
  );
  assert.equal(store.getSnapshot().baselineRevision, baselineBefore + 1);
  assert.deepEqual(
    reconcileSelection(
      selection,
      store.getSnapshot().library.collections[0].ideaIds,
    ),
    [],
  );

  // External storage reload also advances baselineRevision when library changed
  const externallyChanged = toggleSaved(replacement, ideas[6].id, "pocket");
  values.set(storageKey, JSON.stringify(externallyChanged));
  await store.reload();
  assert.equal(store.getSnapshot().baselineRevision, baselineBefore + 2);
});

test("failed bulk add, remove, and duplicate writes leave store unchanged and succeed on retry", async () => {
  let initial = libraryWithCollections();
  initial = toggleSaved(initial, ideas[0].id, "pocket");
  const values = new Map<string, string>([
    [storageKey, JSON.stringify(initial)],
  ]);
  let fail = false;
  const adapter: StorageAdapter = {
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail && key === storageKey) throw new Error("Quota reached");
      values.set(key, value);
    },
  };
  const store = new LibraryStore(adapter);
  await store.load();

  fail = true;
  await assert.rejects(
    store.update((state) =>
      addIdeasToCollection(state, "weekend", "work", [ideas[0].id]),
    ),
    /Quota reached/,
  );
  await assert.rejects(
    store.update((state) =>
      removeIdeasFromCollection(state, "weekend", [ideas[0].id]),
    ),
    /Quota reached/,
  );
  await assert.rejects(
    store.update((state) =>
      duplicateCollection(state, "pocket", "Pocket archive", "pocket-archive"),
    ),
    /Quota reached/,
  );
  assert.deepEqual(store.getSnapshot().library, initial);

  fail = false;
  await store.update((state) =>
    addIdeasToCollection(state, "weekend", "work", [ideas[0].id]),
  );
  await store.update((state) =>
    removeIdeasFromCollection(state, "weekend", [ideas[0].id]),
  );
  await store.update((state) =>
    duplicateCollection(state, "pocket", "Pocket archive", "pocket-archive"),
  );

  const reopened = new LibraryStore(adapter);
  await reopened.load();
  const finalLibrary = reopened.getSnapshot().library;
  assert.deepEqual(
    finalLibrary.collections.find((c) => c.id === "work")?.ideaIds,
    [ideas[1].id, ideas[4].id, ideas[0].id],
  );
  assert.deepEqual(
    finalLibrary.collections.find((c) => c.id === "weekend")?.ideaIds,
    [ideas[1].id, ideas[2].id, ideas[3].id],
  );
  assert.deepEqual(
    finalLibrary.collections.find((c) => c.id === "pocket-archive"),
    {
      id: "pocket-archive",
      name: "Pocket archive",
      description: "",
      ideaIds: [ideas[0].id],
    },
  );
  assert.deepEqual(
    finalLibrary.collections.find((c) => c.id === "pocket")?.ideaIds,
    [ideas[0].id],
  );
});
