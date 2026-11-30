import assert from "node:assert/strict";
import test from "node:test";
import { estimatePackStorage } from "./pack-storage-estimate.ts";

const manifest = {
  packId: "storage-fixture",
  version: "1.0.0",
  title: "Storage fixture",
  description: "Declared-byte estimate",
  sizeBytes: 1048576,
  sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  license: "MIT",
  cardCount: 1,
  minAppVersion: "0.18.0",
};
const request = {
  manifest,
  expandedBytes: 2097152,
  safetyMarginBytes: 524288,
  quota: {
    availableBytes: 4194304,
    checkedAtMs: 1000,
    scope: "device" as const,
  },
  nowMs: 1100,
  maxAgeMs: 1000,
};

test("a storage estimate names exact bytes, a configurable margin and the temporary-copy assumption", () => {
  const result = estimatePackStorage(request);
  assert.equal(result.status, "estimate-fits");
  assert.equal(result.estimatedPeakAdditionalBytes, 3670016);
  assert.equal(result.availableBytes, 4194304);
  assert.match(result.description, /1048576 bytes/);
  assert.match(result.description, /2097152 bytes/);
  assert.match(result.description, /524288 bytes/);
  assert.match(result.description, /configurable heuristic/);
  assert.match(result.description, /not a guarantee/i);
});

test("missing quota is unknown, and an estimated shortfall is not called a successful fit", () => {
  const unknown = estimatePackStorage({
    ...request,
    quota: { ...request.quota, availableBytes: null },
  });
  assert.equal(unknown.status, "unknown");
  assert.equal(unknown.availableBytes, null);
  assert.match(unknown.description, /Available storage: unknown/);
  const short = estimatePackStorage({
    ...request,
    quota: { ...request.quota, availableBytes: 0 },
  });
  assert.equal(short.status, "estimate-shortfall");
  assert.equal(short.availableBytes, 0);
});

test("stale or future quota observations are unknown rather than usable space", () => {
  for (const checkedAtMs of [0, 1200]) {
    const result = estimatePackStorage({
      ...request,
      quota: { ...request.quota, checkedAtMs },
    });
    assert.equal(result.status, "unknown");
    assert.equal(result.availableBytes, null);
    assert.match(result.description, /Available storage: unknown/);
  }
});

test("an unknown expanded size is not guessed as zero", () => {
  const result = estimatePackStorage({ ...request, expandedBytes: null });
  assert.equal(result.status, "unknown");
  assert.equal(result.expandedBytes, null);
  assert.equal(result.estimatedPeakAdditionalBytes, null);
  assert.equal(result.availableBytes, 4194304);
  assert.match(result.description, /Expanded copy: unknown/);
});

test("invalid or unsafe caller budgets are rejected instead of producing overflow estimates", () => {
  for (const expandedBytes of [
    -1,
    0.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER,
  ]) {
    assert.throws(
      () => estimatePackStorage({ ...request, expandedBytes }),
      RangeError,
    );
  }
  for (const safetyMarginBytes of [-1, 0.5, NaN, Infinity]) {
    assert.throws(
      () => estimatePackStorage({ ...request, safetyMarginBytes }),
      RangeError,
    );
  }
  for (const maxAgeMs of [-1, 0.5, NaN, Infinity]) {
    assert.throws(
      () => estimatePackStorage({ ...request, maxAgeMs }),
      RangeError,
    );
  }
  assert.throws(
    () => estimatePackStorage({ ...request, nowMs: NaN }),
    RangeError,
  );
});

test("invalid platform quota values and timestamps stay unknown", () => {
  for (const availableBytes of [
    -1,
    0.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ]) {
    const result = estimatePackStorage({
      ...request,
      quota: { ...request.quota, availableBytes },
    });
    assert.equal(result.status, "unknown");
    assert.equal(result.availableBytes, null);
  }
  const invalidTime = estimatePackStorage({
    ...request,
    maxAgeMs: 10000,
    quota: { ...request.quota, checkedAtMs: -1 },
  });
  assert.equal(invalidTime.status, "unknown");
});

test("estimate arithmetic does not change the source manifest or quota snapshot", () => {
  const snapshot = structuredClone(request);
  estimatePackStorage(request);
  assert.deepEqual(request, snapshot);
  assert.throws(() => estimatePackStorage({ ...request, manifest: {} }));
});
