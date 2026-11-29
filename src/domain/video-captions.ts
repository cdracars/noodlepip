import type { VideoLesson } from "./media-types.ts";

/** PROPOSED engineering guard for this repository, not a published standard. */
export const MAX_READING_RATE_CPS = 17;
/** PROPOSED engineering guard for this repository, not a published standard. */
export const MIN_CUE_SECONDS = 2;

type Violation = {
  readonly cue: number;
  readonly code:
    | "overlap"
    | "gap"
    | "out-of-range"
    | "too-short"
    | "reading-rate"
    | "end-mismatch";
};

/** Public caption rules for one clip. Cue numbers are 1-based. */
export function captionRuleViolations(
  video: Pick<VideoLesson, "durationSeconds" | "transcript">,
): readonly Violation[] {
  const duration = video.durationSeconds ?? 0;
  const violations: Violation[] = [];
  let previousEnd = 0;
  video.transcript.forEach((cue, index) => {
    const number = index + 1;
    const span = cue.end - cue.start;
    if (cue.start < previousEnd)
      violations.push({ cue: number, code: "overlap" });
    else if (cue.start > previousEnd)
      violations.push({ cue: number, code: "gap" });
    if (span <= 0 || cue.start < 0 || cue.end > duration)
      violations.push({ cue: number, code: "out-of-range" });
    if (span < MIN_CUE_SECONDS)
      violations.push({ cue: number, code: "too-short" });
    if (span > 0 && cue.text.length / span > MAX_READING_RATE_CPS)
      violations.push({ cue: number, code: "reading-rate" });
    previousEnd = Math.max(previousEnd, cue.end);
  });
  if (previousEnd !== duration)
    violations.push({ cue: video.transcript.length, code: "end-mismatch" });
  return violations;
}

/** Generator timing guard; legacy reading-rate exceptions remain explicit editorial work. */
export function assertCaptionTiming(
  video: Pick<VideoLesson, "id" | "durationSeconds" | "transcript">,
): void {
  const invalid = captionRuleViolations(video).filter(
    (issue) => issue.code !== "reading-rate",
  );
  if (invalid.length)
    throw new Error(
      `${video.id}: ${invalid.map((issue) => `${issue.code} at cue ${issue.cue}`).join(", ")}`,
    );
}
