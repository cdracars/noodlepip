import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyLibrary, parseLibrary } from "./library.ts";
import { buildFeed } from "./feed.ts";
import { ideas } from "./catalog.ts";
import { findStory, storyForIdea } from "./stories.ts";

// Two five-card Science stories are the only unlearned cards. They share every
// priority; ten alternating picks are feasible. Read format removes incidental
// dependence on whether a future video or lab is registered for a card.
test("two equally eligible five-card sources alternate rather than merely labelling avoidable repeats", () => {
  const darwin = findStory("story-darwin-origin-of-species");
  const webb = findStory("story-nasa-webb-infrared");
  assert.ok(darwin && webb);
  assert.equal(darwin.ideaIds.length, 5);
  assert.equal(webb.ideaIds.length, 5);
  const eligible = new Set([...darwin.ideaIds, ...webb.ideaIds]);
  const library = emptyLibrary();
  library.readIds = ideas
    .filter((idea) => !eligible.has(idea.id))
    .map((idea) => idea.id);
  parseLibrary(JSON.stringify(library));
  const before = structuredClone(library);
  const picks = buildFeed(library, { seed: 0, format: "read" }).slice(0, 10);
  assert.deepEqual(new Set(picks.map((entry) => entry.idea.id)), eligible);
  const sources = picks.map((entry) => {
    const story = storyForIdea(entry.idea.id);
    assert.ok(story);
    return story.id;
  });
  for (let i = 1; i < sources.length; i++) {
    assert.notEqual(
      sources[i],
      sources[i - 1],
      `avoidable repeat at pick ${i + 1}`,
    );
  }
  assert.deepEqual(library, before);
});
