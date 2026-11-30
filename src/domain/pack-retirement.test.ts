import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { emptyLibrary, newReview, parseLibrary } from "./library.ts";
import { parsePackFile, type PackFile } from "./pack-file.ts";
import { raw, cardId, title } from "../../tests/fixtures/local-content-pack.ts";
import {
  rememberPackRetirements,
  recordPackRetirementsToStore,
} from "./pack-retirement.ts";
import { LibraryStore, storageKey } from "./storage.ts";

async function release(): Promise<PackFile> {
  const file = JSON.parse(raw);
  file.manifest.version = "2.0.0";
  const payload = JSON.parse(file.payloadText);
  payload.cards[0].id = "two";
  payload.stories[0].ideaIds = ["two"];
  file.payloadText = JSON.stringify(payload);
  file.manifest.sizeBytes = Buffer.byteLength(file.payloadText);
  file.manifest.sha256 = createHash("sha256")
    .update(file.payloadText)
    .digest("hex");
  file.revisions = [
    { kind: "card", itemId: "two", revision: 1 },
    { kind: "story", itemId: "source", revision: 2 },
  ];
  file.tombstones = [
    {
      kind: "card",
      itemId: "one",
      title,
      reason: "Original comparison retired.",
      retirementRevision: 2,
      replacement: "pack:original-test:card:two",
    },
  ];
  return parsePackFile(JSON.stringify(file), "0.25.0", async (bytes) =>
    createHash("sha256").update(bytes).digest("hex"),
  );
}
function privateLibrary() {
  let library = emptyLibrary();
  library.externalCards = [
    { id: cardId, title, packTitle: "Original local experiments" },
  ];
  library.readIds = [cardId];
  library.reviews = [newReview(cardId)];
  library.collections[0].ideaIds = [cardId];
  library.reviews[0].reflection = "My own comparison.";
  return parseLibrary(JSON.stringify(library));
}
test("known card retirements remember exact release metadata without moving private work", async () => {
  const file = await release();
  const before = privateLibrary();
  const after = rememberPackRetirements(before, file);
  assert.deepEqual(after.retiredCards, [
    {
      ideaId: cardId,
      title,
      reason: "Original comparison retired.",
      retirementRevision: 2,
      replacement: "pack:original-test:card:two",
    },
  ]);
  assert.deepEqual(after.packVersions, [
    { packId: "original-test", version: "2.0.0", digest: file.releaseDigest },
  ]);
  assert.deepEqual(
    {
      ...after,
      retiredCards: before.retiredCards,
      packVersions: before.packVersions,
    },
    before,
  );
  assert.deepEqual(parseLibrary(JSON.stringify(after)), after);
});
test("queued recording prepares fresh public storage and rejects a changed confirmed release", async () => {
  const expected = await release();
  const data = new Map([[storageKey, JSON.stringify(privateLibrary())]]);
  const store = new LibraryStore({
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      data.set(key, value);
    },
  });
  await store.load();
  let prepared = false;
  await recordPackRetirementsToStore(
    store,
    expected,
    () => {
      assert.equal(prepared, true);
      return expected;
    },
    async () => {
      prepared = true;
    },
  );
  assert.equal(store.getSnapshot().library.retiredCards.length, 1);
  const before = data.get(storageKey);
  await assert.rejects(
    recordPackRetirementsToStore(store, expected, () => undefined),
    /confirmed installed release/,
  );
  assert.equal(data.get(storageKey), before);
});

test("unknown retirement identities never create references or a release ledger entry", async () => {
  const before = emptyLibrary();
  assert.equal(rememberPackRetirements(before, await release()), before);
});

test("a failed private write keeps public confirmation separate and retries against fresh state", async () => {
  const file = await release();
  const before = privateLibrary();
  const data = new Map([[storageKey, JSON.stringify(before)]]);
  let fail = true;
  const store = new LibraryStore({
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      if (key === storageKey && fail) throw new Error("Private disk failure");
      data.set(key, value);
    },
  });
  await store.load();
  await assert.rejects(
    recordPackRetirementsToStore(store, file, () => file),
    /Private disk failure/,
  );
  assert.deepEqual(store.getSnapshot().library, before);
  fail = false;
  await store.reload();
  await recordPackRetirementsToStore(store, file, () => file);
  assert.equal(store.getSnapshot().library.retiredCards.length, 1);
});

test("unchanged recording writes nothing but still rejects bytes changed in another window", async () => {
  const file = await release();
  const initial = rememberPackRetirements(privateLibrary(), file);
  let active = JSON.stringify(initial);
  let writes = 0;
  const store = new LibraryStore({
    getItem: async (key) => (key === storageKey ? active : null),
    setItem: async (key, value) => {
      if (key === storageKey) {
        writes++;
        active = value;
      }
    },
  });
  await store.load();
  await recordPackRetirementsToStore(store, file, () => file);
  assert.equal(writes, 0);
  active = JSON.stringify({
    ...initial,
    collections: initial.collections.map((row) => ({
      ...row,
      name: "Elsewhere",
    })),
  });
  await assert.rejects(
    recordPackRetirementsToStore(store, file, () => file),
    /another window/,
  );
  assert.equal(writes, 0);
});

test("fresh preparation failure and a replaced release refuse every private write", async () => {
  const file = await release();
  let writes = 0;
  const initial = JSON.stringify(privateLibrary());
  const store = new LibraryStore({
    getItem: async (key) => (key === storageKey ? initial : null),
    setItem: async () => {
      writes++;
    },
  });
  await store.load();
  await assert.rejects(
    recordPackRetirementsToStore(
      store,
      file,
      () => file,
      async () => {
        throw new Error("Public storage blocked");
      },
    ),
    /Public storage blocked/,
  );
  assert.equal(writes, 0);
  await store.reload();
  await assert.rejects(
    recordPackRetirementsToStore(store, file, () => ({
      ...file,
      releaseDigest: "f".repeat(64),
    })),
    /confirmed installed release/,
  );
  assert.equal(writes, 0);
});

test("retirement conflicts are rejected through the shared portable metadata rules", async () => {
  const file = await release();
  const initial = rememberPackRetirements(privateLibrary(), file);
  const conflicting = {
    ...file,
    tombstones: file.tombstones.map((row) => ({
      ...row,
      reason: "Different reason at the same revision.",
    })),
  };
  assert.throws(
    () => rememberPackRetirements(initial, conflicting),
    /retirement-conflict/,
  );
  assert.equal(initial.retiredCards[0].reason, "Original comparison retired.");
});

test("caller mutation during preparation cannot change the requested release identity", async () => {
  const original = await release();
  const caller = structuredClone(original);
  const data = new Map([[storageKey, JSON.stringify(privateLibrary())]]);
  const store = new LibraryStore({
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      data.set(key, value);
    },
  });
  await store.load();
  await recordPackRetirementsToStore(
    store,
    caller,
    () => original,
    async () => {
      Object.assign(caller, { releaseDigest: "e".repeat(64) });
      Object.assign(caller.manifest, { version: "9.0.0" });
    },
  );
  assert.deepEqual(store.getSnapshot().library.packVersions, [
    {
      packId: original.manifest.packId,
      version: original.manifest.version,
      digest: original.releaseDigest,
    },
  ]);
});
