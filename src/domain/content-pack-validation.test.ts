import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import { stories } from "./stories.ts";
import { checks } from "./checks.ts";
import {
  buildContentReport,
  validateContentPack,
} from "./content-pack-validation.ts";

const valid = {
  cards: [{ id: "card-a", topic: "Science" }],
  stories: [{ id: "story-a", kind: "article" as const, ideaIds: ["card-a"] }],
  checks: [{ id: "check-a", ideaId: "card-a" }],
};

test("the current 166-card, 32-story, 130-check catalog validates without changing any records", () => {
  assert.equal(ideas.length, 166);
  assert.equal(stories.length, 32);
  assert.equal(checks.length, 130);
  const pack = { cards: ideas, stories, checks };
  const before = JSON.stringify(pack);
  assert.deepEqual(validateContentPack(pack), []);
  assert.equal(JSON.stringify(pack), before);
});

for (const [field, code] of [
  ["cards", "duplicate-card-id"],
  ["stories", "duplicate-story-id"],
  ["checks", "duplicate-check-id"],
] as const) {
  test(`${code} is isolated and names the duplicate record`, () => {
    const pack = { ...valid, [field]: [...valid[field], ...valid[field]] };
    assert.deepEqual(
      validateContentPack(pack).map(({ code, recordId }) => ({
        code,
        recordId,
      })),
      [{ code, recordId: valid[field][0].id }],
    );
  });
}

test("a dangling check reports its unknown idea and no unrelated issue", () => {
  const pack = { ...valid, checks: [{ id: "check-a", ideaId: "absent" }] };
  assert.deepEqual(
    validateContentPack(pack).map(({ code, recordId, relatedId }) => ({
      code,
      recordId,
      relatedId,
    })),
    [{ code: "dangling-check-idea", recordId: "check-a", relatedId: "absent" }],
  );
});

test("a missing card in a story's ordered list names the story and gap", () => {
  const pack = {
    ...valid,
    stories: [{ ...valid.stories[0], ideaIds: ["card-a", "absent"] }],
  };
  assert.deepEqual(
    validateContentPack(pack).map(({ code, recordId, relatedId }) => ({
      code,
      recordId,
      relatedId,
    })),
    [{ code: "unknown-story-card", recordId: "story-a", relatedId: "absent" }],
  );
});

test("a repeated card in a story's ordered list names that story only", () => {
  const pack = {
    ...valid,
    stories: [{ ...valid.stories[0], ideaIds: ["card-a", "card-a"] }],
  };
  assert.deepEqual(
    validateContentPack(pack).map(({ code, recordId, relatedId }) => ({
      code,
      recordId,
      relatedId,
    })),
    [
      {
        code: "duplicate-story-card",
        recordId: "story-a",
        relatedId: "card-a",
      },
    ],
  );
});

test("an orphan card is reported without mutating frozen input", () => {
  const pack = Object.freeze({
    ...valid,
    cards: Object.freeze([
      ...valid.cards,
      Object.freeze({ id: "orphan", topic: "Science" }),
    ]),
  });
  const before = JSON.stringify(pack);
  assert.deepEqual(
    validateContentPack(pack).map(({ code, recordId }) => ({ code, recordId })),
    [{ code: "orphan-card", recordId: "orphan" }],
  );
  assert.equal(JSON.stringify(pack), before);
});

test("content report measures the bundled preview and exact proposed-launch shortfalls", () => {
  const report = buildContentReport({ cards: ideas, stories, checks });
  assert.deepEqual(report.counts, {
    cards: 166,
    stories: 32,
    checks: 130,
    topics: 8,
    sourceKinds: { book: 12, article: 14, original: 6 },
    sourcedCards: 130,
    originalCards: 36,
    unassignedCards: 0,
    topicsByCardCount: {
      Attention: 17,
      Creativity: 10,
      Decisions: 27,
      History: 15,
      Learning: 42,
      Philosophy: 5,
      Science: 30,
      Technology: 20,
    },
  });
  assert.equal(report.preview.met, true);
  assert.equal(report.proposedLaunch.met, false);
  assert.deepEqual(
    Object.fromEntries(
      report.proposedLaunch.criteria.map((criterion) => [
        criterion.metric,
        criterion.shortfall,
      ]),
    ),
    {
      cards: 134,
      stories: 18,
      topics: 0,
      sourcedStories: 4,
      bookStories: 3,
      "topic:Attention": 3,
      "topic:Creativity": 10,
      "topic:Decisions": 0,
      "topic:History": 5,
      "topic:Learning": 0,
      "topic:Philosophy": 15,
      "topic:Science": 0,
      "topic:Technology": 0,
    },
  );
});
