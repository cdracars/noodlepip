import assert from "node:assert/strict";
import test from "node:test";
import { validateContentPack } from "./content-pack-validation.ts";
import { validateProvenance } from "./content-provenance.ts";
import { auditCheckFormats } from "./check-format-audit.ts";
import {
  releaseDTechnologyIdeas,
  releaseDTechnologyStories,
  releaseDTechnologyChecks,
  releaseDTechnologyClaimMap,
  releaseDTechnologyProvenance,
} from "./release-d-technology.ts";

test("Technology drafts offer two ordered article stories with five cards and checks each", () => {
  assert.equal(releaseDTechnologyIdeas.length, 10);
  assert.equal(releaseDTechnologyChecks.length, 10);
  assert.deepEqual(
    releaseDTechnologyStories.map((story) => story.id),
    [
      "story-release-d-bush-as-we-may-think",
      "story-release-d-berners-lee-information-management",
    ],
  );
  for (const story of releaseDTechnologyStories) {
    assert.equal(story.kind, "article");
    assert.equal(story.ideaIds.length, 5);
    assert.deepEqual(
      releaseDTechnologyChecks
        .filter((check) => story.ideaIds.includes(check.ideaId))
        .map((check) => check.ideaId),
      story.ideaIds,
    );
  }
  assert.deepEqual(
    validateContentPack({
      cards: releaseDTechnologyIdeas,
      stories: releaseDTechnologyStories,
      checks: releaseDTechnologyChecks,
    }),
    [],
  );
});

test("every Technology card has a bounded reading, located claims and honest draft provenance", () => {
  assert.equal(releaseDTechnologyClaimMap.length, 10);
  for (const card of releaseDTechnologyIdeas) {
    assert.equal(card.topic, "Technology");
    const words = card.body.trim().split(/\s+/).length;
    assert.ok(words >= 70 && words <= 100, `${card.id}: ${words} words`);
    assert.ok(card.prompt.trim());
    const entry = releaseDTechnologyClaimMap.find(
      (item) => item.ideaId === card.id,
    );
    assert.ok(entry, `${card.id}: missing claim map`);
    const story = releaseDTechnologyStories.find((item) =>
      item.ideaIds.includes(card.id),
    );
    assert.equal(entry.sourceUrl, story?.sourceUrl);
    assert.deepEqual(
      entry.claims.map((claim) => claim.kind),
      ["source-argument", "editorial-application", "limit"],
    );
    for (const claim of entry.claims) {
      assert.ok(claim.claim.trim());
      assert.match(
        claim.sourceLocation,
        card.id.startsWith("discovery-d-bush-")
          ? /[Ss]ections? [1267]/
          : /Losing Information at CERN|Linked information systems|The problem with trees|CERN Requirements/,
      );
    }
  }
  const items = [
    ...releaseDTechnologyIdeas,
    ...releaseDTechnologyStories,
    ...releaseDTechnologyChecks,
  ];
  assert.equal(releaseDTechnologyProvenance.length, 22);
  assert.deepEqual(
    new Set(releaseDTechnologyProvenance.map((record) => record.id)),
    new Set(items.map((item) => item.id)),
  );
  for (const record of releaseDTechnologyProvenance) {
    assert.deepEqual(validateProvenance(record), []);
    assert.equal(record.reviewerRole, "ai-reviewer");
    assert.match(record.reviewScope ?? "", /author self-check only/);
    assert.match(record.license, /Source copyright retained/);
    assert.match(record.license, /MIT for original Noodlepip/);
    assert.match(
      record.jurisdictionNote,
      /public distribution remains gated by S200/,
    );
    assert.match(
      record.jurisdictionNote,
      /No territorial rights clearance established/,
    );
  }
});

test("Technology checks explain both wrong answers and avoid detectable lexical format cues", () => {
  for (const check of releaseDTechnologyChecks) {
    assert.equal(check.options.length, 3);
    assert.ok(check.takeaway.trim());
    assert.ok(check.explanation.trim());
    const wrongIds = check.options
      .filter((option) => option.id !== check.correctOptionId)
      .map((option) => option.id)
      .sort();
    assert.deepEqual(
      Object.keys(check.distractorRationales ?? {}).sort(),
      wrongIds,
    );
    for (const rationale of Object.values(check.distractorRationales ?? {}))
      assert.ok(rationale.trim());
  }
  for (const story of releaseDTechnologyStories) {
    const checks = releaseDTechnologyChecks.filter((check) =>
      story.ideaIds.includes(check.ideaId),
    );
    const counts = ["a", "b", "c"].map(
      (key) => checks.filter((check) => check.correctOptionId === key).length,
    );
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
  }
  const totals = ["a", "b", "c"].map(
    (key) =>
      releaseDTechnologyChecks.filter((check) => check.correctOptionId === key)
        .length,
  );
  assert.ok(Math.max(...totals) - Math.min(...totals) <= 1);
  assert.deepEqual(auditCheckFormats(releaseDTechnologyChecks).warnings, []);
});
