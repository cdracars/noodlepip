import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  PackFileError,
  parsePackFile,
  serializePackFile,
} from "./pack-file.ts";

const sha256 = async (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");

function sample() {
  const payload = {
    formatVersion: 1,
    cards: [
      {
        id: "card-a",
        title: "A card",
        topic: "Science",
        body: "A complete original thought.",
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
        summary: "An original short story.",
      },
    ],
    checks: [],
    media: [],
  };
  const payloadText = JSON.stringify(payload);
  return {
    format: "noodlepip.content-pack",
    formatVersion: 1,
    manifest: {
      packId: "example-pack",
      version: "1.0.0",
      title: "Example pack",
      description: "An original example.",
      sizeBytes: Buffer.byteLength(payloadText),
      sha256: createHash("sha256").update(payloadText).digest("hex"),
      license: "CC0-1.0",
      cardCount: 1,
      minAppVersion: "0.25.0",
    },
    payloadText,
    language: "en",
    attribution: {
      label: "Original example by its author",
      url: "https://example.org/pack",
    },
    revisions: [
      { kind: "card", itemId: "card-a", revision: 1 },
      { kind: "story", itemId: "story-a", revision: 1 },
    ],
    tombstones: [] as {
      kind: string;
      itemId: string;
      title: string;
      reason: string;
      retirementRevision: number;
      replacement: string | null;
    }[],
  };
}
function withPayload(input: ReturnType<typeof sample>, payloadText: string) {
  return {
    ...input,
    payloadText,
    manifest: {
      ...input.manifest,
      sizeBytes: Buffer.byteLength(payloadText),
      sha256: createHash("sha256").update(payloadText).digest("hex"),
    },
  };
}

test("a local text pack preserves exact verified payload bytes and detached metadata", async () => {
  const input = sample();
  const result = await parsePackFile(JSON.stringify(input), "0.25.0", sha256);
  assert.equal(result.payloadText, input.payloadText);
  assert.equal(result.payload.cards[0].body, "A complete original thought.");
  assert.equal(result.manifest.packId, "example-pack");
  assert.deepEqual(result.attribution, input.attribution);
  assert.deepEqual(result.revisions, input.revisions);
  assert.match(result.releaseDigest, /^[a-f0-9]{64}$/);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.payload.cards[0]));
});

test("unsupported container shapes reject safely without echoing unknown input", async () => {
  for (const raw of [
    "{secret",
    "null",
    "[]",
    JSON.stringify({ ...sample(), format: "another" }),
    JSON.stringify({ ...sample(), formatVersion: 2 }),
    JSON.stringify({ ...sample(), "private-secret": "do not echo" }),
  ]) {
    await assert.rejects(
      parsePackFile(raw, "0.25.0", sha256),
      (error: unknown) => {
        assert.ok(error instanceof PackFileError);
        assert.doesNotMatch(error.message, /secret|echo|another/);
        return true;
      },
    );
  }
});

test("engineering caps refuse oversized container units, UTF-8 bytes and payload before hashing", async () => {
  const input = sample();
  input.payloadText = "x".repeat(8 * 1024 * 1024 + 1);
  input.manifest.sizeBytes = input.payloadText.length;
  let hashes = 0;
  const count = async (bytes: Uint8Array) => {
    hashes++;
    return sha256(bytes);
  };
  for (const raw of [
    "x".repeat(20 * 1024 * 1024 + 1),
    "é".repeat(10 * 1024 * 1024 + 1),
    JSON.stringify(input),
  ]) {
    await assert.rejects(parsePackFile(raw, "0.25.0", count), {
      code: "input-over-cap",
    });
  }
  assert.equal(hashes, 0);
});

test("external files cannot claim bundled or personal pack ownership", async () => {
  let hashes = 0;
  for (const packId of ["noodlepip-starter", "personal", "personal-stolen"]) {
    const input = sample();
    input.manifest.packId = packId;
    await assert.rejects(
      parsePackFile(JSON.stringify(input), "0.25.0", async (bytes) => {
        hashes++;
        return sha256(bytes);
      }),
      { code: "pack-identity" },
    );
  }
  assert.equal(hashes, 0);
});

test("language and attribution metadata are bounded, canonical and safe", async () => {
  const input = sample();
  input.language = "es-mx";
  assert.equal(
    (await parsePackFile(JSON.stringify(input), "0.25.0", sha256)).language,
    "es-MX",
  );
  for (const language of [
    "",
    "../../en",
    "en_US",
    "x-private",
    "en-" + "a".repeat(64),
  ]) {
    await assert.rejects(
      parsePackFile(
        JSON.stringify({ ...sample(), language }),
        "0.25.0",
        sha256,
      ),
      { code: "language" },
    );
  }
  for (const attribution of [
    { label: "", url: "https://example.org" },
    { label: "x".repeat(201), url: "https://example.org" },
    { label: "Source", url: "http://example.org" },
    { label: "Source", url: "https://example.org/#access_token=secret" },
    { label: "Source", url: "https://example.org", extra: "secret" },
  ]) {
    await assert.rejects(
      parsePackFile(
        JSON.stringify({ ...sample(), attribution }),
        "0.25.0",
        sha256,
      ),
      PackFileError,
    );
  }
});

test("revision declarations cover every current identity exactly once", async () => {
  const baseline = sample();
  for (const revisions of [
    [],
    baseline.revisions.slice(0, 1),
    [...baseline.revisions, baseline.revisions[0]],
    [
      ...baseline.revisions,
      { kind: "card", itemId: "not-current", revision: 1 },
    ],
    baseline.revisions.map((item) => ({ ...item, itemId: "card:a" })),
    baseline.revisions.map((item) => ({ ...item, revision: 0 })),
    baseline.revisions.map((item) => ({ ...item, extra: "secret" })),
  ]) {
    await assert.rejects(
      parsePackFile(
        JSON.stringify({ ...baseline, revisions }),
        "0.25.0",
        sha256,
      ),
      PackFileError,
    );
  }
});

test("explicit tombstones are bounded, distinct from current items and use qualified replacements", async () => {
  const baseline = sample();
  const retired = {
    kind: "card",
    itemId: "old-card",
    title: "Earlier card",
    reason: "The explanation was replaced.",
    retirementRevision: 2,
    replacement: "pack:example-pack:card:card-a",
  };
  baseline.tombstones = [retired];
  assert.deepEqual(
    (await parsePackFile(JSON.stringify(baseline), "0.25.0", sha256))
      .tombstones,
    [retired],
  );
  for (const tombstones of [
    [retired, retired],
    [{ ...retired, itemId: "card-a" }],
    [{ ...retired, retirementRevision: 0 }],
    [{ ...retired, title: "x".repeat(121) }],
    [{ ...retired, reason: "x".repeat(1001) }],
    [{ ...retired, replacement: "card-a" }],
    [{ ...retired, replacement: "pack:example-pack:story:story-a" }],
    [{ ...retired, itemId: "personal-stolen" }],
    [{ ...retired, extra: "secret" }],
    Array.from({ length: 2001 }, (_, index) => ({
      ...retired,
      itemId: `old-${index}`,
    })),
  ]) {
    await assert.rejects(
      parsePackFile(
        JSON.stringify({ ...baseline, tombstones }),
        "0.25.0",
        sha256,
      ),
      PackFileError,
    );
  }
});

test("media declarations without carried and verified bytes are explicitly unsupported", async () => {
  const input = sample();
  const payload = JSON.parse(input.payloadText);
  payload.media = [
    {
      id: "picture-a",
      relativePath: "pictures/a.png",
      kind: "image",
      sizeBytes: 3,
      sha256: "a".repeat(64),
      license: "CC0-1.0",
      provenanceIds: ["original-a"],
    },
  ];
  await assert.rejects(
    parsePackFile(
      JSON.stringify(withPayload(input, JSON.stringify(payload))),
      "0.25.0",
      sha256,
    ),
    { code: "media-unsupported" },
  );
});

test("release identity covers metadata and exact payload text while ignoring outer object-key order", async () => {
  const input = sample();
  const baseline = await parsePackFile(JSON.stringify(input), "0.25.0", sha256);
  const reordered = Object.fromEntries(Object.entries(input).reverse());
  assert.equal(
    (await parsePackFile(JSON.stringify(reordered, null, 2), "0.25.0", sha256))
      .releaseDigest,
    baseline.releaseDigest,
  );
  for (const changed of [
    { ...input, language: "es" },
    {
      ...input,
      attribution: { ...input.attribution, label: "Another author" },
    },
    {
      ...input,
      revisions: input.revisions.map((item) => ({ ...item, revision: 2 })),
    },
    withPayload(input, JSON.stringify(JSON.parse(input.payloadText), null, 2)),
  ]) {
    assert.notEqual(
      (await parsePackFile(JSON.stringify(changed), "0.25.0", sha256))
        .releaseDigest,
      baseline.releaseDigest,
    );
  }
});

test("size and hash integrity are checked before payload parsing and compatibility", async () => {
  const input = sample();
  let hashes = 0;
  const count = async (bytes: Uint8Array) => {
    hashes++;
    return sha256(bytes);
  };
  await assert.rejects(
    parsePackFile(
      JSON.stringify({ ...input, payloadText: "abc" }),
      "0.0.0",
      count,
    ),
    { code: "size-mismatch" },
  );
  assert.equal(hashes, 0);
  await assert.rejects(
    parsePackFile(
      JSON.stringify({
        ...input,
        payloadText: "x".repeat(input.manifest.sizeBytes),
      }),
      "0.0.0",
      count,
    ),
    { code: "hash-mismatch" },
  );
  assert.equal(hashes, 1);
});

test("unusable hash results and adapter failures have named sanitized rejections", async () => {
  const input = sample();
  let calls = 0;
  await assert.rejects(
    parsePackFile(JSON.stringify(input), "0.25.0", async (bytes) =>
      ++calls === 1 ? sha256(bytes) : "private-secret",
    ),
    { code: "digest-unavailable" },
  );
  await assert.rejects(
    parsePackFile(JSON.stringify(input), "0.25.0", async () => {
      throw new Error("private-secret");
    }),
    (error: unknown) => {
      assert.ok(error instanceof PackFileError);
      assert.equal(error.code, "digest-unavailable");
      assert.doesNotMatch(error.message, /private-secret/);
      return true;
    },
  );
});

test("canonical release metadata can be persisted and reopened without changing its identity", async () => {
  const input = sample();
  input.language = "es-mx";
  input.manifest.sha256 = input.manifest.sha256.toUpperCase();
  const opened = await parsePackFile(JSON.stringify(input), "0.25.0", sha256);
  const persisted = {
    ...input,
    manifest: opened.manifest,
    language: opened.language,
    attribution: opened.attribution,
    revisions: opened.revisions,
    tombstones: opened.tombstones,
  };
  const reopened = await parsePackFile(
    JSON.stringify(persisted),
    "0.25.0",
    sha256,
  );
  assert.equal(reopened.releaseDigest, opened.releaseDigest);
});

test("attribution cannot silently repair malformed Unicode in a source URL", async () => {
  const input = sample();
  input.attribution.url = "https://example.org/\uD800";
  await assert.rejects(parsePackFile(JSON.stringify(input), "0.25.0", sha256), {
    code: "attribution",
  });
});

test("an exact 8 MiB verified payload is accepted without stripping significant payload bytes", async () => {
  const input = sample();
  const payloadText =
    " ".repeat(8 * 1024 * 1024 - Buffer.byteLength(input.payloadText)) +
    input.payloadText;
  const opened = await parsePackFile(
    JSON.stringify(withPayload(input, payloadText)),
    "0.25.0",
    sha256,
  );
  assert.equal(Buffer.byteLength(opened.payloadText), 8 * 1024 * 1024);
  assert.equal(opened.payloadText, payloadText);
});

test("missing Intl canonicalization retains a conservative explicitly cased language tag", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(
    Intl,
    "getCanonicalLocales",
  )!;
  Object.defineProperty(Intl, "getCanonicalLocales", {
    ...descriptor,
    value: undefined,
  });
  try {
    const input = sample();
    input.language = "zh-hant-tw";
    assert.equal(
      (await parsePackFile(JSON.stringify(input), "0.25.0", sha256)).language,
      "zh-Hant-TW",
    );
  } finally {
    Object.defineProperty(Intl, "getCanonicalLocales", descriptor);
  }
});

test("serialized inspected files preserve every release field and exact payload bytes on reopening", async () => {
  const input = sample();
  input.language = "es-mx";
  input.manifest.sha256 = input.manifest.sha256.toUpperCase();
  input.tombstones = [
    {
      kind: "card",
      itemId: "old-card",
      title: "Earlier card",
      reason: "A more useful explanation is available.",
      retirementRevision: 2,
      replacement: "pack:example-pack:card:card-a",
    },
  ];
  const opened = await parsePackFile(JSON.stringify(input), "0.25.0", sha256);
  const snapshot = JSON.stringify(opened);
  input.manifest.title = "Changed outside the inspected file";
  input.attribution.label = "Changed author";
  input.revisions[0].revision = 99;
  input.tombstones[0].reason = "Changed outside the file";
  const serialized = serializePackFile(opened);
  const encoded = JSON.parse(serialized);
  assert.deepEqual(
    Object.keys(encoded).sort(),
    [
      "format",
      "formatVersion",
      "manifest",
      "payloadText",
      "language",
      "attribution",
      "revisions",
      "tombstones",
    ].sort(),
  );
  assert.equal(encoded.format, "noodlepip.content-pack");
  assert.equal(encoded.formatVersion, 1);
  assert.equal(encoded.payloadText, opened.payloadText);
  assert.equal(encoded.language, "es-MX");
  assert.deepEqual(encoded.manifest, opened.manifest);
  assert.deepEqual(encoded.attribution, opened.attribution);
  assert.deepEqual(encoded.revisions, opened.revisions);
  assert.deepEqual(encoded.tombstones, opened.tombstones);
  const reopened = await parsePackFile(serialized, "0.25.0", sha256);
  assert.equal(reopened.releaseDigest, opened.releaseDigest);
  assert.deepEqual(reopened, opened);
  assert.equal(JSON.stringify(opened), snapshot);
});
