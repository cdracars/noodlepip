import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { stories } from "./stories.ts";
import { checks, checksForStory, evaluateCheck } from "./checks.ts";
import { releaseCBaseline } from "./fixtures/release-c-baseline.ts";
import { releaseCIdeas, releaseCStories, releaseCChecks } from "./release-c.ts";
import { releaseDIdeas, releaseDStories, releaseDChecks } from "./release-d.ts";
import { validateContentPack } from "./content-pack-validation.ts";

test("Release C joins the catalog while every earlier identity and story order stays intact", () => {
  assert.equal(
    ideas.length,
    releaseCBaseline.cardIds.length +
      releaseCIdeas.length +
      releaseDIdeas.length,
  );
  assert.equal(
    stories.length,
    releaseCBaseline.stories.length +
      releaseCStories.length +
      releaseDStories.length,
  );
  assert.equal(
    checks.length,
    releaseCBaseline.checks.length +
      releaseCChecks.length +
      releaseDChecks.length,
  );
  assert.deepEqual(
    ideas
      .filter((card) => releaseCBaseline.cardIds.some((id) => id === card.id))
      .map((card) => card.id),
    releaseCBaseline.cardIds,
  );
  assert.deepEqual(
    stories
      .filter((story) =>
        releaseCBaseline.stories.some(({ id }) => id === story.id),
      )
      .map(({ id, ideaIds }) => ({ id, ideaIds })),
    releaseCBaseline.stories,
  );
  assert.deepEqual(
    checks
      .filter((check) =>
        releaseCBaseline.checks.some(({ id }) => id === check.id),
      )
      .map(({ id, ideaId }) => ({ id, ideaId })),
    releaseCBaseline.checks,
  );
  assert.deepEqual(validateContentPack({ cards: ideas, stories, checks }), []);
  for (const story of releaseCStories) {
    const exposed = stories.find(({ id }) => id === story.id);
    assert.ok(exposed);
    assert.deepEqual(
      Object.fromEntries(
        Object.keys(story).map((key) => [key, Reflect.get(exposed, key)]),
      ),
      story,
    );
    assert.deepEqual(
      checksForStory(story.id).map(({ ideaId }) => ideaId),
      story.ideaIds,
    );
    for (const check of checksForStory(story.id)) {
      const result = evaluateCheck(check, check.correctOptionId);
      assert.equal(result.correct, true);
      assert.equal(result.explanation, check.explanation);
    }
  }
});

test("the hundred-item release exposes ten complete source decks and their fifty checks", () => {
  const released = stories.filter((story) =>
    /^story-release-[ab]-/.test(story.id),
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
