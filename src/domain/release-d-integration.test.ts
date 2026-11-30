import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { stories } from "./stories.ts";
import { checks, checksForStory } from "./checks.ts";
import { releaseDBaseline } from "./fixtures/release-d-baseline.ts";
import { releaseDIdeas, releaseDStories, releaseDChecks } from "./release-d.ts";
import { validateContentPack } from "./content-pack-validation.ts";

test("Release D appends25 cards without changing any earlier card, story order or check identity", () => {
  assert.equal(ideas.length, 166);
  assert.equal(stories.length, 32);
  assert.equal(checks.length, 130);
  assert.deepEqual(
    ideas.slice(0, 141).map(({ id }) => id),
    releaseDBaseline.cardIds,
  );
  assert.deepEqual(
    stories.slice(0, 27).map(({ id, ideaIds }) => ({ id, ideaIds })),
    releaseDBaseline.stories,
  );
  assert.deepEqual(
    checks.slice(0, 105).map(({ id, ideaId }) => ({ id, ideaId })),
    releaseDBaseline.checks,
  );
  assert.deepEqual(ideas.slice(141), releaseDIdeas);
  assert.deepEqual(stories.slice(27), releaseDStories);
  assert.deepEqual(checks.slice(105), releaseDChecks);
  assert.deepEqual(validateContentPack({ cards: ideas, stories, checks }), []);
  for (const story of releaseDStories)
    assert.deepEqual(
      checksForStory(story.id).map(({ ideaId }) => ideaId),
      story.ideaIds,
    );
});
