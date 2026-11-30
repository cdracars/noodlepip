import type { Idea } from "./catalog.ts";
import {
  buildIdeaShare,
  needsSharingPermission,
  type SharePreviewMode,
} from "./idea-sharing.ts";

/** A detached allowlist, never a library row or a screenshot of the reader. */
export interface CardImageDocument {
  readonly title: string;
  readonly body: string;
  readonly attribution: string;
  readonly text: string;
  readonly personal: boolean;
}

export function cardImageDocument(
  idea: Idea,
  options: { mode?: SharePreviewMode; includeSource?: boolean } = {},
): CardImageDocument {
  const body = options.mode === "title-only" ? "" : idea.body;
  const share = buildIdeaShare(idea, { ...options, includePersonal: true });
  const prefix = `${idea.title}\n\n${body ? `${body}\n\n` : ""}`;
  return Object.freeze({
    title: idea.title,
    body,
    attribution: share.message.slice(prefix.length),
    text: share.message,
    personal: needsSharingPermission(idea),
  });
}

export const cardImageFontFamily = "NoodlepipCardAtkinson";
// cmap ranges read from the bundled, unmodified Atkinson Hyperlegible Regular
// SHA256 7fb917c89019896d0b52ee84b7cbb3304c18cb90b19a62f5e32712bd23e97669.
// Unknown glyphs fail closed instead of relying on platform fallback fonts.
const glyphRanges: readonly (readonly [number, number])[] = [
  [13, 13],
  [32, 126],
  [160, 263],
  [266, 275],
  [278, 283],
  [286, 291],
  [294, 295],
  [298, 299],
  [302, 303],
  [305, 305],
  [310, 311],
  [315, 318],
  [321, 328],
  [336, 341],
  [344, 347],
  [350, 357],
  [362, 363],
  [366, 371],
  [376, 382],
  [402, 402],
  [536, 539],
  [710, 711],
  [728, 733],
  [768, 772],
  [774, 776],
  [778, 780],
  [806, 808],
  [916, 916],
  [937, 937],
  [956, 956],
  [960, 960],
  [8211, 8212],
  [8216, 8218],
  [8220, 8222],
  [8224, 8226],
  [8230, 8230],
  [8240, 8240],
  [8249, 8250],
  [8260, 8260],
  [8308, 8308],
  [8364, 8364],
  [8467, 8467],
  [8482, 8482],
  [8494, 8494],
  [8706, 8706],
  [8719, 8719],
  [8721, 8722],
  [8725, 8725],
  [8729, 8730],
  [8734, 8734],
  [8747, 8747],
  [8776, 8776],
  [8800, 8800],
  [8804, 8805],
  [9674, 9674],
];
export function assertCardImageFontCoverage(document: CardImageDocument): void {
  for (const text of [document.title, document.body, document.attribution])
    for (const character of text) {
      const code = character.codePointAt(0)!;
      if (
        code === 9 ||
        code === 10 ||
        glyphRanges.some(([start, end]) => code >= start && code <= end)
      )
        continue;
      throw new Error(
        "Some characters are not available in the bundled card-image font. Use the text equivalent instead.",
      );
    }
}
export function requireCardImageConsent(
  document: CardImageDocument,
  permitted: boolean,
): void {
  if (document.personal && permitted !== true)
    throw new Error(
      "Give permission before exporting this personal idea as an image.",
    );
}
export const cardImageOverflowMessage =
  "This text does not fit the card image. Choose less text before exporting.";
export interface CardImageLine {
  readonly kind: "brand" | "title" | "body" | "attribution";
  readonly text: string;
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly top: number;
}
export interface CardImageLayout {
  readonly width: 1080;
  readonly height: 1350;
  readonly lines: readonly CardImageLine[];
}

/** Fixed font sizes. The caller supplies the real platform font measurement. */
export function layoutCardImage(
  document: CardImageDocument,
  measure: (text: string, fontSize: number) => number,
): CardImageLayout {
  assertCardImageFontCoverage(document);
  const lines: CardImageLine[] = [];
  let top = 80;
  function width(text: string, size: number) {
    const result = measure(text, size);
    if (!Number.isFinite(result) || result < 0)
      throw new Error("The card image font could not be measured.");
    return result;
  }
  function block(
    kind: CardImageLine["kind"],
    text: string,
    size: number,
    height: number,
    gap: number,
  ) {
    if (!text) return;
    function add(line: string) {
      if (top + height > 1270) throw new Error(cardImageOverflowMessage);
      lines.push(
        Object.freeze({
          kind,
          text: line,
          fontSize: size,
          lineHeight: height,
          top,
        }),
      );
      top += height;
    }
    for (const paragraph of text.split(/\r\n|\r|\n/u)) {
      if (!paragraph.trim()) {
        add("");
        continue;
      }
      let line = "";
      for (const word of paragraph.trim().split(/\s+/u)) {
        const candidate = line ? `${line} ${word}` : word;
        if (width(candidate, size) <= 920) {
          line = candidate;
          continue;
        }
        if (line) {
          add(line);
          line = "";
        }
        // Long resource URLs or words wrap without dropping code points.
        for (const character of word) {
          if (width(character, size) > 920)
            throw new Error(cardImageOverflowMessage);
          if (line && width(line + character, size) > 920) {
            add(line);
            line = "";
          }
          line += character;
        }
      }
      if (line) add(line);
    }
    top += gap;
  }
  block("brand", "NOODLEPIP", 32, 44, 34);
  block("title", document.title, 56, 66, 34);
  block("body", document.body, 38, 52, 36);
  block("attribution", document.attribution, 28, 38, 0);
  return Object.freeze({
    width: 1080,
    height: 1350,
    lines: Object.freeze(lines),
  });
}
