import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { stories } from "./stories.ts";
import { checksForStory, evaluateCheck } from "./checks.ts";

test("the hundred-item release exposes ten complete source decks and their fifty checks", () => {
  const released = stories.filter((story) =>
    story.id.startsWith("story-release-"),
  );
  assert.equal(released.length, 10);
  const ids = released.flatMap((story) => story.ideaIds);
  assert.equal(ids.length, 50);
  assert.equal(new Set(ids).size, 50);
  for (const story of released) {
    assert.equal(story.ideaIds.length, 5);
    const deckChecks = checksForStory(story.id);
    assert.deepEqual(
      deckChecks.map((check) => check.ideaId),
      story.ideaIds,
    );
    for (const check of deckChecks) {
      assert.ok(ideas.some((idea) => idea.id === check.ideaId));
      assert.equal(evaluateCheck(check, check.correctOptionId).correct, true);
    }
  }
});
