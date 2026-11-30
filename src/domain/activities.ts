import { seasonsModelLimit } from "./seasons-model.ts";
import { tideLessonReferences, tidePhaseChoices } from "./tide-lesson.ts";
import { tideModelLimit } from "./tide-model.ts";

export type ActivityId = string;
/** A registry selects a known renderer; it never supplies executable model code. */
export type ActivityModel =
  "selection" | "redshift" | "contrast" | "seasons" | "tides";
export interface ActivityInputDefinition {
  readonly id: string;
  readonly label: string;
  readonly kind: "number" | "choice";
  readonly initialValue: string;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
  }[];
}
export interface LearningActivityDefinition {
  readonly id: ActivityId;
  readonly ideaId: string;
  readonly title: string;
  readonly summary: string;
  readonly sourceUrl: string;
  readonly sourceLabel: string;
  readonly model: ActivityModel;
  readonly modelLimit: string;
  readonly inputs: readonly ActivityInputDefinition[];
  readonly preferredInFeed?: boolean;
}

/** Declarative registry only; model functions remain explicit application code. */
export function createActivityRegistry(
  definitions: readonly LearningActivityDefinition[],
) {
  const byId = new Map<string, LearningActivityDefinition>();
  for (const definition of definitions) {
    if (byId.has(definition.id))
      throw new Error(`Duplicate activity ID: ${definition.id}.`);
    const snapshot = Object.freeze({
      ...definition,
      inputs: Object.freeze(
        definition.inputs.map((input) =>
          Object.freeze({
            ...input,
            options: Object.freeze(
              input.options.map((option) => Object.freeze({ ...option })),
            ),
          }),
        ),
      ),
    });
    byId.set(definition.id, snapshot);
  }
  const registered = Object.freeze([...byId.values()]);
  return {
    activities: registered,
    find: (id: string) => byId.get(id),
    forIdea: (ideaId: string) =>
      registered.find((activity) => activity.ideaId === ideaId),
  };
}

const registry = createActivityRegistry([
  {
    id: "selection-lab",
    model: "selection",
    modelLimit:
      "This is an illustrative 100-organism expectation model, not a population forecast. It leaves out reproduction, inheritance, mutation, chance and changing environments. Survival alone is not a complete model of evolution.",
    inputs: [
      {
        id: "initialDarkPercent",
        label: "Starting dark share",
        kind: "number",
        initialValue: "50",
        options: [20, 50, 80].map((value) => ({
          value: String(value),
          label: `${value}%`,
        })),
      },
      {
        id: "darkSurvival",
        label: "Dark survival",
        kind: "number",
        initialValue: "80",
        options: [20, 50, 80].map((value) => ({
          value: String(value),
          label: `${value}%`,
        })),
      },
      {
        id: "lightSurvival",
        label: "Light survival",
        kind: "number",
        initialValue: "20",
        options: [20, 50, 80].map((value) => ({
          value: String(value),
          label: `${value}%`,
        })),
      },
    ],
    ideaId: "discovery-darwin-natural-selection",
    title: "Selection lab: change the habitat",
    summary:
      "Predict which trait becomes more common among survivors, then change the survival rates.",
    sourceUrl:
      "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1",
    sourceLabel:
      "Darwin, On the Origin of Species, chapter IV; our illustrative arithmetic model",
  },
  {
    id: "redshift-lab",
    model: "redshift",
    modelLimit:
      "The waves are schematic, not a telescope image. This isolates wavelength stretching; it does not calculate distance, age, brightness or what a galaxy would look like. A longer wavelength can move originally visible light into infrared wavelengths.",
    inputs: [
      {
        id: "emittedMicrometers",
        label: "Emitted wavelength",
        kind: "number",
        initialValue: "0.5",
        options: [0.4, 0.5, 0.65].map((value) => ({
          value: String(value),
          label: `${value.toFixed(2)} \u00b5m`,
        })),
      },
      {
        id: "redshift",
        label: "Redshift",
        kind: "number",
        initialValue: "1",
        options: [0, 1, 3, 7].map((value) => ({
          value: String(value),
          label: `z = ${value}`,
        })),
      },
    ],
    ideaId: "discovery-nasa-webb-redshift",
    title: "Redshift lab: stretch a light wave",
    summary:
      "Choose an emitted wavelength and redshift to see why once-visible light can arrive in the infrared.",
    sourceUrl: "https://science.nasa.gov/mission/webb/faqs-full/",
    sourceLabel: "NASA Webb FAQs: redshift and infrared astronomy",
  },
  {
    id: "contrast-lab",
    model: "contrast",
    modelLimit:
      "Only the demonstration sample may deliberately have poor contrast. This checks one color-pair condition for the selected text size, not whole-page accessibility or every exception in WCAG. Font size, weight, images, focus, meaning and interaction still matter.",
    inputs: [
      {
        id: "foreground",
        label: "Text color",
        kind: "choice",
        initialValue: "#777777",
        options: [
          { value: "#777777", label: "Gray" },
          { value: "#000000", label: "Black" },
          { value: "#FFFFFF", label: "White" },
        ],
      },
      {
        id: "background",
        label: "Background color",
        kind: "choice",
        initialValue: "#FFFFFF",
        options: [
          { value: "#FFFFFF", label: "White" },
          { value: "#173F35", label: "Deep green" },
          { value: "#E7AB65", label: "Gold" },
        ],
      },
      {
        id: "textSize",
        label: "Text size",
        kind: "choice",
        initialValue: "normal",
        options: [
          { value: "normal", label: "Normal" },
          { value: "large", label: "Large" },
        ],
      },
    ],
    preferredInFeed: true,
    ideaId: "discovery-w3c-perceivable",
    title: "Contrast lab: test what you can read",
    summary:
      "Change the foreground and background, inspect the ratio and test the normal-text contrast threshold.",
    sourceUrl:
      "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
    sourceLabel: "W3C WCAG 2.2: Contrast (Minimum)",
  },
  {
    id: "seasons-lab",
    model: "seasons",
    ideaId: "discovery-a-seasons-distance",
    title: "Seasons lab: tilt the year",
    summary:
      "Predict how tilt changes the noon Sun, then compare latitude, orbit phase and a deliberately ignored distance input.",
    sourceUrl: "https://spaceplace.nasa.gov/seasons/en/",
    sourceLabel:
      "NASA Space Place: What Causes the Seasons?; teaching geometry from USNO solar coordinates and NOAA solar-position equations (consulted 2026-11-29).",
    modelLimit: seasonsModelLimit,
    inputs: [
      {
        id: "tiltDegrees",
        label: "Axial tilt",
        kind: "number",
        initialValue: "23.44",
        options: [
          { value: "0", label: "0 degrees" },
          { value: "23.44", label: "23.44 degrees" },
          { value: "35", label: "35 degrees" },
        ],
      },
      {
        id: "latitudeDegrees",
        label: "Latitude",
        kind: "number",
        initialValue: "45",
        options: [
          { value: "90", label: "North Pole" },
          { value: "45", label: "45 degrees north" },
          { value: "0", label: "Equator" },
          { value: "-45", label: "45 degrees south" },
          { value: "-90", label: "South Pole" },
        ],
      },
      {
        id: "dayOfYear",
        label: "Orbit phase",
        kind: "number",
        initialValue: "171.25",
        options: [
          { value: "80", label: "March equinox phase" },
          { value: "171.25", label: "June solstice phase" },
          { value: "262.5", label: "September equinox phase" },
          { value: "353.75", label: "December solstice phase" },
        ],
      },
      {
        id: "distanceAu",
        label: "Sun distance (illustrative)",
        kind: "number",
        initialValue: "1",
        options: [
          { value: "0.98", label: "0.98 AU" },
          { value: "1", label: "1.00 AU" },
          { value: "1.02", label: "1.02 AU" },
        ],
      },
    ],
  },
  {
    id: "tide-lab",
    model: "tides",
    ideaId: "discovery-a-tides-spring-neap",
    title: "Tides lab: Sun and Moon",
    summary:
      "Predict how Sun and Moon alignment changes the equilibrium tide index, then compare phases and relative lunar distances.",
    sourceUrl: tideLessonReferences.alignment,
    sourceLabel:
      "NOAA National Ocean Service: Tidal Variations, opening alignment paragraphs; our illustrative index",
    modelLimit: tideModelLimit,
    inputs: [
      {
        id: "phase",
        label: "Moon alignment",
        kind: "choice",
        initialValue: "new",
        options: tidePhaseChoices.map((choice) => ({
          value: choice.value,
          label: choice.label,
        })),
      },
      {
        id: "lunarDistanceRatio",
        label: "Relative lunar distance",
        kind: "number",
        initialValue: "1",
        options: [
          { value: "0.95", label: "Nearer 0.95" },
          { value: "1", label: "Reference 1" },
          { value: "1.05", label: "Farther 1.05" },
        ],
      },
    ],
  },
]);
export const activities = registry.activities;

export function findActivity(id: string) {
  return registry.find(id);
}
export function activityForIdea(ideaId: string) {
  return registry.forIdea(ideaId);
}

export function selectionOutcome(input: {
  darkSurvival: number;
  lightSurvival: number;
  initialDarkPercent?: number;
}) {
  const darkStart = input.initialDarkPercent ?? 50;
  for (const value of [darkStart, input.darkSurvival, input.lightSurvival]) {
    if (!Number.isFinite(value) || value < 0 || value > 100)
      throw new Error("Percentages must be between 0 and 100.");
  }
  const darkSurvivors = (darkStart * input.darkSurvival) / 100;
  const lightSurvivors = ((100 - darkStart) * input.lightSurvival) / 100;
  const totalSurvivors = darkSurvivors + lightSurvivors;
  return {
    darkSurvivors,
    lightSurvivors,
    totalSurvivors,
    darkShare: totalSurvivors === 0 ? null : darkSurvivors / totalSurvivors,
  };
}

export function redshiftWavelength(
  emittedMicrometers: number,
  redshift: number,
) {
  if (
    !Number.isFinite(emittedMicrometers) ||
    emittedMicrometers <= 0 ||
    !Number.isFinite(redshift) ||
    redshift < 0
  )
    throw new Error("Use a positive wavelength and a non-negative redshift.");
  const result = emittedMicrometers * (1 + redshift);
  if (!Number.isFinite(result))
    throw new Error("The result exceeds this model's range.");
  return result;
}

export function contrastRatio(foregroundHex: string, backgroundHex: string) {
  if (
    ![foregroundHex, backgroundHex].every((hex) => /^#[0-9a-f]{6}$/i.test(hex))
  )
    throw new Error("Use six-digit hexadecimal colors.");
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((offset) => {
      const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const first = luminance(foregroundHex);
  const second = luminance(backgroundHex);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export type ContrastTextSize = "normal" | "large";
/** Read before implementation on 2026-11-29:
 * https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
 * SC 1.4.3 uses unrounded 4.5:1 / 3:1 thresholds. Large means at least 18 pt
 * regular or 14 pt bold (equivalent size for other scripts); 18 pt = 24 CSS px.
 * This is one text-contrast criterion, not complete accessibility conformance.
 */
export const contrastCriteria = {
  sourceUrl:
    "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
  checkedAt: "2026-11-29",
  normal: 4.5,
  large: 3,
  largeDefinition:
    "Large text starts at 18 pt regular or 14 pt bold, or an equivalent size for other scripts. On the web, 18 pt equals 24 CSS pixels.",
} as const;
export function assessTextContrast(
  foregroundHex: string,
  backgroundHex: string,
  textSize: ContrastTextSize = "normal",
) {
  const ratio = contrastRatio(foregroundHex, backgroundHex);
  const threshold = contrastCriteria[textSize];
  return { ratio, threshold, passes: ratio >= threshold };
}

/** Inventory invariants only; a source label does not establish rights or accuracy. */
export function validateActivityInvariants(
  definitions: readonly LearningActivityDefinition[],
  knownIdeaIds: ReadonlySet<string>,
  authoredCheckIdeaIds: ReadonlySet<string>,
): {
  id: string;
  code:
    | "unknown-idea"
    | "missing-source-label"
    | "missing-model-limit"
    | "missing-authored-check";
}[] {
  return definitions.flatMap((activity) => [
    ...(!knownIdeaIds.has(activity.ideaId)
      ? [{ id: activity.id, code: "unknown-idea" as const }]
      : []),
    ...(!activity.sourceLabel.trim()
      ? [{ id: activity.id, code: "missing-source-label" as const }]
      : []),
    ...(!activity.modelLimit.trim()
      ? [{ id: activity.id, code: "missing-model-limit" as const }]
      : []),
    ...(!authoredCheckIdeaIds.has(activity.ideaId)
      ? [{ id: activity.id, code: "missing-authored-check" as const }]
      : []),
  ]);
}
