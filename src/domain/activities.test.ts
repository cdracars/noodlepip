import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activities,
  activityForIdea,
  findActivity,
  contrastRatio,
  redshiftWavelength,
  selectionOutcome,
} from "./activities.ts";

test("one toy survival round changes the surviving share, not the starting traits", () => {
  assert.deepEqual(selectionOutcome({ darkSurvival: 80, lightSurvival: 20 }), {
    darkSurvivors: 40,
    lightSurvivors: 10,
    totalSurvivors: 50,
    darkShare: 0.8,
  });
});

test("redshift one doubles an emitted wavelength; redshift three quadruples it", () => {
  assert.equal(redshiftWavelength(0.5, 1), 1);
  assert.equal(redshiftWavelength(0.5, 3), 2);
  assert.equal(redshiftWavelength(0.5, 0), 0.5);
});

test("black and white have 21 to 1 contrast, and identical colors have 1 to 1", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21);
  assert.equal(contrastRatio("#5A4678", "#5a4678"), 1);
});

test("invalid model inputs fail instead of publishing misleading numbers", () => {
  assert.throws(() =>
    selectionOutcome({ darkSurvival: 101, lightSurvival: 20 }),
  );
  assert.throws(() =>
    selectionOutcome({
      darkSurvival: 50,
      lightSurvival: 20,
      initialDarkPercent: -1,
    }),
  );
  assert.throws(() =>
    selectionOutcome({ darkSurvival: Number.NaN, lightSurvival: 20 }),
  );
  assert.throws(() => redshiftWavelength(0, 1));
  assert.throws(() => redshiftWavelength(0.5, -1));
  assert.throws(() => redshiftWavelength(Number.POSITIVE_INFINITY, 1));
  assert.throws(() => contrastRatio("#GGGGGG", "#FFFFFF"));
  assert.throws(() => contrastRatio("#FFF", "#000000"));
});

test("each lab has a stable identity and connects to its source-backed idea", () => {
  assert.equal(activities.length, 3);
  assert.equal(
    activityForIdea("discovery-darwin-natural-selection")?.id,
    "selection-lab",
  );
  assert.equal(
    findActivity("redshift-lab")?.ideaId,
    "discovery-nasa-webb-redshift",
  );
  assert.equal(
    findActivity("contrast-lab")?.ideaId,
    "discovery-w3c-perceivable",
  );
  assert.equal(findActivity("not-a-lab"), undefined);
});

test("no survivors means no surviving share; gray contrast stays below the unrounded threshold", () => {
  assert.equal(
    selectionOutcome({ darkSurvival: 0, lightSurvival: 0 }).darkShare,
    null,
  );
  assert.equal(
    selectionOutcome({
      initialDarkPercent: 20,
      darkSurvival: 80,
      lightSurvival: 20,
    }).darkShare,
    0.5,
  );
  const ratio = contrastRatio("#777777", "#FFFFFF");
  assert.ok(ratio > 4.47 && ratio < 4.48);
  assert.ok(ratio < 4.5);
  assert.equal(contrastRatio("#FFFFFF", "#777777"), ratio);
});
