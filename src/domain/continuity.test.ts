import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFeed } from "./feed.ts";
import { setInterests } from "./discovery.ts";
import { addCollection, emptyLibrary, markRead } from "./library.ts";
import { ideas } from "./catalog.ts";
import { LibraryStore, storageKey } from "./storage.ts";
import { exportBackup } from "./backup.ts";

test("chosen interests govern the opening session before mixed-media slots", () => {
  const library = setInterests(emptyLibrary(), ["History", "Philosophy"]);
  const opening = buildFeed(library).slice(0, 5);
  assert.equal(opening.length, 5);
  assert.ok(
    opening.every(({ idea }) => ["History", "Philosophy"].includes(idea.topic)),
  );
  assert.deepEqual(buildFeed(library), buildFeed(library));
  assert.ok(
    buildFeed(library, { format: "watch" }).every(
      (entry) => entry.presentation === "watch",
    ),
  );
});

test("ordinary saves keep a session baseline while committed restore and recovery change it", async () => {
  const values = new Map<string, string>();
  const store = new LibraryStore({
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      values.set(key, value);
    },
  });
  assert.equal(store.getSnapshot().baselineRevision, 0);
  const server = store.getServerSnapshot();
  await store.load();
  assert.equal(store.getSnapshot().baselineRevision, 0);
  await store.update((library) => setInterests(library, ["History"]));
  assert.equal(store.getSnapshot().baselineRevision, 0);
  const replacement = addCollection(
    emptyLibrary(),
    "New baseline",
    "new-baseline",
  );
  await store.restore(
    exportBackup(replacement),
    "replace",
    store.getSnapshot().library,
  );
  assert.equal(store.getSnapshot().baselineRevision, 1);
  await store.restore(
    exportBackup(replacement),
    "replace",
    store.getSnapshot().library,
  );
  assert.equal(store.getSnapshot().baselineRevision, 1);
  const recovery = await store.getRecovery();
  assert.ok(recovery);
  await store.restoreRecovery(store.getSnapshot().library, recovery);
  assert.equal(store.getSnapshot().baselineRevision, 2);
  assert.equal(store.getServerSnapshot(), server);
  assert.equal(server.baselineRevision, 0);
});

test("a seen but unlearned card precedes an already-learned card even when unseen", () => {
  const library = markRead(emptyLibrary(), ideas[0].id);
  library.discovery.seenIds = [ideas[1].id];
  library.discovery.dismissedIds = ideas.slice(2).map((idea) => idea.id);
  assert.deepEqual(
    buildFeed(library).map(({ idea }) => idea.id),
    [ideas[1].id, ideas[0].id],
  );
});

test("failed writes and unchanged reloads preserve the baseline; changed reloads advance it", async () => {
  const values = new Map<string, string>();
  let failing = false;
  const store = new LibraryStore({
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      if (failing && key === storageKey) throw new Error("Storage unavailable");
      values.set(key, value);
    },
  });
  await store.load();
  const before = store.getSnapshot();
  failing = true;
  await assert.rejects(
    store.restore(
      exportBackup(setInterests(emptyLibrary(), ["Science"])),
      "replace",
      before.library,
    ),
  );
  assert.equal(store.getSnapshot(), before);
  failing = false;
  await store.reload();
  assert.equal(store.getSnapshot().baselineRevision, 0);
  values.set(
    storageKey,
    JSON.stringify(setInterests(emptyLibrary(), ["Science"])),
  );
  await store.reload();
  assert.equal(store.getSnapshot().baselineRevision, 1);
  await store.reload();
  assert.equal(store.getSnapshot().baselineRevision, 1);
  values.set(storageKey, "{unreadable");
  await store.reload();
  assert.equal(store.getSnapshot().phase, "error");
  assert.equal(store.getSnapshot().baselineRevision, 1);
});
