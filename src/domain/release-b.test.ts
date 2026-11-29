import assert from "node:assert/strict";
import test from "node:test";
import { ideaTopics, ideas } from "./catalog.ts";
import { checks, evaluateCheck } from "./checks.ts";
import { stories } from "./stories.ts";
import { releaseBChecks, releaseBIdeas, releaseBStories } from "./release-b.ts";

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

test("Release B publishes five coherent book/article decks with five distinct reviewed cards each", () => {
  assert.equal(releaseBStories.length, 5);
  assert.equal(releaseBIdeas.length, 25);

  const storyIds = new Set(releaseBStories.map((story) => story.id));
  const ideaIds = new Set(releaseBIdeas.map((idea) => idea.id));
  assert.equal(storyIds.size, 5);
  assert.equal(ideaIds.size, 25);

  const otherStories = stories.filter((story) => !storyIds.has(story.id));
  const otherIdeas = ideas.filter((idea) => !ideaIds.has(idea.id));
  const otherStoryIds = new Set(otherStories.map((story) => story.id));
  const otherIdeaIds = new Set(otherIdeas.map((idea) => idea.id));
  const otherIdeaTitles = new Set(otherIdeas.map((idea) => idea.title));
  for (const id of storyIds) {
    assert.ok(id.startsWith("story-release-b-"), id);
    assert.ok(!otherStoryIds.has(id), `duplicate existing story ${id}`);
  }
  for (const idea of releaseBIdeas) {
    assert.ok(idea.id.startsWith("discovery-b-"), idea.id);
    assert.ok(!otherIdeaIds.has(idea.id), `duplicate existing idea ${idea.id}`);
    assert.ok(
      !otherIdeaTitles.has(idea.title),
      `duplicate existing idea title ${idea.title}`,
    );
  }

  assert.ok(releaseBStories.some((story) => story.kind === "book"));
  assert.ok(releaseBStories.some((story) => story.kind === "article"));

  const validTopics = new Set<string>(ideaTopics);
  const referencedIdeaIds = new Set<string>();

  for (const story of releaseBStories) {
    assert.ok(story.kind === "book" || story.kind === "article", story.id);
    assert.ok(validTopics.has(story.topic), `${story.id}: ${story.topic}`);
    assert.equal(new URL(story.sourceUrl).protocol, "https:");
    assert.match(story.accent, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(story.title.trim().length >= 8, story.id);
    assert.ok(story.subtitle.trim().length >= 20, story.id);
    assert.ok(story.author.trim().length >= 5, story.id);
    assert.ok(story.summary.trim().length >= 50, story.id);
    assert.equal(story.ideaIds.length, 5, story.id);
    assert.equal(new Set(story.ideaIds).size, 5, story.id);

    for (const ideaId of story.ideaIds) {
      assert.ok(
        !referencedIdeaIds.has(ideaId),
        `idea ${ideaId} appears in multiple stories`,
      );
      referencedIdeaIds.add(ideaId);
      const idea = releaseBIdeas.find((item) => item.id === ideaId);
      assert.ok(idea, `missing idea ${ideaId} for ${story.id}`);
      assert.equal(idea.topic, story.topic, ideaId);
    }
  }

  assert.equal(referencedIdeaIds.size, releaseBIdeas.length);
  assert.equal(new Set(releaseBStories.map((story) => story.topic)).size, 5);
  assert.equal(new Set(releaseBStories.map((story) => story.accent)).size, 5);
});

test("every Release B card meets length, originality, and reflection-prompt bounds", () => {
  const titles = new Set<string>();
  const prompts = new Set<string>();

  for (const idea of releaseBIdeas) {
    assert.ok(idea.title.trim().length >= 12, idea.id);
    assert.ok(!titles.has(idea.title), `duplicate title: ${idea.title}`);
    titles.add(idea.title);

    assert.ok(idea.prompt.trim().endsWith("?"), `${idea.id} prompt`);
    assert.ok(!prompts.has(idea.prompt), `duplicate prompt: ${idea.prompt}`);
    prompts.add(idea.prompt);

    const words = wordCount(idea.body);
    // Satisfies both Release B (70-110) and existing stories.test.ts (40-100).
    assert.ok(
      words >= 70 && words <= 100,
      `${idea.id} has ${words} words (expected 70-100)`,
    );
    // Avoid quoted primary-source passages.
    assert.ok(!idea.body.includes('"'), `${idea.id} contains double quotes`);
    assert.ok(
      !idea.body.includes("\u201C"),
      `${idea.id} contains smart quotes`,
    );
  }
});

test("every Release B card has one complete, balanced, uniquely answerable authored check", () => {
  assert.equal(releaseBChecks.length, 25);

  const checkIds = new Set(releaseBChecks.map((check) => check.id));
  const checkedIdeaIds = new Set(releaseBChecks.map((check) => check.ideaId));
  assert.equal(checkIds.size, 25);
  assert.equal(checkedIdeaIds.size, 25);

  const otherCheckIds = new Set(
    checks.filter((check) => !checkIds.has(check.id)).map((check) => check.id),
  );
  const positionCounts: Record<string, number> = { a: 0, b: 0, c: 0 };
  let longestCorrectCount = 0;
  let shortestCorrectCount = 0;

  for (const story of releaseBStories) {
    const storyPositions = new Set<string>();
    for (const ideaId of story.ideaIds) {
      const check = releaseBChecks.find((item) => item.ideaId === ideaId);
      assert.ok(check, `missing check for ${ideaId}`);
      const expectedCheckId = ideaId.replace(/^discovery-b-/, "check-b-");
      assert.equal(check.id, expectedCheckId);
      assert.ok(!otherCheckIds.has(check.id), `duplicate ${check.id}`);

      assert.ok(check.takeaway.trim().length > 20, check.id);
      assert.ok(check.prompt.trim().endsWith("?"), check.id);
      assert.ok(check.explanation.trim().length > 50, check.id);
      assert.ok(check.sourceLabel.trim().length > 10, check.id);
      assert.equal(new URL(check.sourceUrl).protocol, "https:", check.id);
      for (const field of [
        check.takeaway,
        check.prompt,
        check.explanation,
        ...check.options.map((option) => option.label),
      ]) {
        assert.ok(!field.includes('"'), `${check.id} contains double quotes`);
        assert.ok(
          !field.includes("\u201C"),
          `${check.id} contains smart quotes`,
        );
      }

      assert.equal(check.options.length, 3, check.id);
      assert.deepEqual(
        check.options.map((option) => option.id),
        ["a", "b", "c"],
        check.id,
      );
      assert.equal(
        new Set(check.options.map((option) => option.label.trim())).size,
        3,
        check.id,
      );
      assert.ok(
        check.options.every((option) => option.label.trim().length >= 15),
        check.id,
      );

      const matched = check.options.filter(
        (option) => option.id === check.correctOptionId,
      );
      assert.equal(matched.length, 1, check.id);

      positionCounts[check.correctOptionId] += 1;
      storyPositions.add(check.correctOptionId);

      const lengths = check.options.map((option) => option.label.trim().length);
      const correctLen = matched[0].label.trim().length;
      if (correctLen === Math.max(...lengths)) longestCorrectCount += 1;
      if (correctLen === Math.min(...lengths)) shortestCorrectCount += 1;

      // Exercise the public check evaluator for right, wrong, and invalid IDs.
      assert.deepEqual(evaluateCheck(check, check.correctOptionId), {
        correct: true,
        explanation: check.explanation,
      });
      const wrong = check.options.find(
        (option) => option.id !== check.correctOptionId,
      )!;
      assert.deepEqual(evaluateCheck(check, wrong.id), {
        correct: false,
        explanation: check.explanation,
      });
      assert.throws(() => evaluateCheck(check, "missing-option"), /option/i);
    }

    // Every five-card deck should vary answer positions across all three slots.
    assert.equal(
      storyPositions.size,
      3,
      `${story.id} does not vary answers across a, b, and c`,
    );
  }

  // Answer positions balanced across 25 checks (each slot 7..10).
  for (const key of ["a", "b", "c"]) {
    assert.ok(
      positionCounts[key] >= 7 && positionCounts[key] <= 10,
      `unbalanced position ${key}: ${positionCounts[key]}`,
    );
  }

  // Guard against answer-length shortcut (target roughly chance, <= 10 of 25).
  assert.ok(
    longestCorrectCount <= 10,
    `correct option is longest (ties included) in ${longestCorrectCount}/25 checks`,
  );
  assert.ok(
    shortestCorrectCount <= 10,
    `correct option is shortest (ties included) in ${shortestCorrectCount}/25 checks`,
  );
});
