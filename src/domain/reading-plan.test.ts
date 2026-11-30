import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFeed } from "./feed.ts";
import { emptyLibrary } from "./library.ts";
import { planReadQueue } from "./reading-plan.ts";

test("a first Read card over the budget is offered separately for an explicit choice", () => {
  // An ordinary public FeedEntry value, with longer original prose supplied to
  // the public budgeting rule. No bundled catalog or collaborator is changed.
  const entry = buildFeed(emptyLibrary(), { format: "read", seed: 0 })[0];
  const longCard = {
    ...entry,
    idea: { ...entry.idea, body: Array(1001).fill("word").join(" ") },
  };
  const plan = planReadQueue([longCard], 5);
  assert.deepEqual(plan.entries, []);
  assert.equal(plan.minutes, 0);
  assert.deepEqual(plan.overBudgetFirst, { entry: longCard, minutes: 6 });
});
