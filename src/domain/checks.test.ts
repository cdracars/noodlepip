import assert from "node:assert/strict";
import test from "node:test";
import {
  checkForIdea,
  checks,
  checksForStory,
  evaluateCheck,
} from "./checks.ts";
import { ideas } from "./catalog.ts";
import { stories } from "./stories.ts";

test("a reader can find the authored check for a sourced idea", () => {
  const check = checkForIdea("discovery-darwin-domestic-pigeons");
  assert.equal(check?.id, "check-darwin-domestic-pigeons");
  assert.equal(checkForIdea("not-a-catalog-idea"), undefined);
});

test("story checks follow card order and unknown stories have no checks", () => {
  assert.deepEqual(
    checksForStory("story-darwin-origin-of-species").map((check) => check.id),
    [
      "check-darwin-domestic-pigeons",
      "check-darwin-struggle-existence",
      "check-darwin-natural-selection",
      "check-darwin-divergence-tree",
      "check-darwin-theory-limits",
    ],
  );
  assert.deepEqual(checksForStory("not-a-story"), []);
});

test("every sourced card has one complete, uniquely answerable check with a citation", () => {
  const sourced = stories.filter((story) => story.kind !== "original");
  const sourcedIds = sourced.flatMap((story) => story.ideaIds);
  assert.equal(checks.length, sourcedIds.length);
  assert.equal(
    new Set(checks.map((check) => check.id)).size,
    sourcedIds.length,
  );
  assert.equal(
    new Set(checks.map((check) => check.ideaId)).size,
    sourcedIds.length,
  );
  for (const story of sourced) assert.equal(checksForStory(story.id).length, 5);
  for (const id of sourcedIds) assert.ok(checkForIdea(id));
  assert.ok(sourcedIds.every((id) => ideas.some((idea) => idea.id === id)));
  for (const check of checks) {
    assert.ok(check.takeaway.trim().length > 20);
    assert.ok(check.prompt.trim().endsWith("?"));
    assert.ok(check.explanation.trim().length > 50);
    assert.ok(check.sourceLabel.trim().length > 10);
    assert.equal(new URL(check.sourceUrl).protocol, "https:");
    assert.ok(check.options.length >= 3 && check.options.length <= 4);
    assert.equal(
      new Set(check.options.map((option) => option.id)).size,
      check.options.length,
    );
    assert.equal(
      new Set(check.options.map((option) => option.label)).size,
      check.options.length,
    );
    assert.equal(
      check.options.filter((option) => option.id === check.correctOptionId)
        .length,
      1,
    );
    assert.ok(check.options.every((option) => option.label.trim()));
  }
});

test("answer evaluation explains both a right answer and a misconception", () => {
  const check = checkForIdea("discovery-darwin-domestic-pigeons")!;
  assert.deepEqual(evaluateCheck(check, "a"), {
    correct: true,
    explanation: check.explanation,
  });
  assert.deepEqual(evaluateCheck(check, "b"), {
    correct: false,
    explanation: check.explanation,
  });
  assert.throws(() => evaluateCheck(check, "missing"), /option/i);
});
