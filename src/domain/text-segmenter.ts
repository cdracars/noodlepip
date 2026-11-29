/** Exact half-open UTF-16 offsets into unchanged source text. */
export interface TextSpan {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}
export interface SegmentedText {
  readonly text: string;
  /** Covers the source in order, including intervening/trailing whitespace. */
  readonly sentences: readonly TextSpan[];
  /** Word-like spans only; punctuation/whitespace/emoji gaps have no word span. */
  readonly words: readonly TextSpan[];
  readonly mode: "intl" | "conservative";
}
/**
 * Keep offsets into source text: no trimming, normalization, case folding or markup.
 * Intl follows the host ICU data. Conservative fallback is not an NLP guarantee:
 * it groups letter/number words and sentences at terminal punctuation plus space.
 * Only a small list of English abbreviations is joined in either mode.
 */
export function segmentText(text: string, locale = "en"): SegmentedText {
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    try {
      const sentences = Array.from(
        new Intl.Segmenter(locale, { granularity: "sentence" }).segment(text),
        (item) => ({
          start: item.index,
          end: item.index + item.segment.length,
          text: item.segment,
        }),
      );
      const words = Array.from(
        new Intl.Segmenter(locale, { granularity: "word" }).segment(text),
      )
        .filter((item) => item.isWordLike)
        .map((item) => ({
          start: item.index,
          end: item.index + item.segment.length,
          text: item.segment,
        }));
      return {
        text,
        sentences: locale.toLowerCase().startsWith("en")
          ? joinEnglishAbbreviations(text, sentences)
          : sentences,
        words,
        mode: "intl",
      };
    } catch {
      /* Unsupported locale or host engine: preserve exact offsets below. */
    }
  }
  const sentences: TextSpan[] = [];
  let start = 0;
  for (const match of text.matchAll(
    /[.!?]+(?:["'\u2019\u201d)\]}]+)?(?:\s+|$)/gu,
  )) {
    const end = match.index + match[0].length;
    sentences.push({ start, end, text: text.slice(start, end) });
    start = end;
  }
  if (start < text.length)
    sentences.push({ start, end: text.length, text: text.slice(start) });
  const words = Array.from(
    text.matchAll(
      /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['\u2019-][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu,
    ),
    (match) => ({
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
    }),
  );
  return {
    text,
    sentences: locale.toLowerCase().startsWith("en")
      ? joinEnglishAbbreviations(text, sentences)
      : sentences,
    words,
    mode: "conservative",
  };
}

/** Lookup requires sorted, non-overlapping spans such as segmentText returns. */
export function spanAt(
  spans: readonly TextSpan[],
  index: number,
): TextSpan | undefined {
  if (!Number.isSafeInteger(index) || index < 0) return undefined;
  let low = 0;
  let high = spans.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const span = spans[middle];
    if (index < span.start) high = middle - 1;
    else if (index >= span.end) low = middle + 1;
    else return span;
  }
  return undefined;
}

// A small English aid, not a general linguistic model or abbreviation dictionary.
const englishAbbreviation =
  /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs)|\be\.g|\bi\.e)\.\s*$/i;
function joinEnglishAbbreviations(
  text: string,
  spans: readonly TextSpan[],
): TextSpan[] {
  const joined: TextSpan[] = [];
  for (const span of spans) {
    const previous = joined.at(-1);
    if (previous && englishAbbreviation.test(previous.text)) {
      joined[joined.length - 1] = {
        start: previous.start,
        end: span.end,
        text: text.slice(previous.start, span.end),
      };
    } else joined.push(span);
  }
  return joined;
}
