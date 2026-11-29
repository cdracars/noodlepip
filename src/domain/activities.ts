export type ActivityId = "selection-lab" | "redshift-lab" | "contrast-lab";
export interface LearningActivityDefinition {
  readonly id: ActivityId;
  readonly ideaId: string;
  readonly title: string;
  readonly summary: string;
  readonly sourceUrl: string;
  readonly sourceLabel: string;
  readonly preferredInFeed?: boolean;
}

export const activities: readonly LearningActivityDefinition[] = [
  {
    id: "selection-lab",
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
    ideaId: "discovery-nasa-webb-redshift",
    title: "Redshift lab: stretch a light wave",
    summary:
      "Choose an emitted wavelength and redshift to see why once-visible light can arrive in the infrared.",
    sourceUrl: "https://science.nasa.gov/mission/webb/faqs-full/",
    sourceLabel: "NASA Webb FAQs: redshift and infrared astronomy",
  },
  {
    id: "contrast-lab",
    preferredInFeed: true,
    ideaId: "discovery-w3c-perceivable",
    title: "Contrast lab: test what you can read",
    summary:
      "Change the foreground and background, inspect the ratio and test the normal-text contrast threshold.",
    sourceUrl:
      "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
    sourceLabel: "W3C WCAG 2.2: Contrast (Minimum)",
  },
];

export function findActivity(id: string) {
  return activities.find((activity) => activity.id === id);
}
export function activityForIdea(ideaId: string) {
  return activities.find((activity) => activity.ideaId === ideaId);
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
