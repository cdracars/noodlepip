import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { ideaTopics, ideas } from "./catalog.ts";
import {
  emptyLibrary,
  markRead,
  newReview,
  parseLibrary,
  type Library,
  type Review,
} from "./library.ts";
import {
  pinReflectionEdit,
  maxReflectionCharacters,
  reflectionDraftError,
  saveReflectionEdit,
  saveReflectionEditToStore,
  savedReflectionLinks,
} from "./reflection-edit.ts";
import {
  savePersonalIdea,
  removePersonalIdea,
  type PersonalIdea,
} from "./personal-ideas.ts";
import { LibraryStore, storageKey, type StorageAdapter } from "./storage.ts";
import { openDynamicCatalog, type DynamicCatalog } from "./dynamic-catalog.ts";

const first = ideas[0].id;
const second = ideas[1].id;
const third = ideas[2].id;

/** Reads an idea and gives it a saved reflection with a fixed schedule. */
function scheduled(library: Library, ideaId: string, reflection: string) {
  const read = library.reviews.some((item) => item.ideaId === ideaId)
    ? library
    : markRead(library, ideaId);
  return {
    ...read,
    reviews: read.reviews.map((item) =>
      item.ideaId === ideaId
        ? {
            ...item,
            reflection,
            dueAt: 5_000,
            lastReviewedAt: 4_000,
            step: 2,
            attempts: 3,
          }
        : item,
    ),
  };
}

function reviewOf(library: Library, ideaId: string): Review {
  const found = library.reviews.find((item) => item.ideaId === ideaId);
  assert.ok(found, `expected a review for ${ideaId}`);
  return found;
}

/** Everything except the reflection text on each review, for "nothing else changed" checks. */
function withoutReflections(library: Library) {
  return {
    ...library,
    reviews: library.reviews.map((item) => ({ ...item, reflection: "" })),
  };
}

function fixture(library: Library) {
  const data = new Map<string, string>([[storageKey, JSON.stringify(library)]]);
  const activeWrites: string[] = [];
  let failNextActiveWrite = false;
  const adapter: StorageAdapter = {
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      if (key === storageKey) {
        activeWrites.push(value);
        if (failNextActiveWrite) {
          failNextActiveWrite = false;
          throw new Error("Interrupted write");
        }
      }
      data.set(key, value);
    },
  };
  return {
    data,
    activeWrites,
    adapter,
    failNextActiveWrite() {
      failNextActiveWrite = true;
    },
  };
}

test("only saved non-empty reflections are offered as links, in review order", () => {
  let library = markRead(
    markRead(markRead(emptyLibrary(), first), second),
    third,
  );
  library = scheduled(library, first, "First thought.");
  library = scheduled(library, second, "   ");
  library = scheduled(library, third, "Third thought.");
  assert.deepEqual(savedReflectionLinks(library), [
    { ideaId: first, title: ideas[0].title },
    { ideaId: third, title: ideas[2].title },
  ]);
});

test("a pin captures the displayed idea and the previous reflection", () => {
  const library = scheduled(emptyLibrary(), first, "First thought.");
  const pin = pinReflectionEdit(library, first);
  assert.equal(pin.ideaId, first);
  assert.equal(pin.reflection, "First thought.");
  assert.deepEqual(pin.idea, ideas[0]);
  assert.throws(
    () => pinReflectionEdit(emptyLibrary(), first),
    /no saved reflection/i,
  );
  assert.throws(
    () => pinReflectionEdit(scheduled(emptyLibrary(), second, ""), second),
    /no saved reflection/i,
  );
});

test("saving updates only the reflection and keeps schedule, history and read state", () => {
  const library = scheduled(emptyLibrary(), first, "First thought.");
  const pin = pinReflectionEdit(library, first);
  const after = saveReflectionEdit(library, pin, "  Revised thought.  ");
  assert.equal(reviewOf(after, first).reflection, "Revised thought.");
  const kept = reviewOf(after, first);
  assert.equal(kept.dueAt, 5_000);
  assert.equal(kept.step, 2);
  assert.equal(kept.attempts, 3);
  assert.equal(kept.lastReviewedAt, 4_000);
  assert.deepEqual(withoutReflections(after), withoutReflections(library));
});

test("a refreshed schedule with the same reflection saves against the latest schedule", () => {
  const library = scheduled(emptyLibrary(), first, "First thought.");
  const pin = pinReflectionEdit(library, first);
  const refreshed = {
    ...library,
    reviews: library.reviews.map((item) =>
      item.ideaId === first
        ? { ...item, dueAt: 9_000, step: 4, attempts: 5, lastReviewedAt: 8_000 }
        : item,
    ),
  };
  const after = saveReflectionEdit(refreshed, pin, "Revised thought.");
  const kept = reviewOf(after, first);
  assert.equal(kept.reflection, "Revised thought.");
  assert.equal(kept.dueAt, 9_000);
  assert.equal(kept.step, 4);
  assert.equal(kept.attempts, 5);
  assert.equal(kept.lastReviewedAt, 8_000);
});

test("a changed idea or a changed reflection rejects the save and keeps the draft in the caller", () => {
  const topic = ideaTopics[0];
  let library = savePersonalIdea(
    emptyLibrary(),
    { title: "Mine", body: "Original body.", prompt: "Prompt?", topic },
    "personal-a",
    1_000,
    null,
  );
  library = scheduled(library, "personal-a", "Kept.");
  const pin = pinReflectionEdit(library, "personal-a");
  const draft = "My unsaved draft.";

  const editedIdea = savePersonalIdea(
    library,
    { title: "Mine", body: "Edited body.", prompt: "Prompt?", topic },
    "personal-a",
    2_000,
    library.personalIdeas[0] as PersonalIdea,
  );
  assert.throws(
    () => saveReflectionEdit(editedIdea, pin, draft),
    /idea changed/,
  );

  const otherWindow = scheduled(library, "personal-a", "Written elsewhere.");
  assert.throws(
    () => saveReflectionEdit(otherWindow, pin, draft),
    /reflection changed/,
  );
  assert.equal(reviewOf(library, "personal-a").reflection, "Kept.");
});

test("an explicit blank save clears the reflection and removes its link", () => {
  const library = scheduled(emptyLibrary(), first, "First thought.");
  const pin = pinReflectionEdit(library, first);
  const cleared = saveReflectionEdit(library, pin, "   ");
  assert.equal(reviewOf(cleared, first).reflection, "");
  assert.deepEqual(savedReflectionLinks(cleared), []);
});

test("the 4,000 UTF-16 limit disables saving without truncating the draft", () => {
  const library = scheduled(emptyLibrary(), first, "First thought.");
  const pin = pinReflectionEdit(library, first);
  assert.equal(maxReflectionCharacters, 4000);
  assert.equal(reflectionDraftError("a".repeat(4000)), null);
  assert.match(reflectionDraftError("a".repeat(4001)) ?? "", /4,000/);
  // Two code points per emoji: 2,000 emoji is exactly 4,000 UTF-16 units.
  assert.equal(reflectionDraftError("😀".repeat(2000)), null);
  assert.match(reflectionDraftError("😀".repeat(2001)) ?? "", /4,000/);
  const overLimit = "😀".repeat(2001);
  assert.throws(() => saveReflectionEdit(library, pin, overLimit), /4,000/);
  assert.equal(reviewOf(library, first).reflection, "First thought.");
});

test("unchanged text skips the store write, while whitespace-only changes count as unchanged", async () => {
  const disk = fixture(scheduled(emptyLibrary(), first, "First thought."));
  const store = new LibraryStore(disk.adapter);
  await store.load();
  const pin = pinReflectionEdit(store.getSnapshot().library, first);
  assert.equal(
    await saveReflectionEditToStore(store, pin, "First thought."),
    "unchanged",
  );
  assert.equal(
    await saveReflectionEditToStore(store, pin, "  First thought.  "),
    "unchanged",
  );
  assert.equal(disk.activeWrites.length, 0);
  assert.equal(
    await saveReflectionEditToStore(store, pin, "Revised thought."),
    "saved",
  );
  assert.equal(disk.activeWrites.length, 1);
});

test("a failed write keeps the saved reflection, and retry saves the same draft", async () => {
  const disk = fixture(scheduled(emptyLibrary(), first, "First thought."));
  const store = new LibraryStore(disk.adapter);
  await store.load();
  const pin = pinReflectionEdit(store.getSnapshot().library, first);
  disk.failNextActiveWrite();
  await assert.rejects(
    saveReflectionEditToStore(store, pin, "Revised thought."),
    /Interrupted write/,
  );
  assert.equal(
    reviewOf(store.getSnapshot().library, first).reflection,
    "First thought.",
  );
  assert.equal(
    reviewOf(JSON.parse(disk.data.get(storageKey)!) as Library, first)
      .reflection,
    "First thought.",
  );
  assert.equal(
    await saveReflectionEditToStore(store, pin, "Revised thought."),
    "saved",
  );
  const saved = reviewOf(store.getSnapshot().library, first);
  assert.equal(saved.reflection, "Revised thought.");
  assert.equal(saved.dueAt, 5_000);
  assert.equal(saved.step, 2);
  assert.equal(saved.attempts, 3);
});

test("a library changed in another window is rejected by the store before writing", async () => {
  const original = scheduled(emptyLibrary(), first, "First thought.");
  const disk = fixture(original);
  const store = new LibraryStore(disk.adapter);
  await store.load();
  const pin = pinReflectionEdit(store.getSnapshot().library, first);
  const otherWindow = scheduled(original, first, "Another window.");
  disk.data.set(storageKey, JSON.stringify(otherWindow));
  await assert.rejects(
    saveReflectionEditToStore(store, pin, "Revised thought."),
    /another window/,
  );
  assert.equal(disk.activeWrites.length, 0);
  assert.equal(disk.data.get(storageKey), JSON.stringify(otherWindow));
});

test("the displayed text pin survives later mutation of the source idea object", () => {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "Mine",
      body: "Original body.",
      prompt: "Prompt?",
      topic: "Learning",
    },
    "personal-pin",
    1000,
    null,
  );
  library = scheduled(library, "personal-pin", "Kept.");
  const pin = pinReflectionEdit(library, "personal-pin");
  library.personalIdeas[0].body = "Changed after opening.";
  assert.throws(
    () => saveReflectionEdit(library, pin, "Updated thought."),
    /idea changed/,
  );
  assert.ok(pin.idea);
  assert.equal(pin.idea.body, "Original body.");
});

test("explicit unchanged Save still rejects a library replaced in another window without writing", async () => {
  const original = scheduled(emptyLibrary(), first, "First thought.");
  const disk = fixture(original);
  const store = new LibraryStore(disk.adapter);
  await store.load();
  const pin = pinReflectionEdit(store.getSnapshot().library, first);
  const otherWindow = scheduled(original, first, "Written elsewhere.");
  const raw = JSON.stringify(otherWindow);
  disk.data.set(storageKey, raw);
  await assert.rejects(
    saveReflectionEditToStore(store, pin, "First thought."),
    /another window/,
  );
  assert.equal(disk.activeWrites.length, 0);
  assert.equal(disk.data.get(storageKey), raw);
});

test("a changed saved revision association rejects an old reflection pin even when its text is identical", () => {
  const library = scheduled(emptyLibrary(), first, "Kept.");
  library.reviews[0].reflectionRevision = {
    revision: 1,
    digest: "a".repeat(64),
  };
  const pin = pinReflectionEdit(library, first);
  library.reviews[0].reflectionRevision = {
    revision: 2,
    digest: "b".repeat(64),
  };
  assert.throws(
    () => saveReflectionEdit(library, pin, "Rewritten."),
    /revision|reflection changed/,
  );
  assert.equal(library.reviews[0].reflection, "Kept.");
});

test("clearing a recorded reflection clears only its reflection association and preserves the assessment", () => {
  const library = scheduled(emptyLibrary(), first, "A recorded thought.");
  library.reviews[0].reflectionRevision = {
    revision: 3,
    digest: "a".repeat(64),
  };
  library.reviews[0].assessmentRevision = {
    revision: 2,
    digest: "b".repeat(64),
  };
  const pin = pinReflectionEdit(library, first);
  const cleared = saveReflectionEdit(library, pin, "");
  assert.deepEqual(cleared, {
    ...library,
    reviews: [
      { ...library.reviews[0], reflection: "", reflectionRevision: null },
    ],
  });
});

const externalId = "pack:reflection-notes:card:walking-note";
function unavailableLibrary() {
  const library = emptyLibrary();
  library.externalCards = [
    { id: externalId, title: "Walking note", packTitle: "Walking pack" },
  ];
  library.readIds = [externalId];
  library.collections[0].ideaIds = [externalId];
  library.reviews = [
    {
      ...newReview(externalId),
      reflection: "A retained private annotation.",
      dueAt: 5000,
      lastReviewedAt: 4000,
      attempts: 3,
      step: 2,
      reflectionRevision: { revision: 1, digest: "a".repeat(64) },
      assessmentRevision: { revision: 2, digest: "b".repeat(64) },
    },
  ];
  return parseLibrary(JSON.stringify(library));
}
const actualCatalog = () =>
  openDynamicCatalog(
    { packs: [], history: [], retainedIndex: [] },
    async (bytes) => createHash("sha256").update(bytes).digest("hex"),
  );

test("unavailable external annotations remain in saved links with explicitly unverified labels", async () => {
  const library = unavailableLibrary();
  const catalog = await actualCatalog();
  assert.deepEqual(savedReflectionLinks(library, catalog), [
    { ideaId: externalId, title: "UNVERIFIED: Walking note" },
  ]);
});

test("an unavailable external pin retains unverified labels and annotations without inventing an idea", async () => {
  const library = unavailableLibrary();
  const catalog = await actualCatalog();
  const pin = pinReflectionEdit(library, externalId, catalog);
  assert.equal(pin.idea, null);
  assert.equal(pin.title, "UNVERIFIED: Walking note");
  assert.equal(pin.sourceAvailability, "not-installed");
  assert.deepEqual(pin.externalReference, library.externalCards[0]);
  assert.deepEqual(
    pin.reflectionRevision,
    library.reviews[0].reflectionRevision,
  );
  assert.equal(pin.displayedRevision, null);
  assert.equal(Object.isFrozen(pin), true);
  assert.equal(Object.isFrozen(pin.externalReference), true);
  Reflect.set(library.externalCards[0], "title", "Changed after opening");
  assert.equal(pin.externalReference?.title, "Walking note");
});

test("an unchanged unavailable source allows Keep, annotation edits and clearing without changing practice", async () => {
  const library = unavailableLibrary();
  const catalog = await actualCatalog();
  const pin = pinReflectionEdit(library, externalId, catalog);
  assert.equal(
    saveReflectionEdit(library, pin, pin.reflection, catalog),
    library,
  );
  const edited = saveReflectionEdit(
    library,
    pin,
    "A revised private annotation.",
    catalog,
  );
  assert.deepEqual(edited, {
    ...library,
    reviews: [
      { ...library.reviews[0], reflection: "A revised private annotation." },
    ],
  });
  const cleared = saveReflectionEdit(library, pin, "", catalog);
  assert.deepEqual(cleared, {
    ...library,
    reviews: [
      { ...library.reviews[0], reflection: "", reflectionRevision: null },
    ],
  });
});

test("a queued unavailable-note save reads current catalog readiness and keeps its full draft for retry", async () => {
  const disk = fixture(unavailableLibrary());
  const store = new LibraryStore(disk.adapter);
  await store.load();
  const catalog = await actualCatalog();
  const pin = pinReflectionEdit(
    store.getSnapshot().library,
    externalId,
    catalog,
  );
  let currentCatalog: DynamicCatalog | undefined = catalog;
  const draft = "My complete private draft while source storage changes.";
  const pending = saveReflectionEditToStore(
    store,
    pin,
    draft,
    () => currentCatalog,
  );
  currentCatalog = undefined;
  await assert.rejects(
    pending,
    /source availability|verified content|source context/,
  );
  assert.equal(disk.activeWrites.length, 0);
  assert.equal(
    reviewOf(store.getSnapshot().library, externalId).reflection,
    "A retained private annotation.",
  );
  currentCatalog = catalog;
  assert.equal(
    await saveReflectionEditToStore(store, pin, draft, () => currentCatalog),
    "saved",
  );
  assert.equal(
    reviewOf(store.getSnapshot().library, externalId).reflection,
    draft,
  );
  assert.deepEqual(
    reviewOf(store.getSnapshot().library, externalId).reflectionRevision,
    pin.reflectionRevision,
  );
});

test("a label changed through the same Store invalidates an old unavailable pin without another write", async () => {
  const disk = fixture(unavailableLibrary());
  const store = new LibraryStore(disk.adapter);
  await store.load();
  const catalog = await actualCatalog();
  const pin = pinReflectionEdit(
    store.getSnapshot().library,
    externalId,
    catalog,
  );
  await store.update((library) => ({
    ...library,
    externalCards: library.externalCards.map((item) => ({
      ...item,
      title: "A changed saved label",
    })),
  }));
  const writes = disk.activeWrites.length;
  await assert.rejects(
    saveReflectionEditToStore(
      store,
      pin,
      "A draft kept by the caller.",
      () => catalog,
    ),
    /saved label changed/,
  );
  assert.equal(disk.activeWrites.length, writes);
  assert.equal(
    reviewOf(store.getSnapshot().library, externalId).reflection,
    pin.reflection,
  );
});

test("editing an unavailable unknown-origin annotation does not infer a revision", async () => {
  const library = unavailableLibrary();
  library.reviews[0].reflectionRevision = null;
  const catalog = await actualCatalog();
  const pin = pinReflectionEdit(library, externalId, catalog);
  const saved = saveReflectionEdit(
    library,
    pin,
    "A revised note with no recorded original.",
    catalog,
  );
  assert.equal(saved.reviews[0].reflectionRevision, null);
  assert.deepEqual(
    saved.reviews[0].assessmentRevision,
    library.reviews[0].assessmentRevision,
  );
  assert.equal(saved.reviews[0].dueAt, library.reviews[0].dueAt);
});

test("genuinely deleting a private identity still invalidates its old annotation pin", () => {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "Private source",
      body: "My private text.",
      prompt: "What mattered?",
      topic: "Learning",
    },
    "personal-gone",
    1000,
    null,
  );
  library = scheduled(library, "personal-gone", "A private annotation.");
  const pin = pinReflectionEdit(library, "personal-gone");
  const deleted = parseLibrary(
    JSON.stringify(removePersonalIdea(library, "personal-gone")),
  );
  assert.throws(
    () =>
      saveReflectionEdit(deleted, pin, "My draft still exists in the caller."),
    /idea changed/,
  );
  assert.deepEqual(savedReflectionLinks(deleted), []);
});

test("queued reflection persistence prepares persisted content before reading the catalog", async () => {
  const disk = fixture(unavailableLibrary());
  const store = new LibraryStore(disk.adapter);
  await store.load();
  const catalog = await actualCatalog();
  const pin = pinReflectionEdit(
    store.getSnapshot().library,
    externalId,
    catalog,
  );
  let fresh: DynamicCatalog | undefined = catalog;
  let prepared = false;
  await assert.rejects(
    saveReflectionEditToStore(
      store,
      pin,
      "A draft kept after persisted content changed.",
      () => fresh,
      async () => {
        await Promise.resolve();
        prepared = true;
        fresh = undefined;
      },
    ),
    /source availability|verified content|source context/,
  );
  assert.equal(prepared, true);
  assert.equal(disk.activeWrites.length, 0);
  assert.equal(
    reviewOf(store.getSnapshot().library, externalId).reflection,
    pin.reflection,
  );
});
