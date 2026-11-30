import assert from "node:assert/strict";
import test from "node:test";
import { parseLibrary, maxLibraryCharacters, emptyLibrary } from "./library.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import { saveSearchPreset } from "./search-presets.ts";
import { exportBackup, importBackup, mergeLibraries } from "./backup.ts";

test("queued identical preset saves write once and preserve recovery bytes", async () => {
  const data = new Map([[storageKey, JSON.stringify(emptyLibrary())]]);
  let writes = 0;
  const store = new LibraryStore({
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      writes++;
      data.set(key, value);
    },
  });
  await store.load();
  const change = (library: ReturnType<typeof emptyLibrary>) => {
    const presets = saveSearchPreset(library.preferences.searchPresets, {
      id: "one",
      name: "Reading",
      options: { query: "Darwin" },
    });
    return presets === library.preferences.searchPresets
      ? library
      : {
          ...library,
          preferences: { ...library.preferences, searchPresets: presets },
        };
  };
  await Promise.all([store.update(change), store.update(change)]);
  assert.equal(writes, 1);
  assert.equal(store.getSnapshot().library.preferences.searchPresets.length, 1);
  assert.equal(data.size, 1);
});

test("backups keep presets and merge distinct names while rejecting conflicting settings", () => {
  const first = emptyLibrary();
  first.preferences.searchPresets = saveSearchPreset([], {
    id: "one",
    name: "Reading",
    options: { query: "Darwin" },
  });
  const second = emptyLibrary();
  second.preferences.searchPresets = saveSearchPreset([], {
    id: "two",
    name: "Science",
    options: { topic: "Science" },
  });
  assert.deepEqual(importBackup(exportBackup(first)).library, first);
  const merged = mergeLibraries(first, second);
  assert.deepEqual(
    merged.preferences.searchPresets.map((preset) => preset.name),
    ["Reading", "Science"],
  );
  second.preferences.searchPresets = saveSearchPreset([], {
    id: "two",
    name: "reading",
    options: { query: "James" },
  });
  assert.throws(() => mergeLibraries(first, second), /conflicting settings/);
});

test("a failed preset write keeps the accepted list and exact draft can retry through the real Store", async () => {
  const initial = JSON.stringify(emptyLibrary());
  const data = new Map([[storageKey, initial]]);
  let fail = true;
  const store = new LibraryStore({
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail && key === storageKey) throw new Error("Disk full");
      data.set(key, value);
    },
  });
  await store.load();
  const change = (library: ReturnType<typeof emptyLibrary>) => ({
    ...library,
    preferences: {
      ...library.preferences,
      searchPresets: saveSearchPreset(library.preferences.searchPresets, {
        id: "retry",
        name: "Private draft",
        options: { query: 'author:"William James"', includeHidden: true },
      }),
    },
  });
  await assert.rejects(store.update(change), /Disk full/);
  assert.equal(data.get(storageKey), initial);
  assert.deepEqual(store.getSnapshot().library.preferences.searchPresets, []);
  fail = false;
  await store.update(change);
  const accepted = store.getSnapshot().library;
  assert.equal(
    accepted.preferences.searchPresets[0].query,
    'author:"William James"',
  );
  await store.restore(exportBackup(emptyLibrary()), "replace", accepted);
  assert.deepEqual(store.getSnapshot().library.preferences.searchPresets, []);
  const recovery = await store.getRecovery();
  assert.ok(recovery?.raw);
  assert.deepEqual(parseLibrary(recovery.raw), accepted);
});

test("schema9 validates and retains complete presets while earlier versions reject their field", () => {
  const current = emptyLibrary();
  const presets = saveSearchPreset([], {
    id: "one",
    name: "My search",
    options: { query: "Darwin", sort: "newest", savedOnly: true },
  });
  const stored = {
    ...current,
    preferences: { ...current.preferences, searchPresets: presets },
  };
  assert.deepEqual(
    parseLibrary(JSON.stringify(stored)).preferences.searchPresets,
    presets,
  );
  for (const bad of [undefined, null, {}, [...presets, ...presets]]) {
    assert.throws(
      () =>
        parseLibrary(
          JSON.stringify({
            ...stored,
            preferences: { ...stored.preferences, searchPresets: bad },
          }),
        ),
      /presets/i,
    );
  }
  assert.throws(
    () =>
      parseLibrary(
        JSON.stringify({
          ...legacyV8(),
          preferences: { ...legacyV8().preferences, searchPresets: [] },
        }),
      ),
    /version 9/i,
  );
});

function legacyV8() {
  return {
    version: 8,
    collections: [
      {
        id: "pocket",
        name: "My pocket",
        description: "Keep this",
        ideaIds: [],
      },
    ],
    readIds: [],
    reviews: [],
    personalIdeas: [],
    discovery: {
      onboardingDone: false,
      interests: [],
      dismissedIds: [],
      seenIds: [],
      resumeId: null,
      storyPositions: {},
    },
    learningEvents: [],
    preferences: {
      hiddenTopics: [],
      dailyGoal: 5,
      readerSize: "standard",
      followAlongHighlight: true,
      pinnedCollectionIds: [],
      language: "es",
    },
  };
}

test("v8 gains empty private search presets without changing data or writing on load", async () => {
  const previous = legacyV8();
  const raw = JSON.stringify(previous);
  const parsed = parseLibrary(raw);
  assert.equal(parsed.version, 11);
  assert.deepEqual(parsed, {
    ...previous,
    version: 11,
    externalCards: [],
    packVersions: [],
    retiredCards: [],
    preferences: {
      ...previous.preferences,
      searchPresets: [],
      planMode: "ideas",
      readingMinutes: 5,
      readerSurface: "paper",
    },
    discovery: {
      ...previous.discovery,
      explorationPreset: "focused",
      hiddenSourceKeys: [],
      storyPositionUpdatedAt: {},
    },
  });
  // No reviews: schema 11 adds only 55 units for empty portable metadata arrays.
  assert.equal(JSON.stringify(parsed).length - raw.length, 217);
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
  assert.deepEqual(store.getSnapshot().library, parsed);
  assert.equal(writes, 0);
});

test("a full v8 library gets nineteen default units while its legacy ceiling stays frozen", () => {
  const old = {
    ...legacyV8(),
    personalIdeas: Array.from({ length: 100 }, (_, i) => ({
      id: `personal-preset-${i}`,
      originId: `personal-preset-${i}`,
      title: `Private ${i}`,
      body: "Body",
      prompt: "Question?",
      topic: "Learning",
      createdAt: 0,
      updatedAt: 0,
    })),
  };
  for (const idea of old.personalIdeas) {
    const remaining = 546_819 - JSON.stringify(old).length;
    idea.body = "\u0001".repeat(
      Math.min(6000, Math.floor((remaining + 4) / 6)),
    );
    const rest = 546_819 - JSON.stringify(old).length;
    if (rest < 6) {
      idea.body += "x".repeat(rest);
      break;
    }
  }
  const raw = JSON.stringify(old);
  assert.equal(raw.length, 546_819);
  assert.equal(JSON.stringify(parseLibrary(raw)).length, 549_436);
  assert.equal(maxLibraryCharacters, 597_250);
  assert.throws(() => parseLibrary(raw + " "), /large/);
});

test("compact numeric input cannot borrow new catalog headroom from frozen v7 or v8 canonical limits", () => {
  for (const [version, limit] of [
    [7, 546_799],
    [8, 546_819],
  ]) {
    const old = {
      ...legacyV8(),
      version,
      personalIdeas: Array.from({ length: 100 }, (_, i) => ({
        id: `personal-bound-${i}`,
        originId: `personal-bound-${i}`,
        title: `Private ${i}`,
        body: "Body",
        prompt: "Question?",
        topic: "Learning",
        createdAt: i === 0 ? 10_000_000 : 0,
        updatedAt: i === 0 ? 10_000_000 : 0,
      })),
    };
    if (version === 7) Reflect.deleteProperty(old.preferences, "language");
    for (const idea of old.personalIdeas) {
      const remaining = limit + 1 - JSON.stringify(old).length;
      idea.body = "\u0001".repeat(
        Math.min(6000, Math.floor((remaining + 4) / 6)),
      );
      const rest = limit + 1 - JSON.stringify(old).length;
      if (rest < 6) {
        idea.body += "x".repeat(rest);
        break;
      }
    }
    const canonical = JSON.stringify(old);
    assert.equal(canonical.length, limit + 1);
    const compact = canonical.replace(
      '"createdAt":10000000',
      '"createdAt":1e7',
    );
    assert.ok(compact.length <= limit);
    assert.throws(() => parseLibrary(compact), /legacy.*large|limit/);
  }
});
