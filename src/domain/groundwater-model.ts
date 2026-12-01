/** All values are editorial illustration choices, not measured site properties. */
export const illustrativeGroundwaterDefaults = Object.freeze({
  pumpingRateM3PerDay: 1000,
  transmissivityM2PerDay: 500,
  distanceMetres: 10,
});

/** An assumed constant-head boundary, not an estimated radius of influence. */
export const groundwaterReferenceDistanceMetres = 1000;

export const groundwaterModelLimit =
  "An illustrative steady-state, homogeneous, isotropic confined aquifer with constant transmissivity and thickness, horizontal radial flow and a fully penetrating ideal well. An assumed fixed head at 1000 metres supplies balancing inflow; it is not a measured radius of influence. Distances below 1 metre are excluded. Defaults and input bounds are editorial choices, not measured properties or safe operating ranges. Confinement and saturation are assumed, not verified. No time, recovery, storage release, leakage, other wells or well-entry losses are modeled. This is relative pressure-head reduction, not ground movement, water-table depth, sustainable yield, water quality or a real-well forecast.";

export interface GroundwaterModelInput {
  readonly pumpingRateM3PerDay: number;
  readonly transmissivityM2PerDay: number;
  readonly distanceMetres: number;
}

export class GroundwaterModelError extends Error {
  readonly code:
    "invalid-pumping-rate" | "invalid-transmissivity" | "invalid-distance";
  constructor(code: GroundwaterModelError["code"], message: string) {
    super(message);
    this.name = "GroundwaterModelError";
    this.code = code;
  }
}

/** Thiem confined two-radius relation, rearranged for relative head reduction.
 * Woessner, Stringer & Poeter (2023), section 7.1, equation 17:
 * https://books.gw-project.org/an-introduction-to-hydraulic-testing-in-hydrogeology/chapter/steady%E2%80%91state-conditions-in-a-confined-groundwater-system/
 * Source caveats, assumptions and independent arithmetic are recorded in
 * docs/spec/groundwater-model-evidence.md. Q is positive withdrawal magnitude.
 */
export function groundwaterModel(input: GroundwaterModelInput): {
  drawdownMetres: number;
} {
  if (
    !Number.isFinite(input.pumpingRateM3PerDay) ||
    input.pumpingRateM3PerDay < 0 ||
    input.pumpingRateM3PerDay > 2000
  )
    throw new GroundwaterModelError(
      "invalid-pumping-rate",
      "Choose an illustrative withdrawal from 0 to 2000 cubic metres per day.",
    );
  if (
    !Number.isFinite(input.transmissivityM2PerDay) ||
    input.transmissivityM2PerDay < 100 ||
    input.transmissivityM2PerDay > 2000
  )
    throw new GroundwaterModelError(
      "invalid-transmissivity",
      "Choose an illustrative transmissivity from 100 to 2000 square metres per day.",
    );
  if (
    !Number.isFinite(input.distanceMetres) ||
    input.distanceMetres < 1 ||
    input.distanceMetres > groundwaterReferenceDistanceMetres
  )
    throw new GroundwaterModelError(
      "invalid-distance",
      "Choose a distance from 1 to the assumed outer reference at 1000 metres; the well centre is excluded.",
    );
  if (
    input.pumpingRateM3PerDay === 0 ||
    input.distanceMetres === groundwaterReferenceDistanceMetres
  )
    return { drawdownMetres: 0 };
  return {
    drawdownMetres:
      (input.pumpingRateM3PerDay /
        (2 * Math.PI * input.transmissivityM2PerDay)) *
      Math.log(groundwaterReferenceDistanceMetres / input.distanceMetres),
  };
}
