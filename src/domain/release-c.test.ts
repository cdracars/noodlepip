import assert from "node:assert/strict";
import test from "node:test";
import { validateProvenance } from "./content-provenance.ts";
import { releaseCJamesChecks } from "./release-c-james-checks.ts";
import {
  releaseCIdeas,
  releaseCStories,
  releaseCChecks,
  releaseCProvenance,
  releaseCClaimMap,
  releaseCCorrections,
  releaseCSampleClaimMap,
  releaseCSampleIdeas,
  releaseCSampleProvenance,
  releaseCSampleStatus,
  releaseCSampleStory,
} from "./release-c.ts";
import { validateContentPack } from "./content-pack-validation.ts";
import { auditCheckFormats } from "./check-format-audit.ts";
import { ideas } from "./catalog.ts";
import { releaseCBaseline } from "./fixtures/release-c-baseline.ts";
import { stories } from "./stories.ts";
import { checks } from "./checks.ts";
import { buildCorrectionRegister, reviewFlagsFor } from "./corrections.ts";

test("the recorded wording correction uses the public register rules without invalidating reviews", () => {
  const register = buildCorrectionRegister(releaseCCorrections, {
    cards: releaseCIdeas,
    checks: releaseCChecks,
  });
  assert.equal(register.length, 1);
  assert.equal(register[0].id, "corr-release-c-james-method-option");
  assert.deepEqual(
    reviewFlagsFor(register, [
      {
        ideaId: "discovery-c-james-method-before-verdict",
        reflection: "Private draft reflection",
      },
    ]),
    [],
  );
});

test("approved five-work mix supplies 25 original ordered cards and checks in the development catalog", () => {
  assert.equal(releaseCIdeas.length, 25);
  assert.equal(releaseCStories.length, 5);
  assert.equal(releaseCChecks.length, 25);
  assert.deepEqual(
    validateContentPack({
      cards: ideas,
      stories,
      checks,
    }),
    [],
  );
  for (const story of releaseCStories) assert.equal(story.ideaIds.length, 5);
  for (const card of releaseCIdeas) {
    assert.equal(
      releaseCChecks.filter((check) => check.ideaId === card.id).length,
      1,
    );
    assert.ok(ideas.some((item) => item.id === card.id));
    assert.ok(
      card.body.trim().split(/\s+/).length >= 70 &&
        card.body.trim().split(/\s+/).length <= 100,
    );
  }
  assert.deepEqual(
    releaseCClaimMap.map((entry) => entry.ideaId),
    releaseCIdeas.map((card) => card.id),
  );
  assert.equal(releaseCProvenance.length, 55);
  assert.deepEqual(
    new Set(releaseCProvenance.map((entry) => entry.id)),
    new Set(
      [...releaseCIdeas, ...releaseCStories, ...releaseCChecks].map(
        (entry) => entry.id,
      ),
    ),
  );
  for (const record of releaseCProvenance)
    assert.deepEqual(validateProvenance(record), []);
  for (const check of releaseCChecks) {
    assert.equal(new Set(check.options.map((option) => option.id)).size, 3);
    assert.equal(
      check.options.filter((option) => option.id === check.correctOptionId)
        .length,
      1,
    );
    assert.deepEqual(
      Object.keys(check.distractorRationales ?? {}).sort(),
      check.options
        .filter((option) => option.id !== check.correctOptionId)
        .map((option) => option.id)
        .sort(),
    );
  }
  assert.deepEqual(auditCheckFormats(releaseCChecks).warnings, []);
  const keyCounts = ["a", "b", "c"].map(
    (id) =>
      releaseCChecks.filter((check) => check.correctOptionId === id).length,
  );
  assert.ok(Math.max(...keyCounts) - Math.min(...keyCounts) <= 1);
});

test("draft card sentences do not duplicate existing catalog sentences or one another", () => {
  const sentences = (text: string) =>
    text.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim());
  const existing = new Set(
    ideas
      .filter((idea) => releaseCBaseline.cardIds.some((id) => id === idea.id))
      .flatMap((idea) => sentences(idea.body)),
  );
  const added = new Set<string>();
  for (const card of releaseCIdeas)
    for (const sentence of sentences(card.body)) {
      assert.ok(
        !existing.has(sentence),
        `${card.id}: sentence already in catalog`,
      );
      assert.ok(!added.has(sentence), `${card.id}: sentence repeated in draft`);
      added.add(sentence);
    }
});

test("each approved James card has one located explained check with two wrong-choice rationales", () => {
  assert.deepEqual(
    releaseCJamesChecks.map((check) => check.ideaId),
    releaseCSampleStory.ideaIds,
  );
  for (const check of releaseCJamesChecks) {
    assert.equal(check.options.length, 3);
    assert.equal(
      check.options.filter((option) => option.id === check.correctOptionId)
        .length,
      1,
    );
    assert.deepEqual(
      Object.keys(check.distractorRationales ?? {}).sort(),
      check.options
        .filter((option) => option.id !== check.correctOptionId)
        .map((option) => option.id)
        .sort(),
    );
    assert.match(check.sourceLabel, /Lecture II, pp\./);
    assert.match(check.explanation, /James|editorial/i);
  }
});

test("Approved James sample keeps its ordered five-card Decisions story", () => {
  assert.equal(releaseCSampleStatus, "sample-approved-awaiting-release-review");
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
