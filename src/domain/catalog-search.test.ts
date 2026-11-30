import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardLengthBands,
  groupMatchesBySource,
  normalizeSearch,
  searchCatalog,
  suggestCatalogSpelling,
} from "./catalog-search.ts";
import { emptyLibrary, toggleSaved, markRead } from "./library.ts";
import type { PersonalIdea } from "./personal-ideas.ts";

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
      sourceAttachment: null,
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
      sourceAttachment: null,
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
      sourceAttachment: null,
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
      sourceAttachment: null,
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
      sourceAttachment: null,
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

function personalCard(id: string, title: string, body: string): PersonalIdea {
  return {
    id,
    originId: `origin-${id}`,
    title,
    body,
    topic: "Learning",
    prompt: "Why?",
    createdAt: 1,
    updatedAt: 1,
      sourceAttachment: null,
  };
}

test("a quoted phrase requires contiguous words in one field", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard(
      "personal-contiguous",
      "Field notes",
      "Natural selection favours traits",
    ),
    personalCard(
      "personal-separated",
      "Other notes",
      "Selection of natural traits",
    ),
  ];
  assert.deepEqual(
    searchCatalog(library, {
      query: '"natural selection"',
      kind: "personal",
    }).ideas.map((match) => match.idea.id),
    ["personal-contiguous"],
  );
});

test("an unclosed quote returns a recoverable syntax error without changing the library", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard(
      "personal-contiguous",
      "Field notes",
      "Natural selection favours traits",
    ),
  ];
  const before = structuredClone(library);
  const query = '"natural selection';
  const result = searchCatalog(library, { query, kind: "personal" });
  assert.equal(result.syntaxError?.code, "unclosed-quote");
  assert.match(result.syntaxError?.message ?? "", /closing quotation mark/u);
  assert.deepEqual(result.ideas, []);
  assert.deepEqual(result.stories, []);
  assert.equal(query, '"natural selection');
  assert.deepEqual(library, before);
});

test("a leading minus removes a normalized term while positive terms stay required", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard("personal-green", "Tea notes", "Green tea with mint"),
    personalCard("personal-black", "Tea notes", "Black tea with milk"),
    personalCard("personal-coffee", "Coffee notes", "Coffee with milk"),
  ];
  assert.deepEqual(
    searchCatalog(library, { query: "TEA -MÍNT", kind: "personal" }).ideas.map(
      (match) => match.idea.id,
    ),
    ["personal-black"],
  );
});

test("an author prefix never matches body text and reports only the author reason", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard("personal-body", "Finches", "Darwin wrote about finches"),
  ];
  assert.equal(
    searchCatalog(library, { query: "author:darwin", kind: "personal" }).ideas
      .length,
    0,
  );
  assert.equal(
    searchCatalog(library, { query: "darwin", kind: "personal" }).ideas.length,
    1,
  );
  const quoted = searchCatalog(emptyLibrary(), {
    query: 'author:"charles darwin"',
  });
  assert.ok(quoted.ideas.length >= 5);
  assert.ok(
    quoted.ideas.every(
      (match) =>
        match.matchedIn.length === 1 && match.matchedIn[0] === "author",
    ),
  );
});

test("an unknown prefix stays literal text and a source prefix ignores personal writing", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard("personal-isbn", "Reading list", "Reference isbn:123 here"),
  ];
  const literal = searchCatalog(library, {
    query: "isbn:123",
    kind: "personal",
  });
  assert.deepEqual(
    literal.ideas.map((match) => match.idea.id),
    ["personal-isbn"],
  );
  assert.deepEqual(literal.ideas[0].matchedIn, ["body"]);
  assert.equal(
    searchCatalog(library, { query: "source:isbn", kind: "personal" }).ideas
      .length,
    0,
  );
});

test("short, medium and long length bands partition the catalog cards", () => {
  const all = searchCatalog(emptyLibrary()).ideas.length;
  const counts = (["short", "medium", "long"] as const).map(
    (length) => searchCatalog(emptyLibrary(), { length }).ideas.length,
  );
  assert.equal(
    counts.reduce((sum, count) => sum + count, 0),
    all,
  );
  assert.ok(counts.every((count) => count > 0));
});

test("a length band combines with topic, its visible ranges do not overlap, and clear restores the set", () => {
  const library = emptyLibrary();
  const unfiltered = searchCatalog(library, { topic: "Science" }).ideas;
  for (const range of cardLengthBands) {
    assert.deepEqual(
      searchCatalog(library, {
        topic: "Science",
        length: range.band,
      }).ideas.map((match) => match.idea.id),
      unfiltered
        .filter((match) => match.words >= range.min && match.words <= range.max)
        .map((match) => match.idea.id),
    );
  }
  assert.equal(
    searchCatalog(library, { topic: "Science", length: "all" }).ideas.length,
    unfiltered.length,
  );
  assert.deepEqual(
    cardLengthBands.map((range) => range.label),
    ["Short · 1–87 words", "Medium · 88–92 words", "Long · 93+ words"],
  );
  for (let index = 1; index < cardLengthBands.length; index += 1)
    assert.equal(
      cardLengthBands[index].min,
      cardLengthBands[index - 1].max + 1,
    );
});

test("a field exclusion removes only matches in that field and its description names the field", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard("personal-body", "Finches", "Darwin wrote about finches"),
    personalCard("personal-plain", "Beetles", "Beetles collect quietly"),
  ];
  const result = searchCatalog(library, {
    query: "-author:darwin",
    kind: "personal",
  });
  assert.deepEqual(
    result.ideas.map((match) => match.idea.id),
    ["personal-plain", "personal-body"],
  );
  assert.match(result.description ?? "", /without “darwin” in author/u);
});

test("a title prefix searches only the card title and reports that field", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard("personal-title", "Tea notes", "Coffee beans"),
    personalCard("personal-body", "Coffee notes", "Tea with milk"),
  ];
  const result = searchCatalog(library, {
    query: "title:tea",
    kind: "personal",
  });
  assert.deepEqual(
    result.ideas.map((match) => match.idea.id),
    ["personal-title"],
  );
  assert.deepEqual(result.ideas[0].matchedIn, ["title"]);
});

test("an exclusion-only query stays bounded to eligible ideas and says what it excludes", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard("personal-green", "Tea notes", "Green tea with mint"),
    personalCard("personal-coffee", "Coffee notes", "Coffee with milk"),
  ];
  library.preferences.hiddenTopics = ["Science"];
  const result = searchCatalog(library, { query: "-milk", kind: "personal" });
  assert.deepEqual(
    result.ideas.map((match) => match.idea.id),
    ["personal-green"],
  );
  assert.deepEqual(result.ideas[0].matchedIn, []);
  assert.match(result.description ?? "", /without “milk”/u);
  assert.equal(
    searchCatalog(library, { query: "-zzzz-not-in-catalog" }).ideas.some(
      (match) => match.idea.topic === "Science",
    ),
    false,
  );
});

test("a body match extracts a coherent sentence excerpt and highlights the matched words without HTML", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard(
      "personal-finches",
      "Field notes",
      "Early observation in the islands. Darwin observed diverse finches on Galapagos. Further notes followed later.",
    ),
  ];
  const result = searchCatalog(library, {
    query: "diverse finches",
    kind: "personal",
  });
  assert.equal(result.ideas.length, 1);
  const match = result.ideas[0];
  assert.ok(match.excerpt);
  if (!match.excerpt) throw new Error("expected excerpt");
  assert.equal(
    match.excerpt.text,
    "Darwin observed diverse finches on Galapagos.",
  );
  assert.equal(match.excerpt.match, "diverse finches");
  assert.equal(match.excerpt.prefix, "Darwin observed ");
  assert.equal(match.excerpt.suffix, " on Galapagos.");
  assert.equal(
    match.excerpt.prefix + match.excerpt.match + match.excerpt.suffix,
    match.excerpt.text,
  );
  assert.doesNotMatch(match.excerpt.text, /<[^>]+>/);
});

test("grouped mode includes each matched idea once under its true source and separates personal ideas", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard(
      "personal-my-note",
      "My reflection",
      "Observations on evolution",
    ),
  ];
  const results = searchCatalog(library, { query: "evolution" });
  assert.ok(results.ideas.length >= 2);
  const groups = groupMatchesBySource(results.ideas);

  // Each matched idea must appear exactly once across all groups
  const allGroupedIdeaIds = groups.flatMap((g) =>
    g.ideas.map((m) => m.idea.id),
  );
  assert.deepEqual(
    allGroupedIdeaIds.sort(),
    results.ideas.map((m) => m.idea.id).sort(),
  );
  assert.equal(new Set(allGroupedIdeaIds).size, allGroupedIdeaIds.length);

  // Separate personal ideas
  const personalGroup = groups.find((g) => g.isPersonal);
  assert.ok(personalGroup);
  if (!personalGroup) throw new Error("expected personal group");
  assert.equal(personalGroup.sourceId, "personal");
  assert.deepEqual(
    personalGroup.ideas.map((m) => m.idea.id),
    ["personal-my-note"],
  );

  // Story sources have their true story title and author
  const storyGroups = groups.filter((g) => !g.isPersonal);
  assert.ok(storyGroups.length >= 1);
  for (const group of storyGroups) {
    assert.ok(group.sourceTitle);
    assert.ok(group.story);
    assert.ok(group.ideas.every((m) => m.story?.id === group.sourceId));
  }
});

test("spelling suggestions offer nearby bundled topics or titles on empty results and omit unrelated queries", () => {
  const library = emptyLibrary();

  // Typo of a bundled topic
  const topicResult = searchCatalog(library, { query: "sciense" });
  assert.equal(topicResult.ideas.length, 0);
  assert.ok(topicResult.suggestions && topicResult.suggestions.length > 0);
  if (!topicResult.suggestions) throw new Error("expected suggestions");
  assert.ok(topicResult.suggestions.includes("Science"));
  assert.ok(topicResult.suggestions.length <= 3);

  // Directly via rule helper
  const suggestions = suggestCatalogSpelling("sciense");
  assert.ok(suggestions.includes("Science"));
  assert.ok(suggestions.length <= 3);

  // Unrelated gibberish has empty suggestions (useful no-suggestion state)
  const unrelatedResult = searchCatalog(library, {
    query: "zzzz-unrelated-no-results-987",
  });
  assert.equal(unrelatedResult.ideas.length, 0);
  assert.deepEqual(unrelatedResult.suggestions, []);
  assert.deepEqual(suggestCatalogSpelling("zzzz-unrelated-no-results-987"), []);
});

test("normalized body excerpts preserve source offsets through whitespace, combining marks and compatibility letters", () => {
  for (const [body, query] of [
    ["Hello          world.", '"hello world"'],
    [
      "cafe\u0301 ".repeat(6).trim() + ".",
      '"' + "cafe ".repeat(6).trim() + '"',
    ],
    [
      "\u{1d421}\u{1d41e}\u{1d425}\u{1d425}\u{1d428}".repeat(2) + ".",
      "hellohello",
    ],
  ]) {
    const library = emptyLibrary();
    library.personalIdeas = [
      personalCard("personal-normalized", "Notes", body),
    ];
    const result = searchCatalog(library, { query, kind: "personal" });
    assert.equal(result.ideas.length, 1);
    const excerpt = result.ideas[0].excerpt;
    assert(excerpt, `Missing excerpt for ${query}`);
    assert.equal(
      normalizeSearch(excerpt.match),
      normalizeSearch(query.replaceAll('"', "")),
    );
    assert(body.includes(excerpt.match));
  }
});

test("a punctuation-free long body yields bounded source context without broken surrogates", () => {
  const library = emptyLibrary();
  const body = "\u{1f33f}".repeat(1200) + " target " + "tail ".repeat(300);
  library.personalIdeas = [personalCard("personal-long", "Long notes", body)];
  const excerpt = searchCatalog(library, { query: "target", kind: "personal" })
    .ideas[0].excerpt!;
  assert(excerpt.text.length <= 282);
  assert.equal(excerpt.match, "target");
  assert.equal(excerpt.prefix + excerpt.match + excerpt.suffix, excerpt.text);
  assert.equal(excerpt.text.isWellFormed(), true);
  assert(excerpt.text.startsWith("\u2026"));
});

test("spelling suggestions reject oversized input without changing the query", () => {
  const query = "x".repeat(50_000);
  const started = performance.now();
  assert.deepEqual(suggestCatalogSpelling(query), []);
  assert(
    performance.now() - started < 1000,
    "oversized paste must not start an unbounded edit-distance scan",
  );
  assert.deepEqual(suggestCatalogSpelling("s".repeat(257)), []);
  assert(suggestCatalogSpelling("sciense").includes("Science"));
  assert.equal(query.length, 50_000);
});

test("a compatibility glyph retains its combining mark when part of its normalized spelling matches", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    personalCard("personal-glyph", "Notes", "\ufb03\u0301 sample"),
  ];
  const excerpt = searchCatalog(library, { query: "f", kind: "personal" })
    .ideas[0].excerpt!;
  assert.equal(excerpt.match, "\ufb03\u0301");
});
