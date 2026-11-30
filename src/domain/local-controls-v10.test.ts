import assert from "node:assert/strict";
import test from "node:test";
import { parseLibrary, emptyLibrary, maxLibraryCharacters } from "./library.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import { findStory } from "./stories.ts";
import {
  savePersonalIdea,
  mergePersonalIdeas,
  removePersonalIdea,
} from "./personal-ideas.ts";
import { mergeLibraries, exportBackup, importBackup } from "./backup.ts";

test("deleting private writing also removes the timestamp of its preserved historical position", () => {
  const current = parseLibrary(JSON.stringify(legacyNine()));
  current.discovery.storyPositions["historical-private-source"] =
    current.personalIdeas[0].id;
  current.discovery.storyPositionUpdatedAt["historical-private-source"] = 123;
  const removed = removePersonalIdea(current, current.personalIdeas[0].id);
  assert.doesNotThrow(() => parseLibrary(JSON.stringify(removed)));
  assert.deepEqual(removed.discovery.storyPositions, {});
  assert.deepEqual(removed.discovery.storyPositionUpdatedAt, {});
});

test("personal merge results own their nested source metadata", () => {
  const current = parseLibrary(JSON.stringify(legacyNine()));
  current.personalIdeas[0].sourceAttachment = {
    url: "https://example.org/source",
    label: null,
  };
  const merged = mergePersonalIdeas(current.personalIdeas, []);
  const source = merged.personalIdeas[0].sourceAttachment;
  assert.ok(source);
  source.label = "Changed output";
  assert.equal(current.personalIdeas[0].sourceAttachment.label, null);
  const imported = mergePersonalIdeas([], current.personalIdeas);
  assert.ok(imported.personalIdeas[0].sourceAttachment);
  imported.personalIdeas[0].sourceAttachment.label = "Changed import";
  assert.equal(current.personalIdeas[0].sourceAttachment.label, null);
});

test("Merge keeps current controls and position-time pairs, unions hides and retains differing source annotations", () => {
  const first = parseLibrary(JSON.stringify(legacyNine()));
  const incoming = parseLibrary(JSON.stringify(legacyNine()));
  const darwin = findStory("story-darwin-origin-of-species")!;
  const epictetus = findStory("story-epictetus-enchiridion")!;
  first.preferences.planMode = "minutes";
  first.preferences.readingMinutes = 10;
  first.preferences.readerSurface = "dark";
  first.discovery.explorationPreset = "wide";
  first.discovery.hiddenSourceKeys = ["story:current-hidden"];
  first.discovery.storyPositions[darwin.id] = darwin.ideaIds[0];
  first.discovery.storyPositionUpdatedAt[darwin.id] = 1000;
  first.personalIdeas[0].sourceAttachment = {
    url: "https://example.org/first",
    label: null,
  };
  incoming.discovery.explorationPreset = "balanced";
  incoming.discovery.hiddenSourceKeys = ["story:incoming-hidden"];
  incoming.discovery.storyPositions = {
    [darwin.id]: darwin.ideaIds[1],
    [epictetus.id]: epictetus.ideaIds[0],
  };
  incoming.discovery.storyPositionUpdatedAt = {
    [darwin.id]: 2000,
    [epictetus.id]: 3000,
  };
  incoming.personalIdeas[0].sourceAttachment = {
    url: "https://example.org/second",
    label: "Other",
  };
  const before = structuredClone(first);
  const merged = mergeLibraries(first, incoming);
  assert.equal(merged.version, 11);
  assert.deepEqual(merged.preferences, first.preferences);
  assert.equal(merged.discovery.explorationPreset, "wide");
  assert.deepEqual(merged.discovery.hiddenSourceKeys, [
    "story:current-hidden",
    "story:incoming-hidden",
  ]);
  assert.deepEqual(merged.discovery.storyPositionUpdatedAt, {
    [darwin.id]: 1000,
    [epictetus.id]: 3000,
  });
  assert.equal(merged.discovery.storyPositions[darwin.id], darwin.ideaIds[0]);
  assert.deepEqual(
    merged.personalIdeas.map((idea) => idea.sourceAttachment?.url),
    ["https://example.org/first", "https://example.org/second"],
  );
  assert.deepEqual(first, before);
  assert.deepEqual(importBackup(exportBackup(merged)).library, merged);
  assert.deepEqual(mergeLibraries(merged, incoming), merged);
});

test("a source-only edit changes metadata without changing writing version, recall or learning", () => {
  const current = parseLibrary(JSON.stringify(legacyNine()));
  current.reviews[0] = {
    ...current.reviews[0],
    dueAt: 4000,
    lastReviewedAt: 1000,
    step: 2,
    attempts: 3,
  };
  const before = structuredClone(current);
  const original = current.personalIdeas[0];
  const changed = savePersonalIdea(
    current,
    {
      ...original,
      sourceAttachment: { url: "https://example.org/source", label: null },
    },
    original.id,
    2000,
    structuredClone(original),
  );
  assert.notEqual(changed, current);
  assert.deepEqual(changed.personalIdeas[0], {
    ...original,
    sourceAttachment: { url: "https://example.org/source", label: null },
  });
  assert.deepEqual(
    { ...changed, personalIdeas: [] },
    { ...before, personalIdeas: [] },
  );
  assert.deepEqual(current, before);
  assert.equal(
    savePersonalIdea(
      changed,
      changed.personalIdeas[0],
      original.id,
      3000,
      changed.personalIdeas[0],
    ),
    changed,
  );
});

test("source attachments survive schema10 parsing but cannot be silently lost through legacy or missing fields", () => {
  const current = parseLibrary(JSON.stringify(legacyNine()));
  current.personalIdeas[0].sourceAttachment = {
    url: "https://example.org/source",
    label: "My source",
  };
  assert.deepEqual(
    parseLibrary(JSON.stringify(current)).personalIdeas[0].sourceAttachment,
    current.personalIdeas[0].sourceAttachment,
  );
  const missing = structuredClone(current);
  Reflect.deleteProperty(missing.personalIdeas[0], "sourceAttachment");
  assert.throws(
    () => parseLibrary(JSON.stringify(missing)),
    /personal|attachment/,
  );
  const old = legacyNine();
  assert.throws(
    () =>
      parseLibrary(
        JSON.stringify({
          ...old,
          personalIdeas: old.personalIdeas.map((idea) => ({
            ...idea,
            sourceAttachment: null,
          })),
        }),
      ),
    /version 10/,
  );
});

test("schema10 discovery preserves bounded source keys and honest position times and rejects invalid fields", () => {
  const current = emptyLibrary();
  const story = findStory("story-darwin-origin-of-species")!;
  current.discovery.explorationPreset = "wide";
  current.discovery.hiddenSourceKeys = ["story:old-unavailable-source"];
  current.discovery.storyPositions[story.id] = story.ideaIds[0];
  current.discovery.storyPositionUpdatedAt[story.id] = 123;
  const parsed = parseLibrary(JSON.stringify(current));
  assert.deepEqual(parsed.discovery, current.discovery);
  for (const change of [
    { explorationPreset: "random" },
    { explorationPreset: undefined },
    {
      hiddenSourceKeys: [
        "story:old-unavailable-source",
        "story:old-unavailable-source",
      ],
    },
    { hiddenSourceKeys: ["https://example.org/"] },
    { storyPositionUpdatedAt: { missing: 123 } },
    { storyPositionUpdatedAt: { [story.id]: -1 } },
    { storyPositionUpdatedAt: { [story.id]: "yesterday" } },
  ])
    assert.throws(
      () =>
        parseLibrary(
          JSON.stringify({
            ...current,
            discovery: { ...current.discovery, ...change },
          }),
        ),
      /discovery|position/,
    );
  const old = legacyNine();
  for (const extra of [
    { explorationPreset: "focused" },
    { hiddenSourceKeys: [] },
    { storyPositionUpdatedAt: {} },
  ]) {
    assert.throws(
      () =>
        parseLibrary(
          JSON.stringify({ ...old, discovery: { ...old.discovery, ...extra } }),
        ),
      /version 10/,
    );
  }
});

function legacyNine() {
  return {
    version: 9,
    collections: [
      {
        id: "pocket",
        name: "My pocket",
        description: "Private",
        ideaIds: ["personal-kept"],
      },
    ],
    readIds: ["personal-kept"],
    reviews: [
      {
        ideaId: "personal-kept",
        dueAt: 0,
        lastReviewedAt: null,
        step: 0,
        attempts: 0,
        reflection: "Keep this thought",
        suspended: true,
      },
    ],
    personalIdeas: [
      {
        id: "personal-kept",
        originId: "personal-kept",
        title: "My idea",
        body: "My own words",
        prompt: "Where could this help?",
        topic: "Learning",
        createdAt: 0,
        updatedAt: 0,
      },
    ],
    discovery: {
      onboardingDone: true,
      interests: ["Learning"],
      dismissedIds: [],
      seenIds: [],
      resumeId: null,
      storyPositions: {},
    },
    learningEvents: [{ ideaId: "personal-kept", learnedAt: 10 }],
    preferences: {
      hiddenTopics: [],
      dailyGoal: 3,
      readerSize: "large",
      followAlongHighlight: true,
      pinnedCollectionIds: [],
      language: "es",
      searchPresets: [],
    },
  };
}

test("a full v9 library with100 private ideas gets exact default headroom while its raw cap remains frozen", () => {
  const old = legacyNine();
  old.personalIdeas = Array.from({ length: 100 }, (_, i) => ({
    ...old.personalIdeas[0],
    id: `personal-full-${i}`,
    originId: `personal-full-${i}`,
    title: `Private ${i}`,
    body: "Body",
  }));
  old.collections[0].ideaIds = [];
  old.readIds = [];
  old.reviews = [];
  old.learningEvents = [];
  for (const idea of old.personalIdeas) {
    const remaining = 547_288 - JSON.stringify(old).length;
    idea.body = "\u0001".repeat(
      Math.min(6000, Math.floor((remaining + 4) / 6)),
    );
    const rest = 547_288 - JSON.stringify(old).length;
    if (rest < 6) {
      idea.body += "x".repeat(rest);
      break;
    }
  }
  const raw = JSON.stringify(old);
  assert.equal(raw.length, 547_288);
  const migrated = parseLibrary(raw);
  // No review rows: schema 11 contributes only the three 55-unit empty arrays.
  assert.equal(JSON.stringify(migrated).length, 549_886);
  assert.equal(maxLibraryCharacters, 597_250);
  assert.throws(() => parseLibrary(raw + " "), /legacy.*large/);
});

test("schema10 reading preferences are strict and older schemas cannot carry their fields", () => {
  const current = emptyLibrary();
  for (const [key, invalid] of [
    ["planMode", "timer"],
    ["readingMinutes", 7],
    ["readerSurface", "automatic"],
    ["planMode", undefined],
    ["readingMinutes", null],
    ["readerSurface", undefined],
  ])
    assert.throws(
      () =>
        parseLibrary(
          JSON.stringify({
            ...current,
            preferences: { ...current.preferences, [String(key)]: invalid },
          }),
        ),
      /preferences|version 10/,
    );
  for (const [key, value] of [
    ["planMode", "ideas"],
    ["readingMinutes", 5],
    ["readerSurface", "paper"],
  ]) {
    const old = legacyNine();
    assert.throws(
      () =>
        parseLibrary(
          JSON.stringify({
            ...old,
            preferences: { ...old.preferences, [String(key)]: value },
          }),
        ),
      /version 10/,
    );
  }
});

test("v9 migrates approved local-control defaults without rewriting private writing or storage", async () => {
  const old = legacyNine();
  const raw = JSON.stringify(old);
  const current = parseLibrary(raw);
  assert.equal(current.version, 11);
  assert.deepEqual(current, {
    ...old,
    version: 11,
    externalCards: [],
    packVersions: [],
    retiredCards: [],
    reviews: old.reviews.map((review) => ({
      ...review,
      reflectionRevision: null,
      assessmentRevision: null,
    })),
    personalIdeas: old.personalIdeas.map((idea) => ({
      ...idea,
      sourceAttachment: null,
    })),
    discovery: {
      ...old.discovery,
      explorationPreset: "focused",
      hiddenSourceKeys: [],
      storyPositionUpdatedAt: {},
    },
    preferences: {
      ...old.preferences,
      planMode: "ideas",
      readingMinutes: 5,
      readerSurface: "paper",
    },
  });
  // Existing 167 default units plus 55 for arrays and 52 for one Review.
  assert.equal(JSON.stringify(current).length - raw.length, 274);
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
  assert.equal(store.getSnapshot().phase, "ready");
  assert.deepEqual(store.getSnapshot().library, current);
  assert.equal(writes, 0);
});
