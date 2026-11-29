import assert from "node:assert/strict";
import test from "node:test";
import { searchCatalog } from "./catalog-search.ts";
import { emptyLibrary } from "./library.ts";
import { savePersonalIdea } from "./personal-ideas.ts";

test("length bands include private cards shorter and longer than the bundled range", () => {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "A tiny note",
      topic: "Learning",
      body: "Two words.",
      prompt: "What matters?",
    },
    "personal-short-edge",
    1000,
    null,
  );
  library = savePersonalIdea(
    library,
    {
      title: "A long note",
      topic: "Learning",
      body: "word ".repeat(900).trim(),
      prompt: "What matters?",
    },
    "personal-long-edge",
    1001,
    null,
  );
  assert.deepEqual(
    searchCatalog(library, { kind: "personal", length: "short" }).ideas.map(
      (entry) => entry.idea.id,
    ),
    ["personal-short-edge"],
  );
  assert.deepEqual(
    searchCatalog(library, { kind: "personal", length: "long" }).ideas.map(
      (entry) => entry.idea.id,
    ),
    ["personal-long-edge"],
  );
});

test("constrained story results always enter a card that survives length and exclusion filters", () => {
  for (const options of [
    { length: "long" as const },
    { query: '-title:"How pigeon breeders proved traits can diverge"' },
  ]) {
    const result = searchCatalog(emptyLibrary(), options);
    const matches = new Set(result.ideas.map((entry) => entry.idea.id));
    for (const shelf of result.stories) {
      assert.ok(
        shelf.matchedCard,
        `Filtered story ${shelf.story.id} needs an exact matching entry card`,
      );
      assert.ok(matches.has(shelf.matchedCard.id));
    }
  }
});
