import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ContentPackRegistry, type PackRegistryIO } from "./pack-registry.ts";

const hash = (text: string | Uint8Array) =>
  createHash("sha256").update(text).digest("hex");
const manifest = (packId = "starter-pack") => ({
  packId,
  version: "1.0.0",
  title: "Starter",
  description: "Fixture",
  sizeBytes: 3,
  sha256: hash("abc"),
  license: "MIT",
  cardCount: 1,
  minAppVersion: "0.18.0",
});
async function fixture(t: test.TestContext) {
  const directory = await mkdtemp(join(tmpdir(), "pack-registry-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const io: PackRegistryIO = {
    async readPointer(slot) {
      try {
        return await readFile(join(directory, slot), "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
    async writePointer(slot, text) {
      await writeFile(join(directory, slot), text);
    },
    async sha256(text) {
      return hash(text);
    },
    async observePayload(identity) {
      const bytes = await readFile(
        join(directory, "packs", identity.packId, identity.sha256),
      );
      return { sizeBytes: bytes.length, sha256: hash(bytes) };
    },
  };
  async function place(packId = "starter-pack", text = "abc") {
    await mkdir(join(directory, "packs", packId), { recursive: true });
    await writeFile(
      join(directory, "packs", packId, manifest(packId).sha256),
      text,
    );
  }
  return { io, place, directory, registry: new ContentPackRegistry(io) };
}

test("registers verified metadata and reloads from the authoritative pointer files", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.registry.registerPack(manifest());
  assert.deepEqual(await new ContentPackRegistry(f.io).listPacks(), [
    manifest(),
  ]);
  assert.deepEqual(await f.registry.getPack("starter-pack"), manifest());
});

test("failed writes retain previous metadata and a retry reconciles a write that persisted before rejecting", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.place("second-pack");
  await f.registry.registerPack(manifest());
  let mode: "before" | "after" | "ok" = "before";
  const writer = f.io.writePointer;
  f.io.writePointer = async (slot, text) => {
    if (mode === "before") throw new Error("disk full");
    await writer(slot, text);
    if (mode === "after") throw new Error("lost acknowledgement");
  };
  await assert.rejects(f.registry.registerPack(manifest("second-pack")));
  assert.deepEqual(await f.registry.listPacks(), [manifest()]);
  mode = "after";
  await assert.rejects(f.registry.registerPack(manifest("second-pack")));
  assert.equal((await f.registry.getState()).health, "ready");
  assert.equal((await f.registry.listPacks()).length, 2);
  mode = "ok";
  await f.registry.registerPack(manifest("second-pack"));
  assert.equal((await new ContentPackRegistry(f.io).listPacks()).length, 2);
});

test("a resolved partial write is rejected and only the previous verified snapshot remains readable", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.place("second-pack");
  await f.registry.registerPack(manifest());
  const writer = f.io.writePointer;
  f.io.writePointer = (slot) => writer(slot, "{partial");
  await assert.rejects(f.registry.registerPack(manifest("second-pack")));
  assert.equal((await f.registry.getState()).health, "degraded");
  assert.deepEqual(await f.registry.listPacks(), [manifest()]);
  await assert.rejects(f.registry.registerPack(manifest("second-pack")));
});

test("corrupt or unreadable slots stay untouched while safe verified metadata remains read-only", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.registry.registerPack(manifest());
  await f.io.writePointer("b", "{broken");
  assert.deepEqual(await f.registry.listPacks(), [manifest()]);
  assert.equal((await f.registry.getState()).health, "degraded");
  await assert.rejects(f.registry.registerPack(manifest()));
  assert.equal(await f.io.readPointer("b"), "{broken");
  const reader = f.io.readPointer;
  f.io.readPointer = async (slot) => {
    if (slot === "b") throw new Error("IO error");
    return reader(slot);
  };
  assert.equal((await f.registry.getState()).health, "degraded");
  assert.deepEqual(await f.registry.listPacks(), [manifest()]);
});

test("wrong-hash bytes are refused on registration and never served after bytes change", async (t) => {
  const f = await fixture(t);
  await f.place("starter-pack", "bad");
  await assert.rejects(f.registry.registerPack(manifest()));
  assert.equal((await f.registry.getState()).health, "fresh");
  await f.place();
  await f.registry.registerPack(manifest());
  await f.place("starter-pack", "bad");
  assert.deepEqual(await f.registry.listPacks(), []);
  assert.equal((await f.registry.getState()).health, "degraded");
});

test("unregister removes only metadata and keeps payload bytes and previous pointer readable", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.registry.registerPack(manifest());
  const previous = await f.io.readPointer("a");
  await f.registry.unregisterPack("starter-pack");
  assert.deepEqual(await new ContentPackRegistry(f.io).listPacks(), []);
  assert.equal(
    await readFile(
      join(f.directory, "packs", "starter-pack", manifest().sha256),
      "utf8",
    ),
    "abc",
  );
  assert.equal(await f.io.readPointer("a"), previous);
});

test("concurrent registrations on one store serialize without losing either pack", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.place("second-pack");
  await Promise.all([
    f.registry.registerPack(manifest()),
    f.registry.registerPack(manifest("second-pack")),
  ]);
  assert.deepEqual(
    (await f.registry.listPacks()).map((pack) => pack.packId),
    ["second-pack", "starter-pack"],
  );
  assert.equal((await f.registry.getState()).generation, 2);
});

test("manifest input is detached before async work and returned metadata cannot mutate storage", async (t) => {
  const f = await fixture(t);
  await f.place();
  const input = manifest();
  const saving = f.registry.registerPack(input);
  input.title = "Changed by caller";
  await saving;
  const state = await f.registry.getState();
  assert.equal(state.packs[0].title, "Starter");
  assert.equal(Object.isFrozen(state), true);
  assert.equal(Object.isFrozen(state.packs), true);
  assert.equal(Object.isFrozen(state.packs[0]), true);
  assert.equal(
    (await new ContentPackRegistry(f.io).getPack("starter-pack"))?.title,
    "Starter",
  );
});

test("bootstrap interrupted after a persisted slot remains degraded and does not repair on reads", async (t) => {
  const f = await fixture(t);
  await f.place();
  const writer = f.io.writePointer;
  f.io.writePointer = async (slot, text) => {
    if (slot === "b") throw new Error("full");
    await writer(slot, text);
  };
  await assert.rejects(f.registry.registerPack(manifest()));
  assert.deepEqual(await f.registry.listPacks(), [manifest()]);
  assert.equal((await f.registry.getState()).health, "degraded");
  assert.equal(await f.io.readPointer("b"), null);
  await assert.rejects(f.registry.unregisterPack("starter-pack"));
});

test("equal-generation disagreement serves no ambiguous metadata and blocks writes", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.registry.registerPack(manifest());
  const conflicting = {
    formatVersion: 1,
    generation: 1,
    packs: [{ ...manifest(), title: "Conflicting" }],
  };
  await f.io.writePointer(
    "b",
    JSON.stringify({
      ...conflicting,
      checksum: hash(JSON.stringify(conflicting)),
    }),
  );
  assert.deepEqual(await f.registry.listPacks(), []);
  assert.equal((await f.registry.getState()).health, "degraded");
  await assert.rejects(f.registry.unregisterPack("starter-pack"));
});

test("unexpected fields, unsafe generations, oversize and bad checksums fail closed", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.registry.registerPack(manifest());
  const good = await f.io.readPointer("a");
  assert.ok(good);
  for (const invalid of [
    JSON.stringify({ ...JSON.parse(good), extra: true }),
    JSON.stringify({
      ...JSON.parse(good),
      generation: Number.MAX_SAFE_INTEGER + 1,
    }),
    JSON.stringify({ ...JSON.parse(good), checksum: "0".repeat(64) }),
    " ".repeat(262145),
  ]) {
    await f.io.writePointer("b", invalid);
    assert.equal((await f.registry.getState()).health, "degraded");
    assert.deepEqual(await f.registry.listPacks(), [manifest()]);
    await assert.rejects(f.registry.unregisterPack("starter-pack"));
    assert.equal(await f.io.readPointer("b"), invalid);
  }
});

test("an unreadable slot is never mistaken for a fresh empty registry", async (t) => {
  const f = await fixture(t);
  f.io.readPointer = async (slot) => {
    if (slot === "a") throw new Error("permission denied");
    return null;
  };
  assert.deepEqual(await f.registry.getState(), {
    health: "degraded",
    generation: null,
    packs: [],
  });
  await f.place();
  await assert.rejects(f.registry.registerPack(manifest()));
});

test("generation exhaustion rejects without changing either persisted pointer", async (t) => {
  const f = await fixture(t);
  await f.place();
  const body = {
    formatVersion: 1,
    generation: Number.MAX_SAFE_INTEGER,
    packs: [manifest()],
  };
  const pointer = JSON.stringify({
    ...body,
    checksum: hash(JSON.stringify(body)),
  });
  await f.io.writePointer("a", pointer);
  await f.io.writePointer("b", pointer);
  assert.equal((await f.registry.getState()).health, "ready");
  await assert.rejects(
    f.registry.unregisterPack("starter-pack"),
    /generation exhausted/,
  );
  assert.equal(await f.io.readPointer("a"), pointer);
  assert.equal(await f.io.readPointer("b"), pointer);
});

test("degraded payload reads retain only independently verified sibling metadata", async (t) => {
  const f = await fixture(t);
  await f.place();
  await f.place("second-pack");
  await f.registry.registerPack(manifest());
  await f.registry.registerPack(manifest("second-pack"));
  await f.place("starter-pack", "bad");
  assert.deepEqual(await f.registry.listPacks(), [manifest("second-pack")]);
  assert.equal((await f.registry.getState()).health, "degraded");
  await assert.rejects(f.registry.unregisterPack("starter-pack"));
});
