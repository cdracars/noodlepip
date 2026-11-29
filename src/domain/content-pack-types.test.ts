import assert from "node:assert/strict";
import test from "node:test";
import {
  parseContentPackManifest,
  validateContentPackManifest,
} from "./content-pack-types.ts";

const manifest = () => ({
  packId: "science-basics",
  version: "1.2.3",
  title: "Science, a little at a time",
  description: "Original short lessons with source records.",
  sizeBytes: 4096,
  sha256: "a".repeat(64),
  license: "MIT",
  cardCount: 5,
  minAppVersion: "0.10.0",
});

test("a valid pack manifest parses to an independent public record", () => {
  const input = Object.freeze(manifest());
  const parsed = parseContentPackManifest(input);
  assert.deepEqual(parsed, input);
  assert.notEqual(parsed, input);
});

test("unknown input and missing required fields produce named errors without changing the input", () => {
  assert.deepEqual(
    validateContentPackManifest(null).map((issue) => issue.field),
    ["$"],
  );
  assert.deepEqual(
    validateContentPackManifest([]).map((issue) => issue.field),
    ["$"],
  );
  for (const field of Object.keys(manifest())) {
    const input: Record<string, unknown> = { ...manifest() };
    delete input[field];
    assert.deepEqual(
      validateContentPackManifest(input).map((issue) => issue.field),
      [field],
    );
    assert.throws(() => parseContentPackManifest(input), new RegExp(field));
    assert.equal(Object.hasOwn(input, field), false);
  }
});

test("only the initial explicit MIT and CC0 editorial licenses are accepted", () => {
  assert.deepEqual(
    validateContentPackManifest({ ...manifest(), license: "CC0-1.0" }),
    [],
  );
  for (const license of [
    "CC-BY-4.0",
    "public domain",
    "MIT OR GPL-3.0",
    "",
    null,
  ]) {
    assert.deepEqual(
      validateContentPackManifest({ ...manifest(), license }).map(
        (issue) => issue.field,
      ),
      ["license"],
    );
  }
});

test("versions follow SemVer including explicit prerelease and build metadata policy", () => {
  for (const version of [
    "0.0.0",
    "1.2.3-alpha.2+build.001",
    "1.0.0-0",
    "2.4.6-rc-1+linux-x64",
  ]) {
    assert.deepEqual(
      validateContentPackManifest({
        ...manifest(),
        version,
        minAppVersion: version,
      }),
      [],
    );
  }
  for (const version of [
    "1.2",
    "v1.2.3",
    "01.2.3",
    "1.02.3",
    "1.2.03",
    "1.0.0-01",
    "1.0.0-",
    "1.0.0+",
    "1.0.0-rc..1",
    "1.0.0+space here",
    "1.2.3\n",
    "9007199254740992.0.0",
    "1.0.0-" + "a".repeat(128),
  ]) {
    for (const field of ["version", "minAppVersion"]) {
      assert.deepEqual(
        validateContentPackManifest({ ...manifest(), [field]: version }).map(
          (issue) => issue.field,
        ),
        [field],
        `${field}: ${version}`,
      );
    }
  }
});

test("manifest IDs, text, sizes, counts and checksum obey explicit format bounds", () => {
  const invalid: readonly [string, unknown][] = [
    ...[
      "../science",
      "science/one",
      "Science",
      "science--one",
      "science_1",
      "science\n",
      "constructor",
      "prototype",
      "con",
      "nul",
      "lpt1",
      "a".repeat(81),
    ].map((value): [string, unknown] => ["packId", value]),
    ["title", "t".repeat(121)],
    ["title", "bad\ntitle"],
    ["title", "bad\uD800"],
    ["description", "d".repeat(1001)],
    ["description", "bad\uDC00"],
    ["description", "bad\u0000text"],
    ...[0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, 67_108_865].map(
      (value): [string, unknown] => ["sizeBytes", value],
    ),
    ...[0, -1, 1.5, NaN, Infinity, 1001].map((value): [string, unknown] => [
      "cardCount",
      value,
    ]),
    ["sha256", "a".repeat(63)],
    ["sha256", "g".repeat(64)],
    ["sha256", "a".repeat(64) + "\n"],
  ];
  for (const [field, value] of invalid) {
    assert.deepEqual(
      validateContentPackManifest({ ...manifest(), [field]: value }).map(
        (issue) => issue.field,
      ),
      [field],
      `${field}: ${String(value)}`,
    );
  }
  assert.deepEqual(
    validateContentPackManifest({
      ...manifest(),
      title: "t".repeat(120),
      description: "d".repeat(1000),
      sizeBytes: 67_108_864,
      cardCount: 1000,
    }),
    [],
  );
  assert.equal(
    parseContentPackManifest({ ...manifest(), sha256: "B".repeat(64) }).sha256,
    "b".repeat(64),
  );
});

test("unknown fields and non-JSON objects are rejected without invoking accessors", () => {
  assert.deepEqual(
    validateContentPackManifest({
      ...manifest(),
      downloadUrl: "https://example.org/pack",
    }).map((issue) => [issue.field, issue.code]),
    [["downloadUrl", "unknown"]],
  );
  assert.deepEqual(
    validateContentPackManifest(new Date()).map((issue) => issue.field),
    ["$"],
  );
  assert.deepEqual(
    validateContentPackManifest(Object.create(manifest())).map(
      (issue) => issue.field,
    ),
    ["$"],
  );
  let reads = 0;
  const input = Object.defineProperty({ ...manifest() }, "title", {
    enumerable: true,
    get() {
      reads++;
      throw new Error("must not invoke");
    },
  });
  assert.deepEqual(
    validateContentPackManifest(input).map((issue) => issue.field),
    ["title"],
  );
  assert.equal(reads, 0);
  assert.deepEqual(
    validateContentPackManifest(
      new Proxy(
        {},
        {
          ownKeys() {
            throw new Error("unreadable object");
          },
        },
      ),
    ).map((issue) => issue.field),
    ["$"],
  );
  const revoked = Proxy.revocable({}, {});
  revoked.revoke();
  assert.deepEqual(
    validateContentPackManifest(revoked.proxy).map((issue) => issue.field),
    ["$"],
  );
  const symbolInput = { ...manifest(), [Symbol("unexpected")]: "value" };
  assert.deepEqual(
    validateContentPackManifest(symbolInput).map((issue) => issue.field),
    ["$"],
  );
});
