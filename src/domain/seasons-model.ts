export interface SeasonsInput {
  readonly tiltDegrees: number;
  readonly latitudeDegrees: number;
  /** Continuous model day, 1..365, not an ephemeris date. */
  readonly dayOfYear: number;
  /** Demonstration input only: this geometry deliberately ignores distance. */
  readonly distanceAu: number;
}
export interface SeasonsResult {
  readonly declinationDegrees: number;
  readonly noonAltitudeDegrees: number;
  readonly dayLengthHours: number | null;
  readonly daylight: "day-night" | "polar-day" | "polar-night" | "horizon";
}
export const seasonsReferences = {
  checkedAt: "2026-11-29",
  projection: "https://aa.usno.navy.mil/faq/sun_approx",
  hourAngle: "https://gml.noaa.gov/grad/solcalc/solareqns.PDF",
  seasons: "https://spaceplace.nasa.gov/seasons/en/",
} as const;
export const seasonsModelLimit =
  "A circular-orbit, non-leap, fixed-axis teaching model, not a weather or sunrise-time forecast. Model day 80 anchors the March equinox phase; other phases advance uniformly, not on exact calendar dates. No atmosphere, solar-disk width, terrain or orbital eccentricity. Distance is deliberately ignored for angular geometry; real distance can affect received energy, so its physical effect is not zero.";

/** Primary equations consulted 2026-11-29: USNO solar coordinates gives
 * sin(declination) = sin(obliquity) sin(ecliptic longitude). NOAA's general
 * solar-position equation gives noon altitude; setting geometric zenith=90
 * (rather than NOAA's refraction/disk-corrected 90.833) gives
 * cos(H0) = -tan(latitude)tan(declination), daylight hours=24 H0/pi.
 * Our explicitly simplified circular model sets longitude=2 pi(day-80)/365.
 * It does not inherit USNO's real-orbit accuracy claim or NOAA sunrise timing.
 */
export function seasonsModel(input: SeasonsInput): SeasonsResult {
  for (const [name, value, min, max] of [
    ["latitude", input.latitudeDegrees, -90, 90],
    ["tilt", input.tiltDegrees, 0, 45],
    ["model day", input.dayOfYear, 1, 365],
    ["distance", input.distanceAu, 0.95, 1.05],
  ] as const) {
    if (!Number.isFinite(value) || value < min || value > max)
      throw new Error(`Use a finite ${name} between ${min} and ${max}.`);
  }
  const radians = Math.PI / 180;
  const phase = (2 * Math.PI * (input.dayOfYear - 80)) / 365;
  const projection = Math.sin(input.tiltDegrees * radians) * Math.sin(phase);
  const declination = Math.abs(projection) < 1e-14 ? 0 : Math.asin(projection);
  const declinationDegrees = declination / radians;
  const latitude = input.latitudeDegrees * radians;
  const constant = Math.sin(latitude) * Math.sin(declination);
  const amplitude = Math.cos(latitude) * Math.cos(declination);
  let dayLengthHours: number | null;
  let daylight: SeasonsResult["daylight"];
  if (Math.abs(amplitude) < 1e-12 && Math.abs(constant) < 1e-12) {
    dayLengthHours = null;
    daylight = "horizon";
  } else if (constant - amplitude >= -1e-12) {
    dayLengthHours = 24;
    daylight = "polar-day";
  } else if (constant + amplitude <= 1e-12) {
    dayLengthHours = 0;
    daylight = "polar-night";
  } else {
    const hourCosine = Math.max(-1, Math.min(1, -constant / amplitude));
    dayLengthHours = (24 * Math.acos(hourCosine)) / Math.PI;
    daylight = "day-night";
  }
  return {
    declinationDegrees,
    noonAltitudeDegrees:
      90 - Math.abs(input.latitudeDegrees - declinationDegrees),
    dayLengthHours,
    daylight,
  };
}
