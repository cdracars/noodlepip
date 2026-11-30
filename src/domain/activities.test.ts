import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activities,
  createActivityRegistry,
  activityForIdea,
  findActivity,
  contrastRatio,
  assessTextContrast,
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
  assert.deepEqual(activities.map((activity) => activity.id).sort(), [
    "contrast-lab",
    "redshift-lab",
    "seasons-lab",
    "selection-lab",
    "tide-lab",
  ]);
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
  assert.equal(
    findActivity("tide-lab")?.ideaId,
    "discovery-a-tides-spring-neap",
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

test("activity registration rejects duplicate IDs with the exact conflicting name", () => {
  assert.throws(
    () => createActivityRegistry([activities[0], activities[0]]),
    /Duplicate activity ID: selection-lab/,
  );
});

test("registry keeps the three lab links and exposes model limits and declarative inputs", () => {
  assert.deepEqual(
    activities.slice(0, 3).map(({ id, ideaId, sourceLabel }) => ({
      id,
      ideaId,
      sourceLabel,
    })),
    [
      {
        id: "selection-lab",
        ideaId: "discovery-darwin-natural-selection",
        sourceLabel:
          "Darwin, On the Origin of Species, chapter IV; our illustrative arithmetic model",
      },
      {
        id: "redshift-lab",
        ideaId: "discovery-nasa-webb-redshift",
        sourceLabel: "NASA Webb FAQs: redshift and infrared astronomy",
      },
      {
        id: "contrast-lab",
        ideaId: "discovery-w3c-perceivable",
        sourceLabel: "W3C WCAG 2.2: Contrast (Minimum)",
      },
    ],
  );
  assert.deepEqual(
    activities.slice(0, 3).map((activity) => activity.model),
    ["selection", "redshift", "contrast"],
  );
  for (const activity of activities) {
    assert.ok(activity.modelLimit.length > 30);
    assert.ok(activity.inputs.length >= 2);
    for (const input of activity.inputs)
      assert.ok(
        input.options.some((option) => option.value === input.initialValue),
      );
  }
  const custom = {
    ...activities[0],
    id: "selection-comparison",
    title: "Compare two habitats",
  };
  const registered = createActivityRegistry([custom]);
  assert.equal(
    registered.find("selection-comparison")?.title,
    "Compare two habitats",
  );
  assert.equal(registered.forIdea(custom.ideaId)?.id, "selection-comparison");
  custom.title = "Changed after registration";
  assert.equal(
    registered.find("selection-comparison")?.title,
    "Compare two habitats",
  );
});

test("the same intermediate contrast pair passes only the large-text threshold without rounding", () => {
  const normal = assessTextContrast("#777777", "#FFFFFF", "normal");
  const large = assessTextContrast("#777777", "#FFFFFF", "large");
  assert.ok(normal.ratio > 4.47 && normal.ratio < 4.48);
  assert.equal(normal.ratio, large.ratio);
  assert.equal(normal.threshold, 4.5);
  assert.equal(normal.passes, false);
  assert.equal(large.threshold, 3);
  assert.equal(large.passes, true);
  assert.equal(assessTextContrast("#000000", "#FFFFFF").passes, true);
  assert.equal(assessTextContrast("#FFFFFF", "#FFFFFF", "large").passes, false);
});
