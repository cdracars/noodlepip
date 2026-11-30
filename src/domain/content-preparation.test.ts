import assert from "node:assert/strict";
import test from "node:test";
import { ideas } from "./catalog.ts";
import { emptyLibrary, markRead } from "./library.ts";
import { LibraryStore, recoveryKey, storageKey } from "./storage.ts";

async function fixture() {
  const original = JSON.stringify(emptyLibrary());
  const values = new Map([[storageKey, original]]);
  const writes: { key: string; value: string }[] = [];
  const store = new LibraryStore({
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      writes.push({ key, value });
      values.set(key, value);
    },
  });
  await store.load();
  return { store, values, writes, original };
}

test("rejected queued content preparation never runs the mutation or writes private storage", async () => {
  const { store, values, writes, original } = await fixture();
  let changed = false;
  await assert.rejects(
    store.update(
      (library) => {
        changed = true;
        return markRead(library, ideas[0].id);
      },
      async () => {
        throw new Error("Verified content is unavailable.");
      },
    ),
    /Verified content is unavailable/,
  );
  assert.equal(changed, false);
  assert.equal(values.get(storageKey), original);
  assert.equal(store.getSnapshot().phase, "ready");
  assert.deepEqual(store.getSnapshot().library, emptyLibrary());
  assert.deepEqual(writes, []);
});

test("a waiting mutation prepares only when it reaches the queue and observes the revision current at that time", async () => {
  const { store, writes } = await fixture();
  let release!: () => void;
  let entered!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  let currentRevision = 1;
  let preparedRevision = 0;
  const first = store.update(
    (library) => library,
    async () => {
      entered();
      await waiting;
    },
  );
  await started;
  const second = store.update(
    (library) => {
      assert.equal(preparedRevision, 2);
      return markRead(library, ideas[0].id);
    },
    async () => {
      preparedRevision = currentRevision;
    },
  );
  await Promise.resolve();
  assert.equal(preparedRevision, 0);
  currentRevision = 2;
  release();
  await Promise.all([first, second]);
  assert.equal(preparedRevision, 2);
  assert.deepEqual(store.getSnapshot().library.readIds, [ideas[0].id]);
  assert.deepEqual(
    writes.map((entry) => entry.key),
    [storageKey],
  );
});

test("prepared canonical no-ops still detect another writer before touching active or recovery bytes", async () => {
  const { store, values, writes } = await fixture();
  const recovery = JSON.stringify({
    version: 1,
    createdAt: "2026-11-30T00:00:00.000Z",
    raw: null,
  });
  values.set(recoveryKey, recovery);
  const other = emptyLibrary();
  other.preferences.dailyGoal = 3;
  const foreign = JSON.stringify(other);
  await assert.rejects(
    store.update(
      (library) => library,
      async () => {
        values.set(storageKey, foreign);
      },
    ),
    /another window/,
  );
  assert.equal(values.get(storageKey), foreign);
  assert.equal(values.get(recoveryKey), recovery);
  assert.equal(store.getSnapshot().phase, "error");
  assert.deepEqual(writes, []);
});

test("successful preparation with an unchanged candidate writes neither active nor recovery data", async () => {
  const { store, values, writes, original } = await fixture();
  const recovery = JSON.stringify({
    version: 1,
    createdAt: "2026-11-30T00:00:00.000Z",
    raw: null,
  });
  values.set(recoveryKey, recovery);
  let prepared = 0;
  await store.update(
    (library) => library,
    async () => {
      prepared++;
    },
  );
  assert.equal(prepared, 1);
  assert.equal(values.get(storageKey), original);
  assert.equal(values.get(recoveryKey), recovery);
  assert.deepEqual(writes, []);
});
