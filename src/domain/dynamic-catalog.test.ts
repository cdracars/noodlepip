import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { openDynamicCatalog } from "./dynamic-catalog.ts";
import {
  parsePackFile,
  type PackTombstone,
  type PackFile,
} from "./pack-file.ts";
import { createEditorialContent } from "./editorial-content.ts";
import {
  sealEditorialRevision,
  type EditorialRevision,
  type EditorialReference,
} from "./editorial-revisions.ts";

const sha256 = async (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");

function packInput(packId = "pack-a", version = "1.0.0") {
  const payload = {
    formatVersion: 1,
    cards: [
      {
        id: "card-a",
        title: `Original idea from ${packId}`,
        topic: "Science",
        body: "An original example about changing a small variable.",
        prompt: "Which variable would you change?",
      },
    ],
    stories: [
      {
        id: "story-a",
        title: `Original story from ${packId}`,
        subtitle: "One original idea",
        author: "Test author",
        kind: "original",
        sourceUrl: "",
        topic: "Science",
        accent: "#245C4F",
        ideaIds: ["card-a"],
        summary: "An original test story.",
      },
    ],
    checks: [
      {
        id: "check-a",
        ideaId: "card-a",
        takeaway: "Change one variable.",
        prompt: "How many variables?",
        options: [
          { id: "a", label: "One" },
          { id: "b", label: "Every variable" },
        ],
        correctOptionId: "a",
        distractorRationales: { b: "That hides which change mattered." },
        explanation: "Changing one variable makes the comparison clearer.",
        sourceLabel: "Original test example",
        sourceUrl: "https://example.org/original",
      },
    ],
    media: [],
  };
  const payloadText = JSON.stringify(payload);
  const tombstones: PackTombstone[] = [];
  return {
    format: "noodlepip.content-pack",
    formatVersion: 1,
    manifest: {
      packId,
      version,
      title: `Pack ${packId}`,
      description: "An original test fixture.",
      sizeBytes: Buffer.byteLength(payloadText),
      sha256: createHash("sha256").update(payloadText).digest("hex"),
      license: "CC0-1.0",
      cardCount: 1,
      minAppVersion: "0.25.0",
    },
    payloadText,
    language: "es",
    attribution: {
      label: "Original test author",
      url: "https://example.org/author",
    },
    revisions: [
      { kind: "card", itemId: "card-a", revision: 1 },
      { kind: "story", itemId: "story-a", revision: 1 },
      { kind: "check", itemId: "check-a", revision: 1 },
    ],
    tombstones,
  };
}
const openPack = (input = packInput()) =>
  parsePackFile(JSON.stringify(input), "0.25.0", sha256);
function withPayload(input: ReturnType<typeof packInput>, payloadText: string) {
  return {
    ...input,
    payloadText,
    manifest: {
      ...input.manifest,
      sizeBytes: Buffer.byteLength(payloadText),
      sha256: createHash("sha256").update(payloadText).digest("hex"),
    },
  };
}

test("an empty installed set still exposes the real bundled catalog and current verified card", async () => {
  const catalog = await openDynamicCatalog(
    { packs: [], history: [], retainedIndex: [] },
    sha256,
  );
  assert.deepEqual(
    [catalog.ideas.length, catalog.stories.length, catalog.checks.length],
    [166, 32, 130],
  );
  assert.equal(
    catalog.findIdea("leave-a-door-open")?.title,
    "Leave tomorrow a door open",
  );
  const resolved = catalog.resolveCard("leave-a-door-open");
  assert.equal(resolved.status, "available");
  if (resolved.status !== "available") assert.fail("expected bundled card");
  assert.equal(resolved.reference.identity.packId, "noodlepip-starter");
  assert.equal(resolved.reference.revision, 1);
  assert.equal(resolved.idea.id, "leave-a-door-open");
});

test("an installed original pack joins real selectors with qualified card, story and check crosslinks", async () => {
  const pack = await openPack();
  const catalog = await openDynamicCatalog(
    { packs: [pack], history: [], retainedIndex: [] },
    sha256,
  );
  assert.deepEqual(
    [catalog.ideas.length, catalog.stories.length, catalog.checks.length],
    [167, 33, 131],
  );
  const id = "pack:pack-a:card:card-a";
  assert.equal(catalog.findIdea(id)?.title, "Original idea from pack-a");
  assert.equal(
    catalog.findStory("pack:pack-a:story:story-a")?.id,
    "pack:pack-a:story:story-a",
  );
  assert.deepEqual(catalog.storyForIdea(id)?.ideaIds, [id]);
  assert.equal(catalog.checkForIdea(id)?.id, "pack:pack-a:check:check-a");
  assert.equal(catalog.checkForIdea(id)?.ideaId, id);
  const current = catalog.resolveCard(id);
  assert.equal(current.status, "available");
  if (current.status !== "available") assert.fail("expected installed card");
  assert.equal(current.reference.identity.packId, "pack-a");
  assert.equal(current.reference.identity.itemId, "card-a");
  assert.equal(current.idea.id, id);
  assert.equal(catalog.cardContext(id)?.language, "es");
  assert.deepEqual(catalog.cardContext(id)?.attribution, {
    label: "Original test author",
    url: "https://example.org/author",
  });
});

test("two installed releases cannot claim one pack ID even when every local item ID differs", async () => {
  const first = await openPack();
  let secondInput = packInput("pack-a", "2.0.0");
  secondInput = withPayload(
    secondInput,
    secondInput.payloadText
      .replaceAll('"card-a"', '"card-b"')
      .replaceAll('"story-a"', '"story-b"')
      .replaceAll('"check-a"', '"check-b"'),
  );
  secondInput.revisions = secondInput.revisions.map((row) => ({
    ...row,
    itemId: row.itemId.replace("-a", "-b"),
  }));
  const second = await openPack(secondInput);
  await assert.rejects(
    openDynamicCatalog(
      { packs: [first, second], history: [], retainedIndex: [] },
      sha256,
    ),
    /duplicate-pack/,
  );
});

test("a missing installed item differs from an absent pack and invalid IDs stay safe", async () => {
  const catalog = await openDynamicCatalog(
    { packs: [await openPack()], history: [], retainedIndex: [] },
    sha256,
  );
  assert.deepEqual(catalog.resolveCard("pack:pack-b:card:card-a"), {
    status: "not-installed",
  });
  assert.deepEqual(catalog.resolveCard("pack:pack-a:card:unknown"), {
    status: "missing-item",
  });
  for (const id of [
    "not:a:real:id",
    "pack:pack-a:check:check-a",
    "personal-writing",
    "__proto__",
    "pack:noodlepip-starter:card:leave-a-door-open",
  ])
    assert.deepEqual(catalog.resolveCard(id), { status: "missing-item" });
});

test("only a currently installed explicit tombstone yields an authoritative retired state", async () => {
  const input = packInput();
  input.tombstones.push({
    kind: "card",
    itemId: "old-card",
    title: "An earlier title",
    reason: "The example has been replaced.",
    retirementRevision: 2,
    replacement: "pack:pack-a:card:card-a",
  });
  const pack = await openPack(input);
  const catalog = await openDynamicCatalog(
    { packs: [pack], history: [], retainedIndex: [] },
    sha256,
  );
  assert.deepEqual(catalog.resolveCard("pack:pack-a:card:old-card"), {
    status: "retired",
    tombstone: input.tombstones[0],
    packId: "pack-a",
    packTitle: "Pack pack-a",
  });
  assert.equal(catalog.findIdea("pack:pack-a:card:old-card"), undefined);
  const absent = await openDynamicCatalog(
    { packs: [], history: [], retainedIndex: [] },
    sha256,
  );
  assert.deepEqual(absent.resolveCard("pack:pack-a:card:old-card"), {
    status: "not-installed",
  });
});

test("an unknown saved association never substitutes the available current text", async () => {
  const catalog = await openDynamicCatalog(
    { packs: [], history: [], retainedIndex: [] },
    sha256,
  );
  assert.deepEqual(catalog.resolveCard("leave-a-door-open", null), {
    status: "missing-revision",
  });
  assert.equal(catalog.resolveCard("leave-a-door-open").status, "available");
});

test("an exact historical reference reads its verified old card instead of current labels or prose", async () => {
  const old = await openPack();
  const history = await createEditorialContent(
    old.payload,
    old.manifest.packId,
    old.revisions,
    sha256,
  );
  const prior = history.find(({ identity }) => identity.kind === "card")!;
  let nextInput = packInput("pack-a", "2.0.0");
  nextInput = withPayload(
    nextInput,
    nextInput.payloadText
      .replace("Original idea from pack-a", "Corrected current title")
      .replace(
        "An original example about changing a small variable.",
        "A corrected current body.",
      ),
  );
  nextInput.revisions = nextInput.revisions.map((row) =>
    row.kind === "card" ? { ...row, revision: 2 } : row,
  );
  const catalog = await openDynamicCatalog(
    { packs: [await openPack(nextInput)], history, retainedIndex: [] },
    sha256,
  );
  const id = "pack:pack-a:card:card-a";
  assert.equal(catalog.findIdea(id)?.title, "Corrected current title");
  const original = catalog.resolveCard(id, {
    revision: prior.revision,
    digest: prior.digest,
  });
  assert.equal(original.status, "available");
  if (original.status !== "available") assert.fail("expected historical text");
  assert.equal(original.idea.title, "Original idea from pack-a");
  assert.equal(
    original.idea.body,
    "An original example about changing a small variable.",
  );
  assert.equal(original.idea.id, id);
  assert.equal(original.reference.digest, prior.digest);
});

test("callers cannot mutate returned catalog arrays, item fields, choices or attribution", async () => {
  const catalog = await openDynamicCatalog(
    { packs: [await openPack()], history: [], retainedIndex: [] },
    sha256,
  );
  const id = "pack:pack-a:card:card-a";
  for (const value of [
    catalog,
    catalog.ideas,
    catalog.stories,
    catalog.checks,
    catalog.findIdea(id),
    catalog.storyForIdea(id)?.ideaIds,
    catalog.checkForIdea(id)?.options,
    catalog.cardContext(id),
    catalog.cardContext(id)?.attribution,
    catalog.resolveCard(id),
  ])
    assert.equal(Object.isFrozen(value), true);
});

test("snapshotting caller metadata does not execute accessor code", async () => {
  let hits = 0;
  const input = { packs: [], history: [], retainedIndex: [] };
  Object.defineProperty(input, "packs", {
    enumerable: true,
    get() {
      hits += 1;
      return [];
    },
  });
  await assert.rejects(openDynamicCatalog(input, sha256), /invalid-input/);
  assert.equal(hits, 0);
});

test("installed input cannot claim the reserved bundled pack namespace", async () => {
  const pack = await openPack();
  const claimed = {
    ...pack,
    manifest: { ...pack.manifest, packId: "noodlepip-starter" },
  };
  await assert.rejects(
    openDynamicCatalog(
      { packs: [claimed], history: [], retainedIndex: [] },
      sha256,
    ),
    /reserved-pack/,
  );
});

test("equal local IDs in two original packs remain separate without version-based collision selection", async () => {
  const a = await openPack(packInput("pack-a", "1.0.0"));
  const b = await openPack(packInput("pack-b", "9.0.0"));
  const catalog = await openDynamicCatalog(
    { packs: [a, b], history: [], retainedIndex: [] },
    sha256,
  );
  assert.equal(
    catalog.findIdea("pack:pack-a:card:card-a")?.title,
    "Original idea from pack-a",
  );
  assert.equal(
    catalog.findIdea("pack:pack-b:card:card-a")?.title,
    "Original idea from pack-b",
  );
  assert.equal(
    catalog.storyForIdea("pack:pack-b:card:card-a")?.id,
    "pack:pack-b:story:story-a",
  );
  assert.equal(catalog.findIdea("card-a"), undefined);
});

test("missing revision bytes, digest mismatch and retained proof alone never return current text", async () => {
  const catalog = await openDynamicCatalog(
    { packs: [await openPack()], history: [], retainedIndex: [] },
    sha256,
  );
  const id = "pack:pack-a:card:card-a";
  assert.deepEqual(
    catalog.resolveCard(id, { revision: 2, digest: "a".repeat(64) }),
    { status: "missing-revision" },
  );
  assert.deepEqual(
    catalog.resolveCard(id, { revision: 1, digest: "a".repeat(64) }),
    { status: "missing-revision" },
  );
  assert.deepEqual(
    catalog.resolveCard(id, { revision: 0, digest: "a".repeat(64) }),
    { status: "missing-revision" },
  );
  const proof = {
    identity: { packId: "pack-a", kind: "card" as const, itemId: "card-a" },
    revision: 7,
    digest: "b".repeat(64),
  };
  const removed = await openDynamicCatalog(
    { packs: [], history: [], retainedIndex: [proof] },
    sha256,
  );
  assert.deepEqual(
    removed.resolveCard(id, { revision: 7, digest: proof.digest }),
    { status: "missing-revision" },
  );
  assert.deepEqual(removed.resolveCard(id), { status: "not-installed" });
});

test("conflicting bytes or retained digests for a known item revision reject the entire snapshot", async () => {
  const pack = await openPack();
  const changed = {
    ...pack.payload,
    cards: [
      {
        ...pack.payload.cards[0],
        body: "Different bytes under the same revision.",
      },
    ],
  };
  const history = await createEditorialContent(
    changed,
    pack.manifest.packId,
    pack.revisions,
    sha256,
  );
  await assert.rejects(
    openDynamicCatalog({ packs: [pack], history, retainedIndex: [] }, sha256),
    /identity-conflict/,
  );
  const old = await createEditorialContent(
    pack.payload,
    pack.manifest.packId,
    pack.revisions,
    sha256,
  );
  const item = old.find(({ identity }) => identity.kind === "card")!;
  await assert.rejects(
    openDynamicCatalog(
      {
        packs: [pack],
        history: [],
        retainedIndex: [
          {
            identity: item.identity,
            revision: item.revision,
            digest: "a".repeat(64),
          },
        ],
      },
      sha256,
    ),
    /identity-conflict/,
  );
});

test("a valid hash of arbitrary historical JSON is insufficient without shared card-shape validation", async () => {
  const pack = await openPack();
  const entries = await createEditorialContent(
    pack.payload,
    pack.manifest.packId,
    pack.revisions,
    sha256,
  );
  const card = entries.find(({ identity }) => identity.kind === "card")!;
  const editorial = JSON.parse(card.text);
  editorial.card.topic = "not-a-real-topic";
  const invalid = await sealEditorialRevision(
    { identity: card.identity, revision: 1, editorial },
    sha256,
  );
  await assert.rejects(
    openDynamicCatalog(
      { packs: [], history: [invalid], retainedIndex: [] },
      sha256,
    ),
    /cards\[0\]\.topic/,
  );
});

test("caller mutation from the first digest cannot change later pack content, lists or attribution", async () => {
  const mutable: PackFile = JSON.parse(JSON.stringify(await openPack()));
  const history: EditorialRevision[] = [];
  const retainedIndex: EditorialReference[] = [];
  const input = { packs: [mutable], history, retainedIndex };
  let mutated = false;
  const catalog = await openDynamicCatalog(input, async (bytes) => {
    if (!mutated) {
      mutated = true;
      Reflect.set(mutable.payload.cards[0], "title", "Changed during hashing");
      Reflect.set(mutable.attribution, "label", "Changed attribution");
      input.packs.length = 0;
      retainedIndex.push({
        identity: { packId: "pack-a", kind: "card", itemId: "card-a" },
        revision: 1,
        digest: "a".repeat(64),
      });
    }
    await Promise.resolve();
    return sha256(bytes);
  });
  assert.equal(
    catalog.findIdea("pack:pack-a:card:card-a")?.title,
    "Original idea from pack-a",
  );
  assert.equal(
    catalog.cardContext("pack:pack-a:card:card-a")?.attribution.label,
    "Original test author",
  );
  assert.equal(mutable.payload.cards[0].title, "Changed during hashing");
  assert.equal(input.packs.length, 0);
});

test("catalog opening enforces the shared eight-revision and eight-MiB historical budgets", async () => {
  const retainedIndex = Array.from({ length: 9 }, (_, index) => ({
    identity: { packId: "pack-a", kind: "card" as const, itemId: "card-a" },
    revision: index + 1,
    digest: "a".repeat(64),
  }));
  await assert.rejects(
    openDynamicCatalog({ packs: [], history: [], retainedIndex }, sha256),
    /revision-limit/,
  );
  const excessive = await sealEditorialRevision(
    {
      identity: { packId: "pack-a", kind: "story", itemId: "large-story" },
      revision: 1,
      editorial: { body: "x".repeat(8 * 1024 * 1024) },
    },
    sha256,
  );
  await assert.rejects(
    openDynamicCatalog(
      { packs: [], history: [excessive], retainedIndex: [] },
      sha256,
    ),
    /byte-limit/,
  );
});

test("verified historical tombstones coexist with old prose but can never resolve as prose", async () => {
  let originalInput = packInput();
  originalInput = withPayload(
    originalInput,
    originalInput.payloadText.replaceAll('"card-a"', '"old-card"'),
  );
  originalInput.revisions = originalInput.revisions.map((row) =>
    row.kind === "card" ? { ...row, itemId: "old-card" } : row,
  );
  const original = await openPack(originalInput);
  const oldEntries = await createEditorialContent(
    original.payload,
    original.manifest.packId,
    original.revisions,
    sha256,
  );
  const prose = oldEntries.find(({ identity }) => identity.kind === "card")!;
  const priorTombstone: PackTombstone = {
    kind: "card",
    itemId: "old-card",
    title: "Original idea from pack-a",
    reason: "An earlier retirement reason.",
    retirementRevision: 2,
    replacement: "pack:pack-a:card:card-a",
  };
  const prior = await sealEditorialRevision(
    {
      identity: prose.identity,
      revision: 2,
      editorial: { tombstone: priorTombstone },
    },
    sha256,
  );
  const nextInput = packInput("pack-a", "3.0.0");
  nextInput.tombstones.push({
    ...priorTombstone,
    reason: "The retirement explanation is now clearer.",
    retirementRevision: 3,
  });
  const latest = await sealEditorialRevision(
    {
      identity: prose.identity,
      revision: 3,
      editorial: { tombstone: nextInput.tombstones[0] },
    },
    sha256,
  );
  const catalog = await openDynamicCatalog(
    {
      packs: [await openPack(nextInput)],
      history: [prose, prior],
      retainedIndex: [prose, prior, latest].map(
        ({ identity, revision, digest }) => ({ identity, revision, digest }),
      ),
    },
    sha256,
  );
  const id = "pack:pack-a:card:old-card";
  assert.deepEqual(catalog.resolveCard(id), {
    status: "retired",
    tombstone: nextInput.tombstones[0],
    packId: "pack-a",
    packTitle: "Pack pack-a",
  });
  const historical = catalog.resolveCard(id, {
    revision: 1,
    digest: prose.digest,
  });
  assert.equal(historical.status, "available");
  if (historical.status !== "available") assert.fail("expected original prose");
  assert.equal(historical.idea.title, "Original idea from pack-a");
  assert.equal(
    historical.idea.body,
    "An original example about changing a small variable.",
  );
  assert.deepEqual(
    catalog.resolveCard(id, { revision: 2, digest: prior.digest }),
    { status: "missing-revision" },
  );
  assert.deepEqual(
    catalog.resolveCard(id, { revision: 3, digest: latest.digest }),
    { status: "missing-revision" },
  );
});

test("only complete tombstones matching their sealed identity and revision bypass prose validation", async () => {
  const identity = {
    packId: "pack-a",
    kind: "card" as const,
    itemId: "old-card",
  };
  const tombstone: PackTombstone = {
    kind: "card",
    itemId: "old-card",
    title: "An original title",
    reason: "A clear retirement reason.",
    retirementRevision: 2,
    replacement: null,
  };
  const missingReplacement = Object.fromEntries(
    Object.entries(tombstone).filter(([key]) => key !== "replacement"),
  );
  const malformed: unknown[] = [
    { tombstone, extra: "not allowed" },
    { tombstone: [] },
    { tombstone: missingReplacement },
    ...[
      { kind: "story" },
      { itemId: "different-card" },
      { retirementRevision: 3 },
      { retirementRevision: "2" },
      { title: "" },
      { title: "x".repeat(121) },
      { title: "Two\nlines" },
      { title: 42 },
      { reason: "" },
      { reason: "x".repeat(1001) },
      { reason: "A control \u0001 character" },
      { replacement: "bare-card" },
      { replacement: "pack:pack-b:check:replacement" },
      { replacement: "pack:noodlepip-starter:card:replacement" },
      { replacement: "pack:Pack-b:card:replacement" },
      { replacement: 42 },
      { extra: "not allowed" },
    ].map((change) => ({ tombstone: { ...tombstone, ...change } })),
  ];
  for (const editorial of malformed) {
    const sealed = await sealEditorialRevision(
      { identity, revision: 2, editorial },
      sha256,
    );
    await assert.rejects(
      openDynamicCatalog(
        {
          packs: [],
          history: [sealed],
          retainedIndex: [{ identity, revision: 2, digest: sealed.digest }],
        },
        sha256,
      ),
      /invalid-history/,
    );
  }
  const valid = await sealEditorialRevision(
    { identity, revision: 2, editorial: { tombstone } },
    sha256,
  );
  const catalog = await openDynamicCatalog(
    {
      packs: [],
      history: [valid],
      retainedIndex: [{ identity, revision: 2, digest: valid.digest }],
    },
    sha256,
  );
  assert.deepEqual(
    catalog.resolveCard("pack:pack-a:card:old-card", {
      revision: 2,
      digest: valid.digest,
    }),
    { status: "missing-revision" },
  );
});
