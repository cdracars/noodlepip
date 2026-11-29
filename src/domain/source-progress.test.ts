import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyLibrary } from "./library.ts";
import { findStory } from "./stories.ts";
import { saveStoryToPocket, sourceProgress } from "./source-progress.ts";
import { LibraryStore, storageKey } from "./storage.ts";

const story = findStory("story-darwin-origin-of-species")!;

test("source progress counts explicit learning rather than seen cards or a saved place", () => {
  const library = emptyLibrary();
  library.discovery.seenIds = [...story.ideaIds];
  library.discovery.storyPositions[story.id] = story.ideaIds[2];
  library.readIds = [story.ideaIds[0], "close-the-page"];
  library.collections[0].ideaIds = [story.ideaIds[1]];
  const before = JSON.stringify(library);
  assert.deepEqual(sourceProgress(story, library), {
    total: 5,
    learned: 1,
    saved: 1,
    resumeIdeaId: story.ideaIds[2],
  });
  assert.equal(JSON.stringify(library), before);
});

test("a failed whole-source save publishes no cards and can be retried safely", async () => {
  const data = new Map<string, string>();
  let fail = true;
  const store = new LibraryStore({
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      if (key === storageKey && fail) throw new Error("Storage full");
      data.set(key, value);
    },
  });
  await store.load();
  await assert.rejects(
    store.update((library) => saveStoryToPocket(library, story)),
    /Storage full/,
  );
  assert.equal(sourceProgress(story, store.getSnapshot().library).saved, 0);
  assert.equal(data.get(storageKey), undefined);
  fail = false;
  await store.update((library) => saveStoryToPocket(library, story));
  assert.equal(sourceProgress(story, store.getSnapshot().library).saved, 5);
  assert.deepEqual(store.getSnapshot().library.readIds, []);
  const saved = data.get(storageKey);
  await store.update((library) => saveStoryToPocket(library, story));
  assert.equal(data.get(storageKey), saved);
});

test("saving a source keeps existing saves and learning and repeated saving is a no-op", () => {
  const library = emptyLibrary();
  library.collections[0].ideaIds = ["close-the-page", story.ideaIds[1]];
  const before = JSON.stringify(library);
  const saved = saveStoryToPocket(library, story);
  assert.deepEqual(saved.collections[0].ideaIds, [
    "close-the-page",
    story.ideaIds[1],
    story.ideaIds[0],
    ...story.ideaIds.slice(2),
  ]);
  assert.deepEqual(saved.readIds, []);
  assert.deepEqual(saved.reviews, []);
  assert.deepEqual(saved.discovery, library.discovery);
  assert.equal(JSON.stringify(library), before);
  assert.equal(saveStoryToPocket(saved, story), saved);
});
