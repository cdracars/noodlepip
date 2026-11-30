import assert from "node:assert/strict";
import test from "node:test";
import { validateProvenance } from "./content-provenance.ts";
import {
  releaseCSampleClaimMap,
  releaseCSampleIdeas,
  releaseCSampleProvenance,
  releaseCSampleStatus,
  releaseCSampleStory,
} from "./release-c.ts";

test("James sample remains a draft containing one ordered five-card Decisions story", () => {
  assert.equal(releaseCSampleStatus, "draft-awaiting-owner-review");
  assert.equal(releaseCSampleIdeas.length, 5);
  assert.equal(new Set(releaseCSampleIdeas.map((idea) => idea.id)).size, 5);
  assert.equal(releaseCSampleStory.kind, "book");
  assert.equal(releaseCSampleStory.topic, "Decisions");
  assert.deepEqual(
    releaseCSampleStory.ideaIds,
    releaseCSampleIdeas.map((idea) => idea.id),
  );
  for (const idea of releaseCSampleIdeas) {
    assert.equal(idea.topic, "Decisions");
    assert.match(idea.id, /^discovery-c-james-/);
    assert.ok(idea.body.trim().split(/\s+/).length >= 70, idea.id);
    assert.ok(idea.body.trim().split(/\s+/).length <= 100, idea.id);
    assert.ok(idea.prompt.endsWith("?"), idea.id);
  }
  assert.equal(new Set(releaseCSampleIdeas.map((idea) => idea.title)).size, 5);
  assert.equal(new Set(releaseCSampleIdeas.map((idea) => idea.prompt)).size, 5);
});

test("every sample card distinguishes a located James argument, editorial example and limit", () => {
  assert.deepEqual(
    releaseCSampleClaimMap.map((entry) => entry.ideaId),
    releaseCSampleStory.ideaIds,
  );
  for (const entry of releaseCSampleClaimMap) {
    assert.equal(entry.sourceUrl, releaseCSampleStory.sourceUrl);
    assert.deepEqual(
      entry.claims.map((claim) => claim.kind),
      ["source-argument", "editorial-application", "limit"],
    );
    for (const claim of entry.claims) {
      assert.ok(claim.claim.trim().length > 30, entry.ideaId);
      assert.match(claim.sourceLocation, /(?:Lecture II|pp\.)/);
    }
  }
});

test("the story and every card have complete S081 records without manufacturing review", () => {
  assert.deepEqual(
    releaseCSampleProvenance.map((record) => record.id),
    [releaseCSampleStory.id, ...releaseCSampleStory.ideaIds],
  );
  assert.equal(
    new Set(releaseCSampleProvenance.map((record) => record.id)).size,
    6,
  );
  for (const record of releaseCSampleProvenance) {
    assert.deepEqual(validateProvenance(record), [], record.id);
    assert.equal(
      record.kind,
      record.id === releaseCSampleStory.id ? "story" : "card",
    );
    assert.match(record.editorialAuthor, /AI-assisted/);
    assert.match(record.editorialAuthor, /no independent human/);
    assert.match(record.jurisdictionNote, /United States only/);
    assert.match(record.jurisdictionNote, /unpublished/);
  }
});
