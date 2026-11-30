import assert from "node:assert/strict";
import test from "node:test";
import { tideModel } from "./tide-model.ts";

test("an aligned new configuration has a wider relative range than a quarter configuration at the same distance", () => {
  const aligned = tideModel({ phase: "new", lunarDistanceRatio: 1 });
  const quarter = tideModel({ phase: "first-quarter", lunarDistanceRatio: 1 });
  assert.ok(aligned.rangeIndex > quarter.rangeIndex);
  assert.equal(aligned.alignment, "spring");
  assert.equal(quarter.alignment, "neap");
});

test("full repeats the aligned case and third quarter repeats the right-angle case", () => {
  const full = tideModel({ phase: "full", lunarDistanceRatio: 1 });
  const third = tideModel({ phase: "third-quarter", lunarDistanceRatio: 1 });
  assert.equal(full.alignment, "spring");
  assert.equal(third.alignment, "neap");
  assert.equal(
    full.rangeIndex,
    tideModel({ phase: "new", lunarDistanceRatio: 1 }).rangeIndex,
  );
  assert.equal(
    third.rangeIndex,
    tideModel({ phase: "first-quarter", lunarDistanceRatio: 1 }).rangeIndex,
  );
});

test("the NOS rounded ratios give an approximate reference range and distance changes obey inverse cube", () => {
  const reference = tideModel({ phase: "new", lunarDistanceRatio: 1 });
  const halfDistance = tideModel({ phase: "new", lunarDistanceRatio: 0.5 });
  assert.ok(Math.abs(reference.rangeIndex - 1.4551661356395084) < 1e-12);
  assert.ok(Math.abs(halfDistance.rangeIndex - 8.455166135639508) < 1e-12);
});

test("invalid or numerically unusable relative distances throw a named error", () => {
  for (const lunarDistanceRatio of [
    0,
    -1,
    NaN,
    Infinity,
    -Infinity,
    Number.MIN_VALUE,
    Number.MAX_VALUE,
  ]) {
    assert.throws(() => tideModel({ phase: "new", lunarDistanceRatio }), {
      name: "TideModelError",
      code: "invalid-distance",
    });
  }
});

test("a noncanonical phase cannot silently become a neap configuration", () => {
  assert.throws(
    () =>
      tideModel({
        // @ts-expect-error JavaScript or untyped callers still meet runtime validation.
        phase: "crescent",
        lunarDistanceRatio: 1,
      }),
    { name: "TideModelError", code: "invalid-phase" },
  );
});
