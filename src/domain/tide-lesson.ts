import type { ComprehensionCheck } from "./checks.ts";
import type { TidePhase } from "./tide-model.ts";

/** Original schematic descriptions. Angles locate the Moon around an Earth
 * centered at the origin, with the Sun to the right; distances are not to scale.
 */
export const tidePhaseChoices: readonly {
  value: TidePhase;
  label: string;
  angleDegrees: number;
  description: string;
}[] = [
  {
    value: "new",
    label: "New moon",
    angleDegrees: 0,
    description: "Sun and Moon are on the same side of Earth: aligned.",
  },
  {
    value: "first-quarter",
    label: "First quarter",
    angleDegrees: 90,
    description: "Sun and Moon directions make a right angle at Earth.",
  },
  {
    value: "full",
    label: "Full moon",
    angleDegrees: 180,
    description: "Earth is between Sun and Moon: aligned.",
  },
  {
    value: "third-quarter",
    label: "Third quarter",
    angleDegrees: 270,
    description: "Sun and Moon directions make a right angle at Earth.",
  },
];

/** A local open-book lab question, not an additional scheduled catalog check. */
export const tideLessonCheck = {
  id: "lab-tides-reinforcement",
  ideaId: "discovery-a-tides-spring-neap",
  takeaway:
    "Aligned solar and lunar tidal contributions reinforce in this idealized comparison.",
  prompt: "Why is the index larger when the Sun and Moon are aligned?",
  options: [
    { id: "a", label: "Alignment partly cancels the lunar contribution" },
    { id: "b", label: "Alignment reinforces the lunar contribution" },
    { id: "c", label: "Alignment removes the Moon's contribution" },
  ],
  correctOptionId: "b",
  explanation:
    "At new and full moon alignments the solar and lunar tidal contributions reinforce. At quarter alignments they partly oppose. This index compares an idealized configuration, not a local tide height or forecast.",
  sourceLabel:
    "NOAA National Ocean Service: Tidal Variations, opening alignment paragraphs; our illustrative index",
  sourceUrl:
    "https://oceanservice.noaa.gov/education/tutorial_tides/tides06_variations.html",
} satisfies ComprehensionCheck;

export const tideLessonReferences = {
  cause:
    "https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html",
  alignment:
    "https://oceanservice.noaa.gov/education/tutorial_tides/tides06_variations.html",
  lunarDistances:
    "https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html",
};
