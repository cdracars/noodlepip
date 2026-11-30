import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import { emptyLibrary } from "./library.ts";
import { setFollowAlongHighlight } from "./learning-history.ts";
import { exportBackup, importBackup } from "./backup.ts";
import {
  LibraryStore,
  storageKey,
  recoveryKey,
  type StorageAdapter,
} from "./storage.ts";

function legacyLibrary(version: number): Record<string, unknown> {
  return {
    version,
    collections: [
      { id: "pocket", name: "Kept pocket", ideaIds: [ideas[0].id] },
    ],
    readIds: [ideas[0].id],
    ...(version >= 2
      ? {
          reviews: [
            {
              ideaId: ideas[0].id,
              dueAt: 0,
              lastReviewedAt: null,
              step: 0,
              attempts: 0,
              reflection: "Kept reflection",
            },
          ],
        }
      : {}),
    ...(version >= 3 ? { personalIdeas: [] } : {}),
    ...(version >= 4
      ? {
          discovery: {
            onboardingDone: false,
            interests: [],
            dismissedIds: [],
            seenIds: [],
            resumeId: null,
            storyPositions: {},
          },
        }
      : {}),
    ...(version >= 5
      ? {
          learningEvents: [{ ideaId: ideas[0].id, learnedAt: 1 }],
          preferences: {
            hiddenTopics: ["Science"],
            dailyGoal: 10,
            readerSize: "large",
          },
        }
      : {}),
  };
}

function disk(raw: string | null = null) {
  const data = new Map<string, string>();
  if (raw !== null) data.set(storageKey, raw);
  const writes: string[] = [];
  let failure = false;
  const adapter: StorageAdapter = {
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      if (failure && key === storageKey)
        throw new Error("Fixture storage full");
      writes.push(key);
      data.set(key, value);
    },
  };
  return {
    data,
    writes,
    adapter,
    fail(value: boolean) {
      failure = value;
    },
  };
}

test("v1 through v5 load highlighting enabled in memory without rewriting existing library data", async () => {
  for (const version of [1, 2, 3, 4, 5]) {
    const raw = JSON.stringify(legacyLibrary(version));
    const fixture = disk(raw);
    const store = new LibraryStore(fixture.adapter);
    await store.load();
    const { phase, library } = store.getSnapshot();
    assert.equal(phase, "ready");
    assert.equal(library.version, 11);
    assert.equal(library.preferences.followAlongHighlight, true);
    assert.equal(library.collections[0].name, "Kept pocket");
    assert.deepEqual(library.collections[0].ideaIds, [ideas[0].id]);
    assert.deepEqual(library.readIds, [ideas[0].id]);
    assert.equal(
      library.reviews[0].reflection,
      version === 1 ? "" : "Kept reflection",
    );
    assert.deepEqual(
      library.learningEvents,
      version === 5 ? [{ ideaId: ideas[0].id, learnedAt: 1 }] : [],
    );
    if (version === 5) {
      assert.deepEqual(library.preferences.hiddenTopics, ["Science"]);
      assert.equal(library.preferences.dailyGoal, 10);
      assert.equal(library.preferences.readerSize, "large");
    }
    assert.equal(fixture.data.get(storageKey), raw);
    assert.deepEqual(fixture.writes, []);
  }
});

test("a failed highlight save retains the published choice and bytes, then retry persists across reopening", async () => {
  const original = JSON.stringify(emptyLibrary());
  const fixture = disk(original);
  const store = new LibraryStore(fixture.adapter);
  await store.load();
  const before = store.getSnapshot().library;
  fixture.fail(true);
  await assert.rejects(
    store.update((library) => setFollowAlongHighlight(library, false)),
    /Fixture storage full/,
  );
  assert.equal(store.getSnapshot().library, before);
  assert.equal(
    store.getSnapshot().library.preferences.followAlongHighlight,
    true,
  );
  assert.equal(fixture.data.get(storageKey), original);
  fixture.fail(false);
  await store.update((library) => setFollowAlongHighlight(library, false));
  const reopened = new LibraryStore(fixture.adapter);
  await reopened.load();
  assert.equal(reopened.getSnapshot().phase, "ready");
  assert.equal(
    reopened.getSnapshot().library.preferences.followAlongHighlight,
    false,
  );
  assert.deepEqual(reopened.getSnapshot().library.readIds, before.readIds);
  assert.deepEqual(reopened.getSnapshot().library.reviews, before.reviews);
  assert.deepEqual(
    reopened.getSnapshot().library.learningEvents,
    before.learningEvents,
  );
  const saved = reopened.getSnapshot().library;
  assert.equal(setFollowAlongHighlight(saved, false), saved);
});

test("backup round trips false, merge keeps the current choice, and Replace honors the incoming snapshot", async () => {
  const fixture = disk();
  const store = new LibraryStore(fixture.adapter);
  await store.load();
  await store.update((library) => setFollowAlongHighlight(library, false));
  const offBackup = exportBackup(store.getSnapshot().library);
  assert.equal(
    importBackup(offBackup).library.preferences.followAlongHighlight,
    false,
  );
  const oldBackup = JSON.stringify({
    format: "noodlepip.backup",
    version: 1,
    exportedAt: "2026-11-29T00:00:00.000Z",
    library: legacyLibrary(5),
  });
  await store.restore(oldBackup, "merge", store.getSnapshot().library);
  assert.equal(
    store.getSnapshot().library.preferences.followAlongHighlight,
    false,
  );
  await store.restore(oldBackup, "replace", store.getSnapshot().library);
  assert.equal(
    store.getSnapshot().library.preferences.followAlongHighlight,
    true,
  );
  await store.restore(offBackup, "replace", store.getSnapshot().library);
  assert.equal(
    store.getSnapshot().library.preferences.followAlongHighlight,
    false,
  );
});

test("invalid v6 choices and v5 future preferences block writes and preserve original stored bytes", async () => {
  const valid = {
    version: 6,
    collections: [{ id: "pocket", name: "My pocket", ideaIds: [] }],
    readIds: [],
    reviews: [],
    personalIdeas: [],
    learningEvents: [],
    discovery: {
      onboardingDone: false,
      interests: [],
      dismissedIds: [],
      seenIds: [],
      resumeId: null,
      storyPositions: {},
    },
    preferences: {
      hiddenTopics: [],
      dailyGoal: 5,
      readerSize: "standard",
      followAlongHighlight: true,
    },
  };
  const missingPreference = { ...valid.preferences };
  Reflect.deleteProperty(missingPreference, "followAlongHighlight");
  const invalid = [
    { ...valid, preferences: missingPreference },
    ...[null, 0, "false", {}].map((followAlongHighlight) => ({
      ...valid,
      preferences: { ...valid.preferences, followAlongHighlight },
    })),
    { ...valid, version: 5 },
  ];
  for (const entry of invalid) {
    const raw = JSON.stringify(entry);
    const fixture = disk(raw);
    const store = new LibraryStore(fixture.adapter);
    await store.load();
    assert.equal(store.getSnapshot().phase, "error");
    await assert.rejects(
      store.update((library) => library),
      /Open your library/,
    );
    assert.equal(fixture.data.get(storageKey), raw);
    assert.deepEqual(fixture.writes, []);
  }
});

test("a migrated v5 no-op import preserves the active bytes and prior recovery copy", async () => {
  const old = legacyLibrary(5);
  const raw = JSON.stringify(old);
  const fixture = disk(raw);
  const previous = legacyLibrary(5);
  previous.collections = [
    { id: "pocket", name: "Precious recovery", ideaIds: [] },
  ];
  const recovery = JSON.stringify({
    version: 1,
    createdAt: "2026-11-28T00:00:00.000Z",
    raw: JSON.stringify(previous),
  });
  fixture.data.set(recoveryKey, recovery);
  const store = new LibraryStore(fixture.adapter);
  await store.load();
  const oldBackup = JSON.stringify({
    format: "noodlepip.backup",
    version: 1,
    exportedAt: "2026-11-29T00:00:00.000Z",
    library: old,
  });
  for (const mode of ["merge", "replace"] as const) {
    const result = await store.restore(
      oldBackup,
      mode,
      store.getSnapshot().library,
    );
    assert.equal(result.changed, false);
    assert.equal(fixture.data.get(storageKey), raw);
    assert.equal(fixture.data.get(recoveryKey), recovery);
    assert.deepEqual(fixture.writes, []);
    assert.equal(
      store.getSnapshot().library.preferences.followAlongHighlight,
      true,
    );
  }
  assert.equal((await store.getRecovery())?.raw, JSON.stringify(previous));
});

test("a maximum-sized v5 library gains migration headroom without truncating escaped reflections", async () => {
  const reviews = ideas.map((idea) => ({
    ideaId: idea.id,
    dueAt: 0,
    lastReviewedAt: null,
    step: 0,
    attempts: 0,
    reflection: "",
  }));
  const old = {
    ...legacyLibrary(5),
    readIds: ideas.map((idea) => idea.id),
    reviews,
  };
  for (const review of reviews) {
    const remaining = 540_672 - JSON.stringify(old).length;
    const escaped = Math.min(4000, Math.floor(remaining / 6));
    review.reflection = "\u0001".repeat(escaped);
    const afterEscapes = 540_672 - JSON.stringify(old).length;
    review.reflection += "x".repeat(Math.min(4000 - escaped, afterEscapes));
    if (JSON.stringify(old).length === 540_672) break;
  }
  const raw = JSON.stringify(old);
  assert.equal(raw.length, 540_672);
  const fixture = disk(raw);
  const store = new LibraryStore(fixture.adapter);
  await store.load();
  assert.equal(store.getSnapshot().phase, "ready");
  const migrated = store.getSnapshot().library;
  assert.equal(migrated.preferences.followAlongHighlight, true);
  assert.deepEqual(
    migrated.reviews.map(
      ({ reflectionRevision, assessmentRevision, ...review }) => review,
    ),
    reviews.map((review) => ({ ...review, suspended: false })),
  );
  assert.ok(JSON.stringify(migrated).length > 540_672);
  assert.equal(fixture.data.get(storageKey), raw);
  assert.deepEqual(fixture.writes, []);
});
