import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { createEditorialContent } from "./editorial-content.ts";
import { ideas } from "./catalog.ts";
import { stories } from "./stories.ts";
import { checks } from "./checks.ts";
import type { ContentPackMediaAsset } from "./content-pack-types.ts";
import { ContentPackPayloadError } from "./content-pack-payload.ts";
import type { EditorialSha256 } from "./editorial-revisions.ts";
import { EditorialRevisionError } from "./editorial-revisions.ts";

const sha256: EditorialSha256 = async (bytes) =>
  createHash("sha256").update(bytes).digest("hex");

function sample() {
  const media: ContentPackMediaAsset[] = [];
  return {
    formatVersion: 1,
    cards: [
      {
        id: "card-a",
        title: "A small card",
        topic: "Science",
        body: "First line.\nSecond line.",
        prompt: "What changed?",
      },
    ],
    stories: [
      {
        id: "story-a",
        title: "A small story",
        subtitle: "One idea",
        author: "Example Author",
        kind: "article",
        sourceUrl: "https://example.org/article",
        topic: "Science",
        accent: "#245C4F",
        ideaIds: ["card-a"],
        summary: "A short summary.",
      },
    ],
    checks: [
      {
        id: "check-a",
        ideaId: "card-a",
        takeaway: "One thing changed.",
        prompt: "Which changed?",
        options: [
          { id: "a", label: "The first" },
          { id: "b", label: "The second" },
        ],
        correctOptionId: "a",
        distractorRationales: { b: "The second stayed put." },
        explanation: "Only the first moved.",
        sourceLabel: "Example, section 1",
        sourceUrl: "https://example.org/article#one",
      },
    ],
    media,
  };
}
const revisions = [
  { kind: "card", itemId: "card-a", revision: 2 },
  { kind: "story", itemId: "story-a", revision: 4 },
  { kind: "check", itemId: "check-a", revision: 3 },
] as const;

test("a validated pack yields one independently numbered sealed entry per editorial item", async () => {
  const entries = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  assert.deepEqual(
    entries.map(({ identity, revision }) => ({ identity, revision })),
    [
      {
        identity: { packId: "example-pack", kind: "card", itemId: "card-a" },
        revision: 2,
      },
      {
        identity: { packId: "example-pack", kind: "story", itemId: "story-a" },
        revision: 4,
      },
      {
        identity: { packId: "example-pack", kind: "check", itemId: "check-a" },
        revision: 3,
      },
    ],
  );
  assert.deepEqual(JSON.parse(entries[0].text).card, sample().cards[0]);
  assert.match(entries[0].digest, /^[a-f0-9]{64}$/);
});

test("card snapshots carry their complete source story, ordered checks and declared media", async () => {
  const entries = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  const expected = {
    card: sample().cards[0],
    story: sample().stories[0],
    checks: sample().checks,
    media: [],
  };
  assert.deepEqual(JSON.parse(entries[0].text), expected);
});

test("a check snapshot retains its owning card identity and complete story citation context", async () => {
  const entries = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  assert.deepEqual(JSON.parse(entries[2].text), {
    check: sample().checks[0],
    cardId: "card-a",
    story: sample().stories[0],
    media: [],
  });
});

test("a story snapshot retains every story field and declared media in authored order", async () => {
  const entries = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  assert.deepEqual(JSON.parse(entries[1].text), {
    story: sample().stories[0],
    media: [],
  });
});

test("missing revision declarations reject instead of silently omitting validated content", async () => {
  await assert.rejects(
    createEditorialContent(
      sample(),
      "example-pack",
      revisions.slice(1),
      sha256,
    ),
    (error: unknown) =>
      error instanceof EditorialRevisionError && error.code === "declarations",
  );
});

test("duplicate declarations cannot hide an undeclared check behind a repeated card", async () => {
  await assert.rejects(
    createEditorialContent(
      sample(),
      "example-pack",
      [revisions[0], revisions[1], revisions[0]],
      sha256,
    ),
    (error: unknown) =>
      error instanceof EditorialRevisionError && error.code === "declarations",
  );
});

test("a declaration for an item outside the validated payload is rejected before hashing", async () => {
  let hashes = 0;
  await assert.rejects(
    createEditorialContent(
      sample(),
      "example-pack",
      [
        revisions[0],
        revisions[1],
        { ...revisions[2], itemId: "unknown-check" },
      ],
      async (bytes) => {
        hashes += 1;
        return sha256(bytes);
      },
    ),
    (error: unknown) =>
      error instanceof EditorialRevisionError && error.code === "declarations",
  );
  assert.equal(hashes, 0);
});

test("every declared revision is validated before any digest work starts", async () => {
  let hashes = 0;
  await assert.rejects(
    createEditorialContent(
      sample(),
      "example-pack",
      [revisions[0], revisions[1], { ...revisions[2], revision: 0 }],
      async (bytes) => {
        hashes += 1;
        return sha256(bytes);
      },
    ),
    (error: unknown) =>
      error instanceof EditorialRevisionError && error.code === "revision",
  );
  assert.equal(hashes, 0);
});

test("mutation from the first digest cannot change later editorial text or revision numbers", async () => {
  const input = sample();
  const declarations = revisions.map((row) => ({
    ...row,
    revision: Number(row.revision),
  }));
  const expected = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  let changed = false;
  const entries = await createEditorialContent(
    input,
    "example-pack",
    declarations,
    async (bytes) => {
      if (!changed) {
        changed = true;
        input.cards[0].body = "Changed while hashing";
        input.stories[0].sourceUrl = "https://example.org/changed";
        input.checks[0].options.reverse();
        declarations[1].revision = 99;
        declarations.splice(2, 1);
      }
      await Promise.resolve();
      return sha256(bytes);
    },
  );
  assert.deepEqual(entries, expected);
});

test("revision declaration accessors are rejected without invoking private getter code", async () => {
  let hits = 0;
  const declaration = { ...revisions[2] };
  Object.defineProperty(declaration, "revision", {
    enumerable: true,
    get() {
      hits += 1;
      return 3;
    },
  });
  await assert.rejects(
    createEditorialContent(
      sample(),
      "example-pack",
      [revisions[0], revisions[1], declaration],
      sha256,
    ),
    (error: unknown) =>
      error instanceof EditorialRevisionError && error.code === "declarations",
  );
  assert.equal(hits, 0);
});

test("an accessor in the declaration list is refused without execution", async () => {
  let hits = 0;
  const declarations = revisions.map((row) => ({ ...row }));
  Object.defineProperty(declarations, 1, {
    enumerable: true,
    get() {
      hits += 1;
      return revisions[1];
    },
  });
  await assert.rejects(
    createEditorialContent(sample(), "example-pack", declarations, sha256),
    EditorialRevisionError,
  );
  assert.equal(hits, 0);
});

test("reserved identities anywhere in the payload reject before the first digest", async () => {
  const input = sample();
  input.stories[0].id = "personal-story";
  let hashes = 0;
  await assert.rejects(
    createEditorialContent(
      input,
      "example-pack",
      [
        revisions[0],
        { ...revisions[1], itemId: "personal-story" },
        revisions[2],
      ],
      async (bytes) => {
        hashes += 1;
        return sha256(bytes);
      },
    ),
    (error: unknown) =>
      error instanceof EditorialRevisionError && error.code === "identity",
  );
  assert.equal(hashes, 0);
});

test("ambiguous story ownership is refused rather than dropping one source context", async () => {
  const input = sample();
  input.stories.push({
    ...input.stories[0],
    id: "story-b",
    sourceUrl: "https://example.org/second",
  });
  await assert.rejects(
    createEditorialContent(
      input,
      "example-pack",
      [...revisions, { kind: "story", itemId: "story-b", revision: 1 }],
      sha256,
    ),
    (error: unknown) =>
      error instanceof EditorialRevisionError &&
      error.code === "ambiguous-story",
  );
});

test("the returned content list and sealed identities cannot be changed in place", async () => {
  const entries = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  assert.equal(Object.isFrozen(entries), true);
  assert.equal(Object.isFrozen(entries[0]), true);
  assert.equal(Object.isFrozen(entries[0].identity), true);
});

test("all 166 bundled cards, 32 stories and 130 checks receive verified initial entries", async () => {
  const payload = {
    formatVersion: 1,
    cards: ideas,
    stories,
    checks,
    media: [],
  };
  const declarations = [
    ...ideas.map(({ id }) => ({
      kind: "card" as const,
      itemId: id,
      revision: 1,
    })),
    ...stories.map(({ id }) => ({
      kind: "story" as const,
      itemId: id,
      revision: 1,
    })),
    ...checks.map(({ id }) => ({
      kind: "check" as const,
      itemId: id,
      revision: 1,
    })),
  ];
  const entries = await createEditorialContent(
    payload,
    "noodlepip-starter",
    declarations,
    sha256,
  );
  assert.equal(entries.length, 328);
  assert.deepEqual(
    [
      entries.filter(({ identity }) => identity.kind === "card").length,
      entries.filter(({ identity }) => identity.kind === "story").length,
      entries.filter(({ identity }) => identity.kind === "check").length,
    ],
    [166, 32, 130],
  );
  assert.ok(
    entries.every(
      ({ identity, revision }) =>
        identity.packId === "noodlepip-starter" && revision === 1,
    ),
  );
});

test("changing only the story citation changes card, story and check snapshot digests", async () => {
  const original = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  const changed = sample();
  changed.stories[0].sourceUrl = "https://example.org/corrected-edition";
  const updated = await createEditorialContent(
    changed,
    "example-pack",
    revisions,
    sha256,
  );
  for (const index of [0, 1, 2])
    assert.notEqual(updated[index].digest, original[index].digest);
});

test("correcting a check rationale changes its check and owning card, not the independently numbered story", async () => {
  const original = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  const changed = sample();
  changed.checks[0].distractorRationales.b =
    "A corrected reason for this choice.";
  const updated = await createEditorialContent(
    changed,
    "example-pack",
    revisions,
    sha256,
  );
  assert.notEqual(updated[0].digest, original[0].digest);
  assert.notEqual(updated[2].digest, original[2].digest);
  assert.equal(updated[1].digest, original[1].digest);
});

test("option order is authored content rather than an object-key normalization", async () => {
  const original = await createEditorialContent(
    sample(),
    "example-pack",
    revisions,
    sha256,
  );
  const changed = sample();
  changed.checks[0].options.reverse();
  const updated = await createEditorialContent(
    changed,
    "example-pack",
    revisions,
    sha256,
  );
  assert.notEqual(updated[0].digest, original[0].digest);
  assert.notEqual(updated[2].digest, original[2].digest);
  assert.deepEqual(
    JSON.parse(updated[2].text).check.options.map(
      ({ id }: { id: string }) => id,
    ),
    ["b", "a"],
  );
});

test("story membership order changes the story and its cards' exact source context", async () => {
  const input = sample();
  input.cards.push({ ...input.cards[0], id: "card-b", title: "A second card" });
  input.stories[0].ideaIds.push("card-b");
  const declarations = [
    ...revisions,
    { kind: "card" as const, itemId: "card-b", revision: 1 },
  ];
  const original = await createEditorialContent(
    input,
    "example-pack",
    declarations,
    sha256,
  );
  input.stories[0].ideaIds.reverse();
  const updated = await createEditorialContent(
    input,
    "example-pack",
    declarations,
    sha256,
  );
  for (const index of [0, 1, 2, 3])
    assert.notEqual(updated[index].digest, original[index].digest);
  assert.deepEqual(JSON.parse(updated[1].text).story.ideaIds, [
    "card-b",
    "card-a",
  ]);
});

test("all declared media metadata is conservatively included, so a corrected asset digest changes every context", async () => {
  const input = sample();
  input.media.push({
    id: "illustration",
    relativePath: "images/illustration.png",
    kind: "image",
    sizeBytes: 100,
    sha256: "a".repeat(64),
    license: "MIT",
    provenanceIds: ["original-drawing"],
  });
  const original = await createEditorialContent(
    input,
    "example-pack",
    revisions,
    sha256,
  );
  assert.deepEqual(JSON.parse(original[1].text).media, input.media);
  input.media[0] = { ...input.media[0], sha256: "b".repeat(64) };
  const updated = await createEditorialContent(
    input,
    "example-pack",
    revisions,
    sha256,
  );
  for (const index of [0, 1, 2])
    assert.notEqual(updated[index].digest, original[index].digest);
});

test("invalid payload fields are rejected by the shared parser before hashing", async () => {
  const input = sample();
  let hashes = 0;
  await assert.rejects(
    createEditorialContent(
      { ...input, reflection: "private text" },
      "example-pack",
      revisions,
      async (bytes) => {
        hashes += 1;
        return sha256(bytes);
      },
    ),
    ContentPackPayloadError,
  );
  assert.equal(hashes, 0);
});
