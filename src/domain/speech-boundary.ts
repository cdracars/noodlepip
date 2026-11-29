/** Half-open UTF-16 offsets into one unchanged utterance, not audio timing. */
export interface SpeechRange {
  readonly start: number;
  readonly end: number;
}
export type NarrationProgress = (range: SpeechRange) => void;

/** Create once per utterance. Zero/unknown length is ignored, never guessed.
 * Only grapheme-aligned engine ranges are accepted; missing Intl support or
 * malformed UTF-16 disables progress without preventing the narration itself.
 */
export function createSpeechBoundaryNormalizer(
  text: string,
): (charIndex: unknown, charLength: unknown) => SpeechRange | null {
  for (const character of text) {
    const unit = character.charCodeAt(0);
    if (character.length === 1 && unit >= 0xd800 && unit <= 0xdfff)
      return (): SpeechRange | null => null;
  }
  const boundaries = new Set<number>([0, text.length]);
  let supported = false;
  try {
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      for (const item of new Intl.Segmenter("en", {
        granularity: "grapheme",
      }).segment(text))
        boundaries.add(item.index);
      supported = true;
    }
  } catch {
    // Without reliable grapheme boundaries, narration continues without progress.
  }
  return (charIndex: unknown, charLength: unknown): SpeechRange | null => {
    if (
      !supported ||
      typeof charIndex !== "number" ||
      typeof charLength !== "number" ||
      !Number.isSafeInteger(charIndex) ||
      !Number.isSafeInteger(charLength) ||
      charIndex < 0 ||
      charLength <= 0 ||
      charIndex + charLength > text.length
    )
      return null;
    if (!boundaries.has(charIndex) || !boundaries.has(charIndex + charLength))
      return null;
    return { start: charIndex, end: charIndex + charLength };
  };
}
