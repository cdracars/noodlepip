import assert from "node:assert/strict";
import test from "node:test";
import { segmentText, spanAt } from "./text-segmenter.ts";

test("segmentation preserves the original string and exact half-open UTF-16 spans", () => {
  const text = "Hi, Ada!  Next.";
  const segmented = segmentText(text);
  assert.equal(segmented.text, text);
  assert.deepEqual(segmented.sentences, [
    { start: 0, end: 10, text: "Hi, Ada!  " },
    { start: 10, end: 15, text: "Next." },
  ]);
  assert.deepEqual(segmented.words, [
    { start: 0, end: 2, text: "Hi" },
    { start: 4, end: 7, text: "Ada" },
    { start: 10, end: 14, text: "Next" },
  ]);
});

test("lookup uses exact half-open boundaries and does not guess across punctuation or gaps", () => {
  const spans = segmentText("Hi, Ada!").words;
  assert.deepEqual(spanAt(spans, 0), { start: 0, end: 2, text: "Hi" });
  assert.equal(spanAt(spans, 1), spans[0]);
  assert.equal(spanAt(spans, 2), undefined);
  assert.equal(spanAt(spans, 3), undefined);
  assert.equal(spanAt(spans, 4), spans[1]);
  for (const invalid of [-1, 1.5, NaN, Infinity, 8, 999])
    assert.equal(spanAt(spans, invalid), undefined);
  assert.equal(spanAt([], 0), undefined);
});

test("common English titles, closing quotes, combining marks and emoji retain source offsets", () => {
  const text = "Dr. Ada said, \u201cGo!\u201d Then cafe\u0301 \u{1F600} waits.";
  const result = segmentText(text);
  assert.deepEqual(result.sentences, [
    { start: 0, end: 20, text: "Dr. Ada said, \u201cGo!\u201d " },
    { start: 20, end: 40, text: "Then cafe\u0301 \u{1F600} waits." },
  ]);
  assert.deepEqual(spanAt(result.words, 26), {
    start: 25,
    end: 30,
    text: "cafe\u0301",
  });
  assert.equal(spanAt(result.words, 31), undefined);
  assert.equal(spanAt(result.sentences, 32), result.sentences[1]);
  for (const span of [...result.words, ...result.sentences])
    assert.equal(text.slice(span.start, span.end), span.text);
});

test("an unavailable Intl segmenter uses an honest conservative mode with exact Unicode offsets", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter")!;
  Object.defineProperty(Intl, "Segmenter", { ...descriptor, value: undefined });
  try {
    const text = "Dr. A\u0301da waits.  \u201cGo!\u201d \u{1F600} End.";
    const result = segmentText(text);
    assert.equal(result.mode, "conservative");
    assert.equal(result.text, text);
    assert.deepEqual(result.sentences, [
      { start: 0, end: 17, text: "Dr. A\u0301da waits.  " },
      { start: 17, end: 23, text: "\u201cGo!\u201d " },
      { start: 23, end: 30, text: "\u{1F600} End." },
    ]);
    assert.deepEqual(result.words, [
      { start: 0, end: 2, text: "Dr" },
      { start: 4, end: 8, text: "A\u0301da" },
      { start: 9, end: 14, text: "waits" },
      { start: 18, end: 20, text: "Go" },
      { start: 26, end: 29, text: "End" },
    ]);
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});

test("empty and whitespace-only text has no invented words in either mode", () => {
  for (const useFallback of [false, true]) {
    const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter")!;
    if (useFallback)
      Object.defineProperty(Intl, "Segmenter", {
        ...descriptor,
        value: undefined,
      });
    try {
      assert.deepEqual(segmentText("").sentences, []);
      assert.deepEqual(segmentText("").words, []);
      const whitespace = segmentText(" \n\t ");
      assert.deepEqual(whitespace.words, []);
      assert.equal(
        whitespace.sentences.map((span) => span.text).join(""),
        " \n\t ",
      );
      assert.equal(spanAt(whitespace.words, 0), undefined);
    } finally {
      Object.defineProperty(Intl, "Segmenter", descriptor);
    }
  }
});

test("invalid locale fallback preserves punctuation, decimals and non-English source text", () => {
  const text = "3.14 stays. \u65e5\u672c\u8a9e\u3002 \u{1F600}";
  const result = segmentText(text, "not_a_locale");
  assert.equal(result.mode, "conservative");
  assert.equal(result.sentences[0].text, "3.14 stays. ");
  assert.equal(result.sentences.map((span) => span.text).join(""), text);
  for (const span of [...result.sentences, ...result.words]) {
    assert.equal(text.slice(span.start, span.end), span.text);
    assert.ok(span.start < span.end);
  }
});
