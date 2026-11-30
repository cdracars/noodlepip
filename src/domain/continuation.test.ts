import assert from "node:assert/strict";
import test from "node:test";
import { emptyLibrary } from "./library.ts";
import { stories } from "./stories.ts";
import { continuingStories } from "./continuation.ts";
import { setStoryPosition } from "./discovery.ts";
import { LibraryStore, storageKey } from "./storage.ts";

test("a failed position write publishes no recency and retry commits the position and time together", async () => {
  const initial = emptyLibrary();
  const story = stories[0];
  initial.discovery.storyPositions[story.id] = story.ideaIds[0];
  const data = new Map([[storageKey, JSON.stringify(initial)]]);
  let fail = true;
  let writes = 0;
  const store = new LibraryStore({
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail && key === storageKey) throw new Error("Disk full");
      writes++;
      data.set(key, value);
    },
  });
  await store.load();
  const change = (library: ReturnType<typeof emptyLibrary>) =>
    setStoryPosition(library, story.id, story.ideaIds[1], 1000);
  await assert.rejects(store.update(change), /Disk full/);
  assert.deepEqual(
    store.getSnapshot().library.discovery.storyPositionUpdatedAt,
    {},
  );
  assert.equal(
    store.getSnapshot().library.discovery.storyPositions[story.id],
    story.ideaIds[0],
  );
  fail = false;
  await store.update(change);
  assert.equal(
    store.getSnapshot().library.discovery.storyPositionUpdatedAt[story.id],
    1000,
  );
  await store.update((library) =>
    setStoryPosition(library, story.id, story.ideaIds[1], 2000),
  );
  assert.equal(writes, 1);
  assert.equal(
    store.getSnapshot().library.discovery.storyPositionUpdatedAt[story.id],
    1000,
  );
});

test("only a changed deliberate position acquires its supplied time", () => {
  const original = emptyLibrary();
  const story = stories[0];
  original.discovery.storyPositions[story.id] = story.ideaIds[0];
  assert.equal(
    setStoryPosition(original, story.id, story.ideaIds[0], 1000),
    original,
  );
  assert.deepEqual(original.discovery.storyPositionUpdatedAt, {});
  const changed = setStoryPosition(original, story.id, story.ideaIds[1], 1000);
  assert.equal(changed.discovery.storyPositionUpdatedAt[story.id], 1000);
  assert.equal(changed.discovery.storyPositions[story.id], story.ideaIds[1]);
  for (const bad of [-1, NaN, Infinity, 8_640_000_000_000_001])
    assert.throws(
      () => setStoryPosition(original, story.id, story.ideaIds[1], bad),
      /clock|time/,
    );
});

test("dated saved places sort newest first, with undated places and ties in catalog order", () => {
  const library = emptyLibrary();
  const [first, second, third] = stories;
  for (const story of [first, second, third])
    library.discovery.storyPositions[story.id] = story.ideaIds[0];
  library.discovery.storyPositionUpdatedAt = {
    [first.id]: 1000,
    [second.id]: 2000,
  };
  const before = structuredClone(library);
  assert.deepEqual(
    continuingStories(library).map(({ story, updatedAt }) => ({
      id: story.id,
      updatedAt,
    })),
    [
      { id: second.id, updatedAt: 2000 },
      { id: first.id, updatedAt: 1000 },
      { id: third.id, updatedAt: null },
    ],
  );
  assert.deepEqual(library, before);
  library.discovery.storyPositionUpdatedAt[first.id] = 2000;
  assert.deepEqual(
    continuingStories(library).map(({ story }) => story.id),
    [first.id, second.id, third.id],
  );
});
