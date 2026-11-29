import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activities,
  findActivity,
  validateActivityInvariants,
} from "./activities.ts";
import { ideaIds } from "./catalog.ts";
import { checks } from "./checks.ts";
const checkIdeaIds = new Set(checks.map((check) => check.ideaId));

test("missing model limits identify the activity without claiming provenance clearance", () => {
  const fixture = { ...activities[0], modelLimit: " " };
  assert.deepEqual(
    validateActivityInvariants([fixture], ideaIds, checkIdeaIds),
    [{ id: "selection-lab", code: "missing-model-limit" }],
  );
});

test("every registered lab has a known idea, source label, model limits and authored check", () => {
  assert.deepEqual(
    validateActivityInvariants(activities, ideaIds, checkIdeaIds),
    [],
  );
  const legacy = activities.filter((activity) =>
    ["selection-lab", "redshift-lab", "contrast-lab"].includes(activity.id),
  );
  assert.equal(legacy.length, 3);
  assert.deepEqual(
    validateActivityInvariants(legacy, ideaIds, checkIdeaIds),
    [],
  );
});

test("unknown ideas, missing sources and missing authored checks each name the lab", () => {
  assert.deepEqual(
    validateActivityInvariants(
      [{ ...activities[0], ideaId: "absent" }],
      ideaIds,
      new Set(["absent"]),
    ),
    [{ id: "selection-lab", code: "unknown-idea" }],
  );
  assert.deepEqual(
    validateActivityInvariants(
      [{ ...activities[0], sourceLabel: "" }],
      ideaIds,
      checkIdeaIds,
    ),
    [{ id: "selection-lab", code: "missing-source-label" }],
  );
  assert.deepEqual(
    validateActivityInvariants([activities[0]], ideaIds, new Set()),
    [{ id: "selection-lab", code: "missing-authored-check" }],
  );
});

test("the fourth seasons lab reuses the existing sourced distance check", () => {
  const lab = findActivity("seasons-lab");
  assert.equal(lab?.ideaId, "discovery-a-seasons-distance");
  assert.equal(lab?.model, "seasons");
  const check = checks.find((entry) => entry.ideaId === lab?.ideaId);
  assert.equal(check?.id, "check-a-seasons-distance");
  assert.equal(check?.sourceUrl, "https://spaceplace.nasa.gov/seasons/en/");
  assert.match(check?.explanation ?? "", /distance.*not what causes/i);
});
