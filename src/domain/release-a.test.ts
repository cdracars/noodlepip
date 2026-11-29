import assert from "node:assert/strict";
import test from "node:test";
import { ideas, ideaTopics } from "./catalog.ts";
import { evaluateCheck } from "./checks.ts";
import { releaseAChecks, releaseAIdeas, releaseAStories } from "./release-a.ts";
import { stories } from "./stories.ts";

const primaryHosts = new Set([
  "spaceplace.nasa.gov",
  "oceanservice.noaa.gov",
  "www.ncei.noaa.gov",
  "www.weather.gov",
  "www.usgs.gov",
  "pubs.usgs.gov",
]);
const words = (text: string) => text.trim().split(/\s+/).length;
const unique = (values: readonly string[]) =>
  assert.equal(new Set(values).size, values.length);

test("each deck orders five of its own cards and every card belongs to one deck", () => {
  assert.equal(releaseAStories.length, 5);
  const ideaIds = releaseAIdeas.map((idea) => idea.id);
  assert.equal(ideaIds.length, 25);
  unique(ideaIds);
  unique(releaseAStories.map((story) => story.id));
  assert.deepEqual(
    releaseAStories.flatMap((story) => story.ideaIds),
    ideaIds,
  );
  for (const story of releaseAStories) {
    assert.match(story.id, /^story-release-a-[a-z-]+$/);
    assert.equal(story.ideaIds.length, 5);
    assert.equal(story.kind, "article");
    assert.match(story.accent, /^#[0-9A-F]{6}$/);
    for (const id of story.ideaIds)
      assert.equal(
        releaseAIdeas.find((idea) => idea.id === id)?.topic,
        story.topic,
      );
  }
});

test("cards are distinct, complete and sized for the reader", () => {
  unique(releaseAIdeas.map((idea) => idea.title));
  for (const idea of releaseAIdeas) {
    assert.match(idea.id, /^discovery-a-[a-z-]+$/);
    assert.ok(ideaTopics.includes(idea.topic));
    const count = words(idea.body);
    assert.ok(count >= 70 && count <= 110, `${idea.id}: ${count} words`);
    assert.ok(idea.prompt.endsWith("?"), idea.id);
  }
});

test("release content never reuses an identity or title from the rest of the catalog", () => {
  const own = new Set<string>(releaseAIdeas.map((idea) => idea.id));
  const others = ideas.filter((idea) => !own.has(idea.id));
  unique([...others, ...releaseAIdeas].map((idea) => idea.title));
  const ownStories = new Set(releaseAStories.map((story) => story.id));
  const otherStories = stories.filter((story) => !ownStories.has(story.id));
  unique([...otherStories, ...releaseAStories].map((story) => story.id));
});

test("every card has exactly one cited check, in deck order", () => {
  assert.deepEqual(
    releaseAChecks.map((check) => check.ideaId),
    releaseAIdeas.map((idea) => idea.id),
  );
  for (const check of releaseAChecks) {
    assert.equal(check.id, check.ideaId.replace("discovery-a-", "check-a-"));
    assert.ok(check.takeaway.length > 20);
    assert.ok(check.prompt.endsWith("?"));
    assert.ok(check.explanation.length > 50);
    assert.ok(check.sourceLabel.length > 10);
  }
});

test("stories and checks cite https pages on reviewed primary hosts", () => {
  for (const { sourceUrl } of [...releaseAStories, ...releaseAChecks]) {
    const url = new URL(sourceUrl);
    assert.equal(url.protocol, "https:");
    assert.ok(primaryHosts.has(url.hostname), sourceUrl);
  }
});

test("exactly one of three distinct choices evaluates as correct", () => {
  for (const check of releaseAChecks) {
    assert.deepEqual(
      check.options.map((option) => option.id),
      ["a", "b", "c"],
    );
    unique(check.options.map((option) => option.label));
    const right = check.options.filter(
      (option) => evaluateCheck(check, option.id).correct,
    );
    assert.deepEqual(
      right.map((option) => option.id),
      [check.correctOptionId],
    );
    assert.throws(() => evaluateCheck(check, "d"), /option/i);
  }
});

test("neither answer position nor answer length gives the answer away", () => {
  for (const id of ["a", "b", "c"]) {
    const count = releaseAChecks.filter(
      (check) => check.correctOptionId === id,
    ).length;
    assert.ok(count >= 7 && count <= 10, `${id}: ${count}`);
  }
  for (const story of releaseAStories) {
    const keys = releaseAChecks
      .filter((check) => story.ideaIds.includes(check.ideaId))
      .map((check) => check.correctOptionId);
    assert.equal(new Set(keys).size, 3, story.id);
  }
  // Ties count against us: always picking the longest (or shortest) answer
  // should do no better than guessing on roughly a third of 25 questions.
  const extreme = (pick: (...lengths: number[]) => number) =>
    releaseAChecks.filter((check) => {
      const right = check.options.find(
        (option) => option.id === check.correctOptionId,
      );
      return (
        right?.label.length ===
        pick(...check.options.map((option) => option.label.length))
      );
    }).length;
  assert.ok(extreme(Math.max) <= 10, `longest: ${extreme(Math.max)}`);
  assert.ok(extreme(Math.min) <= 10, `shortest: ${extreme(Math.min)}`);
});
