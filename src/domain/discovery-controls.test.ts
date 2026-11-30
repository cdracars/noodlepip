import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyLibrary } from "./library.ts";
import { buildFeed } from "./feed.ts";
import {
  setDiscoveryPreset,
  discoverySourceForIdea,
  discoverySource,
  hideDiscoverySource,
  restoreDiscoverySource,
} from "./discovery-controls.ts";
import { findStory } from "./stories.ts";

test("Wide and Balanced reserve their requested outside-interest slots within the current cohort", () => {
  const library = emptyLibrary();
  library.discovery.interests = ["History"];
  for (const [preset, expected] of [
    ["wide", [true, false, true, false, true]],
    ["balanced", [true, true, true, true, false]],
  ] as const) {
    const changed = setDiscoveryPreset(library, preset);
    assert.deepEqual(
      buildFeed(changed)
        .slice(0, 5)
        .map(({ idea }) => idea.topic === "History"),
      expected,
    );
    assert.equal(setDiscoveryPreset(changed, preset), changed);
  }
});

test("hiding and restoring a source changes only its canonical key and leaves learning and saved data intact", () => {
  const library = emptyLibrary();
  const story = findStory("story-snow-cholera-1854")!;
  const source = discoverySourceForIdea(story.ideaIds[0])!;
  assert.equal(source.key, `story:${story.id}`);
  assert.equal(source.title, story.title);
  assert.equal(source.cardCount, story.ideaIds.length);
  const hidden = hideDiscoverySource(library, source.key);
  assert.deepEqual(hidden.discovery.hiddenSourceKeys, [source.key]);
  assert.equal(hidden.collections, library.collections);
  assert.equal(hidden.readIds, library.readIds);
  assert.equal(hidden.reviews, library.reviews);
  assert.equal(hidden.discovery.dismissedIds, library.discovery.dismissedIds);
  assert.equal(hideDiscoverySource(hidden, source.key), hidden);
  assert.ok(buildFeed(hidden).every(({ storyId }) => storyId !== story.id));
  const restored = restoreDiscoverySource(hidden, source.key);
  assert.deepEqual(restored, library);
  assert.equal(restoreDiscoverySource(restored, source.key), restored);
  assert.deepEqual(discoverySource("story:retired-source"), {
    key: "story:retired-source",
    title: "Unavailable source: story:retired-source",
    cardCount: 0,
    available: false,
  });
});
