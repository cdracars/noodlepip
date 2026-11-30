import assert from "node:assert/strict";
import test from "node:test";
import { formatContentCorrectionReport } from "./content-feedback.ts";

const subject = () => ({
  cardId: "public-card",
  title: "A public idea",
  reference: {
    identity: {
      packId: "noodlepip-starter",
      kind: "card" as const,
      itemId: "public-card",
    },
    revision: 1,
    digest: "a".repeat(64),
  },
  citationUrl: "https://example.org/public-source",
});

test("a correction report copies only explicit public revision and citation fields plus the exact entered correction", () => {
  const input = {
    ...subject(),
    privateReflection: "private reflection secret",
    collections: ["private collection secret"],
    learnedAt: 12345,
  };
  const correction = "  Please explain the limit.\nKeep this example clear.  ";
  const text = formatContentCorrectionReport(input, correction);
  assert.deepEqual(JSON.parse(text), {
    format: "noodlepip.content-correction",
    version: 1,
    card: { id: "public-card", title: "A public idea" },
    reference: {
      identity: {
        packId: "noodlepip-starter",
        kind: "card",
        itemId: "public-card",
      },
      revision: 1,
      digest: "a".repeat(64),
    },
    citationUrl: "https://example.org/public-source",
    correction,
  });
  assert.doesNotMatch(text, /private reflection|private collection|12345/);
});

test("the complete correction is retained at 4000 UTF-16 units and invalid drafts cannot become previews", () => {
  const maximum = "🌱".repeat(2000);
  assert.equal(
    JSON.parse(formatContentCorrectionReport(subject(), maximum)).correction,
    maximum,
  );
  assert.throws(
    () => formatContentCorrectionReport(subject(), maximum + "x"),
    /4,000/,
  );
  assert.throws(
    () => formatContentCorrectionReport(subject(), " \n\t "),
    /Write a correction/,
  );
  assert.throws(
    () => formatContentCorrectionReport(subject(), "broken\uD800"),
    /valid text/,
  );
});

test("malformed, mismatched, private or unsafe public contexts reject without echoing their values", () => {
  const original = subject();
  for (const invalid of [
    { ...original, cardId: "different-card" },
    {
      ...original,
      cardId: "personal-private",
      reference: {
        ...original.reference,
        identity: {
          ...original.reference.identity,
          itemId: "personal-private",
        },
      },
    },
    {
      ...original,
      reference: {
        ...original.reference,
        identity: { ...original.reference.identity, kind: "check" as const },
      },
    },
    { ...original, reference: { ...original.reference, revision: 0 } },
    {
      ...original,
      reference: { ...original.reference, digest: "private-secret" },
    },
    { ...original, citationUrl: "javascript:private-secret" },
    { ...original, title: "x".repeat(121) },
  ])
    assert.throws(
      () => formatContentCorrectionReport(invalid, "Please check this."),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.match(error.message, /public correction context/);
        assert.doesNotMatch(error.message, /private-secret|personal-private/);
        return true;
      },
    );
});

test("a caller-created digest object cannot insert unrelated serialized data into the public report", () => {
  const input = subject();
  Reflect.set(input.reference, "digest", {
    toString: () => "a".repeat(64),
    toJSON: () => "private-secret",
  });
  assert.throws(
    () => formatContentCorrectionReport(input, "Please check this."),
    /public correction context/,
  );
});
