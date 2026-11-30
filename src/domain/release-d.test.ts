import assert from "node:assert/strict";
import test from "node:test";
import { validateContentPack } from "./content-pack-validation.ts";
import { validateProvenance } from "./content-provenance.ts";
import { auditCheckFormats } from "./check-format-audit.ts";
import {
  releaseDSampleIdeas,
  releaseDSampleStory,
  releaseDSampleChecks,
  releaseDSampleClaimMap,
  releaseDSampleProvenance,
  releaseDSampleStatus,
} from "./release-d.ts";

test("the James attention sample is one ordered five-card story with an explained check per card", () => {
  assert.equal(releaseDSampleIdeas.length, 5);
  assert.equal(releaseDSampleStory.id, "story-release-d-james-attention");
  assert.deepEqual(
    releaseDSampleStory.ideaIds,
    releaseDSampleIdeas.map((card) => card.id),
  );
  assert.deepEqual(
    releaseDSampleChecks.map((check) => check.ideaId),
    releaseDSampleStory.ideaIds,
  );
  assert.deepEqual(
    validateContentPack({
      cards: releaseDSampleIdeas,
      stories: [releaseDSampleStory],
      checks: releaseDSampleChecks,
    }),
    [],
  );
});

test("the unpublished sample has bounded cards, located claims and complete author self-check provenance", () => {
  assert.equal(
    releaseDSampleStatus,
    "sample-approved-awaiting-independent-review",
  );
  for (const card of releaseDSampleIdeas) {
    const words = card.body.trim().split(/\s+/).length;
    assert.ok(words >= 70 && words <= 100, `${card.id}: ${words} words`);
    assert.equal(card.topic, "Attention");
    const entry = releaseDSampleClaimMap.find(
      (item) => item.ideaId === card.id,
    );
    assert.ok(entry, `${card.id}: missing claim map`);
    assert.deepEqual(
      entry.claims.map((claim) => claim.kind),
      ["source-argument", "editorial-application", "limit"],
    );
    for (const claim of entry.claims)
      assert.match(claim.sourceLocation, /pp?\. \d+/);
  }
  const items = [
    releaseDSampleStory,
    ...releaseDSampleIdeas,
    ...releaseDSampleChecks,
  ];
  assert.equal(releaseDSampleProvenance.length, 11);
  assert.deepEqual(
    new Set(releaseDSampleProvenance.map((record) => record.id)),
    new Set(items.map((item) => item.id)),
  );
  for (const record of releaseDSampleProvenance) {
    assert.deepEqual(validateProvenance(record), []);
    assert.equal(record.reviewerRole, "ai-reviewer");
    assert.match(record.reviewScope ?? "", /author self-check only/);
  }
});

test("explained checks have two wrong-choice rationales and avoid detectable answer-format cues", () => {
  for (const check of releaseDSampleChecks) {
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
  const keyCounts = ["a", "b", "c"].map(
    (key) =>
      releaseDSampleChecks.filter((check) => check.correctOptionId === key)
        .length,
  );
  assert.ok(Math.max(...keyCounts) - Math.min(...keyCounts) <= 1);
  assert.deepEqual(auditCheckFormats(releaseDSampleChecks).warnings, []);
});
