/** NOS "What Causes Tides?", paragraphs beginning "Our sun" and "Thus":
 * rounded mass ratio 27 million
 * and distance ratio 390, with inverse-cube tidal forcing. The derived ratio
 * is approximate, not a precisely measured constant.
 * https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html
 */
export const referenceSolarContribution = 27_000_000 / 390 ** 3;
export type TidePhase = "new" | "first-quarter" | "full" | "third-quarter";
export const tideModelLimit =
  "An illustrative equilibrium index, with the reference lunar-only contribution set to 1. Sun and Moon are in Earth's equatorial plane (zero declination), and Sun distance is fixed. Only aligned and right-angle configurations are compared. There is no lag or timing calculation, coastline, depth, friction, orbital inclination or weather. This is not a water height, local tide or forecast.";

export class TideModelError extends Error {
  readonly code: "invalid-distance" | "invalid-phase";
  constructor(code: TideModelError["code"], message: string) {
    super(message);
    this.name = "TideModelError";
    this.code = code;
  }
}

/** Distances outside the UI's 0.95-1.05 reference band are hypothetical
 * mathematical comparisons, not claims about the Moon's actual orbit. */
export function tideModel(input: {
  phase: TidePhase;
  lunarDistanceRatio: number;
}): { alignment: "spring" | "neap"; rangeIndex: number } {
  if (!["new", "first-quarter", "full", "third-quarter"].includes(input.phase))
    throw new TideModelError(
      "invalid-phase",
      "Choose one of the four canonical phase alignments.",
    );
  if (
    !Number.isFinite(input.lunarDistanceRatio) ||
    input.lunarDistanceRatio <= 0
  )
    throw new TideModelError(
      "invalid-distance",
      "Choose a finite positive relative lunar distance.",
    );
  const aligned = input.phase === "new" || input.phase === "full";
  const lunarContribution = (1 / input.lunarDistanceRatio) ** 3;
  if (
    !Number.isFinite(lunarContribution) ||
    lunarContribution <= 0 ||
    !Number.isFinite(lunarContribution + referenceSolarContribution)
  )
    throw new TideModelError(
      "invalid-distance",
      "That relative distance is outside this model's numerical range.",
    );
  // NOS variations, first two paragraphs: solar and lunar tides reinforce at
  // new/full alignment and partly oppose at quarter alignment. This authored
  // equilibrium comparison uses sum/difference, not a local ocean forecast.
  // https://oceanservice.noaa.gov/education/tutorial_tides/tides06_variations.html
  return {
    alignment: aligned ? "spring" : "neap",
    rangeIndex: aligned
      ? lunarContribution + referenceSolarContribution
      : Math.abs(lunarContribution - referenceSolarContribution),
  };
}
