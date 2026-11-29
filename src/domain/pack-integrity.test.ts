import assert from "node:assert/strict";
import test from "node:test";
import { preflightPackPayload, verifyPackPayload } from "./pack-integrity.ts";
import {
  sha256Hex,
  verifyPackBlob,
  webDigestInputCapBytes,
} from "../platform/pack-integrity.web.ts";

// Published SHA-256 vector for the three ASCII bytes "abc" (FIPS 180-2 example).
const abcSha256 =
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
// Standard SHA-256 vector for empty input. The 0x00 digest below is a known value
// checked against Node's OpenSSL createHash in this session, not a published source.
const emptySha256 =
  "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
const zeroByteSha256 =
  "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d";

const manifest = (overrides: Record<string, unknown> = {}) => ({
  packId: "starter-pack",
  version: "1.0.0",
  title: "Starter pack",
  description: "Integrity fixture",
  sizeBytes: 3,
  sha256: abcSha256,
  license: "MIT",
  cardCount: 1,
  minAppVersion: "0.14.0",
  ...overrides,
});

test("web verification pins the manifest before an asynchronous payload read", async () => {
  const selected = manifest({ sizeBytes: 1 });
  const source = {
    size: 1,
    arrayBuffer: async () => {
      selected.sha256 = zeroByteSha256;
      return new Uint8Array([0]).buffer;
    },
  };
  assert.deepEqual(await verifyPackBlob(selected, source), {
    ok: false,
    reason: "hash-mismatch",
  });
});

test("observed size and SHA-256 that match the validated manifest pass", () => {
  assert.deepEqual(
    verifyPackPayload(manifest(), { sizeBytes: 3, sha256: abcSha256 }),
    { ok: true },
  );
});

test("a size that differs from the manifest is named as a size mismatch", () => {
  assert.deepEqual(
    verifyPackPayload(manifest(), { sizeBytes: 4, sha256: abcSha256 }),
    { ok: false, reason: "size-mismatch" },
  );
});

test("a digest that differs from the manifest is a distinct hash mismatch", () => {
  assert.deepEqual(
    verifyPackPayload(manifest(), { sizeBytes: 3, sha256: emptySha256 }),
    { ok: false, reason: "hash-mismatch" },
  );
});

test("an invalid manifest returns its named issues instead of throwing", () => {
  const outcome = verifyPackPayload(manifest({ sha256: "abc" }), {
    sizeBytes: 3,
    sha256: abcSha256,
  });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.reason, "manifest-invalid");
  assert.ok(outcome.issues?.some((issue) => issue.field === "sha256"));
});

test("WebCrypto reproduces the standard empty and abc vectors and the 0x00 digest", async () => {
  assert.equal(await sha256Hex(new ArrayBuffer(0)), emptySha256);
  assert.equal(
    await sha256Hex(new TextEncoder().encode("abc").buffer),
    abcSha256,
  );
  assert.equal(await sha256Hex(new Uint8Array([0]).buffer), zeroByteSha256);
});

test("web verification of real bytes matches the manifest", async () => {
  assert.deepEqual(await verifyPackBlob(manifest(), new Blob(["abc"])), {
    ok: true,
  });
  assert.deepEqual(
    await verifyPackBlob(
      manifest({ sizeBytes: 1, sha256: zeroByteSha256 }),
      new Blob([new Uint8Array([0])]),
    ),
    { ok: true },
  );
});

test("web verification names a wrong byte count and a wrong digest distinctly", async () => {
  assert.deepEqual(
    await verifyPackBlob(manifest({ sizeBytes: 4 }), new Blob(["abc"])),
    { ok: false, reason: "size-mismatch" },
  );
  assert.deepEqual(await verifyPackBlob(manifest(), new Blob(["abd"])), {
    ok: false,
    reason: "hash-mismatch",
  });
});

test("web verification refuses input over the 8 MiB cap before reading it", async () => {
  let read = false;
  const oversized = {
    size: webDigestInputCapBytes + 1,
    arrayBuffer: async () => {
      read = true;
      return new ArrayBuffer(0);
    },
  };
  assert.deepEqual(
    await verifyPackBlob(
      manifest({ sizeBytes: webDigestInputCapBytes + 1 }),
      oversized,
    ),
    { ok: false, reason: "input-over-cap" },
  );
  assert.equal(read, false);
});

test("web verification returns a non-success result when WebCrypto is unavailable", async () => {
  assert.deepEqual(
    await verifyPackBlob(manifest(), new Blob(["abc"]), { subtle: null }),
    { ok: false, reason: "digest-unavailable" },
  );
});

test("a declared size that differs from the manifest is refused before any read", async () => {
  let read = false;
  const source = {
    size: 2,
    arrayBuffer: async () => {
      read = true;
      throw new Error("must not read");
    },
  };
  assert.deepEqual(await verifyPackBlob(manifest(), source), {
    ok: false,
    reason: "size-mismatch",
  });
  assert.equal(read, false);
});

test("an invalid manifest is refused before a small payload is read", async () => {
  let read = false;
  const source = {
    size: 3,
    arrayBuffer: async () => {
      read = true;
      return new Uint8Array([97, 98, 99]).buffer;
    },
  };
  const outcome = await verifyPackBlob(manifest({ sha256: "abc" }), source);
  assert.equal(outcome.ok, false);
  assert.equal(outcome.reason, "manifest-invalid");
  assert.equal(read, false);
});

test("bytes whose length differs from the declared size are unreadable", async () => {
  const source = {
    size: 3,
    arrayBuffer: async () => new Uint8Array([97, 98]).buffer,
  };
  assert.deepEqual(await verifyPackBlob(manifest(), source), {
    ok: false,
    reason: "payload-unreadable",
  });
});

test("a failed byte read is reported as unreadable payload", async () => {
  const source = {
    size: 3,
    arrayBuffer: async () => {
      throw new Error("read failed");
    },
  };
  assert.deepEqual(await verifyPackBlob(manifest(), source), {
    ok: false,
    reason: "payload-unreadable",
  });
});

test("a WebCrypto digest rejection is reported as digest unavailable", async () => {
  const rejecting = {
    digest: async () => {
      throw new Error("digest rejected");
    },
  };
  assert.deepEqual(
    await verifyPackBlob(manifest(), new Blob(["abc"]), {
      subtle: rejecting,
    }),
    { ok: false, reason: "digest-unavailable" },
  );
});

test("preflight refuses a declared size far above the manifest without any digest", () => {
  const fiveHundredGigabytes = 500 * 1000 * 1000 * 1000;
  assert.deepEqual(preflightPackPayload(manifest(), fiveHundredGigabytes), {
    ok: false,
    reason: "size-mismatch",
  });
});

test("web verification pins declared size before reading payload bytes", async () => {
  let declaredSize = 1;
  let digested = false;
  const source = {
    get size() {
      return declaredSize;
    },
    async arrayBuffer() {
      declaredSize = 2;
      return new ArrayBuffer(2);
    },
  };
  const outcome = await verifyPackBlob(manifest({ sizeBytes: 1 }), source, {
    subtle: {
      digest: async () => {
        digested = true;
        throw new Error("must not hash");
      },
    },
  });
  assert.deepEqual(outcome, { ok: false, reason: "payload-unreadable" });
  assert.equal(digested, false);
});
