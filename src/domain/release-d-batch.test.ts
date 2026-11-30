import assert from "node:assert/strict";
import test from "node:test";
import {
  releaseDIdeas,
  releaseDStories,
  releaseDChecks,
  releaseDClaimMap,
  releaseDProvenance,
} from "./release-d.ts";
import { validateContentPack } from "./content-pack-validation.ts";
import { validateProvenance } from "./content-provenance.ts";

test("the approved five-work Release D draft is a complete ordered25-card batch with located claims and provenance", () => {
  assert.equal(releaseDIdeas.length, 25);
  assert.equal(releaseDStories.length, 5);
  assert.equal(releaseDChecks.length, 25);
  assert.deepEqual(
    validateContentPack({
      cards: releaseDIdeas,
      stories: releaseDStories,
      checks: releaseDChecks,
    }),
    [],
  );
  assert.equal(
    releaseDStories.filter((story) => story.kind === "book").length,
    3,
  );
  for (const story of releaseDStories) assert.equal(story.ideaIds.length, 5);
  assert.equal(releaseDClaimMap.length, 25);
  assert.deepEqual(
    new Set(releaseDClaimMap.map((row) => row.ideaId)),
    new Set(releaseDIdeas.map((card) => card.id)),
  );
  const records = [...releaseDIdeas, ...releaseDStories, ...releaseDChecks];
  assert.equal(releaseDProvenance.length, 55);
  assert.deepEqual(
    new Set(releaseDProvenance.map((row) => row.id)),
    new Set(records.map((record) => record.id)),
  );
  for (const row of releaseDProvenance)
    assert.deepEqual(validateProvenance(row), []);
});
