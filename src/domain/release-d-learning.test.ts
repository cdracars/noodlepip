import assert from "node:assert/strict";
import test from "node:test";
import { validateContentPack } from "./content-pack-validation.ts";
import { validateProvenance } from "./content-provenance.ts";
import { auditCheckFormats } from "./check-format-audit.ts";
import {
  releaseDLearningIdeas,
  releaseDLearningStories,
  releaseDLearningChecks,
  releaseDLearningClaimMap,
  releaseDLearningProvenance,
} from "./release-d-learning.ts";

test("the two learning stories provide ten ordered cards with one check per card", () => {
  assert.equal(releaseDLearningIdeas.length, 10);
  assert.equal(releaseDLearningStories.length, 2);
  assert.equal(releaseDLearningChecks.length, 10);
  for (const story of releaseDLearningStories)
    assert.equal(story.ideaIds.length, 5);
  assert.deepEqual(
    releaseDLearningStories.flatMap((story) => story.ideaIds),
    releaseDLearningIdeas.map((card) => card.id),
  );
  assert.deepEqual(
    releaseDLearningChecks.map((check) => check.ideaId),
    releaseDLearningIdeas.map((card) => card.id),
  );
  assert.deepEqual(
    validateContentPack({
      cards: releaseDLearningIdeas,
      stories: releaseDLearningStories,
      checks: releaseDLearningChecks,
    }),
    [],
  );
});

test("drafts have bounded bodies, located source/editorial/limit claims and complete self-check records", () => {
  assert.deepEqual(
    releaseDLearningClaimMap.map((entry) => entry.ideaId),
    releaseDLearningIdeas.map((card) => card.id),
  );
  for (const card of releaseDLearningIdeas) {
    const words = card.body.trim().split(/\s+/).length;
    assert.ok(words >= 70 && words <= 100, `${card.id}: ${words} words`);
    assert.equal(card.topic, "Learning");
    assert.ok(card.prompt.trim());
  }
  for (const entry of releaseDLearningClaimMap) {
    assert.deepEqual(
      entry.claims.map((claim) => claim.kind),
      ["source-argument", "editorial-application", "limit"],
    );
    for (const claim of entry.claims)
      assert.match(claim.sourceLocation, /pp?\. \d+/);
  }
  const items = [
    ...releaseDLearningIdeas,
    ...releaseDLearningStories,
    ...releaseDLearningChecks,
  ];
  assert.equal(releaseDLearningProvenance.length, 22);
  assert.deepEqual(
    new Set(releaseDLearningProvenance.map((record) => record.id)),
    new Set(items.map((item) => item.id)),
  );
  for (const record of releaseDLearningProvenance) {
    assert.deepEqual(validateProvenance(record), []);
    assert.equal(record.reviewerRole, "ai-reviewer");
    assert.match(record.reviewScope ?? "", /author self-check only/);
  }
});

test("checks provide explained choices without detectable answer-format cues", () => {
  for (const check of releaseDLearningChecks) {
    assert.equal(check.options.length, 3);
    assert.ok(check.takeaway.trim());
    assert.ok(check.explanation.trim());
    assert.deepEqual(
      Object.keys(check.distractorRationales ?? {}).sort(),
      check.options
        .filter((option) => option.id !== check.correctOptionId)
        .map((option) => option.id)
        .sort(),
    );
  }
  for (const story of releaseDLearningStories) {
    const checks = releaseDLearningChecks.filter((check) =>
      story.ideaIds.includes(check.ideaId),
    );
    const counts = ["a", "b", "c"].map(
      (key) => checks.filter((check) => check.correctOptionId === key).length,
    );
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
  }
  assert.deepEqual(auditCheckFormats(releaseDLearningChecks).warnings, []);
});
