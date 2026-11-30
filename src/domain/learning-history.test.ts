import assert from "node:assert/strict";
import { test } from "node:test";
import { ideas } from "./catalog.ts";
import { learnIdea } from "./discovery.ts";
import { emptyLibrary, markRead, parseLibrary } from "./library.ts";
import {
  learningDays,
  learningSummary,
  setDailyGoal,
  setHiddenTopics,
  setReaderSize,
} from "./learning-history.ts";
import { buildFeed } from "./feed.ts";
import { mergeLibraries, exportBackup } from "./backup.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import { savePersonalIdea, removePersonalIdea } from "./personal-ideas.ts";

test("removing personal writing removes only that identity's dated and learning references", () => {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "My idea",
      topic: "Learning",
      body: "A complete original thought.",
      prompt: "Where could it help?",
    },
    "personal-owned",
    10,
    null,
  );
  library = learnIdea(
    learnIdea(library, "personal-owned", 20),
    ideas[0].id,
    21,
  );
  const after = removePersonalIdea(library, "personal-owned");
  assert.deepEqual(after.personalIdeas, []);
  assert.deepEqual(after.readIds, [ideas[0].id]);
  assert.deepEqual(after.learningEvents, [
    { ideaId: ideas[0].id, learnedAt: 21 },
  ]);
  assert.deepEqual(
    after.reviews.map((review) => review.ideaId),
    [ideas[0].id],
  );
  assert.ok(
    after.collections.every(
      (collection) => !collection.ideaIds.includes("personal-owned"),
    ),
  );
  assert.equal(library.personalIdeas.length, 1);
  assert.throws(() => removePersonalIdea(library, ideas[0].id), /personal/i);
});

test("failed learning/preferences saves keep bytes and published state and retry with backups and recovery", async () => {
  const data = new Map<string, string>();
  let fail = false;
  const store = new LibraryStore({
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail && key === storageKey) throw new Error("Full");
      data.set(key, value);
    },
  });
  await store.load();
  const now = new Date(2026, 10, 29, 12).getTime();
  const change = (library: ReturnType<typeof emptyLibrary>) =>
    setReaderSize(
      setDailyGoal(learnIdea(library, ideas[0].id, now), 10),
      "large",
    );
  const before = store.getSnapshot().library;
  fail = true;
  await assert.rejects(store.update(change), /Full/);
  assert.equal(store.getSnapshot().library, before);
  assert.equal(data.get(storageKey), undefined);
  fail = false;
  await store.update(change);
  const saved = store.getSnapshot().library;
  assert.equal(saved.learningEvents[0].learnedAt, now);
  assert.equal(saved.preferences.dailyGoal, 10);
  await store.restore(exportBackup(emptyLibrary()), "replace", saved);
  const recovery = await store.getRecovery();
  assert.ok(recovery);
  await store.restoreRecovery(store.getSnapshot().library, recovery);
  assert.deepEqual(store.getSnapshot().library, saved);
  assert.deepEqual(parseLibrary(data.get(storageKey)!), saved);
});

test("history merge keeps the earliest known date and current preferences without dating legacy reads", () => {
  const now = new Date(2026, 10, 29, 12).getTime();
  let current = setDailyGoal(learnIdea(emptyLibrary(), ideas[0].id, now), 10);
  current = setHiddenTopics(current, ["History"]);
  let incoming = setReaderSize(
    learnIdea(emptyLibrary(), ideas[0].id, now - 100),
    "largest",
  );
  incoming = setHiddenTopics(markRead(incoming, ideas[1].id), ["Science"]);
  const merged = mergeLibraries(current, incoming);
  assert.deepEqual(merged.learningEvents, [
    { ideaId: ideas[0].id, learnedAt: now - 100 },
  ]);
  assert.deepEqual(merged.preferences, {
    dailyGoal: 10,
    readerSize: "standard",
    hiddenTopics: ["Science", "History"],
    followAlongHighlight: true,
    pinnedCollectionIds: [],
    language: "system",
    searchPresets: [],
      planMode: "ideas", readingMinutes: 5, readerSurface: "paper",
  });
  assert.deepEqual(mergeLibraries(merged, incoming), merged);
  assert.deepEqual(mergeLibraries(merged, merged), merged);
  assert.equal(learningSummary(merged, now).totalUndated, 1);
  assert.deepEqual(parseLibrary(JSON.stringify(merged)), merged);
});

test("personal-ID collisions remap dated history without fusing different ideas", () => {
  const input = {
    title: "Private idea",
    topic: "Learning" as const,
    body: "The local thought.",
    prompt: "When could it help?",
  };
  const current = learnIdea(
    savePersonalIdea(emptyLibrary(), input, "personal-collision", 1, null),
    "personal-collision",
    20,
  );
  const incoming = learnIdea(
    savePersonalIdea(
      emptyLibrary(),
      { ...input, body: "An independently edited thought." },
      "personal-collision",
      1,
      null,
    ),
    "personal-collision",
    10,
  );
  const merged = mergeLibraries(current, incoming);
  const variant = merged.personalIdeas.find(
    (idea) => idea.body === "An independently edited thought.",
  )!;
  assert.notEqual(variant.id, "personal-collision");
  assert.deepEqual(merged.learningEvents, [
    { ideaId: "personal-collision", learnedAt: 20 },
    { ideaId: variant.id, learnedAt: 10 },
  ]);
  assert.deepEqual(mergeLibraries(merged, incoming), merged);
});

test("history uses calendar days across daylight-saving boundaries", () => {
  const previousZone = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    const now = new Date(2026, 2, 9, 12).getTime();
    const library = learnIdea(
      emptyLibrary(),
      ideas[0].id,
      new Date(2026, 2, 8, 0, 30).getTime(),
    );
    assert.deepEqual(
      learningDays(library, now, 3).map(({ day, count }) => ({ day, count })),
      [
        { day: "2026-03-09", count: 0 },
        { day: "2026-03-08", count: 1 },
        { day: "2026-03-07", count: 0 },
      ],
    );
  } finally {
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
  }
});

test("learning preferences validate, preserve learning and hide topics only from discovery", () => {
  const before = emptyLibrary();
  const after = setReaderSize(
    setDailyGoal(
      setHiddenTopics(before, ["Science", "History", "Science"]),
      10,
    ),
    "largest",
  );
  assert.deepEqual(after.preferences, {
    hiddenTopics: ["Science", "History"],
    dailyGoal: 10,
    readerSize: "largest",
    followAlongHighlight: true,
    pinnedCollectionIds: [],
    language: "system",
    searchPresets: [],
      planMode: "ideas", readingMinutes: 5, readerSurface: "paper",
  });
  assert.deepEqual(after.readIds, []);
  assert.deepEqual(after.learningEvents, []);
  assert.deepEqual(after.reviews, []);
  assert.ok(
    buildFeed(after).every(
      ({ idea }) => !["Science", "History"].includes(idea.topic),
    ),
  );
  assert.throws(() => setDailyGoal(before, 4), /goal/i);
  assert.throws(() => setHiddenTopics(before, ["Missing"]), /topic/i);
  assert.throws(() => setReaderSize(before, "tiny"), /size/i);
});

test("local-day history includes empty days and keeps old undated learning out of today", () => {
  const now = new Date(2026, 10, 29, 12).getTime();
  const midnight = new Date(2026, 10, 29).getTime();
  let library = markRead(emptyLibrary(), ideas[0].id);
  library = learnIdea(library, ideas[1].id, midnight - 1);
  library = learnIdea(library, ideas[2].id, midnight);
  library = learnIdea(library, ideas[3].id, now);
  assert.deepEqual(learningSummary(library, now), {
    todayCount: 2,
    goal: 5,
    remaining: 3,
    totalDated: 3,
    totalUndated: 1,
  });
  const days = learningDays(library, now, 3);
  assert.deepEqual(
    days.map(({ day, count }) => ({ day, count })),
    [
      { day: "2026-11-29", count: 2 },
      { day: "2026-11-28", count: 1 },
      { day: "2026-11-27", count: 0 },
    ],
  );
  assert.deepEqual(days[0].ideaIds, [ideas[2].id, ideas[3].id]);
});

test("only first explicit learning receives a date and repeated learning preserves schedules", () => {
  const now = new Date(2026, 10, 29, 12).getTime();
  const before = markRead(emptyLibrary(), ideas[0].id);
  const after = learnIdea(before, ideas[1].id, now);
  assert.deepEqual(after.learningEvents, [
    { ideaId: ideas[1].id, learnedAt: now },
  ]);
  assert.deepEqual(after.reviews[0], before.reviews[0]);
  assert.equal(after.reviews[1].dueAt, now + 86_400_000);
  assert.equal(learnIdea(after, ideas[1].id, now + 50), after);
  assert.equal(learnIdea(after, ideas[0].id, now), after);
  assert.deepEqual(before.learningEvents, []);
});
