import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import { stories, storyForIdea } from "./stories.ts";

test("the preview offers connected book and article lessons across at least five topics", () => {
  const sourceStories = stories.filter((story) => story.kind !== "original");
  assert.ok(sourceStories.filter((story) => story.kind === "book").length >= 2);
  assert.ok(sourceStories.some((story) => story.kind === "article"));
  const cards = sourceStories.flatMap((story) =>
    story.ideaIds.map((id) => ideas.find((idea) => idea.id === id)!),
  );
  assert.ok(cards.length >= 30);
  assert.ok(new Set(cards.map((card) => card.topic)).size >= 5);
  for (const story of sourceStories) {
    assert.equal(story.ideaIds.length, 5);
    assert.ok(story.sourceUrl.startsWith("https://"));
    for (const id of story.ideaIds) {
      const card = ideas.find((idea) => idea.id === id);
      assert.ok(card);
      assert.equal(storyForIdea(id)?.id, story.id);
      const words = card.body.trim().split(/\s+/).length;
      assert.ok(words >= 40 && words <= 100, `${id}: ${words} words`);
    }
  }
});
