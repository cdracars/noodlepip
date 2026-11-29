/**
 * Story art kinds, topic mapping, text equivalents, palette definitions,
 * and pure contrast evaluation helpers.
 *
 * Replaces generic book fallback for practical-essay topics (Attention, Learning, Decisions)
 * with dedicated original art kinds while preserving the five existing explicit kinds.
 */

export const INK_DEEP = "#0F1C23";
export const PLATE_BG = "#162831";
export const PAPER = "#F7F5ED";
export const PAPER_WARM = "#EFECE1";
export const PAPER_SOFT = "rgba(247, 245, 237, 0.72)";
export const PAPER_LINE = "rgba(247, 245, 237, 0.16)";
export const PAPER_FAINT = "rgba(247, 245, 237, 0.08)";
export const BOOK_RULE = "rgba(23, 63, 53, 0.42)";
export const SEED_GOLD = "#E7AB65";

export const storyArtKinds = [
  "science",
  "history",
  "technology",
  "philosophy",
  "creativity",
  "attention",
  "learning",
  "decisions",
  "book",
] as const;

export type StoryArtKind = (typeof storyArtKinds)[number];

export const topicToArtKindMap: Readonly<Record<string, StoryArtKind>> = {
  science: "science",
  history: "history",
  technology: "technology",
  philosophy: "philosophy",
  creativity: "creativity",
  attention: "attention",
  learning: "learning",
  decisions: "decisions",
};

export interface StoryArtCoverageInput {
  readonly id: string;
  readonly topic: string;
  readonly kind: string;
}
export interface StoryArtCoverageIssue {
  readonly storyId: string;
  readonly code: "implicit-book-fallback" | "unapproved-art-kind";
  readonly message: string;
}

/** A read-only coverage audit; it does not alter the renderer's fallback behavior. */
export function auditStoryArtCoverage(
  sourceStories: readonly StoryArtCoverageInput[],
  topicMappings: Readonly<
    Record<string, string | undefined>
  > = topicToArtKindMap,
  explicitStoryOverrides: Readonly<Record<string, string | undefined>> = {},
): readonly StoryArtCoverageIssue[] {
  return sourceStories.flatMap((story): StoryArtCoverageIssue[] => {
    const topic = story.topic.trim().toLowerCase();
    const storyOverride = Object.hasOwn(explicitStoryOverrides, story.id)
      ? explicitStoryOverrides[story.id]
      : undefined;
    const mapped =
      storyOverride ??
      (Object.hasOwn(topicMappings, topic) ? topicMappings[topic] : undefined);
    if (mapped !== undefined && !storyArtKinds.some((kind) => kind === mapped))
      return [
        {
          storyId: story.id,
          code: "unapproved-art-kind",
          message: `${story.id}: art kind ${mapped} is not approved.`,
        },
      ];
    if (
      (mapped === undefined || mapped === "book") &&
      story.kind !== "book" &&
      storyOverride !== "book"
    )
      return [
        {
          storyId: story.id,
          code: "implicit-book-fallback",
          message: `${story.id}: topic ${story.topic} would use implicit book art.`,
        },
      ];
    return [];
  });
}

/**
 * Resolves a topic string into its explicit story art kind.
 * Practical essay topics (Attention, Learning, Decisions) resolve to distinct kinds.
 * Unknown topics fall back to the "book" kind.
 */
export function resolveStoryArtKind(topic: string): StoryArtKind {
  const normalized = topic.trim().toLowerCase();
  return topicToArtKindMap[normalized] ?? "book";
}

/** Backward-compatible alias for resolveStoryArtKind. */
export const resolveTopic = resolveStoryArtKind;

/**
 * Semantic motif descriptors for each art kind.
 * Describes the concrete geometric visual elements without generic image wording.
 */
export const storyArtMotifDescriptors: Readonly<Record<StoryArtKind, string>> =
  {
    attention: "concentric focal aperture and alignment reticle",
    learning: "ascending stepped terrace and progress beacon",
    decisions: "branching pathway bifurcation and balanced choice nodes",
    science: "orbital trajectory ellipses and planetary observation disc",
    history: "classical architectural colonnade and foundation portico",
    technology: "interconnected circuit traces and central logic core",
    philosophy: "intersecting dialectic circles and synthesis center",
    creativity: "prismatic radiant starburst and nested geometric crystal",
    book: "open folio pages with lined text and bookmark ribbon",
  };

export interface StoryArtLabelOptions {
  kind?: StoryArtKind;
  topic?: string;
  title: string;
  subject?: string;
}

/**
 * Builds a meaningful accessibility label and text equivalent derived from story title
 * and subject, avoiding generic image wording.
 */
export function buildStoryArtLabel(
  kindOrOptions: StoryArtKind | StoryArtLabelOptions,
  title?: string,
  subject?: string,
): string {
  let resolvedKind: StoryArtKind;
  let storyTitle: string;
  let storySubject: string;

  if (typeof kindOrOptions === "object") {
    resolvedKind =
      kindOrOptions.kind ??
      resolveStoryArtKind(kindOrOptions.topic ?? kindOrOptions.subject ?? "");
    storyTitle = kindOrOptions.title.trim();
    storySubject = (
      kindOrOptions.subject ??
      kindOrOptions.topic ??
      resolvedKind
    ).trim();
  } else {
    resolvedKind = kindOrOptions;
    storyTitle = (title ?? "").trim();
    storySubject = (subject ?? resolvedKind).trim();
  }

  const descriptor =
    storyArtMotifDescriptors[resolvedKind] ?? storyArtMotifDescriptors.book;

  return `${storyTitle} · ${storySubject} — ${descriptor}`;
}

/**
 * Text equivalent getter for story art kinds, fulfilling S110 requirements.
 */
export function getStoryArtTextEquivalent(
  kind: StoryArtKind,
  title: string,
  subject?: string,
): string {
  return buildStoryArtLabel(kind, title, subject);
}

export interface Palette {
  main: string;
  mid: string;
  soft: string;
  glow: string;
  border: string;
  onMain: string;
}

/**
 * Parses a hex string or rgb string into an [r, g, b] tuple in 0..255.
 */
export function parseHexColor(input: string): [number, number, number] | null {
  const trimmed = input.trim();
  const rgbMatch =
    /^rgba?\s*\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(trimmed);
  if (rgbMatch) {
    return [
      Number.parseInt(rgbMatch[1], 10),
      Number.parseInt(rgbMatch[2], 10),
      Number.parseInt(rgbMatch[3], 10),
    ];
  }
  const hex = trimmed.replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return [
      Number.parseInt(hex[0] + hex[0], 16),
      Number.parseInt(hex[1] + hex[1], 16),
      Number.parseInt(hex[2] + hex[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) {
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ];
  }
  return null;
}

/**
 * Builds the geometric motif palette from a story accent color.
 * Lifts low-luminance accents for dark plate legibility and computes contrasting onMain.
 */
export function buildPalette(accent: string): Palette {
  const rgb = parseHexColor(accent);
  if (!rgb) {
    return {
      main: accent.trim() || SEED_GOLD,
      mid: "rgba(231, 171, 101, 0.44)",
      soft: "rgba(231, 171, 101, 0.20)",
      glow: "rgba(247, 245, 237, 0.09)",
      border: "rgba(247, 245, 237, 0.24)",
      onMain: INK_DEEP,
    };
  }
  const [r, g, b] = rgb;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const lift = lum < 0.38 ? 0.48 : 0;
  const mr = Math.round(r + (247 - r) * lift);
  const mg = Math.round(g + (245 - g) * lift);
  const mb = Math.round(b + (237 - b) * lift);
  const mainLum = (0.299 * mr + 0.587 * mg + 0.114 * mb) / 255;
  return {
    main: lift > 0 ? `rgb(${mr}, ${mg}, ${mb})` : accent.trim(),
    mid: `rgba(${mr}, ${mg}, ${mb}, 0.46)`,
    soft: `rgba(${mr}, ${mg}, ${mb}, 0.22)`,
    glow: `rgba(${mr}, ${mg}, ${mb}, 0.12)`,
    border: `rgba(${mr}, ${mg}, ${mb}, 0.36)`,
    onMain: mainLum >= 0.45 ? INK_DEEP : PAPER,
  };
}

/**
 * Pure relative luminance calculation per WCAG standard.
 */
export function relativeLuminance(rgb: [number, number, number]): number {
  const channels = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

/**
 * Pure contrast ratio computation between two colors (hex or rgb).
 */
export function computeContrastRatio(colorA: string, colorB: string): number {
  const rgbA = parseHexColor(colorA);
  const rgbB = parseHexColor(colorB);
  if (!rgbA || !rgbB) {
    throw new Error(
      `Invalid color for contrast computation: "${colorA}", "${colorB}"`,
    );
  }
  const lumA = relativeLuminance(rgbA);
  const lumB = relativeLuminance(rgbB);
  return (Math.max(lumA, lumB) + 0.05) / (Math.min(lumA, lumB) + 0.05);
}

export interface PaletteContrastEvaluation {
  pair: "onMain:main";
  foreground: string;
  background: string;
  contrastRatio: number;
  passesNormalTextThreshold: boolean;
}

/**
 * Evaluates the contrast of meaningful glyph/pip marks against the main accent surface.
 * StoryArt renders decorative shapes rather than text; the actual drawn contrast pair
 * where marks are drawn on the accent is `onMain` against `main`.
 */
export function evaluatePaletteContrast(
  accent: string,
): PaletteContrastEvaluation {
  const palette = buildPalette(accent);
  const ratio = computeContrastRatio(palette.onMain, palette.main);
  return {
    pair: "onMain:main",
    foreground: palette.onMain,
    background: palette.main,
    contrastRatio: ratio,
    passesNormalTextThreshold: ratio >= 4.5,
  };
}
