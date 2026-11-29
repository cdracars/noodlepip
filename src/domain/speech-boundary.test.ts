import assert from "node:assert/strict";
import test from "node:test";
import { createSpeechBoundaryNormalizer } from "./speech-boundary.ts";

test("a spoken range uses half-open UTF-16 offsets into the original unchanged text", () => {
  const normalize = createSpeechBoundaryNormalizer("Hello world.");
  assert.deepEqual(normalize(6, 5), { start: 6, end: 11 });
});

test("malformed UTF-16 text cannot produce a highlight containing an unpaired surrogate", () => {
  assert.equal(createSpeechBoundaryNormalizer("\ud800x")(0, 1), null);
  assert.equal(createSpeechBoundaryNormalizer("x\udc00")(1, 1), null);
});

test("missing or failing grapheme support disables progress without guessing ranges", () => {
  const original = Object.getOwnPropertyDescriptor(Intl, "Segmenter")!;
  try {
    for (const unavailable of [
      undefined,
      class BrokenSegmenter {
        constructor() {
          throw new Error("Unavailable ICU");
        }
      },
    ]) {
      Object.defineProperty(Intl, "Segmenter", {
        ...original,
        value: unavailable,
      });
      assert.equal(createSpeechBoundaryNormalizer("Hello")(0, 5), null);
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", original);
  }
});

test("ranges never split a surrogate pair, combining sequence or joined emoji grapheme", () => {
  const normalize = createSpeechBoundaryNormalizer("A👩🏽‍🚀e\u0301Z");
  assert.deepEqual(normalize(1, 7), { start: 1, end: 8 });
  assert.deepEqual(normalize(8, 2), { start: 8, end: 10 });
  for (const [index, length] of [
    [1, 2],
    [2, 6],
    [3, 5],
    [8, 1],
    [9, 1],
  ])
    assert.equal(normalize(index, length), null, `${index} / ${length}`);
});

test("unknown, fractional, empty and out-of-bounds engine ranges are ignored rather than clamped", () => {
  const normalize = createSpeechBoundaryNormalizer("Hello world.");
  for (const [index, length] of [
    [undefined, 1],
    [0, undefined],
    ["0", 1],
    [null, 1],
    [NaN, 1],
    [Infinity, 1],
    [0.5, 1],
    [0, 1.5],
    [-1, 1],
    [0, 0],
    [0, -1],
    [12, 1],
    [10, 3],
    [Number.MAX_SAFE_INTEGER, 2],
  ])
    assert.equal(
      normalize(index, length),
      null,
      `${String(index)} / ${String(length)}`,
    );
});
