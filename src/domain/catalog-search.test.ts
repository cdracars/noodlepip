import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeSearch, searchCatalog } from "./catalog-search.ts";
import { emptyLibrary, toggleSaved, markRead } from "./library.ts";

test("search normalizes accents, case and repeated whitespace", () => {
  assert.equal(normalizeSearch("  CAFÉ\n  DéJÀ  vu "), "cafe deja vu");
});

test("personal writing remains private metadata and title relevance outranks incidental body text", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    {
      id: "personal-second",
      originId: "origin-second",
      title: "Another note",
      body: "A café example",
      topic: "Learning",
      prompt: "Why?",
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: "personal-first",
      originId: "origin-first",
      title: "Café note",
      body: "A different example",
      topic: "Learning",
      prompt: "Why?",
      createdAt: 1,
      updatedAt: 1,
    },
  ];
  const result = searchCatalog(library, { query: "cafe", kind: "personal" });
  assert.deepEqual(
    result.ideas.map((match) => match.idea.id),
    ["personal-first", "personal-second"],
  );
  assert.equal(result.ideas[0].story, undefined);
  assert.deepEqual(result.ideas[0].matchedIn, ["title"]);
  assert.deepEqual(result.ideas[1].matchedIn, ["body"]);
  assert.deepEqual(result.stories, []);
});

test("hidden topics stay out by default and can be explicitly included", () => {
  const library = emptyLibrary();
  library.preferences.hiddenTopics = ["Science"];
  assert.equal(
    searchCatalog(library, { query: "Darwin", topic: "Science" }).ideas.length,
    0,
  );
  assert.ok(
    searchCatalog(library, {
      query: "Darwin",
      topic: "Science",
      includeHidden: true,
    }).ideas.length >= 5,
  );
});

test("title and reading-length sorts are stable and measure actual body text", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    {
      id: "personal-zebra",
      originId: "origin-zebra",
      title: "Zebra",
      body: "One two three",
      topic: "Learning",
      prompt: "Why?",
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: "personal-acorn",
      originId: "origin-acorn",
      title: "Acorn",
      body: "One two three four five six",
      topic: "Learning",
      prompt: "Why?",
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: "personal-mango",
      originId: "origin-mango",
      title: "Mango",
      body: "One",
      topic: "Learning",
      prompt: "Why?",
      createdAt: 1,
      updatedAt: 1,
    },
  ];
  assert.deepEqual(
    searchCatalog(library, { kind: "personal", sort: "title" }).ideas.map(
      (match) => match.idea.title,
    ),
    ["Acorn", "Mango", "Zebra"],
  );
  const shortest = searchCatalog(library, {
    kind: "personal",
    sort: "shortest",
  }).ideas;
  assert.deepEqual(
    shortest.map((match) => [match.idea.title, match.words]),
    [
      ["Mango", 1],
      ["Zebra", 3],
      ["Acorn", 6],
    ],
  );
  assert.deepEqual(
    searchCatalog(library, { sort: "shortest" }),
    searchCatalog(library, { sort: "shortest" }),
  );
});

test("kind, topic, saved, learned and companion filters combine without changing learning", () => {
  let library = toggleSaved(
    emptyLibrary(),
    "discovery-darwin-natural-selection",
    "pocket",
  );
  library = markRead(library, "discovery-darwin-natural-selection");
  const before = structuredClone(library);
  const results = searchCatalog(library, {
    kind: "book",
    topic: "Science",
    savedOnly: true,
    learning: "learned",
    availability: "try",
  });
  assert.deepEqual(
    results.ideas.map((match) => match.idea.id),
    ["discovery-darwin-natural-selection"],
  );
  assert.equal(
    results.stories[0].matchedCard?.id,
    "discovery-darwin-natural-selection",
  );
  assert.deepEqual(
    searchCatalog(library, { kind: "article", savedOnly: true }).ideas,
    [],
  );
  assert.deepEqual(
    searchCatalog(library, { learning: "unlearned", savedOnly: true }).ideas,
    [],
  );
  assert.deepEqual(library, before);
});

test("source author and body searches identify distinct match reasons and exact ideas", () => {
  const author = searchCatalog(emptyLibrary(), {
    query: "  CHÁRLES   DARWIN ",
  });
  assert.ok(author.ideas.length >= 5);
  assert.ok(author.ideas.every((match) => match.matchedIn.includes("author")));
  const body = searchCatalog(emptyLibrary(), { query: "48.25" });
  assert.deepEqual(
    body.ideas.map((match) => match.idea.id),
    ["discovery-nasa-webb-gold-beryllium"],
  );
  assert.ok(body.ideas[0].matchedIn.includes("body"));
  assert.equal(
    body.stories[0].matchedCard?.id,
    "discovery-nasa-webb-gold-beryllium",
  );
});
