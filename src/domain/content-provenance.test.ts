import assert from "node:assert/strict";
import test from "node:test";
import { validateProvenance, provenanceGaps } from "./content-provenance.ts";
import { discoveryIdeas, discoveryStories } from "./discovery-content.ts";
import { releaseAIdeas, releaseAStories, releaseAChecks } from "./release-a.ts";
import { releaseBIdeas, releaseBStories, releaseBChecks } from "./release-b.ts";

test("unknown provenance reports named fields instead of throwing", () => {
  for (const input of [null, undefined, [], 7, {}]) {
    const errors = validateProvenance(input);
    assert(errors.some((error) => error.field === "sourceUrl"));
    assert(errors.some((error) => error.field === "retrievedAt"));
    assert(errors.some((error) => error.field === "license"));
  }
});

test("existing content returns explicit structured-evidence gaps instead of silently passing", () => {
  const items = [
    ...discoveryIdeas,
    ...discoveryStories,
    ...releaseAIdeas,
    ...releaseAStories,
    ...releaseAChecks,
    ...releaseBIdeas,
    ...releaseBStories,
    ...releaseBChecks,
  ];
  const gaps = provenanceGaps(
    items.map((item) => ({ id: item.id, evidence: item })),
  );
  assert.equal(gaps.length, items.length);
  assert(gaps.some((gap) => gap.id === "story-release-a-seasons"));
  assert(
    gaps.every((gap) =>
      gap.errors.some((error) => error.field === "retrievedAt"),
    ),
  );
  assert.deepEqual(
    provenanceGaps([{ id: complete.id, evidence: complete }]),
    [],
  );
});

const complete = {
  id: "card-example",
  kind: "card",
  author: "Primary author",
  editorialAuthor: "Noodlepip Editorial (AI assisted)",
  sourceUrl: "https://example.org/source",
  retrievedAt: "2026-11-29",
  license: "MIT (original editorial text only)",
  attribution: "See source author",
  changes: "Original explanation, no quotations",
  jurisdictionNote: "Linked source rights unchanged",
};
test("valid evidence is left untouched; invalid URLs, dates and kinds are named", () => {
  const input = Object.freeze({ ...complete });
  assert.deepEqual(validateProvenance(input), []);
  for (const [field, value] of [
    ["sourceUrl", "javascript:alert(1)"],
    ["sourceUrl", "https://a:b@example.org/"],
    ["retrievedAt", "2026-02-30"],
    ["retrievedAt", "yesterday"],
    ["kind", "video"],
  ]) {
    assert(
      validateProvenance({ ...input, [field]: value }).some(
        (e) => e.field === field,
      ),
    );
  }
  assert.equal(input.sourceUrl, "https://example.org/source");
});

test("optional review metadata names its scope and rejects invalid roles, dates and empty scope", () => {
  const reviewed = Object.freeze({
    ...complete,
    reviewerRole: "ai-reviewer",
    reviewDate: "2026-11-30",
    reviewScope: "Source argument and check explanation for card-example only",
  });
  assert.deepEqual(validateProvenance(reviewed), []);
  assert.deepEqual(validateProvenance(complete), []);
  const invalid: readonly [string, unknown][] = [
    ["reviewerRole", "expert"],
    ["reviewerRole", { toString: () => "subject-expert" }],
    ["reviewerRole", ""],
    ["reviewDate", "2026-02-30"],
    ["reviewDate", "yesterday"],
    ["reviewScope", "   "],
    ["reviewScope", 7],
  ];
  for (const [field, value] of invalid) {
    assert.ok(
      validateProvenance({ ...reviewed, [field]: value }).some(
        (error) => error.field === field,
      ),
      field,
    );
  }
  assert.equal(reviewed.reviewerRole, "ai-reviewer");
});
