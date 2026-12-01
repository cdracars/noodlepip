import assert from "node:assert/strict";
import test from "node:test";
import {
  groundwaterModel,
  illustrativeGroundwaterDefaults,
} from "./groundwater-model.ts";

test("illustrative confined drawdown matches the independently worked two-radius example", () => {
  const result = groundwaterModel(illustrativeGroundwaterDefaults);
  // Independently calculated in docs/spec/groundwater-model-evidence.md.
  assert.ok(Math.abs(result.drawdownMetres - 1.4658711977588557) < 1e-12);
});

test("negative or unsupported withdrawal fails with a named pumping-rate error", () => {
  for (const pumpingRateM3PerDay of [-1, NaN, Infinity, 2001]) {
    assert.throws(
      () =>
        groundwaterModel({
          ...illustrativeGroundwaterDefaults,
          pumpingRateM3PerDay,
        }),
      { name: "GroundwaterModelError", code: "invalid-pumping-rate" },
    );
  }
});

test("invalid aquifer transmissivity is refused even when pumping is zero", () => {
  for (const pumpingRateM3PerDay of [1000, 0]) {
    for (const transmissivityM2PerDay of [0, -1, 99, 2001, NaN, Infinity]) {
      assert.throws(
        () =>
          groundwaterModel({
            ...illustrativeGroundwaterDefaults,
            pumpingRateM3PerDay,
            transmissivityM2PerDay,
          }),
        { name: "GroundwaterModelError", code: "invalid-transmissivity" },
      );
    }
  }
});

test("the well centre and positions outside the illustrative annulus are refused", () => {
  for (const pumpingRateM3PerDay of [1000, 0]) {
    for (const distanceMetres of [0, -1, 0.99, 1001, NaN, Infinity]) {
      assert.throws(
        () =>
          groundwaterModel({
            ...illustrativeGroundwaterDefaults,
            pumpingRateM3PerDay,
            distanceMetres,
          }),
        { name: "GroundwaterModelError", code: "invalid-distance" },
      );
    }
  }
});

test("stronger pumping and a closer observation position increase interior drawdown", () => {
  for (const transmissivityM2PerDay of [100, 500, 2000]) {
    for (const distanceMetres of [10, 100, 500]) {
      const input = {
        pumpingRateM3PerDay: 500,
        transmissivityM2PerDay,
        distanceMetres,
      };
      const baseline = groundwaterModel(input).drawdownMetres;
      assert.ok(
        groundwaterModel({ ...input, pumpingRateM3PerDay: 1000 })
          .drawdownMetres > baseline,
      );
      assert.ok(
        groundwaterModel({ ...input, distanceMetres: distanceMetres / 2 })
          .drawdownMetres > baseline,
      );
    }
  }
});

test("transmissivity is an input and the additional independently calculated distance checkpoint agrees", () => {
  const moreTransmissive = groundwaterModel({
    ...illustrativeGroundwaterDefaults,
    transmissivityM2PerDay: 1000,
  });
  assert.ok(
    Math.abs(moreTransmissive.drawdownMetres - 0.7329355988794278) < 1e-12,
  );
  const farther = groundwaterModel({
    ...illustrativeGroundwaterDefaults,
    distanceMetres: 100,
  });
  assert.ok(Math.abs(farther.drawdownMetres - 0.7329355988794278) < 1e-12);
});

test("zero withdrawal and the outer reference give exact zero without mutating inputs", () => {
  assert.equal(
    groundwaterModel({
      ...illustrativeGroundwaterDefaults,
      pumpingRateM3PerDay: -0,
    }).drawdownMetres,
    0,
  );
  const input = Object.freeze({
    ...illustrativeGroundwaterDefaults,
    pumpingRateM3PerDay: 0,
  });
  assert.equal(groundwaterModel(input).drawdownMetres, 0);
  assert.equal(
    groundwaterModel({
      ...illustrativeGroundwaterDefaults,
      distanceMetres: 1000,
    }).drawdownMetres,
    0,
  );
  assert.deepEqual(input, {
    pumpingRateM3PerDay: 0,
    transmissivityM2PerDay: 500,
    distanceMetres: 10,
  });
  const extreme = groundwaterModel({
    pumpingRateM3PerDay: 2000,
    transmissivityM2PerDay: 100,
    distanceMetres: 1,
  });
  assert.ok(Math.abs(extreme.drawdownMetres - 21.9881) < 0.0001);
});
