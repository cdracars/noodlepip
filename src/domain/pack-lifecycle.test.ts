import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  mkdtemp,
  readFile,
  writeFile,
  mkdir,
  rm,
  readdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test, type TestContext } from "node:test";
import { ContentPackRegistry, type PackRegistryIO } from "./pack-registry.ts";
import { serializePackFile } from "./pack-file.ts";
import { PackLifecycle, type PackLifecycleIO } from "./pack-lifecycle.ts";

const sha256 = async (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
const digestText = async (text: string) =>
  sha256(new TextEncoder().encode(text));

function sample(
  version = "1.0.0",
  body = "An original thought.",
  revision = 1,
  packId = "sample",
) {
  const payloadText = JSON.stringify({
    formatVersion: 1,
    cards: [
      {
        id: "card-a",
        title: "A card",
        topic: "Science",
        body,
        prompt: "What changed?",
      },
    ],
    stories: [
      {
        id: "story-a",
        title: "A story",
        subtitle: "One thought",
        author: "An author",
        kind: "original",
        sourceUrl: "",
        topic: "Science",
        accent: "#245C4F",
        ideaIds: ["card-a"],
        summary: "An original story.",
      },
    ],
    checks: [],
    media: [],
  });
  return JSON.stringify({
    format: "noodlepip.content-pack",
    formatVersion: 1,
    manifest: {
      packId,
      version,
      title: "Sample",
      description: "Original test text.",
      sizeBytes: Buffer.byteLength(payloadText),
      sha256: createHash("sha256").update(payloadText).digest("hex"),
      license: "CC0-1.0",
      cardCount: 1,
      minAppVersion: "0.25.0",
    },
    payloadText,
    language: "en",
    attribution: {
      label: "Original test author",
      url: "https://example.org/source",
    },
    revisions: [
      { kind: "card", itemId: "card-a", revision },
      { kind: "story", itemId: "story-a", revision },
    ],
    tombstones: [],
  });
}
function rewritePayload(
  raw: string,
  transform: (
    payload: ReturnType<typeof JSON.parse>,
    container: ReturnType<typeof JSON.parse>,
  ) => void,
): string {
  const container = JSON.parse(raw),
    payload = JSON.parse(container.payloadText);
  transform(payload, container);
  container.payloadText = JSON.stringify(payload);
  container.manifest.sizeBytes = Buffer.byteLength(container.payloadText);
  container.manifest.sha256 = createHash("sha256")
    .update(container.payloadText)
    .digest("hex");
  container.manifest.cardCount = payload.cards.length;
  return JSON.stringify(container);
}
function quotedPack(count: number, revision: number): string {
  return rewritePayload(sample(`1.${revision}.0`), (payload, container) => {
    payload.cards = Array.from({ length: count }, (_, i) => ({
      id: `card-${i}`,
      title: `Card ${i}`,
      topic: "Science",
      body: '"'.repeat(6000),
      prompt: "What changed?",
    }));
    payload.stories = Array.from(
      { length: Math.ceil(count / 100) },
      (_, i) => ({
        ...payload.stories[0],
        id: `story-${i}`,
        ideaIds: payload.cards
          .slice(i * 100, (i + 1) * 100)
          .map((card: { id: string }) => card.id),
      }),
    );
    container.revisions = [
      ...payload.cards.map((card: { id: string }) => ({
        kind: "card",
        itemId: card.id,
        revision,
      })),
      ...payload.stories.map((story: { id: string }) => ({
        kind: "story",
        itemId: story.id,
        revision,
      })),
    ];
  });
}
async function host(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "noodlepip-lifecycle-"));
  const sentinel = join(root, "library.json");
  await writeFile(sentinel, "private-library-sentinel");
  t.after(async () => {
    assert.equal(await readFile(sentinel, "utf8"), "private-library-sentinel");
    assert.equal(dirname(resolve(root)), resolve(tmpdir()));
    assert.ok(root.startsWith(join(tmpdir(), "noodlepip-lifecycle-")));
    await rm(root, { recursive: true, force: true });
  });
  async function readOptional(path: string) {
    try {
      return await readFile(path, "utf8");
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ENOENT"
      )
        return null;
      throw error;
    }
  }
  async function immutable(path: string, text: string) {
    const previous = await readOptional(path);
    if (previous !== null) {
      if (previous !== text) throw new Error("Immutable bytes changed");
      return;
    }
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text, { flag: "wx" });
  }
  const registryIO: PackRegistryIO = {
    readPointer: (slot) => readOptional(join(root, `registry-${slot}.json`)),
    writePointer: (slot, text) =>
      writeFile(join(root, `registry-${slot}.json`), text),
    sha256: digestText,
    async observePayload({ packId, sha256: digest }) {
      const bytes = await readFile(
        join(root, "packs", packId, digest, "payload"),
      );
      return { sizeBytes: bytes.length, sha256: await sha256(bytes) };
    },
  };
  const registry = new ContentPackRegistry(registryIO);
  let pending: Promise<unknown> = Promise.resolve();
  const io: PackLifecycleIO = {
    registry,
    sha256,
    exclusive<T>(action: () => Promise<T>): Promise<T> {
      const result = pending.then(action);
      pending = result.catch(() => undefined);
      return result;
    },
    readState: (slot) => readOptional(join(root, `state-${slot}.json`)),
    writeState: (slot, text) =>
      writeFile(join(root, `state-${slot}.json`), text),
    async place(file) {
      await immutable(
        join(
          root,
          "packs",
          file.manifest.packId,
          file.manifest.sha256,
          "payload",
        ),
        file.payloadText,
      );
      await immutable(
        join(
          root,
          "packs",
          file.manifest.packId,
          "releases",
          file.releaseDigest,
        ),
        serializePackFile(file),
      );
    },
    readRelease: (packId, digest) =>
      readFile(join(root, "packs", packId, "releases", digest), "utf8"),
    async removePack(packId) {
      const target = resolve(root, "packs", packId);
      assert.equal(dirname(target), resolve(root, "packs"));
      await rm(target, { recursive: true, force: true });
    },
    async prunePackFiles(packId, keep) {
      const target = resolve(root, "packs", packId);
      assert.equal(dirname(target), resolve(root, "packs"));
      for (const entry of await readdir(target)) {
        if (entry === "releases" || entry === keep.payloadSha256) continue;
        const owned = resolve(target, entry);
        assert.equal(dirname(owned), target);
        await rm(owned, { recursive: true, force: true });
      }
      const releases = join(target, "releases");
      for (const entry of await readdir(releases)) {
        if (entry === keep.releaseDigest) continue;
        const owned = resolve(releases, entry);
        assert.equal(dirname(owned), releases);
        await rm(owned, { force: true });
      }
    },
  };
  return { root, io, registryIO, lifecycle: new PackLifecycle(io, "0.25.0") };
}

test("a local pack is verified, installed and read from a new lifecycle without touching private data", async (t) => {
  const { io, lifecycle } = await host(t);
  const file = await lifecycle.inspect(sample());
  assert.equal(await lifecycle.install(file), "installed");
  const snapshot = await new PackLifecycle(io, "0.25.0").getSnapshot();
  assert.equal(snapshot.packs.length, 1);
  assert.equal(snapshot.packs[0].payload.cards[0].body, "An original thought.");
  assert.equal(snapshot.packs[0].releaseDigest, file.releaseDigest);
  assert.deepEqual(snapshot.versions, [
    { packId: "sample", version: "1.0.0", digest: file.releaseDigest },
  ]);
  assert.equal(snapshot.retainedIndex.length, 2);
  assert.deepEqual(snapshot.history, []);
  assert.deepEqual(snapshot.cleanup, []);
});

test("an identical active release is reverified without rotating metadata or placing bytes", async (t) => {
  const { io, lifecycle } = await host(t);
  const file = await lifecycle.inspect(sample());
  await lifecycle.install(file);
  let writes = 0,
    places = 0;
  const write = io.writeState,
    place = io.place;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  io.place = async (...args) => {
    places++;
    return place(...args);
  };
  assert.equal(await lifecycle.install(file), "unchanged");
  assert.equal(writes, 0);
  assert.equal(places, 0);
  const original = io.readRelease;
  io.readRelease = async () => "invalid release";
  await assert.rejects(lifecycle.install(file));
  io.readRelease = original;
  assert.equal((await lifecycle.getSnapshot()).packs.length, 1);
});

test("reusing a known pack version with different release bytes rejects before state or assets change", async (t) => {
  const { io, lifecycle } = await host(t);
  const first = await lifecycle.inspect(sample());
  await lifecycle.install(first);
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  const changed = await lifecycle.inspect(
    sample("1.0.0", "Different writing.", 2),
  );
  await assert.rejects(lifecycle.install(changed));
  assert.equal(writes, 0);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].releaseDigest,
    first.releaseDigest,
  );
});

test("an explicit newer release preserves earlier verified snapshots and publishes only the reread release", async (t) => {
  const { io, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample()));
  const next = await lifecycle.inspect(
    sample("1.1.0", "A revised thought.", 2),
  );
  assert.equal(await lifecycle.install(next), "updated");
  const snapshot = await new PackLifecycle(io, "0.25.0").getSnapshot();
  assert.equal(snapshot.packs[0].payload.cards[0].body, "A revised thought.");
  assert.equal(snapshot.versions.length, 2);
  assert.equal(snapshot.history.length, 2);
  assert.ok(
    snapshot.history.some(
      (entry) =>
        entry.identity.kind === "card" &&
        entry.text.includes("An original thought."),
    ),
  );
  assert.equal(snapshot.retainedIndex.length, 4);
});

test("changed editorial bytes cannot reuse a revision even in a newer pack version", async (t) => {
  const { io, lifecycle } = await host(t);
  const first = await lifecycle.inspect(sample());
  await lifecycle.install(first);
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  await assert.rejects(
    lifecycle.install(
      await lifecycle.inspect(
        sample("1.1.0", "Changed without a revision.", 1),
      ),
    ),
  );
  assert.equal(writes, 0);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].releaseDigest,
    first.releaseDigest,
  );
});

test("release metadata updates can retain identical editorial revisions without duplicate archive rows", async (t) => {
  const { lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample()));
  await lifecycle.install(await lifecycle.inspect(sample("1.1.0")));
  await lifecycle.install(await lifecycle.inspect(sample("1.2.0")));
  const result = await lifecycle.getSnapshot();
  assert.equal(result.versions.length, 3);
  assert.equal(result.retainedIndex.length, 2);
  assert.deepEqual(result.history, []);
});

test("older or equal-precedence differently named versions cannot roll back a known release", async (t) => {
  const { io, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample("2.0.0")));
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  for (const version of ["1.9.9", "2.0.0-rc.1", "2.0.0+other-build"]) {
    await assert.rejects(
      lifecycle.install(await lifecycle.inspect(sample(version))),
    );
  }
  assert.equal(writes, 0);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].manifest.version,
    "2.0.0",
  );
});

test("item revisions cannot move backwards inside a newer release", async (t) => {
  const { lifecycle } = await host(t);
  await lifecycle.install(
    await lifecycle.inspect(sample("1.0.0", "Same thought.", 3)),
  );
  await assert.rejects(
    lifecycle.install(
      await lifecycle.inspect(sample("1.1.0", "Same thought.", 2)),
    ),
  );
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].manifest.version,
    "1.0.0",
  );
});

test("an omitted card requires an explicit increased tombstone, which is indexed and keeps old text", async (t) => {
  const { lifecycle } = await host(t);
  const earlier = rewritePayload(sample(), (payload, container) => {
    payload.cards.push({ ...payload.cards[0], id: "card-b", title: "B card" });
    payload.stories[0].ideaIds.push("card-b");
    container.revisions.push({ kind: "card", itemId: "card-b", revision: 1 });
  });
  await lifecycle.install(await lifecycle.inspect(earlier));
  const omitted = rewritePayload(
    sample("1.1.0", "An original thought.", 2),
    (payload, container) => {
      payload.cards[0].id = "card-b";
      payload.cards[0].title = "B card";
      payload.stories[0].ideaIds = ["card-b"];
      container.revisions[0].itemId = "card-b";
    },
  );
  await assert.rejects(lifecycle.install(await lifecycle.inspect(omitted)));
  const explicit = JSON.parse(omitted);
  explicit.tombstones = [
    {
      kind: "card",
      itemId: "card-a",
      title: "A card",
      reason: "An explicit test retirement.",
      retirementRevision: 2,
      replacement: null,
    },
  ];
  assert.equal(
    await lifecycle.install(await lifecycle.inspect(JSON.stringify(explicit))),
    "updated",
  );
  const result = await lifecycle.getSnapshot();
  assert.ok(
    result.history.some(
      (entry) => entry.identity.itemId === "card-a" && entry.revision === 1,
    ),
  );
  assert.ok(
    result.retainedIndex.some(
      (entry) => entry.identity.itemId === "card-a" && entry.revision === 2,
    ),
  );
});

test("eight known revisions fit and a ninth rejects before rotating state or evicting history", async (t) => {
  const { io, lifecycle } = await host(t);
  for (let revision = 1; revision <= 8; revision++)
    await lifecycle.install(
      await lifecycle.inspect(
        sample(`1.${revision}.0`, `Thought ${revision}.`, revision),
      ),
    );
  const before = await lifecycle.getSnapshot();
  assert.equal(before.history.length, 14);
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  await assert.rejects(
    lifecycle.install(
      await lifecycle.inspect(sample("1.9.0", "Thought nine.", 9)),
    ),
  );
  assert.equal(writes, 0);
  assert.deepEqual(await lifecycle.getSnapshot(), before);
});

test("removal unpublishes before deleting assets, retains proof, and exact reinstall reconnects only the same release", async (t) => {
  const { io, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample()));
  const latest = await lifecycle.inspect(sample("1.1.0", "Revised text.", 2));
  await lifecycle.install(latest);
  const remove = io.removePack;
  io.removePack = async (id) => {
    assert.equal((await io.registry.getState()).packs.length, 0);
    return remove(id);
  };
  assert.deepEqual(await lifecycle.remove("sample"), { retainedBytes: false });
  const absent = await lifecycle.getSnapshot();
  assert.deepEqual(absent.packs, []);
  assert.deepEqual(absent.history, []);
  assert.deepEqual(absent.cleanup, []);
  assert.equal(absent.retainedIndex.length, 4);
  assert.equal(absent.versions.length, 2);
  assert.equal(await lifecycle.install(latest), "installed");
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].releaseDigest,
    latest.releaseDigest,
  );
  await lifecycle.remove("sample");
  await assert.rejects(
    lifecycle.install(
      await lifecycle.inspect(sample("1.1.0", "Other bytes.", 3)),
    ),
  );
  await assert.rejects(lifecycle.install(await lifecycle.inspect(sample())));
});

test("failed deletion stays explicit and blocks reinstall until cleanup succeeds", async (t) => {
  const { io, lifecycle } = await host(t);
  const file = await lifecycle.inspect(sample());
  await lifecycle.install(file);
  const remove = io.removePack;
  io.removePack = async () => {
    throw new Error("Storage refused deletion");
  };
  assert.deepEqual(await lifecycle.remove("sample"), { retainedBytes: true });
  assert.deepEqual((await lifecycle.getSnapshot()).cleanup, ["sample"]);
  assert.deepEqual((await lifecycle.getSnapshot()).packs, []);
  await assert.rejects(lifecycle.install(file));
  assert.deepEqual(await lifecycle.retryCleanup("sample"), {
    retainedBytes: true,
  });
  io.removePack = remove;
  assert.deepEqual(await lifecycle.retryCleanup("sample"), {
    retainedBytes: false,
  });
  assert.deepEqual((await lifecycle.getSnapshot()).cleanup, []);
  assert.equal(await lifecycle.install(file), "installed");
  assert.deepEqual(await lifecycle.retryCleanup("unknown-pack"), {
    retainedBytes: false,
  });
});

test("checksummed but invalid lifecycle metadata is preserved and blocks further mutations", async (t) => {
  for (const change of [
    (row: Record<string, unknown>) => {
      row.generation = -1;
    },
    (row: Record<string, unknown>) => {
      row.cleanup = ["../foreign"];
    },
    (row: Record<string, unknown>) => {
      row.cleanup = ["sample", "sample"];
    },
  ]) {
    const { io, lifecycle } = await host(t);
    await lifecycle.install(await lifecycle.inspect(sample()));
    const source = await io.readState("a");
    assert.ok(source);
    const value = JSON.parse(source);
    delete value.checksum;
    change(value);
    value.checksum = await digestText(JSON.stringify(value));
    const broken = JSON.stringify(value);
    await io.writeState("a", broken);
    await io.writeState("b", broken);
    await assert.rejects(lifecycle.getSnapshot());
    await assert.rejects(
      lifecycle.install(await lifecycle.inspect(sample("1.1.0"))),
    );
    assert.equal(await io.readState("a"), broken);
    assert.equal(await io.readState("b"), broken);
  }
});

test("a valid checksum cannot hide a missing retained identity proof for active content", async (t) => {
  const { io, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample()));
  const source = await io.readState("a");
  assert.ok(source);
  const value = JSON.parse(source);
  delete value.checksum;
  value.retainedIndex = [];
  value.checksum = await digestText(JSON.stringify(value));
  const broken = JSON.stringify(value);
  await io.writeState("a", broken);
  await io.writeState("b", broken);
  await assert.rejects(lifecycle.getSnapshot());
  await assert.rejects(lifecycle.remove("sample"));
  assert.equal((await io.registry.getState()).packs.length, 1);
});

test("the historical budget includes escaped stored snapshots and ledger bytes before any state write", async (t) => {
  const { io, lifecycle } = await host(t);
  function large(revision: number) {
    return rewritePayload(sample(`1.${revision}.0`), (payload, container) => {
      payload.cards = Array.from({ length: 400 }, (_, i) => ({
        id: `card-${i}`,
        title: `Card ${i}`,
        topic: "Science",
        body: '"'.repeat(6000),
        prompt: "What changed?",
      }));
      payload.stories = Array.from({ length: 4 }, (_, i) => ({
        ...payload.stories[0],
        id: `story-${i}`,
        ideaIds: payload.cards
          .slice(i * 100, (i + 1) * 100)
          .map((card: { id: string }) => card.id),
      }));
      container.revisions = [
        ...payload.cards.map((card: { id: string }) => ({
          kind: "card",
          itemId: card.id,
          revision,
        })),
        ...payload.stories.map((story: { id: string }) => ({
          kind: "story",
          itemId: story.id,
          revision,
        })),
      ];
    });
  }
  await lifecycle.install(await lifecycle.inspect(large(1)));
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  await assert.rejects(lifecycle.install(await lifecycle.inspect(large(2))));
  assert.equal(writes, 0);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].manifest.version,
    "1.1.0",
  );
});

test("generation exhaustion refuses before corrupting the last valid pointer", async (t) => {
  const { io, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample()));
  const source = await io.readState("a");
  assert.ok(source);
  const value = JSON.parse(source);
  delete value.checksum;
  value.generation = Number.MAX_SAFE_INTEGER;
  value.cleanup = [];
  value.checksum = await digestText(JSON.stringify(value));
  const exhausted = JSON.stringify(value);
  await io.writeState("a", exhausted);
  await io.writeState("b", exhausted);
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  await assert.rejects(
    lifecycle.install(await lifecycle.inspect(sample("1.1.0"))),
  );
  assert.equal(writes, 0);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].manifest.version,
    "1.0.0",
  );
});

test("failed placement reserves identity, publishes no candidate and permits only an identical retry", async (t) => {
  const { io, lifecycle } = await host(t);
  const file = await lifecycle.inspect(sample());
  const place = io.place;
  io.place = async () => {
    throw new Error("Placement failed");
  };
  await assert.rejects(lifecycle.install(file));
  assert.deepEqual((await lifecycle.getSnapshot()).packs, []);
  assert.equal(
    (await lifecycle.getSnapshot()).versions[0].digest,
    file.releaseDigest,
  );
  await assert.rejects(
    lifecycle.install(
      await lifecycle.inspect(sample("1.0.0", "Different reserved bytes.", 2)),
    ),
  );
  io.place = place;
  assert.deepEqual(await lifecycle.retryCleanup("sample"), {
    retainedBytes: false,
  });
  assert.equal(await lifecycle.install(file), "installed");
});

test("an invalid placed release blocks registry publication and a verified retry remains possible", async (t) => {
  const { io, lifecycle } = await host(t);
  const file = await lifecycle.inspect(sample());
  const read = io.readRelease;
  io.readRelease = async () => "{unreadable";
  await assert.rejects(lifecycle.install(file));
  assert.deepEqual((await io.registry.getState()).packs, []);
  io.readRelease = read;
  assert.deepEqual(await lifecycle.retryCleanup("sample"), {
    retainedBytes: false,
  });
  assert.equal(await lifecycle.install(file), "installed");
});

test("registry publication failure retains the prior verified release and archived proof for retry", async (t) => {
  const { io, registryIO, lifecycle } = await host(t);
  const first = await lifecycle.inspect(sample());
  await lifecycle.install(first);
  const next = await lifecycle.inspect(sample("1.1.0", "Updated text.", 2));
  const write = registryIO.writePointer;
  registryIO.writePointer = async () => {
    throw new Error("Publication refused");
  };
  await assert.rejects(lifecycle.install(next));
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].releaseDigest,
    first.releaseDigest,
  );
  assert.equal((await lifecycle.getSnapshot()).versions.length, 2);
  registryIO.writePointer = write;
  assert.deepEqual(await lifecycle.retryCleanup("sample"), {
    retainedBytes: false,
  });
  assert.equal(await lifecycle.install(next), "updated");
  assert.equal((await io.registry.getState()).packs[0].version, "1.1.0");
});

test("a write that persists then throws during bootstrap preserves bytes and freezes without repair", async (t) => {
  const { io, lifecycle } = await host(t);
  const file = await lifecycle.inspect(sample());
  const write = io.writeState;
  io.writeState = async (...args) => {
    await write(...args);
    throw new Error("Stored before failure");
  };
  await assert.rejects(lifecycle.install(file));
  const retained = await io.readState("a");
  assert.ok(retained);
  assert.equal(await io.readState("b"), null);
  io.writeState = write;
  await assert.rejects(lifecycle.getSnapshot());
  await assert.rejects(lifecycle.install(file));
  assert.equal(await io.readState("a"), retained);
  assert.equal(await io.readState("b"), null);
  assert.deepEqual((await io.registry.getState()).packs, []);
});

test("two instances share one host writer lock and retain separate packs with colliding local IDs", async (t) => {
  const { io, lifecycle } = await host(t);
  const second = new PackLifecycle(io, "0.25.0");
  const a = await lifecycle.inspect(sample("1.0.0", "A text.", 1, "pack-a"));
  const b = await second.inspect(sample("1.0.0", "B text.", 1, "pack-b"));
  const place = io.place;
  let inflight = 0,
    maximum = 0;
  io.place = async (file) => {
    inflight++;
    maximum = Math.max(maximum, inflight);
    await new Promise((done) => setTimeout(done, 10));
    try {
      await place(file);
    } finally {
      inflight--;
    }
  };
  assert.deepEqual(
    await Promise.all([lifecycle.install(a), second.install(b)]),
    ["installed", "installed"],
  );
  assert.equal(maximum, 1);
  assert.equal((await lifecycle.getSnapshot()).packs.length, 2);
  assert.equal((await lifecycle.getSnapshot()).retainedIndex.length, 4);
  await lifecycle.remove("pack-a");
  const remaining = await second.getSnapshot();
  assert.equal(remaining.packs.length, 1);
  assert.equal(remaining.packs[0].payload.cards[0].body, "B text.");
});

test("install rejects changed inspected metadata instead of silently installing a different preview", async (t) => {
  const { io, lifecycle } = await host(t);
  const file = await lifecycle.inspect(sample());
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  await assert.rejects(lifecycle.install({ ...file, language: "es" }));
  assert.equal(writes, 0);
  assert.deepEqual((await lifecycle.getSnapshot()).packs, []);
});

test("100 retained release versions fit and a 101st rejects without evicting proof", async (t) => {
  const { io, lifecycle } = await host(t);
  for (let version = 0; version < 100; version++)
    await lifecycle.install(await lifecycle.inspect(sample(`1.0.${version}`)));
  assert.equal((await lifecycle.getSnapshot()).versions.length, 100);
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  await assert.rejects(
    lifecycle.install(await lifecycle.inspect(sample("1.0.100"))),
  );
  assert.equal(writes, 0);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].manifest.version,
    "1.0.99",
  );
});

test("omitted checks and stories require their own explicit tombstones", async (t) => {
  const { lifecycle } = await host(t);
  const earlier = rewritePayload(sample(), (payload, container) => {
    payload.checks = [
      {
        id: "check-a",
        ideaId: "card-a",
        takeaway: "An original thought.",
        prompt: "Which answer fits?",
        options: [
          { id: "a", label: "First answer" },
          { id: "b", label: "Other answer" },
        ],
        correctOptionId: "a",
        explanation: "The first follows from the thought.",
        sourceLabel: "Original test",
        sourceUrl: "https://example.org/source",
      },
    ];
    container.revisions.push({ kind: "check", itemId: "check-a", revision: 1 });
  });
  await lifecycle.install(await lifecycle.inspect(earlier));
  const changed = JSON.parse(
    rewritePayload(
      sample("1.1.0", "Revised thought.", 2),
      (payload, container) => {
        payload.stories[0].id = "story-b";
        container.revisions[1] = {
          kind: "story",
          itemId: "story-b",
          revision: 1,
        };
      },
    ),
  );
  await assert.rejects(
    lifecycle.install(await lifecycle.inspect(JSON.stringify(changed))),
  );
  changed.tombstones = [
    {
      kind: "story",
      itemId: "story-a",
      title: "Earlier story",
      reason: "Explicit retirement.",
      retirementRevision: 2,
      replacement: null,
    },
  ];
  await assert.rejects(
    lifecycle.install(await lifecycle.inspect(JSON.stringify(changed))),
  );
  changed.tombstones.push({
    kind: "check",
    itemId: "check-a",
    title: "Earlier check",
    reason: "Explicit retirement.",
    retirementRevision: 2,
    replacement: null,
  });
  assert.equal(
    await lifecycle.install(await lifecycle.inspect(JSON.stringify(changed))),
    "updated",
  );
  assert.equal((await lifecycle.getSnapshot()).history.length, 3);
});

test("resolved corrupt state writes fail readback and preserve the damaged bytes without repair", async (t) => {
  const { io, lifecycle } = await host(t);
  const file = await lifecycle.inspect(sample());
  const write = io.writeState;
  io.writeState = async (slot) => write(slot, "corrupt durable bytes");
  await assert.rejects(lifecycle.install(file));
  assert.equal(await io.readState("a"), "corrupt durable bytes");
  io.writeState = write;
  await assert.rejects(lifecycle.getSnapshot());
  await assert.rejects(lifecycle.install(file));
  assert.equal(await io.readState("a"), "corrupt durable bytes");
  assert.deepEqual((await io.registry.getState()).packs, []);
});

test("uninstall cannot erase the explicit-tombstone requirement for a later version", async (t) => {
  const { lifecycle } = await host(t);
  const earlier = rewritePayload(sample(), (payload, container) => {
    payload.cards.push({ ...payload.cards[0], id: "card-b" });
    payload.stories[0].ideaIds.push("card-b");
    container.revisions.push({ kind: "card", itemId: "card-b", revision: 1 });
  });
  await lifecycle.install(await lifecycle.inspect(earlier));
  await lifecycle.remove("sample");
  const later = await lifecycle.inspect(sample("1.1.0", "Updated thought.", 2));
  await assert.rejects(lifecycle.install(later));
  assert.deepEqual((await lifecycle.getSnapshot()).packs, []);
});

test("successful updates prune duplicate old pack files after retaining verified historical snapshots", async (t) => {
  const { root, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample()));
  const next = await lifecycle.inspect(sample("1.1.0", "A new thought.", 2));
  await lifecycle.install(next);
  assert.deepEqual(
    (await readdir(join(root, "packs", "sample"))).sort(),
    [next.manifest.sha256, "releases"].sort(),
  );
  assert.deepEqual(await readdir(join(root, "packs", "sample", "releases")), [
    next.releaseDigest,
  ]);
  const result = await lifecycle.getSnapshot();
  assert.equal(result.history.length, 2);
  assert.deepEqual(result.cleanup, []);
});

test("failed pruning retains a visible marker and blocks every new install until exact-current cleanup succeeds", async (t) => {
  const { root, io, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample()));
  const next = await lifecycle.inspect(sample("1.1.0", "New text.", 2));
  const prune = io.prunePackFiles;
  io.prunePackFiles = async () => {
    throw new Error("Prune refused");
  };
  assert.equal(await lifecycle.install(next), "updated");
  assert.deepEqual((await lifecycle.getSnapshot()).cleanup, ["sample"]);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].releaseDigest,
    next.releaseDigest,
  );
  assert.equal(
    (await readdir(join(root, "packs", "sample", "releases"))).length,
    2,
  );
  await assert.rejects(
    lifecycle.install(
      await lifecycle.inspect(sample("1.2.0", "Later text.", 3)),
    ),
  );
  await assert.rejects(
    lifecycle.install(
      await lifecycle.inspect(
        sample("1.0.0", "Another pack.", 1, "other-pack"),
      ),
    ),
  );
  assert.equal(await lifecycle.install(next), "unchanged");
  assert.deepEqual(await lifecycle.retryCleanup("sample"), {
    retainedBytes: true,
  });
  io.prunePackFiles = prune;
  assert.deepEqual(await lifecycle.retryCleanup("sample"), {
    retainedBytes: false,
  });
  assert.deepEqual(await readdir(join(root, "packs", "sample", "releases")), [
    next.releaseDigest,
  ]);
  assert.deepEqual((await lifecycle.getSnapshot()).cleanup, []);
  assert.equal((await lifecycle.getSnapshot()).history.length, 2);
});

test("cleanup is durable before partial placement and prunes a failed candidate back to the confirmed prior release", async (t) => {
  const { root, io, lifecycle } = await host(t);
  const first = await lifecycle.inspect(sample());
  await lifecycle.install(first);
  const next = await lifecycle.inspect(sample("1.1.0", "New text.", 2));
  const place = io.place;
  // Observe the durable Adapter write before allowing any placement.
  io.place = async (file) => {
    const pointers = await Promise.all([io.readState("a"), io.readState("b")]);
    assert.ok(
      pointers.some(
        (raw) => raw !== null && JSON.parse(raw).cleanup.includes("sample"),
      ),
    );
    await place(file);
    throw new Error("Placed bytes before failure");
  };
  await assert.rejects(lifecycle.install(next));
  assert.deepEqual((await lifecycle.getSnapshot()).cleanup, ["sample"]);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].releaseDigest,
    first.releaseDigest,
  );
  await assert.rejects(lifecycle.install(next));
  assert.deepEqual(await lifecycle.retryCleanup("sample"), {
    retainedBytes: false,
  });
  assert.deepEqual(await readdir(join(root, "packs", "sample", "releases")), [
    first.releaseDigest,
  ]);
  io.place = place;
  assert.equal(await lifecycle.install(next), "updated");
});

test("aggregate state accounting uses actual retained bytes and the exact generation-100 candidate before writing", async (t) => {
  const { io, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(sample()));
  const source = await io.readState("a");
  assert.ok(source);
  const value = JSON.parse(source);
  delete value.checksum;
  value.generation = 99;
  value.cleanup = [];
  value.checksum = await digestText(JSON.stringify(value));
  const compact = JSON.stringify(value);
  await io.writeState("a", compact);
  await io.writeState("b", compact);
  const next = await lifecycle.inspect(sample("1.1.0"));
  const write = io.writeState;
  const candidates: string[] = [];
  io.writeState = async (_slot, text) => {
    candidates.push(text);
    throw new Error("Observe candidate before persistence");
  };
  await assert.rejects(lifecycle.install(next));
  assert.equal(candidates.length, 1);
  assert.equal(JSON.parse(candidates[0]).generation, 100);
  io.writeState = write;
  const candidateBytes = Buffer.byteLength(candidates[0]);
  const retainedBytes = 8 * 1024 * 1024 - candidateBytes + 1;
  assert.ok(retainedBytes > Buffer.byteLength(compact));
  const padded =
    compact + " ".repeat(retainedBytes - Buffer.byteLength(compact));
  await io.writeState("a", padded);
  assert.ok(
    Buffer.byteLength(padded) + Buffer.byteLength(compact) < 8 * 1024 * 1024,
  );
  let writes = 0;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  await assert.rejects(lifecycle.install(next));
  assert.equal(writes, 0);
  assert.equal(await io.readState("a"), padded);
  assert.equal(await io.readState("b"), compact);
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].manifest.version,
    "1.0.0",
  );
});

test("history that cannot retain a recovery copy rejects before changing either pointer", async (t) => {
  const { io, lifecycle } = await host(t);
  await lifecycle.install(await lifecycle.inspect(quotedPack(200, 1)));
  const before = await Promise.all([io.readState("a"), io.readState("b")]);
  let writes = 0;
  const write = io.writeState;
  io.writeState = async (...args) => {
    writes++;
    return write(...args);
  };
  await assert.rejects(
    lifecycle.install(await lifecycle.inspect(quotedPack(200, 2))),
  );
  assert.equal(writes, 0);
  assert.deepEqual(
    await Promise.all([io.readState("a"), io.readState("b")]),
    before,
  );
  assert.equal(
    (await lifecycle.getSnapshot()).packs[0].manifest.version,
    "1.1.0",
  );
});

test("successful historical updates keep both actual state files together within eight MiB", async (t) => {
  const { io, lifecycle } = await host(t);
  let combined = 0;
  for (let revision = 1; revision <= 4; revision++) {
    await lifecycle.install(await lifecycle.inspect(quotedPack(50, revision)));
    const pointers = await Promise.all([io.readState("a"), io.readState("b")]);
    assert.ok(pointers.every((raw) => raw !== null));
    combined = pointers.reduce(
      (total, raw) => total + Buffer.byteLength(raw ?? ""),
      0,
    );
    assert.ok(combined <= 8 * 1024 * 1024);
  }
  assert.ok(combined > 4 * 1024 * 1024);
  assert.equal((await lifecycle.getSnapshot()).history.length, 153);
});
