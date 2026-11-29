import assert from "node:assert/strict";
import { test } from "node:test";
import { seasonsModel } from "./seasons-model.ts";
const baseline = {
  tiltDegrees: 23.44,
  latitudeDegrees: 0,
  dayOfYear: 80,
  distanceAu: 1,
};
function near(actual: number | null, expected: number, tolerance = 1e-8) {
  assert.ok(
    actual !== null && Math.abs(actual - expected) < tolerance,
    `${actual} should be near ${expected}`,
  );
}

test("the modeled March equinox puts the noon Sun overhead at the equator with twelve geometric hours", () => {
  const result = seasonsModel(baseline);
  near(result.noonAltitudeDegrees, 90);
  near(result.dayLengthHours, 12);
  near(result.declinationDegrees, 0);
});

test("invalid or non-finite latitude, tilt, model day and demonstration distance produce named errors", () => {
  for (const latitudeDegrees of [-90.01, 90.01, NaN, Infinity])
    assert.throws(
      () => seasonsModel({ ...baseline, latitudeDegrees }),
      /latitude/i,
    );
  for (const tiltDegrees of [-1, 45.01, NaN, Infinity])
    assert.throws(() => seasonsModel({ ...baseline, tiltDegrees }), /tilt/i);
  for (const dayOfYear of [0, 366, NaN, Infinity])
    assert.throws(() => seasonsModel({ ...baseline, dayOfYear }), /day/i);
  for (const distanceAu of [0, 0.94, 1.06, NaN, Infinity])
    assert.throws(() => seasonsModel({ ...baseline, distanceAu }), /distance/i);
});

test("polar day and night are bounded, while the exact pole-equinox horizon is named instead of inventing hours", () => {
  const northSummer = seasonsModel({
    ...baseline,
    latitudeDegrees: 90,
    dayOfYear: 171.25,
  });
  const northWinter = seasonsModel({
    ...baseline,
    latitudeDegrees: 90,
    dayOfYear: 353.75,
  });
  near(northSummer.dayLengthHours, 24);
  near(northSummer.noonAltitudeDegrees, 23.44);
  assert.equal(northSummer.daylight, "polar-day");
  near(northWinter.dayLengthHours, 0);
  near(northWinter.noonAltitudeDegrees, -23.44);
  assert.equal(northWinter.daylight, "polar-night");
  const horizon = seasonsModel({ ...baseline, latitudeDegrees: 90 });
  assert.equal(horizon.dayLengthHours, null);
  assert.equal(horizon.daylight, "horizon");
});

test("the hemispheres have opposite solstice geometry, with the equator retaining twelve geometric hours", () => {
  const june = seasonsModel({
    ...baseline,
    latitudeDegrees: 45,
    dayOfYear: 171.25,
  });
  const december = seasonsModel({
    ...baseline,
    latitudeDegrees: 45,
    dayOfYear: 353.75,
  });
  near(june.noonAltitudeDegrees, 68.44);
  near(june.dayLengthHours, 15.43, 0.02);
  near(december.noonAltitudeDegrees, 21.56);
  near(december.dayLengthHours, 8.57, 0.02);
  const south = seasonsModel({
    ...baseline,
    latitudeDegrees: -45,
    dayOfYear: 171.25,
  });
  near(south.noonAltitudeDegrees, 21.56);
  near(south.dayLengthHours, 8.57, 0.02);
  near(seasonsModel({ ...baseline, dayOfYear: 171.25 }).dayLengthHours, 12);
  near(
    seasonsModel({ ...baseline, latitudeDegrees: 66.56, dayOfYear: 171.25 })
      .dayLengthHours,
    24,
  );
  near(
    seasonsModel({ ...baseline, latitudeDegrees: 66.56, dayOfYear: 353.75 })
      .dayLengthHours,
    0,
  );
});

test("zero tilt removes seasonal geometry and changing demonstration distance cannot change output", () => {
  const zeroJune = seasonsModel({
    ...baseline,
    tiltDegrees: 0,
    latitudeDegrees: 45,
    dayOfYear: 171.25,
  });
  const zeroDecember = seasonsModel({
    ...baseline,
    tiltDegrees: 0,
    latitudeDegrees: 45,
    dayOfYear: 353.75,
  });
  assert.deepEqual(zeroJune, zeroDecember);
  near(zeroJune.noonAltitudeDegrees, 45);
  near(zeroJune.dayLengthHours, 12);
  assert.deepEqual(
    seasonsModel({ ...baseline, latitudeDegrees: 45, distanceAu: 0.98 }),
    seasonsModel({ ...baseline, latitudeDegrees: 45, distanceAu: 1.02 }),
  );
});

test("all representative bounded inputs return finite altitude and a bounded day length or explicit horizon case", () => {
  for (const latitudeDegrees of [-90, -66.56, -45, 0, 45, 66.56, 90])
    for (const tiltDegrees of [0, 23.44, 45])
      for (const dayOfYear of [1, 80, 171.25, 262.5, 353.75, 365]) {
        const result = seasonsModel({
          ...baseline,
          latitudeDegrees,
          tiltDegrees,
          dayOfYear,
        });
        assert.ok(Number.isFinite(result.noonAltitudeDegrees));
        assert.ok(Number.isFinite(result.declinationDegrees));
        if (result.dayLengthHours === null)
          assert.equal(result.daylight, "horizon");
        else
          assert.ok(
            Number.isFinite(result.dayLengthHours) &&
              result.dayLengthHours >= 0 &&
              result.dayLengthHours <= 24,
          );
      }
});
