import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import {
  cardImageDocument,
  layoutCardImage,
  requireCardImageConsent,
} from "./card-image.ts";
import { emptyLibrary } from "./library.ts";
import { savePersonalIdea } from "./personal-ideas.ts";

test("a public image document contains only selected text and attributed public source", () => {
  const idea = ideas.find(
    (item) => item.id === "discovery-darwin-natural-selection",
  )!;
  const document = cardImageDocument(idea);
  assert.deepEqual(Object.keys(document), [
    "title",
    "body",
    "attribution",
    "text",
    "personal",
  ]);
  assert.equal(document.title, idea.title);
  assert.equal(document.body, idea.body);
  assert.equal(
    document.attribution,
    "Noodlepip editorial takeaway\nSource: On the Origin of Species — Charles Darwin\nhttps://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1",
  );
  assert.equal(
    document.text,
    `${idea.title}\n\n${idea.body}\n\n${document.attribution}`,
  );
  assert.equal(document.personal, false);
  assert.equal(document.text.includes(idea.prompt), false);
  assert.equal(document.text.includes(idea.id), false);
});

test("private image content is detached, sources default omitted and every export requires explicit permission", () => {
  const library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "Private note",
      body: "Keep one observation.",
      topic: "Learning",
      prompt: "A secret prompt?",
      sourceAttachment: {
        url: "https://example.org/source",
        label: "Private label",
      },
    },
    "personal-image",
    1000,
    null,
  );
  const idea = library.personalIdeas[0];
  const document = cardImageDocument(idea);
  assert.equal(document.personal, true);
  assert.equal(
    document.text,
    "Private note\n\nKeep one observation.\n\nA personal idea, shared with Noodlepip.",
  );
  assert.throws(() => requireCardImageConsent(document, false), /permission/);
  assert.doesNotThrow(() => requireCardImageConsent(document, true));
  assert.throws(() => requireCardImageConsent(document, false), /permission/);
  const included = cardImageDocument(idea, {
    includeSource: true,
    mode: "title-only",
  });
  assert.equal(included.body, "");
  assert.match(included.text, /Private label\nhttps:\/\/example\.org\/source$/);
  idea.body = "Changed later.";
  idea.sourceAttachment!.label = "Changed label";
  assert.equal(document.body, "Keep one observation.");
  assert.match(included.text, /Private label/);
});

test("the fixed image layout retains all text at readable sizes and rejects overflow without shrinking", () => {
  const idea = ideas.find(
    (item) => item.id === "discovery-darwin-natural-selection",
  )!;
  const document = cardImageDocument(idea);
  const layout = layoutCardImage(
    document,
    (text, size) => [...text].length * size * 0.52,
  );
  assert.equal(layout.width, 1080);
  assert.equal(layout.height, 1350);
  assert.equal(
    layout.lines
      .filter((line) => line.kind === "body")
      .map((line) => line.text)
      .join(" "),
    document.body,
  );
  assert.ok(
    layout.lines.every(
      (line) => line.fontSize >= 28 && line.top + line.lineHeight <= 1270,
    ),
  );
  assert.throws(
    () =>
      layoutCardImage(
        { ...document, body: "Unabridged text. ".repeat(350) },
        (text, size) => [...text].length * size * 0.52,
      ),
    /does not fit/,
  );
});

test("unsupported font glyphs are refused rather than silently replaced by system fallback", () => {
  const original = ideas[0];
  assert.throws(
    () =>
      layoutCardImage(
        cardImageDocument({ ...original, body: "Unmapped glyph: 🐈" }),
        (text, size) => (text.length * size) / 2,
      ),
    /bundled card-image font/,
  );
});
