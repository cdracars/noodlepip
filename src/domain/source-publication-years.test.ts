import assert from "node:assert/strict";
import { test } from "node:test";
import { searchCatalog } from "./catalog-search.ts";
import { emptyLibrary, toggleSaved } from "./library.ts";

test("oldest source order uses represented publication years before unknown sources", () => {
  const result = searchCatalog(emptyLibrary(), { sort: "oldest" });
  assert.deepEqual(
    result.stories.slice(0, 4).map(({ story }) => story.id),
    [
      "story-release-c-emerson-independent-judgment",
      "story-release-c-bacon-four-idols",
      "story-release-c-james-pragmatic-decisions",
      "story-release-c-wallas-stages-of-thought",
    ],
  );
});

test("newest source order reverses dated works and keeps every unknown source last", () => {
  const result = searchCatalog(emptyLibrary(), { sort: "newest" });
  assert.deepEqual(
    result.stories.slice(0, 4).map(({ story }) => story.id),
    [
      "story-release-c-wallas-stages-of-thought",
      "story-release-c-james-pragmatic-decisions",
      "story-release-c-bacon-four-idols",
      "story-release-c-emerson-independent-judgment",
    ],
  );
  assert.ok(
    result.stories
      .slice(4)
      .every(({ story }) => story.publicationYear === undefined),
  );
  assert.equal(
    result.stories.find(
      ({ story }) =>
        story.id === "story-release-c-poincare-mathematical-discovery",
    )?.story.publicationYear,
    undefined,
  );
});

test("source year ties and unknowns use title then ID, including private writing", () => {
  const library = emptyLibrary();
  library.personalIdeas = [
    {
      id: "personal-z",
      originId: "origin-z",
      title: "A private note",
      body: "Private thought.",
      topic: "Learning",
      prompt: "Why?",
      createdAt: 1,
      updatedAt: 1,
      sourceAttachment: null,
    },
    {
      id: "personal-a",
      originId: "origin-a",
      title: "A private note",
      body: "Other thought.",
      topic: "Learning",
      prompt: "Why?",
      createdAt: 1,
      updatedAt: 1,
      sourceAttachment: null,
    },
  ];
  for (const sort of ["oldest", "newest"] as const) {
    const result = searchCatalog(library, { sort });
    assert.ok(
      result.ideas
        .slice(0, 20)
        .every(({ story }) => story?.publicationYear !== undefined),
    );
    assert.ok(
      result.ideas
        .slice(20)
        .every(({ story }) => story?.publicationYear === undefined),
    );
    assert.deepEqual(
      result.ideas
        .filter(({ idea }) => idea.id.startsWith("personal-"))
        .map(({ idea }) => idea.id),
      ["personal-a", "personal-z"],
    );
    assert.deepEqual(
      result.ideas
        .filter(({ story }) => story?.publicationYear === 1841)
        .map(({ idea }) => idea.title),
      [
        "A past opinion need not finish the conversation",
        "Consider independence alongside commitments",
        "Give your own observation a hearing",
        "Know what kind of claim you are reading",
        "Put a proposal beside its reputation",
      ],
    );
  }
});

test("publication sorting composes with saved, learned, kind and hidden topic filters without library writes", () => {
  const id = "discovery-c-bacon-tribe";
  const library = toggleSaved(emptyLibrary(), id, "pocket");
  library.readIds = [id];
  library.preferences.hiddenTopics = ["Learning"];
  const before = JSON.stringify(library);
  const filters = {
    sort: "newest",
    savedOnly: true,
    learning: "learned",
    kind: "book",
  } as const;
  assert.equal(searchCatalog(library, filters).ideas.length, 0);
  const result = searchCatalog(library, { ...filters, includeHidden: true });
  assert.deepEqual(
    result.ideas.map(({ idea }) => idea.id),
    [id],
  );
  assert.equal(result.stories[0]?.story.publicationYear, 1858);
  assert.match(
    result.stories[0]?.story.publicationYearBasis ?? "",
    /English translation edition/,
  );
  assert.match(
    result.stories[0]?.story.publicationYearEvidenceUrl ?? "",
    /^https:\/\/archive\.org\//,
  );
  assert.equal(JSON.stringify(library), before);
});
