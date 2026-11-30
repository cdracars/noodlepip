import assert from "node:assert/strict";
import test from "node:test";
import {
  emptyLibrary,
  markRead,
  parseLibrary,
  maxLibraryCharacters,
} from "./library.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import { ideas } from "./catalog.ts";
import { exportBackup, importBackup, mergeLibraries } from "./backup.ts";

function legacyV7() {
  const old = JSON.parse(JSON.stringify(markRead(emptyLibrary(), ideas[0].id)));
  old.version = 7;
  for (const key of ["explorationPreset", "hiddenSourceKeys", "storyPositionUpdatedAt"]) Reflect.deleteProperty(old.discovery, key);
  for (const key of ["planMode", "readingMinutes", "readerSurface"]) Reflect.deleteProperty(old.preferences, key);
  for (const idea of old.personalIdeas) Reflect.deleteProperty(idea, "sourceAttachment");

  delete old.preferences.language;
  delete old.preferences.searchPresets;
  old.reviews[0].reflection = "Keep my private thought.";
  old.reviews[0].suspended = true;
  old.collections[0].description = "Private description";
  return old;
}

test("a v7 library acquires the system language and later preset defaults without a storage write", async () => {
  const old = legacyV7();
  const raw = JSON.stringify(old);
  const migrated = parseLibrary(raw);
  assert.equal(migrated.version, 10);
  assert.deepEqual(migrated, {
    ...old,
    version: 10,
    preferences: { ...old.preferences, language: "system", searchPresets: [], planMode: "ideas", readingMinutes: 5, readerSurface: "paper" },
    discovery: { ...old.discovery, explorationPreset: "focused", hiddenSourceKeys: [], storyPositionUpdatedAt: {} },
  });
  assert.equal(JSON.stringify(migrated).length - raw.length, 182);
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
  assert.deepEqual(store.getSnapshot().library, migrated);
  assert.equal(writes, 0);
});

test("only current-schema supported language choices are accepted", () => {
  for (const language of ["system", "en", "es"]) {
    const current = emptyLibrary();
    assert.equal(
      parseLibrary(
        JSON.stringify({
          ...current,
          preferences: { ...current.preferences, language },
        }),
      ).preferences.language,
      language,
    );
  }
  for (const language of [undefined, null, "fr", "ES", 7, {}]) {
    const current = emptyLibrary();
    assert.throws(
      () =>
        parseLibrary(
          JSON.stringify({
            ...current,
            preferences: { ...current.preferences, language },
          }),
        ),
      /preferences/,
    );
  }
  for (const version of [5, 6, 7]) {
    const old = legacyV7();
    old.version = version;
    if (version < 7) {
      old.collections.forEach(
        (collection: { description?: string }) => delete collection.description,
      );
      old.reviews.forEach(
        (review: { suspended?: boolean }) => delete review.suspended,
      );
      delete old.preferences.pinnedCollectionIds;
    }
    if (version === 5) delete old.preferences.followAlongHighlight;
    old.preferences.language = "en";
    assert.throws(() => parseLibrary(JSON.stringify(old)), /language/);
  }
});

test("a full v7 canonical library gets language and later preset-default headroom while its raw cap stays fixed", () => {
  const old = legacyV7();
  old.personalIdeas = Array.from({ length: 100 }, (_, index) => ({
    id: `personal-lang-${index}`,
    originId: `personal-lang-${index}`,
    title: `Private ${index}`,
    body: "Body",
    prompt: "Question?",
    topic: "Learning",
    createdAt: 0,
    updatedAt: 0,
  }));
  for (const idea of old.personalIdeas) {
    const remaining = 546_799 - JSON.stringify(old).length;
    idea.body = "\u0001".repeat(
      Math.min(6000, Math.floor((remaining + 4) / 6)),
    );
    const rest = 546_799 - JSON.stringify(old).length;
    if (rest < 6) {
      idea.body += "x".repeat(rest);
      break;
    }
  }
  const raw = JSON.stringify(old);
  assert.equal(raw.length, 546_799);
  const migrated = parseLibrary(raw);
  assert.equal(JSON.stringify(migrated).length, 549_381);
  assert.equal(maxLibraryCharacters, 549_831);
  assert.throws(() => parseLibrary(raw + " "), /large/);
});

test("language save failure retains the accepted value, retry and backup merge/replace preserve its policy", async () => {
  const old = legacyV7();
  const raw = JSON.stringify(old);
  const data = new Map([[storageKey, raw]]);
  let fail = true;
  const store = new LibraryStore({
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      if (fail && key === storageKey) throw new Error("Write refused");
      data.set(key, value);
    },
  });
  await store.load();
  const change = (library: ReturnType<typeof emptyLibrary>) => ({
    ...library,
    preferences: { ...library.preferences, language: "es" as const },
  });
  await assert.rejects(store.update(change), /Write refused/);
  assert.equal(store.getSnapshot().library.preferences.language, "system");
  assert.equal(data.get(storageKey), raw);
  fail = false;
  await store.update(change);
  const accepted = store.getSnapshot().library;
  assert.equal(accepted.preferences.language, "es");
  const incoming = {
    ...accepted,
    preferences: { ...accepted.preferences, language: "en" as const },
  };
  assert.equal(mergeLibraries(accepted, incoming).preferences.language, "es");
  assert.deepEqual(importBackup(exportBackup(accepted)).library, accepted);
  await store.restore(exportBackup(incoming), "replace", accepted);
  assert.equal(store.getSnapshot().library.preferences.language, "en");
  const recovery = await store.getRecovery();
  assert.ok(recovery?.raw);
  assert.deepEqual(parseLibrary(recovery.raw), accepted);
});
