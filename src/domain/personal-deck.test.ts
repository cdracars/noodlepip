import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import {
  emptyLibrary,
  markRead,
  parseLibrary,
  newReview,
  maxLibraryCharacters,
} from "./library.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import { savePersonalIdea } from "./personal-ideas.ts";
import {
  createPersonalDeck,
  parsePersonalDeck,
  readPersonalDeck,
  serializePersonalDeck,
  personalDeckDeclaration,
  importPersonalDeck,
} from "./personal-deck.ts";

function writing() {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "Morning note",
      body: "My own explanation.",
      prompt: "What matters?",
      topic: "Learning",
      sourceAttachment: {
        url: "https://example.org/note",
        label: "Source note",
      },
    },
    "personal-morning",
    100,
    null,
  );
  library = savePersonalIdea(
    library,
    {
      title: "Evening note",
      body: "A second personal note.",
      prompt: "Where could I use it?",
      topic: "History",
    },
    "personal-evening",
    200,
    null,
  );
  return library;
}

test("export uses the deliberate selection order and includes only portable personal fields with no new license grant", () => {
  const library = markRead(writing(), "personal-morning");
  library.reviews[0].reflection = "Private reflection must never leave.";
  library.collections[0].description = "Private collection description";
  const before = JSON.stringify(library);
  const deck = createPersonalDeck(library, [
    "personal-evening",
    "personal-morning",
  ]);
  assert.deepEqual(deck, {
    format: "noodlepip.personal-deck",
    version: 1,
    rights: "no-new-license-grant",
    cards: [library.personalIdeas[1], library.personalIdeas[0]],
  });
  assert.equal(JSON.stringify(deck).includes("Private reflection"), false);
  assert.equal(JSON.stringify(deck).includes("Private collection"), false);
  assert.equal(JSON.stringify(library), before);
  deck.cards[1].sourceAttachment!.label = "Output edit";
  assert.equal(library.personalIdeas[0].sourceAttachment!.label, "Source note");
});

test("export requires one to one hundred distinct existing personal cards", () => {
  const library = writing();
  for (const ids of [
    [],
    ["personal-morning", "personal-morning"],
    ["attention-1"],
    ["personal-missing"],
    Array.from({ length: 101 }, (_, index) => `personal-${index}`),
  ]) {
    assert.throws(() => createPersonalDeck(library, ids));
  }
});

test("untrusted deck objects reject getters, unknown fields and malformed personal data without leaking input", () => {
  const deck = createPersonalDeck(writing(), ["personal-morning"]);
  assert.deepEqual(parsePersonalDeck(deck), deck);
  let getterCalls = 0;
  const getterCard = { ...deck.cards[0] };
  Object.defineProperty(getterCard, "body", {
    get() {
      getterCalls++;
      throw new Error("private-getter-secret");
    },
    enumerable: true,
  });
  for (const value of [
    { ...deck, secretField: "private-value" },
    { ...deck, rights: "MIT" },
    { ...deck, version: 2 },
    { ...deck, cards: [] },
    { ...deck, cards: [getterCard] },
    { ...deck, cards: [{ ...deck.cards[0], reflection: "private-value" }] },
    { ...deck, cards: [{ ...deck.cards[0], body: "x".repeat(6001) }] },
    { ...deck, cards: [{ ...deck.cards[0], topic: "invented" }] },
    {
      ...deck,
      cards: [
        {
          ...deck.cards[0],
          sourceAttachment: {
            get url() {
              getterCalls++;
              return "https://example.org/";
            },
          },
        },
      ],
    },
    new Proxy(
      {},
      {
        ownKeys() {
          throw new Error("private-proxy-secret");
        },
      },
    ),
  ]) {
    assert.throws(
      () => parsePersonalDeck(value),
      (error: unknown) =>
        error instanceof Error && !/private-|secretField/.test(error.message),
    );
  }
  assert.equal(getterCalls, 0);
});

test("the exact portable preview round-trips with the rights declaration and rejects oversized text or UTF-8 bytes", () => {
  const deck = createPersonalDeck(writing(), ["personal-morning"]);
  const text = serializePersonalDeck(deck);
  assert.equal(text, JSON.stringify(deck, null, 2));
  assert.deepEqual(readPersonalDeck(text), deck);
  assert.equal(
    personalDeckDeclaration,
    "No new license grant. The app's MIT license does not license this writing.",
  );
  assert.throws(() => readPersonalDeck(" ".repeat(2_000_001)));
  // Under the pasted-unit cap, but above the 2 MB UTF-8 boundary.
  assert.throws(
    () => readPersonalDeck(JSON.stringify({ ignored: "界".repeat(700_000) })),
    /2,000,000-byte/,
  );
  assert.throws(() => readPersonalDeck("{not JSON"));
});

test("import puts only the deck's cards in the chosen collection in file order, creates no learning and repeats without changes", () => {
  const unrelatedId = ideas[0].id;
  const current = markRead(emptyLibrary(), unrelatedId);
  current.reviews[0].reflection = "Retain my existing review.";
  current.collections.push({
    id: "notes",
    name: "Notes",
    description: "Private description",
    ideaIds: [unrelatedId],
  });
  const before = JSON.stringify(current);
  const deck = createPersonalDeck(writing(), [
    "personal-evening",
    "personal-morning",
  ]);
  const result = importPersonalDeck(current, deck, "notes");
  assert.deepEqual(result.ideaIds, ["personal-evening", "personal-morning"]);
  assert.equal(result.orderChanged, true);
  assert.deepEqual(result.library.collections[1].ideaIds, [
    unrelatedId,
    "personal-evening",
    "personal-morning",
  ]);
  assert.deepEqual(result.library.collections[0], current.collections[0]);
  assert.deepEqual(result.library.readIds, current.readIds);
  assert.deepEqual(result.library.reviews, current.reviews);
  assert.deepEqual(result.library.learningEvents, current.learningEvents);
  assert.equal(JSON.stringify(current), before);
  assert.doesNotThrow(() => parseLibrary(JSON.stringify(result.library)));
  const repeated = importPersonalDeck(result.library, deck, "notes");
  assert.equal(repeated.library, result.library);
  assert.equal(repeated.orderChanged, false);
  assert.throws(() => importPersonalDeck(current, deck, "missing-collection"));
});

test("object parsing also refuses a structurally valid deck beyond the portable UTF-8 byte budget", () => {
  const base = writing().personalIdeas[1];
  const cards = Array.from({ length: 100 }, (_, index) => ({
    ...base,
    id: `personal-wide-${index}`,
    originId: `personal-wide-${index}`,
    title: "界".repeat(120),
    body: "界".repeat(6000),
    prompt: "界".repeat(500),
  }));
  const deck = {
    format: "noodlepip.personal-deck",
    version: 1,
    rights: "no-new-license-grant",
    cards,
  };
  assert.ok(Buffer.byteLength(JSON.stringify(deck), "utf8") > 2_000_000);
  assert.throws(() => parsePersonalDeck(deck));
});

test("a changed version becomes a deterministic separate identity and never inherits the original's reflection or practice", () => {
  const current = markRead(writing(), "personal-morning");
  current.reviews[0].reflection = "Keep this with the original.";
  const deck = createPersonalDeck(current, ["personal-morning"]);
  deck.cards[0].body = "A separately edited version.";
  deck.cards[0].sourceAttachment = {
    url: "https://example.org/other",
    label: null,
  };
  deck.cards[0].updatedAt = 1000;
  const before = JSON.stringify(current);
  const first = importPersonalDeck(current, deck, "pocket");
  assert.deepEqual(first.ideaIds, ["personal-import-1"]);
  assert.equal(first.library.personalIdeas.length, 3);
  assert.equal(first.library.personalIdeas[2].originId, "personal-morning");
  assert.deepEqual(first.library.reviews, current.reviews);
  assert.deepEqual(first.library.readIds, current.readIds);
  assert.deepEqual(first.library.learningEvents, current.learningEvents);
  assert.equal(
    importPersonalDeck(first.library, deck, "pocket").library,
    first.library,
  );
  assert.deepEqual(importPersonalDeck(current, deck, "pocket"), first);
  assert.equal(JSON.stringify(current), before);
});

test("import moves existing deck references together in file order, preserving unrelated references", () => {
  const current = writing();
  current.collections[0].ideaIds = [
    "personal-morning",
    ideas[0].id,
    "personal-evening",
  ];
  const deck = createPersonalDeck(current, [
    "personal-evening",
    "personal-morning",
  ]);
  const imported = importPersonalDeck(current, deck, "pocket");
  assert.equal(imported.orderChanged, true);
  assert.deepEqual(imported.library.collections[0].ideaIds, [
    ideas[0].id,
    "personal-evening",
    "personal-morning",
  ]);
  assert.deepEqual(imported.library.personalIdeas, current.personalIdeas);
  assert.equal(
    importPersonalDeck(imported.library, deck, "pocket").orderChanged,
    false,
  );
});

test("an import beyond the personal-count or total-library budget rejects before any Store write", async () => {
  const template = writing().personalIdeas[1];
  const full = emptyLibrary();
  full.personalIdeas = Array.from({ length: 100 }, (_, index) => ({
    ...template,
    id: `personal-full-${index}`,
    originId: `personal-full-${index}`,
  }));
  const deck = createPersonalDeck(writing(), ["personal-morning"]);
  assert.throws(() => importPersonalDeck(full, deck, "pocket"), /100 personal/);

  const nearlyFull = emptyLibrary();
  nearlyFull.readIds = ideas.map((idea) => idea.id);
  nearlyFull.reviews = ideas.map((idea) => newReview(idea.id));
  const target = maxLibraryCharacters - 1000;
  for (const review of nearlyFull.reviews) {
    const remaining = target - JSON.stringify(nearlyFull).length;
    if (remaining <= 0) break;
    review.reflection = "x".repeat(Math.min(4000, remaining));
  }
  assert.equal(JSON.stringify(nearlyFull).length, target);
  const raw = JSON.stringify(parseLibrary(JSON.stringify(nearlyFull)));
  let writes = 0;
  const store = new LibraryStore({
    async getItem(key) {
      return key === storageKey ? raw : null;
    },
    async setItem() {
      writes++;
    },
  });
  await store.load();
  deck.cards[0].body = "x".repeat(6000);
  assert.throws(
    () => importPersonalDeck(store.getSnapshot().library, deck, "pocket"),
    /large|limit/,
  );
  await assert.rejects(
    store.update(
      (current) => importPersonalDeck(current, deck, "pocket").library,
    ),
    /large|limit/,
  );
  assert.equal(writes, 0);
  assert.equal(JSON.stringify(store.getSnapshot().library), raw);
});

test("a failed import write can retry the same detached preview, and repeated import performs no write", async () => {
  const current = writing();
  const deck = createPersonalDeck(current, ["personal-morning"]);
  deck.cards[0].body = "An incoming independent edit.";
  const bytes = new Map<string, string>([
    [storageKey, JSON.stringify(current)],
  ]);
  let fail = true;
  let writes = 0;
  const store = new LibraryStore({
    async getItem(key) {
      return bytes.get(key) ?? null;
    },
    async setItem(key, value) {
      writes++;
      if (fail && key === storageKey) throw new Error("Fixture write refused");
      bytes.set(key, value);
    },
  });
  await store.load();
  const before = JSON.stringify(store.getSnapshot().library);
  const apply = () =>
    store.update((state) => importPersonalDeck(state, deck, "pocket").library);
  await assert.rejects(apply(), /Fixture write refused/);
  assert.equal(JSON.stringify(store.getSnapshot().library), before);
  fail = false;
  await apply();
  assert.equal(store.getSnapshot().library.personalIdeas.length, 3);
  const successfulWrites = writes;
  await apply();
  assert.equal(writes, successfulWrites);
  assert.equal(store.getSnapshot().library.personalIdeas.length, 3);
});
