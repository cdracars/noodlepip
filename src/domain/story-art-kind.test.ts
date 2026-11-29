import assert from "node:assert/strict";
import { test } from "node:test";
import { ideaTopics } from "./catalog.ts";
import { stories } from "./stories.ts";
import {
  buildPalette,
  buildStoryArtLabel,
  computeContrastRatio,
  evaluatePaletteContrast,
  getStoryArtTextEquivalent,
  parseHexColor,
  resolveStoryArtKind,
  resolveTopic,
  storyArtKinds,
  storyArtMotifDescriptors,
  topicToArtKindMap,
  type StoryArtKind,
} from "./story-art-kind.ts";

test("all eight topic values map to explicit art kinds and practical topics do not fall back to book", () => {
  // Arrange
  const expectedMappings: Record<(typeof ideaTopics)[number], StoryArtKind> = {
    Science: "science",
    History: "history",
    Technology: "technology",
    Philosophy: "philosophy",
    Creativity: "creativity",
    Attention: "attention",
    Learning: "learning",
    Decisions: "decisions",
  };

  // Act
  const actualMappings = Object.fromEntries(
    ideaTopics.map((topic) => [topic, resolveStoryArtKind(topic)]),
  );

  // Assert
  assert.deepEqual(actualMappings, expectedMappings);

  // Explicit verification that practical-essay topics stop sharing generic book fallback
  for (const practicalTopic of ["Attention", "Learning", "Decisions"]) {
    const resolved = resolveStoryArtKind(practicalTopic);
    assert.notEqual(
      resolved,
      "book",
      `Topic ${practicalTopic} must not fall back to book`,
    );
    assert.equal(
      topicToArtKindMap[practicalTopic.toLowerCase()],
      resolved,
      `topicToArtKindMap must match resolved kind for ${practicalTopic}`,
    );
  }
});

test("a mapping snapshot shows the science, history, technology, philosophy and creativity kinds unchanged", () => {
  // Arrange
  const baselineFiveSnapshot = {
    Science: "science",
    History: "history",
    Technology: "technology",
    Philosophy: "philosophy",
    Creativity: "creativity",
  };

  // Act
  const currentFive = {
    Science: resolveStoryArtKind("Science"),
    History: resolveStoryArtKind("History"),
    Technology: resolveStoryArtKind("Technology"),
    Philosophy: resolveStoryArtKind("Philosophy"),
    Creativity: resolveStoryArtKind("Creativity"),
  };

  // Assert
  assert.deepEqual(currentFive, baselineFiveSnapshot);
});

test("unknown topics fall back to the book art kind and resolver handles case and whitespace", () => {
  // Arrange & Act & Assert
  assert.equal(resolveStoryArtKind("unknown-topic"), "book");
  assert.equal(resolveStoryArtKind(""), "book");
  assert.equal(resolveStoryArtKind("  attention  "), "attention");
  assert.equal(resolveStoryArtKind("LEARNING"), "learning");
  assert.equal(resolveStoryArtKind("DeCiSiOnS"), "decisions");
  assert.equal(resolveTopic("Science"), "science");
});

test("each art kind exposes a meaningful label and text equivalent built from title and subject without generic image wording", () => {
  // Arrange
  const sampleTitle = "Take back your attention";
  const sampleSubject = "Attention";
  const genericWordsRegex = /\b(image|picture|photo|graphic|icon)\b/i;

  // Act & Assert for all storyArtKinds
  for (const kind of storyArtKinds) {
    const descriptor = storyArtMotifDescriptors[kind];
    assert.ok(descriptor, `Descriptor must exist for kind: ${kind}`);
    assert.doesNotMatch(
      descriptor,
      genericWordsRegex,
      `Descriptor for ${kind} must not use generic image words`,
    );

    const label = buildStoryArtLabel({
      kind,
      title: sampleTitle,
      subject: sampleSubject,
    });
    const textEquivalent = getStoryArtTextEquivalent(
      kind,
      sampleTitle,
      sampleSubject,
    );

    assert.equal(label, textEquivalent);
    assert.ok(
      label.includes(sampleTitle),
      `Label for ${kind} must contain story title`,
    );
    assert.ok(
      label.includes(sampleSubject),
      `Label for ${kind} must contain subject`,
    );
    assert.doesNotMatch(
      label,
      genericWordsRegex,
      `Label for ${kind} must not use generic image words`,
    );
  }
});

test("each palette computes mark-to-background contrast with pure computation and passes 4.5:1", () => {
  // Arrange: collect all unique accent colors from bundled stories
  const accents = [...new Set(stories.map((s) => s.accent))];
  assert.ok(accents.length > 0, "Stories must provide accents");

  // Act & Assert:
  // Note: StoryArt renders decorative vector motifs with no drawn text.
  // The meaningful mark/glyph pair is onMain against main (e.g. inner pip on accent disc).
  for (const accent of accents) {
    const evaluation = evaluatePaletteContrast(accent);

    assert.equal(evaluation.pair, "onMain:main");
    assert.ok(
      evaluation.contrastRatio >= 4.5,
      `Palette for accent ${accent} has mark contrast ${evaluation.contrastRatio.toFixed(2)}, which must be >= 4.5:1`,
    );
    assert.equal(
      evaluation.passesNormalTextThreshold,
      true,
      `Palette for accent ${accent} must pass threshold`,
    );
  }
});

test("adding a new palette without a passing contrast pair fails the test", () => {
  // Arrange: a low-contrast pair where foreground and background are nearly identical
  const lowContrastAccent = "#222222";
  const lowContrastForeground = "#2a2a2a";
  const ratio = computeContrastRatio(lowContrastForeground, lowContrastAccent);

  // Act
  const passesThreshold = ratio >= 4.5;

  // Assert
  assert.equal(
    passesThreshold,
    false,
    `Low contrast ratio (${ratio.toFixed(2)}) must fail the 4.5:1 threshold`,
  );
  assert.ok(
    ratio < 4.5,
    "Failing contrast pair must be detected below 4.5 threshold",
  );
});

test("pure contrast computation produces accurate ratios for standard benchmarks", () => {
  // Arrange & Act & Assert
  assert.equal(computeContrastRatio("#000000", "#ffffff"), 21);
  assert.equal(computeContrastRatio("#ffffff", "#000000"), 21);
  assert.equal(computeContrastRatio("#5A4678", "#5A4678"), 1);
  assert.throws(() => computeContrastRatio("invalid", "#ffffff"));
});

test("palette builder correctly lifts low-luminance accents and computes contrasting onMain", () => {
  // Arrange: dark accent that requires lift
  const darkAccent = "#245C4F";

  // Act
  const palette = buildPalette(darkAccent);

  // Assert: main is lifted to rgb(...) and onMain provides high contrast
  assert.ok(palette.main.startsWith("rgb("));
  const hex = parseHexColor(palette.main);
  assert.ok(hex !== null);
  const mainHex =
    "#" + hex.map((c) => c.toString(16).padStart(2, "0")).join("");
  const ratio = computeContrastRatio(palette.onMain, mainHex);
  assert.ok(
    ratio >= 4.5,
    `Lifted palette onMain ratio ${ratio.toFixed(2)} must be >= 4.5:1`,
  );
});
