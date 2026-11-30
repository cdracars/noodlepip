import assert from "node:assert/strict";
import { test } from "node:test";
import { exportBackup, importBackup, mergeLibraries } from "./backup.ts";
import { ideas } from "./catalog.ts";
import {
  emptyLibrary,
  markRead,
  parseLibrary,
  type Library,
} from "./library.ts";
import {
  mergePersonalIdeas,
  parsePersonalIdeas,
  savePersonalIdea,
  type PersonalIdea,
  type PersonalIdeaInput,
} from "./personal-ideas.ts";
import { gradeReview } from "./reviews.ts";
import { LibraryStore, storageKey, type StorageAdapter } from "./storage.ts";

const now = Date.parse("2026-11-28T15:00:00Z");
const input: PersonalIdeaInput = {
  title: "A question before a task",
  topic: "Attention",
  body: "Write down the question you want this task to answer.",
  prompt: "Which question would help with your next task?",
};
function entry(id: string, body = input.body, originId = id): PersonalIdea {
  return {
    ...input,
    id,
    originId,
    body,
    createdAt: now,
    updatedAt: now,
    sourceAttachment: null,
  };
}
function libraryWith(...personalIdeas: PersonalIdea[]): Library {
  return {
    ...emptyLibrary(),
    personalIdeas,
    collections: [
      {
        id: "pocket",
        name: "My pocket",
        description: "",
        ideaIds: personalIdeas.map((item) => item.id),
      },
    ],
  };
}

test("legacy migrations preserve old saved items, schedules and reflections", () => {
  const id = ideas[0].id;
  const base = {
    collections: [{ id: "pocket", name: "My pocket", ideaIds: [id] }],
    readIds: [id],
  };
  const v1 = parseLibrary(JSON.stringify({ version: 1, ...base }));
  assert.equal(v1.version, 11);
  assert.deepEqual(v1.personalIdeas, []);
  assert.deepEqual(
    v1.collections,
    base.collections.map((collection) => ({
      ...collection,
      description: "",
    })),
  );
  assert.deepEqual(v1.readIds, [id]);
  assert.equal(v1.reviews[0].ideaId, id);
  const reviewed = gradeReview(
    v1,
    id,
    "remembered",
    "My previous reflection.",
    now,
  );
  const {
    personalIdeas: omitted,
    discovery: omittedDiscovery,
    learningEvents: omittedEvents,
    preferences: omittedPreferences,
    externalCards: omittedExternal,
    packVersions: omittedVersions,
    retiredCards: omittedRetired,
    ...v2
  } = reviewed;
  assert.deepEqual(omitted, []);
  assert.equal(omittedDiscovery.onboardingDone, false);
  assert.deepEqual(omittedEvents, []);
  assert.equal(omittedPreferences.dailyGoal, 5);
  assert.deepEqual(omittedExternal, []);
  assert.deepEqual(omittedVersions, []);
  assert.deepEqual(omittedRetired, []);
  assert.deepEqual(
    parseLibrary(
      JSON.stringify({
        ...v2,
        version: 2,
        collections: v2.collections.map(({ id, name, ideaIds }) => ({
          id,
          name,
          ideaIds,
        })),
        reviews: v2.reviews.map(
          ({ ideaId, dueAt, lastReviewedAt, step, attempts, reflection }) => ({
            ideaId,
            dueAt,
            lastReviewedAt,
            step,
            attempts,
            reflection,
          }),
        ),
      }),
    ),
    reviewed,
  );
});

test("schema 3 requires personal ideas and older schemas cannot discard them", () => {
  const { personalIdeas: omitted, ...missing } = emptyLibrary();
  assert.deepEqual(omitted, []);
  assert.throws(() => parseLibrary(JSON.stringify(missing)));
  for (const version of [1, 2]) {
    assert.throws(() =>
      parseLibrary(
        JSON.stringify({
          ...emptyLibrary(),
          version,
          personalIdeas: [entry("personal-hidden")],
        }),
      ),
    );
  }
});

test("create saves a personal idea to the pocket without marking it read", () => {
  const library = savePersonalIdea(
    emptyLibrary(),
    { ...input, title: `  ${input.title}  `, prompt: "  " },
    "personal-first",
    now,
    null,
  );
  assert.equal(library.personalIdeas[0].title, input.title);
  assert.ok(library.personalIdeas[0].prompt.trim());
  assert.equal(library.personalIdeas[0].originId, "personal-first");
  assert.deepEqual(library.collections[0].ideaIds, ["personal-first"]);
  assert.deepEqual(library.readIds, []);
  assert.deepEqual(library.reviews, []);
  assert.deepEqual(parseLibrary(JSON.stringify(library)), library);
});

test("identical edits keep identity and schedule; changed edits reset recall and preserve writing", () => {
  const original = entry("personal-edit");
  const reviewed = gradeReview(
    markRead(libraryWith(original), original.id),
    original.id,
    "remembered",
    "Use this tomorrow.",
    now,
    original,
  );
  assert.equal(
    savePersonalIdea(reviewed, input, original.id, now + 1, original),
    reviewed,
  );
  const edited = savePersonalIdea(
    reviewed,
    { ...input, body: "A changed idea with a different lesson." },
    original.id,
    now + 1,
    original,
  );
  assert.equal(edited.personalIdeas[0].id, original.id);
  assert.equal(edited.personalIdeas[0].originId, original.originId);
  assert.equal(edited.personalIdeas[0].createdAt, original.createdAt);
  assert.equal(edited.personalIdeas[0].updatedAt, now + 1);
  assert.deepEqual(edited.reviews[0], {
    ideaId: original.id,
    dueAt: 0,
    lastReviewedAt: null,
    step: 0,
    attempts: 0,
    reflection: "Use this tomorrow.",
    suspended: false,
    reflectionRevision: null,
    assessmentRevision: null,
  });
  assert.deepEqual(parseLibrary(JSON.stringify(edited)), edited);
});

test("stale edits, disappeared ideas and stale personal grades reject without mutation", () => {
  const original = entry("personal-stale");
  const before = markRead(libraryWith(original), original.id);
  const changed = savePersonalIdea(
    before,
    { ...input, body: "A newer edit." },
    original.id,
    now + 1,
    original,
  );
  const snapshot = JSON.stringify(changed);
  assert.throws(
    () =>
      savePersonalIdea(
        changed,
        { ...input, body: "My stale draft." },
        original.id,
        now + 2,
        original,
      ),
    /changed/i,
  );
  assert.throws(
    () =>
      savePersonalIdea(emptyLibrary(), input, original.id, now + 2, original),
    /changed/i,
  );
  assert.throws(
    () =>
      gradeReview(
        changed,
        original.id,
        "remembered",
        "Old prompt answer.",
        now + 2,
        original,
      ),
    /changed/i,
  );
  assert.equal(JSON.stringify(changed), snapshot);
});

test("conflicting ideas keep separate saved items, recall schedules and reflections", () => {
  const local = entry("personal-collision", "Local text.");
  const remote = entry(local.id, "Remote text.");
  const current = gradeReview(
    markRead(libraryWith(local), local.id),
    local.id,
    "remembered",
    "Local answer.",
    now,
    local,
  );
  const incoming = gradeReview(
    markRead(libraryWith(remote), remote.id),
    remote.id,
    "again",
    "Remote answer.",
    now + 1,
    remote,
  );
  const merged = mergeLibraries(current, incoming);
  const imported = merged.personalIdeas.find(
    (item) => item.body === remote.body,
  );
  assert.ok(imported);
  assert.notEqual(imported.id, local.id);
  assert.equal(imported.originId, remote.originId);
  assert.deepEqual(merged.collections[0].ideaIds, [local.id, imported.id]);
  assert.deepEqual(merged.readIds, [local.id, imported.id]);
  assert.equal(
    merged.reviews.find((item) => item.ideaId === local.id)?.reflection,
    "Local answer.",
  );
  assert.equal(
    merged.reviews.find((item) => item.ideaId === imported.id)?.reflection,
    "Remote answer.",
  );
  assert.deepEqual(mergeLibraries(merged, incoming), merged);
  assert.deepEqual(importBackup(exportBackup(merged)).library, merged);
});

test("same ID with another origin is a collision even when content matches", () => {
  const first = entry("personal-shared", input.body, "personal-first-origin");
  const second = entry(first.id, input.body, "personal-second-origin");
  const merged = mergeLibraries(libraryWith(first), libraryWith(second));
  assert.equal(merged.personalIdeas.length, 2);
  assert.equal(new Set(merged.collections[0].ideaIds).size, 2);
});

test("identical twin variants self-merge one-to-one, preserving distinct reviews", () => {
  const first = entry("personal-twin");
  const second = entry("personal-twin-two", first.body, first.originId);
  let current = markRead(
    markRead(libraryWith(first, second), first.id),
    second.id,
  );
  current = gradeReview(
    current,
    first.id,
    "remembered",
    "First twin answer.",
    now,
    first,
  );
  current = gradeReview(
    current,
    second.id,
    "again",
    "Second twin answer.",
    now,
    second,
  );
  const incoming = { ...current, personalIdeas: [second, first] };
  assert.deepEqual(mergeLibraries(current, incoming), current);
});

test("merge reserves all incoming IDs and origins before allocating, without chained rewrites", () => {
  const current = libraryWith(entry("personal-conflict", "Local text."));
  const incoming = libraryWith(
    entry("personal-conflict", "Incoming conflict."),
    entry("personal-import-1", "Keep this original ID.", "personal-import-2"),
  );
  const merged = mergeLibraries(current, incoming);
  const variant = merged.personalIdeas.find(
    (item) => item.body === "Incoming conflict.",
  );
  assert.equal(variant?.id, "personal-import-3");
  assert.deepEqual(merged.collections[0].ideaIds, [
    "personal-conflict",
    "personal-import-3",
    "personal-import-1",
  ]);
  assert.deepEqual(mergeLibraries(current, incoming), merged);
});

test("exact matches are claimed before a different incoming ID can claim their content", () => {
  const existing = entry("personal-exact");
  const incomingTwin = entry(
    "personal-other",
    existing.body,
    existing.originId,
  );
  const merged = mergePersonalIdeas([existing], [incomingTwin, existing]);
  assert.equal(merged.remap.get(existing.id), existing.id);
  assert.notEqual(merged.remap.get(incomingTwin.id), existing.id);
  assert.equal(merged.personalIdeas.length, 2);
});

test("personal text rejects unpaired surrogates and preserves valid Unicode", () => {
  for (const body of ["broken \ud800", "broken \udc00"]) {
    assert.throws(() =>
      savePersonalIdea(
        emptyLibrary(),
        { ...input, body },
        "personal-unicode",
        now,
        null,
      ),
    );
    assert.throws(() =>
      parsePersonalIdeas([{ ...entry("personal-unicode"), prompt: body }]),
    );
  }
  const unicode = savePersonalIdea(
    emptyLibrary(),
    { ...input, body: '自分の考え。🌱\nA quoted "idea" and a backslash \\.' },
    "personal-unicode",
    now,
    null,
  );
  assert.deepEqual(importBackup(exportBackup(unicode)).library, unicode);
});

test("failed personal saves publish nothing and retry persists the full draft", async () => {
  const data = new Map<string, string>();
  let fail = true;
  const adapter: StorageAdapter = {
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail && key === storageKey) throw new Error("Disk unavailable");
      data.set(key, value);
    },
  };
  const store = new LibraryStore(adapter);
  await store.load();
  const change = (library: Library) =>
    savePersonalIdea(library, input, "personal-retry", now, null);
  await assert.rejects(store.update(change), /unavailable/i);
  assert.deepEqual(store.getSnapshot().library.personalIdeas, []);
  assert.equal(data.get(storageKey), undefined);
  fail = false;
  await store.update(change);
  const saved = store.getSnapshot().library;
  assert.equal(saved.personalIdeas[0].body, input.body);
  const restarted = new LibraryStore(adapter);
  await restarted.load();
  assert.deepEqual(restarted.getSnapshot().library, saved);
});
