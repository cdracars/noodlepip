import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import {
  openEditorialArchive,
  encodeEditorialIdentity,
  decodeEditorialIdentity,
  sealEditorialRevision,
} from "./editorial-revisions.ts";
const sha256 = async (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
const identity = { packId: "science", kind: "card", itemId: "one" };

test("hostile root records and arrays produce named errors without private trap messages", async () => {
  const hostile = new Proxy(
    {},
    {
      getPrototypeOf() {
        throw new Error("private-trap");
      },
    },
  );
  const safe = (error: unknown) =>
    error instanceof Error &&
    error.name === "EditorialRevisionError" &&
    !error.message.includes("private-trap");
  await assert.rejects(sealEditorialRevision(hostile, sha256), safe);
  assert.throws(() => encodeEditorialIdentity(hostile), safe);
  await assert.rejects(openEditorialArchive(hostile, sha256), safe);
  const hostileList = new Proxy([], {
    get(target, key) {
      if (key === "length") throw new Error("private-trap");
      return Reflect.get(target, key);
    },
  });
  await assert.rejects(
    openEditorialArchive(
      { entries: hostileList, current: [], retainedIndex: [] },
      sha256,
    ),
    safe,
  );
  const archive = await openEditorialArchive(
    { entries: [], current: [], retainedIndex: [] },
    sha256,
  );
  assert.throws(() => archive.lookup(hostile), safe);
});

test("revision sealing does not require String.isWellFormed", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(
    String.prototype,
    "isWellFormed",
  );
  assert.ok(descriptor);
  // Simulate older native engines; restore the exact descriptor below.
  // eslint-disable-next-line no-extend-native
  Object.defineProperty(String.prototype, "isWellFormed", {
    value: undefined,
    configurable: true,
  });
  try {
    const sealed = await sealEditorialRevision(
      { identity, revision: 1, editorial: { text: "Readable" } },
      sha256,
    );
    assert.equal(sealed.text, '{"text":"Readable"}');
    await assert.rejects(
      sealEditorialRevision(
        { identity, revision: 2, editorial: { text: "bad\ud800" } },
        sha256,
      ),
    );
  } finally {
    // eslint-disable-next-line no-extend-native
    Object.defineProperty(String.prototype, "isWellFormed", descriptor);
  }
});
test("canonical editorial ordering hashes exact bytes with real SHA-256", async () => {
  const result = await sealEditorialRevision(
    { identity, revision: 1, editorial: {} },
    sha256,
  );
  assert.equal(result.text, "{}");
  assert.equal(
    result.digest,
    "44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a",
  );
  const ordered = await sealEditorialRevision(
    { identity, revision: 2, editorial: { z: [{ b: 2, a: 1 }], a: "�" } },
    sha256,
  );
  assert.equal(ordered.text, '{"a":"�","z":[{"a":1,"b":2}]}');
  assert.equal(
    ordered.digest,
    await sha256(new TextEncoder().encode(ordered.text)),
  );
});

test("identity encoding preserves starter IDs and requires unambiguous pack ownership", () => {
  assert.equal(encodeEditorialIdentity(identity), "pack:science:card:one");
  assert.equal(
    encodeEditorialIdentity({ ...identity, packId: "noodlepip-starter" }),
    "one",
  );
  assert.deepEqual(decodeEditorialIdentity("one", "story"), {
    ...identity,
    packId: "noodlepip-starter",
    kind: "story",
  });
  assert.deepEqual(
    decodeEditorialIdentity("pack:science:card:one", "story"),
    identity,
  );
  for (const itemId of ["one:two", "personal-one", "UPPER", ""]) {
    assert.throws(() => encodeEditorialIdentity({ ...identity, itemId }), {
      name: "EditorialRevisionError",
    });
  }
});

test("archive resolves only exact verified revisions and preserves unknown legacy", async () => {
  const entry = await sealEditorialRevision(
    { identity, revision: 1, editorial: {} },
    sha256,
  );
  const archive = await openEditorialArchive(
    { entries: [entry], current: [entryReference(entry)], retainedIndex: [] },
    sha256,
  );
  assert.deepEqual(archive.lookup(null), { status: "unknown" });
  assert.deepEqual(archive.lookup(entryReference(entry)), {
    status: "available",
    entry,
  });
  assert.deepEqual(archive.lookup({ ...entryReference(entry), revision: 2 }), {
    status: "missing-revision",
  });
  assert.deepEqual(
    archive.lookup({ ...entryReference(entry), digest: "a".repeat(64) }),
    { status: "mismatch" },
  );
  assert.equal(archive.historicalBytes, 2);
  assert.ok(Object.isFrozen(archive));
  assert.ok(Object.isFrozen(archive.lookup(entryReference(entry))));
  const result = archive.lookup(entryReference(entry));
  if (result.status === "available")
    assert.ok(Object.isFrozen(result.entry.identity));
});
function entryReference(entry: {
  identity: unknown;
  revision: number;
  digest: string;
}) {
  return {
    identity: entry.identity,
    revision: entry.revision,
    digest: entry.digest,
  };
}

test("archive rejects ninth revision even when its text assets were uninstalled", async () => {
  const entries = await Promise.all(
    Array.from({ length: 9 }, (_, i) =>
      sealEditorialRevision(
        { identity, revision: i + 1, editorial: {} },
        sha256,
      ),
    ),
  );
  await assert.rejects(
    openEditorialArchive(
      { entries: [], current: [], retainedIndex: entries.map(entryReference) },
      sha256,
    ),
    { code: "revision-limit" },
  );
  const archive = await openEditorialArchive(
    {
      entries: entries.slice(0, 8),
      current: [entryReference(entries[0])],
      retainedIndex: [],
    },
    sha256,
  );
  assert.equal(archive.historicalBytes, 16);
});

test("historical budget uses UTF-8 bytes and explicitly excludes current text", async () => {
  const entry = await sealEditorialRevision(
    { identity, revision: 1, editorial: { body: "�".repeat(4 * 1024 * 1024) } },
    sha256,
  );
  await assert.rejects(
    openEditorialArchive(
      { entries: [entry], current: [], retainedIndex: [] },
      sha256,
    ),
    { code: "byte-limit" },
  );
  const archive = await openEditorialArchive(
    { entries: [entry], current: [entryReference(entry)], retainedIndex: [] },
    sha256,
  );
  assert.equal(archive.historicalBytes, 2);
});

test("an item has at most one explicit current revision so history cannot evade its budget", async () => {
  const first = await sealEditorialRevision(
    { identity, revision: 1, editorial: {} },
    sha256,
  );
  const second = await sealEditorialRevision(
    { identity, revision: 2, editorial: {} },
    sha256,
  );
  await assert.rejects(
    openEditorialArchive(
      {
        entries: [first, second],
        current: [first, second].map(entryReference),
        retainedIndex: [],
      },
      sha256,
    ),
    { code: "duplicate-current" },
  );
});

test("malformed archived JSON produces a named error without exposing input", async () => {
  const entry = await sealEditorialRevision(
    { identity, revision: 1, editorial: {} },
    sha256,
  );
  await assert.rejects(
    openEditorialArchive(
      {
        entries: [{ ...entry, text: "secret malformed bytes" }],
        current: [],
        retainedIndex: [],
      },
      sha256,
    ),
    {
      name: "EditorialRevisionError",
      code: "canonical-text",
      message: "Invalid editorial revision: canonical-text",
    },
  );
});

test("hash adapter failures return a named error without leaking adapter details", async () => {
  await assert.rejects(
    sealEditorialRevision(
      { identity, revision: 1, editorial: {} },
      async () => {
        throw new Error("private adapter state");
      },
    ),
    {
      name: "EditorialRevisionError",
      code: "hash-failed",
      message: "Invalid editorial revision: hash-failed",
    },
  );
});

test("conflicting identities, duplicate pairs and mismatched source bytes reject", async () => {
  const entry = await sealEditorialRevision(
    { identity, revision: 1, editorial: { a: 1 } },
    sha256,
  );
  assert.equal(
    entry.digest,
    "015abd7f5cc57a2dd94b7590f04ad8084273905ee33ec5cebeae62276a97f862",
  );
  const changed = await sealEditorialRevision(
    { identity, revision: 1, editorial: { a: 2 } },
    sha256,
  );
  await assert.rejects(
    openEditorialArchive(
      { entries: [entry, entry], current: [], retainedIndex: [] },
      sha256,
    ),
    { code: "duplicate-revision" },
  );
  await assert.rejects(
    openEditorialArchive(
      { entries: [entry, changed], current: [], retainedIndex: [] },
      sha256,
    ),
    { code: "duplicate-revision" },
  );
  await assert.rejects(
    openEditorialArchive(
      {
        entries: [changed],
        current: [],
        retainedIndex: [entryReference(entry)],
      },
      sha256,
    ),
    { code: "identity-conflict" },
  );
  await assert.rejects(
    openEditorialArchive(
      {
        entries: [{ ...entry, text: changed.text }],
        current: [],
        retainedIndex: [],
      },
      sha256,
    ),
    { code: "digest-mismatch" },
  );
  await assert.rejects(
    openEditorialArchive(
      {
        entries: [{ ...entry, text: '{ "a": 1 }' }],
        current: [],
        retainedIndex: [],
      },
      sha256,
    ),
    { code: "canonical-text" },
  );
  await assert.rejects(
    openEditorialArchive(
      {
        entries: [entry],
        current: [entryReference(changed)],
        retainedIndex: [],
      },
      sha256,
    ),
    { code: "current-mismatch" },
  );
  await assert.rejects(
    openEditorialArchive({ entries: [entry], retainedIndex: [] }, sha256),
    { code: "fields" },
  );
  const retained = await openEditorialArchive(
    { entries: [], current: [], retainedIndex: [entryReference(entry)] },
    sha256,
  );
  assert.deepEqual(retained.lookup(entryReference(entry)), {
    status: "missing-revision",
  });
  assert.deepEqual(retained.lookup(entryReference(changed)), {
    status: "mismatch",
  });
  assert.ok(retained.historicalBytes > 64);
});

test("canonicalization rejects unsafe JSON without reading accessors or mutating inputs", async () => {
  let reads = 0;
  const getter = {
    get body() {
      reads++;
      return "secret";
    },
  };
  const cycle: Record<string, unknown> = {};
  cycle.self = cycle;
  const hidden = Object.defineProperty({}, "hidden", { value: "secret" });
  for (const editorial of [
    getter,
    cycle,
    hidden,
    { [Symbol("hidden")]: true },
    { number: Infinity },
    { number: NaN },
    { text: "\ud800" },
    { "\udfff": true },
    { value: undefined },
    { value: 1n },
    { value: () => 1 },
    { value: new Date(0) },
    { value: new Array(1) },
  ]) {
    await assert.rejects(
      sealEditorialRevision({ identity, revision: 1, editorial }, sha256),
      { name: "EditorialRevisionError" },
    );
  }
  assert.equal(reads, 0);
  const editorial = { list: ["second", "first"], nested: { b: 2, a: 1 } };
  const before = JSON.stringify(editorial);
  const result = await sealEditorialRevision(
    { identity, revision: 1, editorial },
    sha256,
  );
  assert.equal(JSON.stringify(editorial), before);
  assert.equal(Object.isFrozen(editorial), false);
  assert.equal(
    result.text,
    '{"list":["second","first"],"nested":{"a":1,"b":2}}',
  );
  for (const revision of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "1"]) {
    await assert.rejects(
      sealEditorialRevision({ identity, revision, editorial: {} }, sha256),
      { code: "revision" },
    );
  }
});

test("async verification retains its opening bytes and explicit ownership snapshot", async () => {
  const input = {
    identity: { ...identity },
    revision: 1,
    editorial: { body: "opening" },
  };
  const sealed = await sealEditorialRevision(input, async (bytes) => {
    input.identity.packId = "changed";
    input.editorial.body = "changed";
    return sha256(bytes);
  });
  assert.equal(sealed.identity.packId, "science");
  assert.equal(sealed.text, '{"body":"opening"}');
  const entries = [{ ...sealed, identity: { ...sealed.identity } }];
  const current = [entryReference(sealed)];
  const archive = await openEditorialArchive(
    { entries, current, retainedIndex: [] },
    async (bytes) => {
      entries[0].text = "changed";
      entries[0].identity.packId = "changed";
      current.splice(0);
      return sha256(bytes);
    },
  );
  assert.equal(archive.historicalBytes, 2);
  assert.deepEqual(archive.lookup(entryReference(sealed)), {
    status: "available",
    entry: sealed,
  });
});
