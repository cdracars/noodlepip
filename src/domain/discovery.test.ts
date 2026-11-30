import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import {
  emptyLibrary,
  toggleSaved,
  parseLibrary,
  addCollection,
} from "./library.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import { exportBackup, importBackup, mergeLibraries } from "./backup.ts";
import { savePersonalIdea } from "./personal-ideas.ts";
import {
  setInterests,
  recordExposure,
  dismissIdea,
  undoDismissIdea,
  resetDiscovery,
  setStoryPosition,
  learnIdea,
} from "./discovery.ts";

test("a subset story-position merge is a semantic no-op and preserves the previous recovery", async () => {
  const data = new Map<string, string>();
  const store = new LibraryStore({
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      data.set(key, value);
    },
  });
  await store.load();
  await store.update((library) =>
    addCollection(library, "Precious", "precious"),
  );
  const active = emptyLibrary();
  active.discovery.storyPositions = { first: ideas[0].id, second: ideas[1].id };
  await store.restore(
    exportBackup(active),
    "replace",
    store.getSnapshot().library,
  );
  const recovery = await store.getRecovery();
  const subset = {
    ...active,
    discovery: { ...active.discovery, storyPositions: { second: ideas[1].id } },
  };
  const result = await store.restore(
    exportBackup(subset),
    "merge",
    store.getSnapshot().library,
  );
  assert.equal(result.changed, false);
  assert.deepEqual(await store.getRecovery(), recovery);
});

test("merging an older resume point cannot reopen a dismissed recommendation", () => {
  const before = recordExposure(emptyLibrary(), ideas[0].id);
  const dismissed = dismissIdea(before, ideas[0].id);
  assert.equal(mergeLibraries(dismissed, before).discovery.resumeId, null);
  assert.equal(mergeLibraries(before, dismissed).discovery.resumeId, null);
});

test("editing a newly learned personal idea preserves its first-review delay", () => {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "A fresh thought",
      body: "Keep enough context to use this thought later.",
      prompt: "What matters here?",
      topic: "Learning",
    },
    "personal-delay-test",
    1000,
    null,
  );
  library = learnIdea(library, "personal-delay-test", 1000);
  const before = library.personalIdeas[0];
  const edited = savePersonalIdea(
    library,
    {
      ...before,
      body: "Keep enough context to use the revised thought later.",
    },
    before.id,
    1001,
    before,
  );
  assert.equal(edited.reviews[0].dueAt, 86_401_000);
  assert.equal(edited.reviews[0].attempts, 0);
});

test("story progress rejects wrong-card writes and keeps room for real stories beside old references", () => {
  assert.throws(
    () =>
      setStoryPosition(
        emptyLibrary(),
        "story-original-attention-1",
        "close-the-page",
      ),
    /story/,
  );
  const library = emptyLibrary();
  library.discovery.storyPositions = Object.fromEntries(
    Array.from({ length: 1000 }, (_, index) => [
      `retired-${index}`,
      ideas[0].id,
    ]),
  );
  const updated = setStoryPosition(
    library,
    "story-original-attention-1",
    ideas[1].id,
  );
  assert.equal(
    parseLibrary(JSON.stringify(updated)).discovery.storyPositions[
      "story-original-attention-1"
    ],
    ideas[1].id,
  );
});

test("a v3 library opens with empty discovery state without writing or changing its learning", async () => {
  const legacy = {
    version: 3,
    collections: [{ id: "pocket", name: "My pocket", ideaIds: [ideas[0].id] }],
    readIds: [ideas[0].id],
    reviews: [
      {
        ideaId: ideas[0].id,
        dueAt: 0,
        lastReviewedAt: null,
        step: 0,
        attempts: 0,
        reflection: "Keep my earlier answer.",
      },
    ],
    personalIdeas: [],
  };
  const store = new LibraryStore({
    async getItem(key) {
      return key === storageKey ? JSON.stringify(legacy) : null;
    },
    async setItem() {
      assert.fail("Loading an old library must not write it");
    },
  });
  await store.load();
  const opened = store.getSnapshot();
  assert.equal(opened.phase, "ready");
  assert.equal(opened.library.version, 11);
  assert.deepEqual(
    opened.library.reviews.map(
      ({ reflectionRevision, assessmentRevision, ...review }) => review,
    ),
    legacy.reviews.map((review) => ({ ...review, suspended: false })),
  );
  assert.deepEqual(opened.library.discovery, {
    onboardingDone: false,
    interests: [],
    dismissedIds: [],
    seenIds: [],
    resumeId: null,
    storyPositions: {},
    explorationPreset: "focused",
    hiddenSourceKeys: [],
    storyPositionUpdatedAt: {},
  });
});

test("a near-cap v3 library remains openable after discovery migration", async () => {
  const legacy = {
    version: 3,
    collections: emptyLibrary().collections.map(({ id, name, ideaIds }) => ({
      id,
      name,
      ideaIds,
    })),
    readIds: ideas.map((idea) => idea.id),
    reviews: ideas.map((idea) => ({
      ideaId: idea.id,
      dueAt: 0,
      lastReviewedAt: null,
      step: 0,
      attempts: 0,
      reflection: "",
    })),
    personalIdeas: [],
  };
  for (const review of legacy.reviews) {
    const remaining = 511_990 - JSON.stringify(legacy).length;
    const count = Math.min(4000, Math.floor(remaining / 6));
    review.reflection = "\u0001".repeat(count);
    const rest = 511_990 - JSON.stringify(legacy).length;
    if (count < 4000) {
      review.reflection += "x".repeat(rest);
      break;
    }
  }
  const raw = JSON.stringify(legacy);
  assert.equal(raw.length, 511_990);
  const store = new LibraryStore({
    async getItem(key) {
      return key === storageKey ? raw : null;
    },
    async setItem() {
      assert.fail("Migration must not write");
    },
  });
  await store.load();
  assert.equal(store.getSnapshot().phase, "ready");
  assert.deepEqual(
    store
      .getSnapshot()
      .library.reviews.map(
        ({ reflectionRevision, assessmentRevision, ...review }) => review,
      ),
    legacy.reviews.map((review) => ({ ...review, suspended: false })),
  );
});

test("personal idea collisions remap discovery feedback and resume to the imported text", () => {
  const input = {
    title: "A personal lesson",
    body: "Local wording.",
    prompt: "What will you use?",
    topic: "Learning" as const,
  };
  const local = savePersonalIdea(
    emptyLibrary(),
    input,
    "personal-conflict",
    1000,
    null,
  );
  const remote = savePersonalIdea(
    emptyLibrary(),
    { ...input, body: "Imported wording." },
    "personal-conflict",
    1000,
    null,
  );
  const incoming = recordExposure(
    dismissIdea(remote, "personal-conflict"),
    "personal-conflict",
  );
  incoming.discovery.storyPositions["imported-story"] = "personal-conflict";
  const merged = mergeLibraries(local, incoming);
  const imported = merged.personalIdeas.find(
    (idea) => idea.body === "Imported wording.",
  );
  assert.ok(imported);
  assert.notEqual(imported.id, "personal-conflict");
  assert.deepEqual(merged.discovery.seenIds, [imported.id]);
  assert.deepEqual(merged.discovery.dismissedIds, [imported.id]);
  assert.equal(merged.discovery.resumeId, null);
  assert.equal(merged.discovery.storyPositions["imported-story"], imported.id);
});

test("backup merge combines discovery feedback while keeping local resume choices", () => {
  const current = setStoryPosition(
    recordExposure(setInterests(emptyLibrary(), ["Learning"]), ideas[0].id),
    "story-original-attention-1",
    ideas[0].id,
  );
  const incoming = setStoryPosition(
    setStoryPosition(
      dismissIdea(
        recordExposure(
          setInterests(emptyLibrary(), ["Decisions"]),
          ideas[1].id,
        ),
        ideas[2].id,
      ),
      "story-original-attention-1",
      ideas[1].id,
    ),
    "story-original-learning-1",
    ideas[4].id,
  );
  assert.deepEqual(importBackup(exportBackup(incoming)).library, incoming);
  const merged = mergeLibraries(current, incoming);
  assert.deepEqual(merged.discovery.interests, ["Learning", "Decisions"]);
  assert.deepEqual(merged.discovery.seenIds, [ideas[0].id, ideas[1].id]);
  assert.deepEqual(merged.discovery.dismissedIds, [ideas[2].id]);
  assert.equal(merged.discovery.resumeId, ideas[0].id);
  assert.deepEqual(merged.discovery.storyPositions, {
    "story-original-attention-1": ideas[0].id,
    "story-original-learning-1": ideas[4].id,
  });
});

test("deliberate learning schedules tomorrow once and never changes an existing review", () => {
  const now = 1_000_000;
  const learned = learnIdea(emptyLibrary(), ideas[0].id, now);
  assert.deepEqual(learned.readIds, [ideas[0].id]);
  assert.equal(learned.reviews[0].dueAt, 87_400_000);
  assert.equal(learned.reviews[0].attempts, 0);
  assert.equal(learnIdea(learned, ideas[0].id, now + 1000), learned);
  assert.throws(
    () => learnIdea(learned, ideas[1].id, Number.MAX_SAFE_INTEGER),
    /clock/,
  );
});

test("story progress resumes the chosen card without completing it", () => {
  const changed = setStoryPosition(
    emptyLibrary(),
    "story-original-attention-1",
    ideas[1].id,
  );
  assert.equal(
    changed.discovery.storyPositions["story-original-attention-1"],
    ideas[1].id,
  );
  assert.deepEqual(changed.readIds, []);
  assert.deepEqual(changed.reviews, []);
  assert.throws(
    () => setStoryPosition(changed, "../invalid", ideas[1].id),
    /story/i,
  );
  assert.throws(
    () => setStoryPosition(changed, "story-original-attention-1", "absent"),
    /found/i,
  );
});

test("less-like-this can be undone and resetting recommendations keeps saves and learning", () => {
  const saved = toggleSaved(emptyLibrary(), ideas[0].id, "pocket");
  const tuned = recordExposure(setInterests(saved, ["Learning"]), ideas[0].id);
  const dismissed = dismissIdea(tuned, ideas[0].id);
  assert.deepEqual(dismissed.discovery.dismissedIds, [ideas[0].id]);
  assert.equal(dismissed.discovery.resumeId, null);
  assert.deepEqual(
    undoDismissIdea(dismissed, ideas[0].id).discovery.dismissedIds,
    [],
  );
  const reset = resetDiscovery(dismissed);
  assert.deepEqual(reset.discovery, emptyLibrary().discovery);
  assert.deepEqual(reset.collections, saved.collections);
  assert.deepEqual(reset.readIds, saved.readIds);
});

test("a failed exposure save retains the previous resume card and retry is durable without marking learned", async () => {
  const data = new Map<string, string>();
  let fail = false;
  const adapter = {
    async getItem(key: string) {
      return data.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      if (fail) throw new Error("Storage full");
      data.set(key, value);
    },
  };
  const store = new LibraryStore(adapter);
  await store.load();
  await store.update((library) => recordExposure(library, ideas[0].id));
  fail = true;
  await assert.rejects(
    store.update((library) => recordExposure(library, ideas[1].id)),
    /Storage full/,
  );
  assert.equal(store.getSnapshot().library.discovery.resumeId, ideas[0].id);
  fail = false;
  await store.update((library) => recordExposure(library, ideas[1].id));
  const reopened = new LibraryStore(adapter);
  await reopened.load();
  assert.equal(reopened.getSnapshot().library.discovery.resumeId, ideas[1].id);
  assert.deepEqual(reopened.getSnapshot().library.discovery.seenIds, [
    ideas[0].id,
    ideas[1].id,
  ]);
  assert.deepEqual(reopened.getSnapshot().library.readIds, []);
  assert.deepEqual(reopened.getSnapshot().library.reviews, []);
});

test("chosen interests survive reopening without adding reading or review progress", async () => {
  const data = new Map<string, string>();
  const adapter = {
    async getItem(key: string) {
      return data.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
  const store = new LibraryStore(adapter);
  await store.load();
  await store.update((library) =>
    setInterests(library, ["Learning", "Decisions"]),
  );
  const reopened = new LibraryStore(adapter);
  await reopened.load();
  assert.deepEqual(reopened.getSnapshot().library.discovery.interests, [
    "Learning",
    "Decisions",
  ]);
  assert.equal(reopened.getSnapshot().library.discovery.onboardingDone, true);
  assert.deepEqual(reopened.getSnapshot().library.readIds, []);
  assert.deepEqual(reopened.getSnapshot().library.reviews, []);
});

test("story history cannot bypass its bound with an inherited object key", () => {
  const library = emptyLibrary();
  library.discovery.storyPositions = Object.fromEntries(
    Array.from({ length: 1000 }, (_, index) => [`story-${index}`, ideas[0].id]),
  );
  assert.throws(
    () => setStoryPosition(library, "constructor", ideas[0].id),
    /story/,
  );
});

test("malformed discovery imports preserve unavailable data and cannot become writable defaults", async () => {
  const base = emptyLibrary();
  const invalid = [
    { ...base, discovery: undefined },
    { ...base, discovery: { ...base.discovery, onboardingDone: "yes" } },
    { ...base, discovery: { ...base.discovery, interests: ["Unknown topic"] } },
    {
      ...base,
      discovery: { ...base.discovery, interests: ["Learning", "Learning"] },
    },
    {
      ...base,
      discovery: { ...base.discovery, dismissedIds: ["missing-idea"] },
    },
    {
      ...base,
      discovery: { ...base.discovery, seenIds: [ideas[0].id, ideas[0].id] },
    },
    { ...base, discovery: { ...base.discovery, resumeId: "missing-idea" } },
    {
      ...base,
      discovery: {
        ...base.discovery,
        storyPositions: { "../unsafe": ideas[0].id },
      },
    },
    {
      ...base,
      discovery: {
        ...base.discovery,
        storyPositions: { "some-story": "missing-idea" },
      },
    },
  ];
  for (const value of invalid) {
    const raw = JSON.stringify(value);
    const store = new LibraryStore({
      async getItem(key) {
        return key === storageKey ? raw : null;
      },
      async setItem() {
        assert.fail("Unreadable imported state must not be replaced");
      },
    });
    await store.load();
    assert.equal(store.getSnapshot().phase, "error");
    await assert.rejects(store.update((library) => setInterests(library, [])));
  }
  for (const version of [1, 2, 3]) {
    assert.throws(
      () => parseLibrary(JSON.stringify({ ...base, version })),
      /version/,
    );
  }
});
